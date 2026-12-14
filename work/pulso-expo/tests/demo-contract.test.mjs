import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaults, notification } from '../pulso.js';

const randomStub = () => 0;

test('title: sin marca demo; Shopify añade el número de pedido', () => {
  const shopify = notification('Shopify', { ...defaults('Shopify') }, true, randomStub);
  assert.equal(shopify.title, 'Nuevo pedido #1042');

  const stripe = notification('Stripe', { ...defaults('Stripe') }, true, randomStub);
  assert.equal(stripe.title, 'Pago recibido');

  const revolut = notification('Revolut', { ...defaults('Revolut') }, true, randomStub);
  assert.equal(revolut.title, 'Dinero recibido');
  assert.ok(!revolut.title.includes('#1042'));

  const santander = notification('Santander', { ...defaults('Santander') }, true, randomStub);
  assert.equal(santander.title, 'Dinero recibido');
  assert.ok(!santander.title.includes('#1042'));

  const custom = notification('Shopify', { ...defaults('Shopify'), title: 'Aviso personalizado' }, true, randomStub);
  assert.equal(custom.title, 'Aviso personalizado #1042');

  const duplicated = notification('Shopify', { ...defaults('Shopify'), title: 'Pedido #1042 urgente' }, true, randomStub);
  assert.equal(duplicated.title, 'Pedido #1042 urgente');

  const customRevolut = notification('Revolut',
    { ...defaults('Revolut'), title: 'Ingreso confirmado' }, true, randomStub);
  assert.equal(customRevolut.title, 'Ingreso confirmado');

  const customSantander = notification('Santander',
    { ...defaults('Santander'), title: 'Ingreso confirmado' }, true, randomStub);
  assert.equal(customSantander.title, 'Ingreso confirmado');
});

test('title: vacío cae al título por defecto de la plantilla', () => {
  const expected = {
    Shopify: 'Nuevo pedido #1042', Stripe: 'Pago recibido', Revolut: 'Dinero recibido',
    Santander: 'Dinero recibido',
  };

  for (const platform of ['Shopify', 'Stripe', 'Revolut', 'Santander']) {
    const result = notification(
      platform,
      { ...defaults(platform), title: '' },
      true,
      randomStub,
    );

    assert.equal(result.title, expected[platform]);
  }
});

test('subtitle: Shopify usa tienda · artículos; Stripe, Revolut y Santander usan el concepto', () => {
  const shopify = notification('Shopify', { ...defaults('Shopify') }, true, randomStub);
  assert.equal(shopify.subtitle, 'Tienda Aurora · 2 artículos');

  const single = notification('Shopify', { ...defaults('Shopify'), items: '1' }, true, randomStub);
  assert.equal(single.subtitle, 'Tienda Aurora · 1 artículo');

  const stripe = notification('Stripe', { ...defaults('Stripe') }, true, randomStub);
  assert.equal(stripe.subtitle, 'Servicio profesional');

  const revolut = notification('Revolut', { ...defaults('Revolut') }, true, randomStub);
  assert.equal(revolut.subtitle, 'Transferencia recibida');

  const santander = notification('Santander', { ...defaults('Santander') }, true, randomStub);
  assert.equal(santander.subtitle, 'Transferencia recibida');
});

test('subtitle: sin dato real entra «Información adicional»; sin nada, vacío', () => {
  const shopify = notification('Shopify',
    { ...defaults('Shopify'), store: '  ', items: '', subtitle: 'Detalle' }, true, randomStub);
  assert.equal(shopify.subtitle, 'Detalle');

  const stripe = notification('Stripe',
    { ...defaults('Stripe'), concept: ' ', subtitle: 'Detalle' }, true, randomStub);
  assert.equal(stripe.subtitle, 'Detalle');

  const revolut = notification('Revolut',
    { ...defaults('Revolut'), concept: ' ', subtitle: 'Detalle' }, true, randomStub);
  assert.equal(revolut.subtitle, 'Detalle');

  const santander = notification('Santander',
    { ...defaults('Santander'), concept: ' ', subtitle: 'Detalle' }, true, randomStub);
  assert.equal(santander.subtitle, 'Detalle');

  const emptyRevolut = notification('Revolut',
    { ...defaults('Revolut'), concept: '', subtitle: '' }, true, randomStub);
  assert.equal(emptyRevolut.subtitle, '');

  const emptySantander = notification('Santander',
    { ...defaults('Santander'), concept: '', subtitle: '' }, true, randomStub);
  assert.equal(emptySantander.subtitle, '');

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

test('Revolut: el body separa importe, concepto y cuerpo por líneas, sin pedido', () => {
  const result = notification(
    'Revolut',
    { ...defaults('Revolut'), amount: '89,00', body: 'Gracias por el dinero', order: '#9999' },
    true,
    randomStub,
  );

  assert.deepEqual(result.body.split('\n'), ['89,00\u00a0€', 'Transferencia recibida', 'Gracias por el dinero']);
  assert.ok(!result.body.includes('#9999'));
  assert.equal(result.details, 'Transferencia recibida');
});

test('Santander: el body separa importe, concepto y cuerpo por líneas, sin pedido', () => {
  const result = notification(
    'Santander',
    { ...defaults('Santander'), amount: '89,00', body: 'Gracias por el dinero', order: '#9999' },
    true,
    randomStub,
  );

  assert.deepEqual(result.body.split('\n'), ['89,00\u00a0€', 'Transferencia recibida', 'Gracias por el dinero']);
  assert.ok(!result.body.includes('#9999'));
  assert.equal(result.details, 'Transferencia recibida');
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

test('Revolut: summary sigue siendo la línea compacta con el concepto editable', () => {
  const result = notification(
    'Revolut',
    {
      ...defaults('Revolut'),
      amount: '89,00',
      concept: 'Devolución',
      title: 'Dinero recibido',
      body: 'Gracias por el dinero',
      order: '#9999',
      store: 'Mi Tienda',
      items: '3',
    },
    true,
    randomStub,
  );

  assert.equal(result.summary, '89,00\u00a0€, Devolución');
  assert.ok(!result.summary.includes('\n'));
  assert.ok(!result.summary.includes('#9999'));
  assert.ok(!result.summary.includes('Mi Tienda'));
  assert.equal(result.title, 'Dinero recibido');
});

test('Santander: summary sigue siendo la línea compacta con el concepto editable', () => {
  const result = notification(
    'Santander',
    {
      ...defaults('Santander'),
      amount: '89,00',
      concept: 'Devolución',
      title: 'Dinero recibido',
      body: 'Gracias por el dinero',
      order: '#9999',
      store: 'Mi Tienda',
      items: '3',
    },
    true,
    randomStub,
  );

  assert.equal(result.summary, '89,00\u00a0€, Devolución');
  assert.ok(!result.summary.includes('\n'));
  assert.ok(!result.summary.includes('#9999'));
  assert.ok(!result.summary.includes('Mi Tienda'));
  assert.equal(result.title, 'Dinero recibido');
});