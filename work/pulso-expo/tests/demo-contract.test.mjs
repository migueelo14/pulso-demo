import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaults, notification } from '../pulso.js';

const randomStub = () => 0;

test('title: sin marca demo; Shopify añade el número de pedido', () => {
  const shopify = notification('Shopify', { ...defaults('Shopify') }, true, randomStub);
  assert.equal(shopify.title, 'Nuevo pedido #1042');

  const stripe = notification('Stripe', { ...defaults('Stripe') }, true, randomStub);
  assert.equal(stripe.title, 'Pago recibido');

  const custom = notification('Shopify', { ...defaults('Shopify'), title: 'Aviso personalizado' }, true, randomStub);
  assert.equal(custom.title, 'Aviso personalizado #1042');

  const duplicated = notification('Shopify', { ...defaults('Shopify'), title: 'Pedido #1042 urgente' }, true, randomStub);
  assert.equal(duplicated.title, 'Pedido #1042 urgente');
});

test('title: vacío cae al título por defecto de la plantilla', () => {
  const expected = { Shopify: 'Nuevo pedido #1042', Stripe: 'Pago recibido' };

  for (const platform of ['Shopify', 'Stripe']) {
    const result = notification(
      platform,
      { ...defaults(platform), title: '' },
      true,
      randomStub,
    );

    assert.equal(result.title, expected[platform]);
  }
});

test('subtitle: Shopify usa tienda · artículos; Stripe usa el concepto', () => {
  const shopify = notification('Shopify', { ...defaults('Shopify') }, true, randomStub);
  assert.equal(shopify.subtitle, 'Tienda Aurora · 2 artículos');

  const single = notification('Shopify', { ...defaults('Shopify'), items: '1' }, true, randomStub);
  assert.equal(single.subtitle, 'Tienda Aurora · 1 artículo');

  const stripe = notification('Stripe', { ...defaults('Stripe') }, true, randomStub);
  assert.equal(stripe.subtitle, 'Servicio profesional');
});

test('subtitle: sin dato real entra «Información adicional»; sin nada, vacío', () => {
  const shopify = notification('Shopify',
    { ...defaults('Shopify'), store: '  ', items: '', subtitle: 'Detalle' }, true, randomStub);
  assert.equal(shopify.subtitle, 'Detalle');

  const stripe = notification('Stripe',
    { ...defaults('Stripe'), concept: ' ', subtitle: 'Detalle' }, true, randomStub);
  assert.equal(stripe.subtitle, 'Detalle');

  const empty = notification('Shopify',
    { ...defaults('Shopify'), store: '', items: '', subtitle: '' }, true, randomStub);
  assert.equal(empty.subtitle, '');
  assert.ok(!empty.subtitle.endsWith('·'));
});

test('Shopify: el body separa importe, details (#1042) y cuerpo por líneas', () => {
  const amount = '49,90\u00a0€';
  const result = notification(
    'Shopify',
    { ...defaults('Shopify'), amount: '49,90', body: 'Gracias por tu compra' },
    true,
    randomStub,
  );

  assert.deepEqual(result.body.split('\n'), [amount, 'Tienda Aurora · #1042 · 2 artículos', 'Gracias por tu compra']);
});

test('Stripe: el body no contiene el orden', () => {
  const amount = '89,00\u00a0€';
  const result = notification(
    'Stripe',
    { ...defaults('Stripe'), amount: '89,00', body: 'Pago recibido, gracias' },
    true,
    randomStub,
  );

  assert.ok(!result.body.includes('#1042'));
  assert.deepEqual(result.body.split('\n'), [amount, 'Servicio profesional', 'Pago recibido, gracias']);
});

test('Shopify: summary sigue siendo la línea compacta con artículos/tienda', () => {
  const result = notification(
    'Shopify',
    {
      ...defaults('Shopify'),
      amount: '49,90',
      items: '3',
      store: 'Mi Tienda',
      body: 'Gracias por tu compra',
    },
    true,
    randomStub,
  );

  assert.equal(result.summary, '49,90\u00a0€, 3 artículos de Mi Tienda');
  assert.ok(!result.summary.includes('\n'));
});

test('Stripe: summary sigue siendo la línea compacta con el concepto', () => {
  const result = notification(
    'Stripe',
    {
      ...defaults('Stripe'),
      amount: '89,00',
      concept: 'Consultoría',
      body: 'Pago recibido, gracias',
    },
    true,
    randomStub,
  );

  assert.equal(result.summary, '89,00\u00a0€, Consultoría');
  assert.ok(!result.summary.includes('\n'));
});