export const platforms = ['Shopify', 'Stripe', 'Revolut', 'Santander'];
export const platformSounds = { Shopify: 'shopify.wav', Stripe: 'stripe.wav', Revolut: 'revolut.wav', Santander: 'santander.wav' };
export const currencies = ['EUR', 'USD', 'GBP', 'CAD', 'AUD', 'CHF', 'Otra'];
const symbols = { EUR: '€', USD: '$', GBP: '£', CAD: 'CA$', AUD: 'A$', CHF: 'CHF' };

export function defaults(platform) {
  const stripe = platform === 'Stripe';
  const transfer = platform === 'Revolut' || platform === 'Santander';
  return {
    name: transfer ? 'Dinero recibido' : stripe ? 'Pago recibido' : 'Pedido de tienda',
    title: transfer ? 'Dinero recibido' : stripe ? 'Pago recibido' : 'Nuevo pedido',
    subtitle: '',
    body: '',
    store: 'Tienda Aurora',
    order: '#1042',
    items: '2',
    concept: transfer ? 'Transferencia recibida' : 'Servicio profesional',
    amount: stripe || transfer ? '89,00' : '49,90',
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
    incrementalOrder: false,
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

// Suma 1 al último número del texto, conservando prefijo y ceros de relleno.
// Si no hay dígitos al final, devuelve el texto sin cambios.
export function nextOrder(order) {
  const text = typeof order === 'string' ? order : String(order ?? '');
  const match = text.match(/^([\s\S]*?)(\d+)$/);
  if (!match) return text;
  const [, prefix, digits] = match;
  const incremented = (BigInt(digits) + 1n).toString().padStart(digits.length, '0');
  return prefix + incremented;
}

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
  const stripeLike = platform === 'Stripe' || platform === 'Revolut' || platform === 'Santander';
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
  // y el subtítulo manda la tienda; Stripe, Revolut y Santander no añaden pedido
  // y mandan el concepto. «Información adicional» solo entra si falta el dato real.
  const baseTitle = template.title.trim() || defaults(platform).title;
  const title = !stripeLike && order && !baseTitle.includes(order) ? `${baseTitle} ${order}` : baseTitle;
  const subtitle = stripeLike
    ? concept || extra
    : [store, itemsText].filter(Boolean).join(' · ') || extra;
  const details = stripeLike
    ? concept
    : [store, order, itemsText].filter(Boolean).join(' · ');
  const summary = [amount, stripeLike ? concept : itemsText ? `${itemsText} de ${store}` : store]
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
  // «Ambas» se acepta aún por compatibilidad con ajustes guardados antes de Revolut y Santander.
  const allPlatforms = config.group === 'Todas' || config.group === 'Ambas';
  const sequence = allPlatforms ? platforms : [current];
  let offset = 0;
  return Array.from({ length: count }, (_, index) => {
    if (index > 0) {
      const gap = Math.min(maximum, duration - offset - (count - index - 1) * minimum);
      offset += minimum + Math.floor(random() * (gap - minimum + 1));
    }
    return { delay: delay + offset, platform: sequence[index % sequence.length] };
  });
}

// Prepara una tanda en orden cronológico. Solo Shopify usa número de pedido:
// con «Pedido incremental» activo, el primer aviso de la tanda toma el pedido
// actual y cada aviso de Shopify siguiente toma el inmediatamente superior.
// La vista previa no pasa por aquí, por eso nunca incrementa.
export function prepareBatch(sequence, basics, random = Math.random) {
  const source = basics && typeof basics === 'object' ? basics : {};
  const shopify = source.Shopify;
  const incremental = shopify?.incrementalOrder === true;
  let order = typeof shopify?.order === 'string' ? shopify.order.trim() : '';
  const entries = sequence.map(item => {
    const itemTemplate = source[item.platform] ?? defaults(item.platform);
    const usesOrder = item.platform === 'Shopify' && incremental;
    const effective = usesOrder ? { ...itemTemplate, order } : itemTemplate;
    const text = notification(item.platform, effective, false, random);
    if (usesOrder) order = nextOrder(order);
    return { ...item, text, itemTemplate: effective };
  });
  return { entries, finalOrder: order };
}

// Guarda el pedido resultante de la tanda (último usado + 1) en la base de
// Shopify, sin tocar el resto de plataformas ni mutar el objeto recibido.
export function withAdvancedOrder(basics, order) {
  const shopify = basics?.Shopify;
  if (!shopify || shopify.incrementalOrder !== true) return basics;
  return { ...basics, Shopify: { ...shopify, order } };
}

// Transición de estado tras una tanda. Si alguna programación falló se conserva
// el pedido guardado para no saltarse pedidos en el siguiente intento.
export function applyBatch(state, { queued, finalOrder, test, native, rejected = false }) {
  return {
    ...state,
    basics: rejected ? state.basics : withAdvancedOrder(state.basics, finalOrder),
    history: [...queued, ...state.history].sort((a, b) => b.date - a.date).slice(0, 600),
    session: test ? state.session : { end: queued.at(-1).date, ids: queued.map(item => item.id), native },
  };
}

// Limpieza de datos guardados. Estas funciones son puras para poder comprobar
// que los campos nuevos sobreviven a versiones antiguas sin ese campo.
export const appearances = ['Oscuro', 'Claro'];

function updateSavedOrder(template) {
  return template.order === 'DEMO-1042' ? { ...template, order: '#1042' } : template;
}

export function cleanTemplate(raw, platform) {
  const base = defaults(platform);
  const source = raw && typeof raw === 'object' ? raw : {};
  const out = { ...base };
  for (const field of Object.keys(base)) {
    if (field === 'sound' || field === 'favorite' || field === 'incrementalOrder') {
      if (typeof source[field] === 'boolean') out[field] = source[field];
    } else if (field === 'image') {
      if (source.image == null) out.image = null;
      else if (typeof source.image === 'string' && source.image.length <= 1_600_000) out.image = source.image;
    } else if (typeof source[field] === 'string') out[field] = source[field];
  }
  if (!currencies.includes(out.currency)) out.currency = base.currency;
  if (!['Fijo', 'Aleatorio'].includes(out.amountMode)) out.amountMode = base.amountMode;
  if (!['Antes', 'Después'].includes(out.position)) out.position = base.position;
  if (![',', '.'].includes(out.mark)) out.mark = base.mark;
  if (out.subtitle === 'Pedido de tienda' || out.subtitle === 'Pago de muestra') out.subtitle = '';
  return updateSavedOrder(out);
}

function cleanConfig(raw) {
  const base = { ...defaultSession };
  const source = raw && typeof raw === 'object' ? raw : {};
  const out = { ...base };
  for (const field of Object.keys(base)) if (typeof source[field] === 'string') out[field] = source[field];
  if (!['Sesión', 'Aviso único'].includes(out.kind)) out.kind = base.kind;
  if (!['Actual', 'Todas', 'Ambas'].includes(out.group)) out.group = base.group;
  if (out.group === 'Ambas') out.group = 'Todas'; // Valor antiguo, anterior a Revolut y Santander.
  if (!['Fijo', 'Aleatorio'].includes(out.cadence)) out.cadence = base.cadence;
  return out;
}

export function initial() {
  return {
    platform: 'Shopify',
    appearance: 'Oscuro',
    config: { ...defaultSession },
    basics: Object.fromEntries(platforms.map(name => [name, defaults(name)])),
    templates: [],
    history: [],
    session: null,
  };
}

export function sanitizeSaved(saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
  const base = initial();
  const appearance = appearances.includes(saved.appearance) ? saved.appearance : base.appearance;
  const platform = platforms.includes(saved.platform) ? saved.platform : base.platform;
  const basics = Object.fromEntries(platforms.map(name => [name, cleanTemplate(saved.basics?.[name], name)]));
  const templates = (Array.isArray(saved.templates) ? saved.templates : [])
    .filter(item => item && typeof item === 'object' && platforms.includes(item.platform))
    .slice(0, 200)
    .map((item, index) => ({
      ...cleanTemplate(item, item.platform),
      id: typeof item.id === 'string' && item.id ? item.id : `plantilla-${index}`,
      platform: item.platform,
    }));
  const history = (Array.isArray(saved.history) ? saved.history : [])
    .filter(item => item && typeof item === 'object' && typeof item.id === 'string' && platforms.includes(item.platform)
      && typeof item.title === 'string' && typeof item.amount === 'string' && typeof item.result === 'string'
      && Number.isFinite(item.date))
    .map(item => ({ ...item, title: item.title.replace(/^(?:Prueba|DEMO) · /, '') }))
    .sort((a, b) => b.date - a.date)
    .slice(0, 600);
  let session = null;
  if (saved.session && typeof saved.session === 'object' && Number.isFinite(saved.session.end)
    && Array.isArray(saved.session.ids)) {
    session = {
      end: saved.session.end,
      ids: saved.session.ids.filter(id => typeof id === 'string'),
      native: Boolean(saved.session.native),
    };
  }
  return { ...base, appearance, platform, basics, templates, history, session, config: cleanConfig(saved.config) };
}
