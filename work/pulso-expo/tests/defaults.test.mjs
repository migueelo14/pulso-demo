// Tests de defaults(platform): independencia entre objetos devueltos y
// valores por defecto de Shopify y Stripe.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { defaults } from '../pulso.js';

describe('defaults devuelve objetos independientes', () => {
  test('cada llamada devuelve un objeto distinto', () => {
    assert.notEqual(defaults('Shopify'), defaults('Shopify'));
    assert.notEqual(defaults('Stripe'), defaults('Stripe'));
    assert.notEqual(defaults('Shopify'), defaults('Stripe'));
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

  test('mutar una instancia no afecta a defaults futuros de la misma plataforma', () => {
    for (const platform of ['Shopify', 'Stripe']) {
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
});
