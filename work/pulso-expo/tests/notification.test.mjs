import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaults, notification } from '../pulso.js';

test('Shopify: compone importe, artículos/tienda y orden', () => {
  const result = notification('Shopify', {
    ...defaults('Shopify'),
    amount: '10,50',
    items: '3',
    store: 'Mi Tienda',
    order: '#9999',
  });

  assert.equal(defaults('Shopify').order, '#1042');
  assert.equal(result.title, 'Nuevo pedido #9999');
  assert.equal(result.subtitle, 'Mi Tienda · 3 artículos');
  assert.equal(result.amount, '10,50\u00a0€');
  assert.equal(result.summary, '10,50\u00a0€, 3 artículos de Mi Tienda');
  assert.equal(result.details, 'Mi Tienda · #9999 · 3 artículos');
  assert.equal(result.body, '10,50\u00a0€\nMi Tienda · #9999 · 3 artículos');
});

test('Shopify: un solo artículo usa singular', () => {
  const result = notification('Shopify', {
    ...defaults('Shopify'),
    items: '1',
    store: 'Mi Tienda',
  });

  assert.match(result.summary, /1 artículo de Mi Tienda$/);
  assert.equal(result.details, 'Mi Tienda · #1042 · 1 artículo');
});

test('Stripe: compone importe y concepto, sin orden de tienda', () => {
  const result = notification('Stripe', {
    ...defaults('Stripe'),
    amount: '89,00',
    concept: 'Consultoría',
    order: '#9999',
  });

  assert.equal(result.title, 'Pago recibido');
  assert.equal(result.subtitle, 'Consultoría');
  assert.equal(result.amount, '89,00\u00a0€');
  assert.equal(result.summary, '89,00\u00a0€, Consultoría');
  assert.equal(result.details, 'Consultoría');
  assert.equal(result.body, '89,00\u00a0€\nConsultoría');
  assert.ok(!result.summary.includes('#9999'));
  assert.ok(!result.details.includes('#9999'));
  assert.ok(!result.body.includes('#9999'));
});

test('Revolut: compone importe y concepto, sin orden de tienda', () => {
  const result = notification('Revolut', {
    ...defaults('Revolut'),
    amount: '89,00',
    concept: 'Transferencia recibida',
    order: '#9999',
  });

  assert.equal(result.title, 'Dinero recibido');
  assert.equal(result.subtitle, 'Transferencia recibida');
  assert.equal(result.amount, '89,00\u00a0€');
  assert.equal(result.summary, '89,00\u00a0€, Transferencia recibida');
  assert.equal(result.details, 'Transferencia recibida');
  assert.equal(result.body, '89,00\u00a0€\nTransferencia recibida');
  assert.ok(!result.title.includes('#9999'));
  assert.ok(!result.summary.includes('#9999'));
  assert.ok(!result.details.includes('#9999'));
  assert.ok(!result.body.includes('#9999'));
});

test('Santander: compone importe y concepto, sin orden de tienda', () => {
  const result = notification('Santander', {
    ...defaults('Santander'),
    amount: '89,00',
    concept: 'Transferencia recibida',
    order: '#9999',
  });

  assert.equal(result.title, 'Dinero recibido');
  assert.equal(result.subtitle, 'Transferencia recibida');
  assert.equal(result.amount, '89,00\u00a0€');
  assert.equal(result.summary, '89,00\u00a0€, Transferencia recibida');
  assert.equal(result.details, 'Transferencia recibida');
  assert.equal(result.body, '89,00\u00a0€\nTransferencia recibida');
  assert.ok(!result.title.includes('#9999'));
  assert.ok(!result.summary.includes('#9999'));
  assert.ok(!result.details.includes('#9999'));
  assert.ok(!result.body.includes('#9999'));
});

test('name siempre es la plataforma, haya o no datos extra', () => {
  for (const platform of ['Shopify', 'Stripe', 'Revolut', 'Santander']) {
    const result = notification(platform, { ...defaults(platform), subtitle: 'Extra' });
    assert.equal(result.name, platform);
  }
});

