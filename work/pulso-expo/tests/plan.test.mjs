import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { planSession, sessionTiming, scheduledLimit } from '../pulso.js';

const cfg = (overrides = {}) => ({
  kind: 'Sesión',
  group: 'Actual',
  cadence: 'Fijo',
  minutes: '5',
  count: '3',
  delay: '5',
  gap: '60',
  minGap: '10',
  maxGap: '30',
  ...overrides,
});

const delays = (plan) => plan.map((p) => p.delay);

// PRNG determinista (mulberry32): misma semilla => misma secuencia en [0, 1).
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Stub que cicla por una lista fija de valores en [0, 1).
function sequenceRandom(values) {
  let index = 0;
  return () => values[index++ % values.length];
}

function assertPlanInvariants(plan, { initialDelay, duration, minimum, maximum }) {
  assert.ok(plan.length >= 1, 'plan vacío');
  assert.equal(plan[0].delay, initialDelay, 'el primer aviso debe caer en el delay inicial');
  assert.ok(
    plan.at(-1).delay <= initialDelay + duration,
    `último delay ${plan.at(-1).delay} > delay+duración (${initialDelay + duration})`,
  );
  for (let i = 0; i < plan.length; i++) {
    assert.ok(Number.isInteger(plan[i].delay), `delay no entero en el índice ${i}`);
    if (i === 0) continue;
    const gap = plan[i].delay - plan[i - 1].delay;
    assert.ok(gap > 0, `delays no estrictamente crecientes en el índice ${i}`);
    assert.ok(
      gap >= minimum && gap <= maximum,
      `hueco ${gap} fuera de rango [${minimum}, ${maximum}] en el índice ${i}`,
    );
  }
}

describe('sessionTiming · cadencia Fijo', () => {
  test('Fijo: duration = minutes*60 y minimum = maximum = gap', () => {
    assert.deepEqual(sessionTiming(cfg({ minutes: '5', gap: '60' })), {
      duration: 300,
      minimum: 60,
      maximum: 60,
      capacity: 6,
    });
    assert.deepEqual(sessionTiming(cfg({ minutes: '12', gap: '90' })), {
      duration: 720,
      minimum: 90,
      maximum: 90,
      capacity: 9,
    });
  });
});

describe('sessionTiming · cadencia Aleatorio', () => {
  test('Aleatorio min<max: minimum/maximum salen de minGap/maxGap', () => {
    assert.deepEqual(
      sessionTiming(cfg({ cadence: 'Aleatorio', minutes: '10', minGap: '15', maxGap: '90' })),
      { duration: 600, minimum: 15, maximum: 90, capacity: 41 },
    );
  });

  test('Aleatorio min=max: minimum = maximum', () => {
    assert.deepEqual(
      sessionTiming(cfg({ cadence: 'Aleatorio', minutes: '5', minGap: '30', maxGap: '30' })),
      { duration: 300, minimum: 30, maximum: 30, capacity: 11 },
    );
  });
});

describe('sessionTiming · capacity', () => {
  test('capacity = min(scheduledLimit=60, 1 + floor(duration/minimum))', () => {
    assert.equal(scheduledLimit, 60);
    assert.equal(sessionTiming(cfg({ minutes: '5', gap: '300' })).capacity, 2);
    assert.equal(sessionTiming(cfg({ minutes: '5', gap: '301' })).capacity, 1);
    assert.equal(sessionTiming(cfg({ minutes: '1', gap: '60' })).capacity, 2);
    assert.equal(sessionTiming(cfg({ minutes: '720', gap: '1' })).capacity, 60);
    assert.equal(
      sessionTiming(cfg({ cadence: 'Aleatorio', minutes: '720', minGap: '1', maxGap: '43200' })).capacity,
      60,
    );
  });

  test('Aleatorio: capacity se calcula con el intervalo mínimo, no con el máximo', () => {
    // 300s / 60s = 5 => capacity 6, aunque el máximo sea 120s.
    assert.equal(
      sessionTiming(cfg({ cadence: 'Aleatorio', minutes: '5', minGap: '60', maxGap: '120' })).capacity,
      6,
    );
  });
});

describe('planSession · cadencia Fijo', () => {
  test('Fijo: delays exactos separados por `gap` desde el delay inicial', () => {
    const plan = planSession(
      cfg({ delay: '10', gap: '60', count: '4', minutes: '10' }),
      'Shopify',
      () => 0.999999,
    );
    assert.deepEqual(plan, [
      { delay: 10, platform: 'Shopify' },
      { delay: 70, platform: 'Shopify' },
      { delay: 130, platform: 'Shopify' },
      { delay: 190, platform: 'Shopify' },
    ]);
  });

  test('Fijo: el plan no depende del random inyectado', () => {
    const config = cfg({ delay: '10', gap: '45', count: '4', minutes: '10' });
    assert.deepEqual(
      planSession(config, 'Stripe', () => 0),
      planSession(config, 'Stripe', () => 0.999999),
    );
  });
});

