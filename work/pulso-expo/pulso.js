export const platforms = ['Shopify', 'Stripe'];
export const currencies = ['EUR', 'USD', 'GBP', 'CAD', 'AUD', 'CHF', 'Otra'];
const symbols = { EUR: '€', USD: '$', GBP: '£', CAD: 'CA$', AUD: 'A$', CHF: 'CHF' };

export function defaults(platform) {
  const stripe = platform === 'Stripe';
  return {
    name: stripe ? 'Pago recibido' : 'Pedido de tienda',
    title: stripe ? 'Pago recibido' : 'Nuevo pedido',
    subtitle: '',
    body: '',
    store: 'Tienda Aurora',
    order: '#1042',
    items: '2',
    concept: 'Servicio profesional',
    amount: stripe ? '89,00' : '49,90',
    min: '15',
    max: '120',
    amountMode: 'Fijo',
    currency: 'EUR',
    symbol: '',
    position: 'Después',
    mark: ',',
    digits: '2',
    sound: true,
    image: null,
    favorite: false,
  };
}

export const defaultSession = {
  kind: 'Sesión',
  group: 'Actual',
  cadence: 'Fijo',
  minutes: '5',
  count: '10',
  delay: '5',
  gap: '30',
  minGap: '8',
  maxGap: '30',
};

export const scheduledLimit = 60;

function integer(text, label, min, max) {
  const number = Number(text);
  if (!/^\d+$/.test(text.trim()) || !Number.isSafeInteger(number) || number < min || number > max) {
    throw new Error(`${label}: escribe un número entre ${min} y ${max}.`);
  }
  return number;
}

function units(text, places) {
  const clean = text.trim().replace(',', '.');
  if (!/^\d{1,9}(\.\d{1,4})?$/.test(clean)) throw new Error('Escribe un importe válido. Usa hasta cuatro decimales.');
  const [whole, fraction = ''] = clean.split('.');
  const padded = fraction.padEnd(places + 1, '0');
  return Number(whole) * 10 ** places + Number(padded.slice(0, places)) + Number(Number(padded[places]) >= 5);
}

export function formattedAmount(template, sample = true, random = Math.random) {
  const places = integer(template.digits, 'Decimales', 0, 4);
  const from = units(template.amountMode === 'Fijo' ? template.amount : template.min, places);
  const to = template.amountMode === 'Fijo' ? from : units(template.max, places);
  if (from > to) throw new Error('El importe mínimo debe ser menor o igual al máximo.');
  const amount = sample ? Math.floor((from + to) / 2) : from + Math.floor(random() * (to - from + 1));
  const number = (amount / 10 ** places).toFixed(places).replace('.', template.mark);
  const symbol = template.symbol.trim() || symbols[template.currency];
  if (!symbol) throw new Error('Escribe el símbolo de tu moneda.');
  return template.position === 'Antes' ? `${symbol}\u00a0${number}` : `${number}\u00a0${symbol}`;
}

export function notification(platform, template, sample = true, random = Math.random) {
  const stripe = platform === 'Stripe';
  let amount;
  try {
    amount = formattedAmount(template, sample, random);
  } catch (error) {
    if (!sample) throw error;
    amount = 'Importe pendiente';
  }
  const store = template.store.trim();
  const order = template.order.trim();
  const items = template.items.trim();
  const concept = template.concept.trim();
  const extra = template.subtitle.trim();
  const itemsText = items ? (Number(items) === 1 ? '1 artículo' : `${items} artículos`) : '';

  // Aviso legible como real: el pedido de Shopify lleva su número en el título
  // y el subtítulo manda la tienda (o el concepto de Stripe); «Información
  // adicional» solo entra cuando falta el dato real.
  const baseTitle = template.title.trim() || defaults(platform).title;
  const title = !stripe && order && !baseTitle.includes(order) ? `${baseTitle} ${order}` : baseTitle;
  const subtitle = stripe
    ? concept || extra
    : [store, itemsText].filter(Boolean).join(' · ') || extra;
  const details = stripe
    ? concept
    : [store, order, itemsText].filter(Boolean).join(' · ');
  const summary = [amount, stripe ? concept : itemsText ? `${itemsText} de ${store}` : store]
    .filter(Boolean).join(', ');

  return {
    title,
    subtitle,
    name: platform,
    amount,
    summary,
    details,
    body: [amount, details, template.body.trim()].filter(Boolean).join('\n'),
  };
}

export function sessionTiming(config) {
  const duration = integer(config.minutes, 'Duración', 1, 720) * 60;
  const fixed = config.cadence === 'Fijo';
  const minimum = integer(fixed ? config.gap : config.minGap, fixed ? 'Intervalo' : 'Intervalo mínimo', 1, 43_200);
  const maximum = config.cadence === 'Fijo' ? minimum : integer(config.maxGap, 'Intervalo máximo', minimum, 43_200);
  return { duration, minimum, maximum, capacity: Math.min(scheduledLimit, 1 + Math.floor(duration / minimum)) };
}

export function planSession(config, current, random = Math.random) {
  const delay = integer(config.delay, 'Retraso inicial', 1, 86_400);
  if (config.kind === 'Aviso único') return [{ delay, platform: current }];
  const { duration, minimum, maximum, capacity } = sessionTiming(config);
  const count = integer(config.count, 'Número de avisos', 1, scheduledLimit);
  if (count > capacity) throw new Error(`Con esta duración e intervalo caben ${capacity} avisos como máximo.`);
  const sequence = config.group === 'Ambas' ? platforms : [current];
  let offset = 0;
  return Array.from({ length: count }, (_, index) => {
    if (index > 0) {
      const gap = Math.min(maximum, duration - offset - (count - index - 1) * minimum);
      offset += minimum + Math.floor(random() * (gap - minimum + 1));
    }
    return { delay: delay + offset, platform: sequence[index % sequence.length] };
  });
}
