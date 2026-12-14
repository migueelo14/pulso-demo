// Tests de defaults(platform): independencia entre objetos devueltos y
// valores por defecto de Shopify, Stripe, Revolut y Santander.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { defaults, platforms } from '../pulso.js';

describe('defaults devuelve objetos independientes', () => {
  test('cada llamada devuelve un objeto distinto', () => {
    assert.notEqual(defaults('Shopify'), defaults('Shopify'));
    assert.notEqual(defaults('Stripe'), defaults('Stripe'));
    assert.notEqual(defaults('Revolut'), defaults('Revolut'));
    assert.notEqual(defaults('Santander'), defaults('Santander'));
    assert.notEqual(defaults('Shopify'), defaults('Stripe'));
    assert.notEqual(defaults('Shopify'), defaults('Revolut'));
    assert.notEqual(defaults('Shopify'), defaults('Santander'));
    assert.notEqual(defaults('Stripe'), defaults('Revolut'));
    assert.notEqual(defaults('Stripe'), defaults('Santander'));
    assert.notEqual(defaults('Revolut'), defaults('Santander'));
  });

  test('mutar Shopify no muta Stripe', () => {
    const shopify = defaults('Shopify');
    const stripe = defaults('Stripe');

    shopify.order = 'OTRO-0000';
    shopify.amount = '0,00';
    shopify.currency = 'USD';
    shopify.favorite = true;
    shopify.sound = false;
    shopify.image = 'mutada.png';

    assert.equal(stripe.amount, '89,00');
    assert.equal(stripe.currency, 'EUR');
    assert.equal(stripe.favorite, false);
    assert.equal(stripe.sound, true);
    assert.equal(stripe.image, null);
    assert.notEqual(stripe.order, shopify.order);
  });

  test('mutar Stripe no muta Shopify', () => {
    const stripe = defaults('Stripe');
    const shopify = defaults('Shopify');

    stripe.order = 'OTRO-0000';
    stripe.amount = '0,00';
    stripe.currency = 'USD';
    stripe.favorite = true;
    stripe.sound = false;
    stripe.image = 'mutada.png';

    assert.equal(shopify.order, '#1042');
    assert.equal(shopify.amount, '49,90');
    assert.equal(shopify.currency, 'EUR');
    assert.equal(shopify.favorite, false);
    assert.equal(shopify.sound, true);
    assert.equal(shopify.image, null);
  });

  test('mutar Revolut no muta Stripe ni Shopify', () => {
    const revolut = defaults('Revolut');
    const stripe = defaults('Stripe');
    const shopify = defaults('Shopify');

    revolut.title = 'OTRO TÍTULO';
    revolut.concept = 'Otro concepto';
    revolut.amount = '0,00';
    revolut.favorite = true;

    assert.equal(stripe.title, 'Pago recibido');
    assert.equal(stripe.concept, 'Servicio profesional');
    assert.equal(stripe.amount, '89,00');
    assert.equal(stripe.favorite, false);
    assert.equal(shopify.title, 'Nuevo pedido');
    assert.equal(shopify.amount, '49,90');
  });

  test('mutar Santander no muta Revolut, Stripe ni Shopify', () => {
    const santander = defaults('Santander');
    const revolut = defaults('Revolut');
    const stripe = defaults('Stripe');
    const shopify = defaults('Shopify');

    santander.title = 'OTRO TÍTULO';
    santander.concept = 'Otro concepto';
    santander.amount = '0,00';
    santander.favorite = true;

    assert.equal(revolut.title, 'Dinero recibido');
    assert.equal(revolut.concept, 'Transferencia recibida');
    assert.equal(revolut.amount, '89,00');
    assert.equal(revolut.favorite, false);
    assert.equal(stripe.title, 'Pago recibido');
    assert.equal(stripe.amount, '89,00');
    assert.equal(shopify.title, 'Nuevo pedido');
    assert.equal(shopify.amount, '49,90');
  });

  test('mutar una instancia no afecta a defaults futuros de la misma plataforma', () => {
    for (const platform of platforms) {
      const pristine = defaults(platform);
      const mutated = defaults(platform);

      mutated.order = 'OTRO-0000';
      mutated.amount = '0,00';
      mutated.currency = 'USD';
      mutated.favorite = true;
      mutated.sound = false;
      mutated.image = 'mutada.png';

      assert.deepEqual(defaults(platform), pristine);
    }
  });
});