describe('planSession · cadencia Aleatorio', () => {
  test('Aleatorio con min=max: huecos fijos aunque varíe el random', () => {
    const config = cfg({
      cadence: 'Aleatorio', minutes: '5', delay: '5', count: '4', minGap: '30', maxGap: '30',
    });
    assert.deepEqual(delays(planSession(config, 'Shopify', () => 0)), [5, 35, 65, 95]);
    assert.deepEqual(delays(planSession(config, 'Shopify', () => 0.999999)), [5, 35, 65, 95]);
  });

  test('Aleatorio min<max con random=0: todos los huecos son el mínimo', () => {
    const config = cfg({
      cadence: 'Aleatorio', minutes: '10', delay: '10', count: '3', minGap: '10', maxGap: '100',
    });
    assert.deepEqual(delays(planSession(config, 'Shopify', () => 0)), [10, 20, 30]);
  });

  test('Aleatorio min<max con random≈1: huecos en el máximo permitido por el ajuste', () => {
    const config = cfg({
      cadence: 'Aleatorio', minutes: '10', delay: '10', count: '3', minGap: '10', maxGap: '100',
    });
    assert.deepEqual(delays(planSession(config, 'Shopify', () => 0.999999)), [10, 110, 210]);
  });

  test('Aleatorio min<max con random=0.5: hueco intermedio exacto', () => {
    // gap = 10 + floor(0.5 * (100 - 10 + 1)) = 10 + 45 = 55 en cada paso.
    const config = cfg({
      cadence: 'Aleatorio', minutes: '10', delay: '1', count: '3', minGap: '10', maxGap: '100',
    });
    assert.deepEqual(delays(planSession(config, 'Shopify', () => 0.5)), [1, 56, 111]);
  });
});

describe('planSession · capacity', () => {
  test('count igual a capacity se acepta y el último aviso puede caer en delay+duration', () => {
    // Fijo: 300s de duración, gap 60s => capacity 6, último offset = 300.
    const fijo = planSession(
      cfg({ minutes: '5', gap: '60', delay: '5', count: '6' }),
      'Shopify',
      () => 0,
    );
    assert.deepEqual(delays(fijo), [5, 65, 125, 185, 245, 305]);

    // Aleatorio ajustado: 60s, [20, 50], random≈1 => huecos 40 y 20 (reserva el mínimo final).
    const config = cfg({
      cadence: 'Aleatorio', minutes: '1', delay: '7', count: '3', minGap: '20', maxGap: '50',
    });
    assert.deepEqual(delays(planSession(config, 'Shopify', () => 0.999999)), [7, 47, 67]);
  });

  test('count > capacity lanza error indicando cuántos avisos caben como máximo', () => {
    assert.throws(
      () => planSession(cfg({ minutes: '5', gap: '60', delay: '5', count: '7' }), 'Shopify', () => 0),
      /Con esta duración e intervalo caben 6 avisos como máximo\./,
    );
    // En Aleatorio la capacity manda el mínimo (60s), no el máximo (120s).
    assert.throws(
      () => planSession(
        cfg({ cadence: 'Aleatorio', minutes: '5', minGap: '60', maxGap: '120', delay: '5', count: '7' }),
        'Shopify',
        () => 0,
      ),
      /Con esta duración e intervalo caben 6 avisos como máximo\./,
    );
  });
});

describe("planSession · 'Aviso único'", () => {
  test("devuelve exactamente 1 aviso con el delay inicial y la plataforma actual", () => {
    const boom = () => { throw new Error('random no debería usarse en un aviso único'); };
    assert.deepEqual(
      planSession(
        cfg({
          kind: 'Aviso único', delay: '42', count: '60', minutes: '720',
          group: 'Todas', cadence: 'Aleatorio', minGap: '10', maxGap: '20',
        }),
        'Stripe',
        boom,
      ),
      [{ delay: 42, platform: 'Stripe' }],
    );
    assert.deepEqual(
      planSession(cfg({ kind: 'Aviso único', delay: '3' }), 'Shopify', boom),
      [{ delay: 3, platform: 'Shopify' }],
    );
  });
});

