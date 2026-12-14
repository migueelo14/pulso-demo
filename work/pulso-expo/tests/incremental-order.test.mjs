// «Pedido incremental»: helper puro, persistencia del flag y numeración de una
// tanda (prueba y sesión) con el pedido final guardado.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBatch, cleanTemplate, defaults, initial, nextOrder, notification,
  planSession, prepareBatch, sanitizeSaved, withAdvancedOrder,
} from '../pulso.js';

const randomStub = () => 0;

function shopifyBasics(overrides = {}) {
  const basics = initial().basics;
  return { ...basics, Shopify: { ...basics.Shopify, ...overrides } };
}

function queuedFrom(entries, start = 1_000_000) {
  return entries.map((item, index) => ({
    id: `pulso-${index}`,
    title: item.text.title,
    platform: item.platform,
    amount: item.text.amount,
    date: start + item.delay * 1000,
    result: 'Programado',
  }));
}

const sessionConfig = {
  kind: 'Sesión', group: 'Todas', cadence: 'Fijo', minutes: '5', count: '5',
  delay: '5', gap: '10', minGap: '10', maxGap: '10',
};

describe('nextOrder', () => {
  test('suma 1 conservando prefijo y relleno', () => {
    assert.equal(nextOrder('#1042'), '#1043');
    assert.equal(nextOrder('1042'), '1043');
    assert.equal(nextOrder('PED-0042'), 'PED-0043');
    assert.equal(nextOrder('#0009'), '#0010');
    assert.equal(nextOrder('PED-0099'), 'PED-0100');
    assert.equal(nextOrder('A1B02'), 'A1B03');
    assert.equal(nextOrder('  #0007'), '  #0008');
  });

  test('maneja números muy largos sin perder precisión', () => {
    assert.equal(nextOrder('#9999999999999999999'), '#10000000000000000000');
    assert.equal(nextOrder('0000000000000000000099'), '0000000000000000000100');
  });

  test('sin dígitos al final devuelve el texto sin cambios', () => {
    for (const value of ['', 'PEDIDO', 'abc123x', '#', 'PED-', '1042 ', '   ']) {
      assert.equal(nextOrder(value), value);
    }
    assert.equal(nextOrder(null), '');
    assert.equal(nextOrder(undefined), '');
  });
});

describe('incrementalOrder: defaults y limpieza de datos guardados', () => {
  test('el flag por defecto es false en las cuatro plataformas', () => {
    for (const platform of ['Shopify', 'Stripe', 'Revolut', 'Santander']) {
      assert.equal(defaults(platform).incrementalOrder, false);
      assert.equal(cleanTemplate({}, platform).incrementalOrder, false);
    }
  });

  test('datos guardados antiguos sin el campo quedan en false', () => {
    const { incrementalOrder, ...oldShopify } = defaults('Shopify');
    const saved = JSON.parse(JSON.stringify({
      ...initial(),
      basics: { ...initial().basics, Shopify: oldShopify },
      templates: [{ ...oldShopify, platform: 'Shopify', id: 'antigua' }],
    }));
    const clean = sanitizeSaved(saved);

    assert.equal(clean.basics.Shopify.incrementalOrder, false);
    assert.equal(clean.templates[0].incrementalOrder, false);
    assert.equal(clean.basics.Shopify.order, '#1042');
  });

  test('un true guardado sobrevive a la limpieza; un valor no booleano no', () => {
    const base = initial();
    const saved = {
      ...base,
      basics: { ...base.basics, Shopify: { ...base.basics.Shopify, incrementalOrder: true } },
      templates: [
        { ...base.basics.Shopify, platform: 'Shopify', id: 'con-flag', incrementalOrder: true },
        { ...base.basics.Shopify, platform: 'Shopify', id: 'flag-raro', incrementalOrder: 'true' },
      ],
    };
    const clean = sanitizeSaved(JSON.parse(JSON.stringify(saved)));

    assert.equal(clean.basics.Shopify.incrementalOrder, true);
    assert.equal(clean.templates.find(item => item.id === 'con-flag').incrementalOrder, true);
    assert.equal(clean.templates.find(item => item.id === 'flag-raro').incrementalOrder, false);
  });

  test('solo Shopify guarda el pedido avanzado; las demás plataformas no se tocan', () => {
    const basics = shopifyBasics({ incrementalOrder: true });
    const advanced = withAdvancedOrder(basics, '#2000');

    assert.equal(advanced.Shopify.order, '#2000');
    assert.equal(basics.Shopify.order, '#1042');
    assert.equal(advanced.Stripe, basics.Stripe);
    assert.equal(advanced.Revolut, basics.Revolut);
    assert.equal(advanced.Santander, basics.Santander);

    const withoutFlag = { ...basics, Shopify: { ...basics.Shopify, incrementalOrder: false } };
    assert.equal(withAdvancedOrder(withoutFlag, '#2000'), withoutFlag);
  });
});