describe('defaults: favorite', () => {
  test('Shopify: favorite === false', () => {
    assert.equal(defaults('Shopify').favorite, false);
  });

  test('Stripe: favorite === false', () => {
    assert.equal(defaults('Stripe').favorite, false);
  });

  test('Revolut: favorite === false', () => {
    assert.equal(defaults('Revolut').favorite, false);
  });

  test('Santander: favorite === false', () => {
    assert.equal(defaults('Santander').favorite, false);
  });
});

describe('defaults: order, importe y moneda', () => {
  test("Shopify: order por defecto es '#1042'", () => {
    assert.equal(defaults('Shopify').order, '#1042');
  });

  test("Shopify: importe '49,90' y currency 'EUR'", () => {
    const shopify = defaults('Shopify');
    assert.equal(shopify.amount, '49,90');
    assert.equal(shopify.currency, 'EUR');
  });

  test("Stripe: importe '89,00' y currency 'EUR'", () => {
    const stripe = defaults('Stripe');
    assert.equal(stripe.amount, '89,00');
    assert.equal(stripe.currency, 'EUR');
  });

  test("Revolut: importe '89,00' y currency 'EUR'", () => {
    const revolut = defaults('Revolut');
    assert.equal(revolut.amount, '89,00');
    assert.equal(revolut.currency, 'EUR');
  });

  test("Revolut: name y title son 'Dinero recibido' y concept 'Transferencia recibida'", () => {
    const revolut = defaults('Revolut');
    assert.equal(revolut.name, 'Dinero recibido');
    assert.equal(revolut.title, 'Dinero recibido');
    assert.equal(revolut.concept, 'Transferencia recibida');
  });

  test('Revolut: el resto de campos sigue los defaults de Stripe', () => {
    const revolut = defaults('Revolut');
    const stripe = defaults('Stripe');
    for (const field of ['subtitle', 'body', 'store', 'order', 'items', 'min', 'max',
      'amountMode', 'symbol', 'position', 'mark', 'digits', 'sound', 'image']) {
      assert.deepEqual(revolut[field], stripe[field], `campo ${field}`);
    }
    assert.notEqual(revolut.concept, stripe.concept);
  });

  test("Santander: importe '89,00' y currency 'EUR'", () => {
    const santander = defaults('Santander');
    assert.equal(santander.amount, '89,00');
    assert.equal(santander.currency, 'EUR');
  });

  test("Santander: name y title son 'Dinero recibido' y concept 'Transferencia recibida'", () => {
    const santander = defaults('Santander');
    assert.equal(santander.name, 'Dinero recibido');
    assert.equal(santander.title, 'Dinero recibido');
    assert.equal(santander.concept, 'Transferencia recibida');
  });

  test('Santander: los defaults son idénticos a los de Revolut', () => {
    assert.deepEqual(defaults('Santander'), defaults('Revolut'));
  });

  test('Santander: el resto de campos sigue los defaults de Stripe', () => {
    const santander = defaults('Santander');
    const stripe = defaults('Stripe');
    for (const field of ['subtitle', 'body', 'store', 'order', 'items', 'min', 'max',
      'amountMode', 'symbol', 'position', 'mark', 'digits', 'sound', 'image']) {
      assert.deepEqual(santander[field], stripe[field], `campo ${field}`);
    }
    assert.notEqual(santander.concept, stripe.concept);
  });

  test('platforms incluye las cuatro plataformas en orden', () => {
    assert.deepEqual(platforms, ['Shopify', 'Stripe', 'Revolut', 'Santander']);
  });
});

describe('defaults: sound e image', () => {
  test('Shopify: sound true e image null', () => {
    const shopify = defaults('Shopify');
    assert.equal(shopify.sound, true);
    assert.equal(shopify.image, null);
  });

  test('Stripe: sound true e image null', () => {
    const stripe = defaults('Stripe');
    assert.equal(stripe.sound, true);
    assert.equal(stripe.image, null);
  });

  test('Revolut: sound true e image null', () => {
    const revolut = defaults('Revolut');
    assert.equal(revolut.sound, true);
    assert.equal(revolut.image, null);
  });

  test('Santander: sound true e image null', () => {
    const santander = defaults('Santander');
    assert.equal(santander.sound, true);
    assert.equal(santander.image, null);
  });
});