test('defaults: #1042 y favorite:false ignorado; title vacío cae al de la plataforma', () => {
  assert.equal(defaults('Shopify').order, '#1042');
  assert.equal(defaults('Shopify').favorite, false);
  assert.equal(defaults('Stripe').favorite, false);
  assert.equal(defaults('Revolut').favorite, false);
  assert.equal(defaults('Santander').favorite, false);
  assert.equal(typeof defaults('Shopify').favorite, 'boolean');

  const result = notification('Shopify', {
    ...defaults('Shopify'),
    title: '   ',
    subtitle: '  Envío confirmado  ',
    body: 'Gracias por tu compra',
    favorite: true,
  });

  assert.equal(result.title, 'Nuevo pedido #1042');
  assert.equal(result.subtitle, 'Tienda Aurora · 2 artículos');
  assert.deepEqual(result.body.split('\n'), [result.amount, 'Tienda Aurora · #1042 · 2 artículos', 'Gracias por tu compra']);

  const custom = notification('Stripe', {
    ...defaults('Stripe'),
    title: '  Pago confirmado  ',
    concept: '',
    subtitle: 'Detalle manual',
  });
  assert.equal(custom.title, 'Pago confirmado');
  assert.equal(custom.subtitle, 'Detalle manual');
  assert.equal(custom.details, '');
  assert.deepEqual(custom.body.split('\n'), [custom.amount]);

  const revolut = notification('Revolut', {
    ...defaults('Revolut'),
    title: '  Ingreso en cuenta  ',
    concept: '  Nómina  ',
    subtitle: 'Detalle manual',
    body: 'Gracias',
  });
  assert.equal(revolut.title, 'Ingreso en cuenta');
  assert.equal(revolut.subtitle, 'Nómina');
  assert.equal(revolut.details, 'Nómina');
  assert.deepEqual(revolut.body.split('\n'), [revolut.amount, 'Nómina', 'Gracias']);

  const santander = notification('Santander', {
    ...defaults('Santander'),
    title: '  Ingreso en cuenta  ',
    concept: '  Nómina  ',
    subtitle: 'Detalle manual',
    body: 'Gracias',
  });
  assert.equal(santander.title, 'Ingreso en cuenta');
  assert.equal(santander.subtitle, 'Nómina');
  assert.equal(santander.details, 'Nómina');
  assert.deepEqual(santander.body.split('\n'), [santander.amount, 'Nómina', 'Gracias']);
});

test('Shopify: details recorta y filtra piezas vacías', () => {
  const empty = notification('Shopify', {
    ...defaults('Shopify'),
    store: '   ',
    order: '   ',
    items: '',
  });
  assert.equal(empty.details, '');
  assert.deepEqual(empty.body.split('\n'), [empty.amount]);

  const partial = notification('Shopify', {
    ...defaults('Shopify'),
    store: '   ',
    order: '  #1042  ',
    items: '  1  ',
  });
  assert.equal(partial.details, '#1042 · 1 artículo');
});

test("sample=true con importe inválido devuelve 'Importe pendiente'", () => {
  const invalid = { ...defaults('Shopify'), amount: 'no-es-importe' };

  const result = notification('Shopify', invalid, true);

  assert.equal(result.amount, 'Importe pendiente');
  assert.ok(result.summary.startsWith('Importe pendiente'));
});

test('sample=false con importe inválido lanza', () => {
  const invalid = { ...defaults('Shopify'), amount: 'no-es-importe' };

  assert.throws(() => notification('Shopify', invalid, false), /importe válido/i);
});

test('body con cuerpo vacío no genera líneas dobles obvias', () => {
  for (const body of ['', '   ']) {
    const result = notification('Shopify', { ...defaults('Shopify'), body });

    assert.ok(!result.body.includes('\n\n'));
    assert.ok(!result.body.startsWith('\n'));
    assert.ok(!result.body.endsWith('\n'));
    assert.deepEqual(result.body.split('\n'), [result.amount, result.details]);
  }
});