describe("planSession · grupo 'Todas' (antes 'Ambas')", () => {
  test("'Todas' alterna Shopify/Stripe/Revolut/Santander empezando por Shopify, sea cual sea la plataforma actual", () => {
    const plan = planSession(
      cfg({ group: 'Todas', delay: '5', gap: '10', count: '5', minutes: '5' }),
      'Revolut',
      () => 0,
    );
    assert.deepEqual(
      plan.map((p) => p.platform),
      ['Shopify', 'Stripe', 'Revolut', 'Santander', 'Shopify'],
    );
    assert.deepEqual(delays(plan), [5, 15, 25, 35, 45]);
    // Con un solo aviso, 'Todas' también empieza por Shopify.
    assert.deepEqual(
      planSession(cfg({ group: 'Todas', delay: '5', count: '1' }), 'Stripe', () => 0),
      [{ delay: 5, platform: 'Shopify' }],
    );
    assert.deepEqual(
      planSession(cfg({ group: 'Todas', delay: '5', count: '1' }), 'Santander', () => 0),
      [{ delay: 5, platform: 'Shopify' }],
    );
  });

  test("'Todas' rota por las cuatro plataformas aunque la actual sea Santander", () => {
    const plan = planSession(
      cfg({ group: 'Todas', delay: '5', gap: '10', count: '8', minutes: '5' }),
      'Santander',
      () => 0,
    );
    assert.deepEqual(
      plan.map((p) => p.platform),
      ['Shopify', 'Stripe', 'Revolut', 'Santander', 'Shopify', 'Stripe', 'Revolut', 'Santander'],
    );
    assert.deepEqual(delays(plan), [5, 15, 25, 35, 45, 55, 65, 75]);
  });

  test("'Ambas' sigue funcionando como alias de 'Todas' con las cuatro plataformas", () => {
    const plan = planSession(
      cfg({ group: 'Ambas', delay: '5', gap: '10', count: '4', minutes: '5' }),
      'Stripe',
      () => 0,
    );
    assert.deepEqual(
      plan.map((p) => p.platform),
      ['Shopify', 'Stripe', 'Revolut', 'Santander'],
    );
  });

  test("'Actual' (cualquier otro grupo) repite la plataforma actual", () => {
    for (const current of ['Shopify', 'Stripe', 'Revolut', 'Santander']) {
      const plan = planSession(
        cfg({ group: 'Actual', delay: '5', gap: '10', count: '4', minutes: '5' }),
        current,
        () => 0,
      );
      assert.deepEqual(
        plan.map((p) => p.platform),
        Array(4).fill(current),
      );
    }
  });
});

describe('planSession · casos límite e invariantes', () => {
  test('count=1 devuelve solo el aviso inicial y no consume random', () => {
    const boom = () => { throw new Error('random no debería usarse con count=1'); };
    assert.deepEqual(
      planSession(cfg({ cadence: 'Aleatorio', delay: '9', count: '1' }), 'Stripe', boom),
      [{ delay: 9, platform: 'Stripe' }],
    );
  });

  test('invariantes con semilla: delays crecientes, último ≤ delay+duración, huecos en [min, max]', () => {
    const config = cfg({
      cadence: 'Aleatorio', minutes: '30', delay: '15', count: '6', minGap: '45', maxGap: '300',
    });
    for (const seed of [1, 42, 12345, 987654321]) {
      const plan = planSession(config, 'Shopify', seededRandom(seed));
      assert.equal(plan.length, 6);
      assertPlanInvariants(plan, { initialDelay: 15, duration: 1800, minimum: 45, maximum: 300 });
    }
  });

  test('invariantes con semilla en una sesión ajustada (poco margen hasta duration)', () => {
    const config = cfg({
      cadence: 'Aleatorio', minutes: '2', delay: '7', count: '4', minGap: '20', maxGap: '90',
    });
    for (const seed of [7, 99, 2024]) {
      const plan = planSession(config, 'Stripe', seededRandom(seed));
      assert.equal(plan.length, 4);
      assertPlanInvariants(plan, { initialDelay: 7, duration: 120, minimum: 20, maximum: 90 });
    }
  });

  test('misma semilla produce exactamente el mismo plan (reproducible)', () => {
    const config = cfg({
      cadence: 'Aleatorio', minutes: '30', delay: '15', count: '6', minGap: '45', maxGap: '300',
    });
    assert.deepEqual(
      planSession(config, 'Stripe', seededRandom(42)),
      planSession(config, 'Stripe', seededRandom(42)),
    );
  });

  test('stub cíclico: huecos exactos esperados y dentro de rango', () => {
    // Huecos: 30, 72, 115, 158, 200 (el último topa con maxGap=200).
    const config = cfg({
      cadence: 'Aleatorio', minutes: '20', delay: '100', count: '6', minGap: '30', maxGap: '200',
    });
    const plan = planSession(
      config,
      'Shopify',
      sequenceRandom([0, 0.25, 0.5, 0.75, 0.999999]),
    );
    assert.deepEqual(delays(plan), [100, 130, 202, 317, 475, 675]);
    assertPlanInvariants(plan, { initialDelay: 100, duration: 1200, minimum: 30, maximum: 200 });
  });

  test('invariantes con stubs extremos (0 y ≈1) en una sesión ajustada', () => {
    const config = cfg({
      cadence: 'Aleatorio', minutes: '1', delay: '7', count: '3', minGap: '20', maxGap: '50',
    });
    const expected = { initialDelay: 7, duration: 60, minimum: 20, maximum: 50 };

    const low = planSession(config, 'Shopify', () => 0);
    assert.deepEqual(delays(low), [7, 27, 47]);
    assertPlanInvariants(low, expected);

    const high = planSession(config, 'Shopify', () => 0.999999);
    assert.deepEqual(delays(high), [7, 47, 67]);
    assertPlanInvariants(high, expected);
  });
});