describe('vista previa y preparación de la tanda', () => {
  test('la vista previa muestra siempre el pedido actual', () => {
    const basics = shopifyBasics({ incrementalOrder: true });
    const batch = prepareBatch([{ delay: 5, platform: 'Shopify' }], basics, randomStub);

    assert.equal(batch.entries[0].text.title, 'Nuevo pedido #1042');
    assert.equal(notification('Shopify', basics.Shopify, true, randomStub).title, 'Nuevo pedido #1042');
    assert.equal(basics.Shopify.order, '#1042');
    assert.equal(batch.finalOrder, '#1043');
  });

  test('sin el flag no hay incremento', () => {
    const basics = shopifyBasics();
    const batch = prepareBatch([
      { delay: 5, platform: 'Shopify' }, { delay: 15, platform: 'Shopify' },
    ], basics, randomStub);

    assert.deepEqual(batch.entries.map(item => item.text.title),
      ['Nuevo pedido #1042', 'Nuevo pedido #1042']);
    assert.equal(batch.finalOrder, '#1042');
  });
});

describe('pedido incremental al enviar prueba', () => {
  const state = () => ({ ...initial(), basics: shopifyBasics({ incrementalOrder: true }) });

  test('el aviso usa el pedido actual, el historial lo refleja y se guarda el siguiente', () => {
    const before = state();
    const { entries, finalOrder } = prepareBatch([{ delay: 5, platform: 'Shopify' }], before.basics, randomStub);
    const after = applyBatch(before, {
      queued: queuedFrom(entries), finalOrder, test: true, native: false,
    });

    assert.equal(entries[0].text.title, 'Nuevo pedido #1042');
    assert.ok(entries[0].text.body.includes('Tienda Aurora · #1042 · 2 artículos'));
    assert.equal(after.history[0].title, 'Nuevo pedido #1042');
    assert.equal(after.basics.Shopify.order, '#1043');
    assert.equal(after.session, before.session);
    assert.equal(before.basics.Shopify.order, '#1042');
  });

  test('si la prueba falla no se avanza el pedido guardado', () => {
    const before = state();
    const { entries } = prepareBatch([{ delay: 5, platform: 'Shopify' }], before.basics, randomStub);
    const after = applyBatch(before, {
      queued: queuedFrom(entries), finalOrder: '#1043', test: true, native: false, rejected: true,
    });

    assert.equal(after.basics, before.basics);
    assert.equal(after.basics.Shopify.order, '#1042');
    assert.equal(after.history[0].title, 'Nuevo pedido #1042');
  });
});

describe('pedido incremental en una sesión', () => {
  function runSession() {
    const before = { ...initial(), basics: shopifyBasics({ incrementalOrder: true }) };
    const sequence = planSession(sessionConfig, 'Revolut', randomStub);
    const { entries, finalOrder } = prepareBatch(sequence, before.basics, randomStub);
    const after = applyBatch(before, {
      queued: queuedFrom(entries), finalOrder, test: false, native: true,
    });
    return { before, sequence, entries, finalOrder, after };
  }

  test('los avisos de Shopify se numeran en orden cronológico', () => {
    const { sequence, entries } = runSession();

    assert.deepEqual(sequence.map(item => item.platform),
      ['Shopify', 'Stripe', 'Revolut', 'Santander', 'Shopify']);
    assert.deepEqual(entries.map(item => item.text.title), [
      'Nuevo pedido #1042', 'Pago recibido', 'Dinero recibido',
      'Dinero recibido', 'Nuevo pedido #1043',
    ]);
    assert.ok(entries[4].text.body.includes('Tienda Aurora · #1043 · 2 artículos'));
    assert.ok(!entries[1].text.body.includes('#1042'));
    assert.ok(!entries[2].text.body.includes('#1042'));
    assert.ok(!entries[3].text.body.includes('#1042'));
  });

  test('el historial y la sesión usan los textos incrementados', () => {
    const { entries, after } = runSession();
    const queued = queuedFrom(entries);

    assert.deepEqual([...after.history].reverse().map(item => item.title),
      entries.map(item => item.text.title));
    assert.equal(after.session.end, queued.at(-1).date);
    assert.deepEqual(after.session.ids, queued.map(item => item.id));
    assert.equal(after.session.native, true);
  });

  test('se guarda el último pedido más uno y solo cambia Shopify', () => {
    const { before, finalOrder, after } = runSession();

    assert.equal(finalOrder, '#1044');
    assert.equal(after.basics.Shopify.order, '#1044');
    assert.equal(before.basics.Shopify.order, '#1042');
    for (const platform of ['Stripe', 'Revolut', 'Santander']) {
      assert.equal(after.basics[platform], before.basics[platform]);
    }
  });

  test('una programación parcial no avanza el pedido guardado', () => {
    const before = { ...initial(), basics: shopifyBasics({ incrementalOrder: true }) };
    const sequence = planSession(sessionConfig, 'Revolut', randomStub);
    const { entries, finalOrder } = prepareBatch(sequence, before.basics, randomStub);
    const after = applyBatch(before, {
      queued: queuedFrom(entries).slice(0, 1), finalOrder, test: false, native: true, rejected: true,
    });

    assert.equal(after.basics, before.basics);
    assert.equal(after.basics.Shopify.order, '#1042');
    assert.equal(after.session.end, queuedFrom(entries)[0].date);
  });
});