describe('validación', () => {
  test('duración 0 (y >720) lanza error en sessionTiming y en planSession', () => {
    assert.throws(
      () => sessionTiming(cfg({ minutes: '0' })),
      /Duración: escribe un número entre 1 y 720\./,
    );
    assert.throws(
      () => planSession(cfg({ minutes: '0' }), 'Shopify', () => 0),
      /Duración: escribe un número entre 1 y 720\./,
    );
    assert.throws(
      () => sessionTiming(cfg({ minutes: '721' })),
      /Duración: escribe un número entre 1 y 720\./,
    );
  });

  test('intervalo 0 en Fijo lanza error', () => {
    assert.throws(
      () => sessionTiming(cfg({ cadence: 'Fijo', gap: '0' })),
      /Intervalo: escribe un número entre 1 y 43200\./,
    );
    assert.throws(
      () => planSession(cfg({ cadence: 'Fijo', gap: '0' }), 'Shopify', () => 0),
      /Intervalo: escribe un número entre 1 y 43200\./,
    );
  });

  test('intervalo mínimo 0 en Aleatorio lanza error', () => {
    assert.throws(
      () => sessionTiming(cfg({ cadence: 'Aleatorio', minGap: '0', maxGap: '30' })),
      /Intervalo mínimo: escribe un número entre 1 y 43200\./,
    );
    assert.throws(
      () => planSession(cfg({ cadence: 'Aleatorio', minGap: '0', maxGap: '30' }), 'Shopify', () => 0),
      /Intervalo mínimo:/,
    );
  });

  test('intervalo máximo menor que el mínimo en Aleatorio lanza error', () => {
    assert.throws(
      () => sessionTiming(cfg({ cadence: 'Aleatorio', minGap: '30', maxGap: '29' })),
      /Intervalo máximo: escribe un número entre 30 y 43200\./,
    );
    assert.throws(
      () => sessionTiming(cfg({ cadence: 'Aleatorio', minGap: '10', maxGap: '0' })),
      /Intervalo máximo: escribe un número entre 10 y 43200\./,
    );
  });

  test('count > 60 lanza error de rango de `count` (antes que el de capacity)', () => {
    // Con minutes=720 y gap=1 la capacity también es 60, pero el error que
    // salta primero es el de rango del número de avisos.
    assert.throws(
      () => planSession(cfg({ minutes: '720', gap: '1', count: '61', delay: '5' }), 'Shopify', () => 0),
      /Número de avisos: escribe un número entre 1 y 60\./,
    );
    assert.throws(
      () => planSession(cfg({ count: '0' }), 'Shopify', () => 0),
      /Número de avisos: escribe un número entre 1 y 60\./,
    );
  });

  test("delay 0 lanza error tanto en 'Sesión' como en 'Aviso único'", () => {
    assert.throws(
      () => planSession(cfg({ delay: '0' }), 'Shopify', () => 0),
      /Retraso inicial: escribe un número entre 1 y 86400\./,
    );
    assert.throws(
      () => planSession(cfg({ kind: 'Aviso único', delay: '0' }), 'Shopify', () => 0),
      /Retraso inicial: escribe un número entre 1 y 86400\./,
    );
  });

  test('valores no enteros lanzan error de validación', () => {
    assert.throws(() => sessionTiming(cfg({ minutes: '2.5' })), /Duración:/);
    assert.throws(() => sessionTiming(cfg({ gap: 'abc' })), /Intervalo:/);
    assert.throws(() => planSession(cfg({ count: '1.5' }), 'Shopify', () => 0), /Número de avisos:/);
    assert.throws(() => planSession(cfg({ delay: '' }), 'Shopify', () => 0), /Retraso inicial:/);
  });
});
