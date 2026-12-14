// Tests de formattedAmount (y, indirectamente, de la conversión interna
// `units`, que no está exportada: se ejercita con importe fijo y decimales).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { defaults, formattedAmount } from '../pulso.js';

const NBSP = '\u00A0';

// defaults('Shopify'): importe fijo 49,90, EUR, símbolo de moneda,
// posición «Después», separador ',' y 2 decimales.
const base = () => defaults('Shopify');

function format(overrides = {}, sample = true, random = Math.random) {
  return formattedAmount({ ...base(), ...overrides }, sample, random);
}

function fixed(amount, overrides = {}) {
  return format({ amount, amountMode: 'Fijo', ...overrides });
}

function range(min, max, overrides = {}) {
  return { amountMode: 'Aleatorio', min, max, ...overrides };
}

describe('redondeo half-up con acarreo (units vía importe fijo)', () => {
  test('1,005 con 2 decimales sube a 1,01', () => {
    assert.equal(fixed('1,005'), `1,01${NBSP}€`);
  });

  test('por debajo de la mitad no sube: 1,004 y 1,0049 se quedan en 1,00', () => {
    assert.equal(fixed('1,004'), `1,00${NBSP}€`);
    assert.equal(fixed('1,0049'), `1,00${NBSP}€`);
  });

  test('justo por encima de la mitad también sube: 1,0051 → 1,01', () => {
    assert.equal(fixed('1,0051'), `1,01${NBSP}€`);
  });

  test('acarreo al entero: 9,995 → 10,00', () => {
    assert.equal(fixed('9,995'), `10,00${NBSP}€`);
  });

  test('acarreo doble: 99,999 → 100,00 y 0,999 → 1,00', () => {
    assert.equal(fixed('99,999'), `100,00${NBSP}€`);
    assert.equal(fixed('0,999'), `1,00${NBSP}€`);
  });

  test('sin acarreo si el primer dígito descartado es menor que 5: 0,994 → 0,99', () => {
    assert.equal(fixed('0,994'), `0,99${NBSP}€`);
  });

  test('acepta punto como separador de entrada: 1.005 → 1,01', () => {
    assert.equal(fixed('1.005'), `1,01${NBSP}€`);
  });

  test('acepta espacios alrededor del importe: " 12,5 " → 12,50', () => {
    assert.equal(fixed(' 12,5 '), `12,50${NBSP}€`);
  });

  test('half-up con 3 decimales: 0,0005 → 0,001', () => {
    assert.equal(fixed('0,0005', { digits: '3', mark: '.' }), `0.001${NBSP}€`);
  });
});

describe('rango e importe mínimo = máximo', () => {
  test('min = max en modo muestra siempre da ese importe', () => {
    assert.equal(format(range('15', '15')), `15,00${NBSP}€`);
  });

  test('min = max en modo aleatorio da ese importe con cualquier random', () => {
    for (const random of [() => 0, () => 0.5, () => 0.9999]) {
      assert.equal(format(range('15', '15'), false, random), `15,00${NBSP}€`);
    }
  });

  test('min = max tras el redondeo: 1,005 y 1,014 redondean ambos a 1,01', () => {
    assert.equal(format(range('1,005', '1,014'), false, () => 0), `1,01${NBSP}€`);
    assert.equal(format(range('1,005', '1,014'), false, () => 0.9999), `1,01${NBSP}€`);
  });

  test('en modo muestra el rango da el punto medio', () => {
    assert.equal(format(range('10', '20')), `15,00${NBSP}€`);
  });

  test('en modo muestra el punto medio impar se redondea hacia abajo', () => {
    // (10 + 11) / 2 = 10,5 → 10 con 0 decimales.
    assert.equal(format(range('10', '11', { digits: '0' })), `10${NBSP}€`);
  });

  test('en modo aleatorio: random 0 → mínimo, casi 1 → máximo, 0,5 → mitad', () => {
    assert.equal(format(range('10', '20'), false, () => 0), `10,00${NBSP}€`);
    assert.equal(format(range('10', '20'), false, () => 0.9999), `20,00${NBSP}€`);
    assert.equal(format(range('10', '20'), false, () => 0.5), `15,00${NBSP}€`);
  });

  test('los extremos del rango usan el redondeo de cada cota', () => {
    // 1,004 → 1,00 y 1,005 → 1,01 con 2 decimales.
    assert.equal(format(range('1,004', '1,005'), false, () => 0), `1,00${NBSP}€`);
    assert.equal(format(range('1,004', '1,005'), false, () => 0.9999), `1,01${NBSP}€`);
  });
});

describe('símbolo por moneda y símbolo personalizado', () => {
  const expected = {
    EUR: '€',
    USD: '$',
    GBP: '£',
    CAD: 'CA$',
    AUD: 'A$',
    CHF: 'CHF',
  };

  for (const [currency, symbol] of Object.entries(expected)) {
    test(`${currency} usa su símbolo «${symbol}»`, () => {
      assert.equal(fixed('49,90', { currency }), `49,90${NBSP}${symbol}`);
    });
  }

  test('el símbolo personalizado manda sobre el de la moneda', () => {
    assert.equal(fixed('49,90', { currency: 'EUR', symbol: 'R$' }), `49,90${NBSP}R$`);
  });

  test('el símbolo personalizado se recorta (trim)', () => {
    assert.equal(fixed('49,90', { currency: 'EUR', symbol: '  kr  ' }), `49,90${NBSP}kr`);
  });

  test('un símbolo personalizado de solo espacios cae al de la moneda', () => {
    assert.equal(fixed('49,90', { currency: 'USD', symbol: '   ' }), `49,90${NBSP}$`);
  });

  test('con «Otra» hace falta el símbolo personalizado, y si se da se usa', () => {
    assert.equal(fixed('49,90', { currency: 'Otra', symbol: '¥' }), `49,90${NBSP}¥`);
  });
});

describe('posición del símbolo (Antes / Después)', () => {
  test('Antes: símbolo, espacio inseparable y número', () => {
    assert.equal(fixed('49,90', { position: 'Antes' }), `€${NBSP}49,90`);
  });

  test('Después: número, espacio inseparable y símbolo', () => {
    assert.equal(fixed('49,90', { position: 'Después' }), `49,90${NBSP}€`);
  });

  test('cualquier valor distinto de «Antes» se muestra después', () => {
    assert.equal(fixed('49,90', { position: 'Otro' }), `49,90${NBSP}€`);
  });
});

describe('separador decimal', () => {
  test('con mark «,» el número usa coma', () => {
    assert.equal(fixed('49,90', { mark: ',' }), `49,90${NBSP}€`);
  });

  test('con mark «.» el número usa punto', () => {
    assert.equal(fixed('49,90', { mark: '.' }), `49.90${NBSP}€`);
  });
});

describe('número de decimales: 0 y 4', () => {
  test('0 decimales: sin parte decimal y con half-up (49,9 → 50, 49,4 → 49)', () => {
    assert.equal(fixed('49,90', { digits: '0' }), `50${NBSP}€`);
    assert.equal(fixed('49,4', { digits: '0' }), `49${NBSP}€`);
  });

  test('0 decimales: acarreo al entero (9,5 → 10)', () => {
    assert.equal(fixed('9,5', { digits: '0' }), `10${NBSP}€`);
  });

  test('4 decimales: rellena con ceros (1,2 → 1.2000)', () => {
    assert.equal(fixed('1,2', { digits: '4', mark: '.' }), `1.2000${NBSP}€`);
  });

  test('4 decimales: conserva los cuatro (1,2345 y 0,0005)', () => {
    assert.equal(fixed('1,2345', { digits: '4', mark: '.' }), `1.2345${NBSP}€`);
    assert.equal(fixed('0,0005', { digits: '4', mark: '.' }), `0.0005${NBSP}€`);
  });

  test('4 decimales con separador «,»: 1,2 → 1,2000', () => {
    assert.equal(fixed('1,2', { digits: '4', mark: ',' }), `1,2000${NBSP}€`);
  });

  test('valores de «digits» fuera de 0–4 o no enteros lanzan error', () => {
    for (const digits of ['5', '-1', '2.5', 'x', '']) {
      assert.throws(() => fixed('1', { digits }), /Decimales: escribe un número entre 0 y 4\./);
    }
  });
});

describe('errores', () => {
  const invalidAmounts = [
    '',
    '   ',
    'abc',
    '-1',
    '1,23456', // más de cuatro decimales
    '1234567890', // más de nueve dígitos enteros
    '1.2.3',
    '1,2,3',
    ',5',
    '1,',
    '1 000',
    '1e3',
    '€12',
  ];

  for (const amount of invalidAmounts) {
    test(`importe inválido: ${JSON.stringify(amount)}`, () => {
      assert.throws(
        () => fixed(amount),
        /Escribe un importe válido\. Usa hasta cuatro decimales\./,
      );
    });
  }

  test('importe mínimo inválido en modo aleatorio lanza el mismo error', () => {
    assert.throws(
      () => format(range('abc', '20')),
      /Escribe un importe válido\. Usa hasta cuatro decimales\./,
    );
  });

  test('importe máximo inválido en modo aleatorio lanza el mismo error', () => {
    assert.throws(
      () => format(range('10', 'xyz')),
      /Escribe un importe válido\. Usa hasta cuatro decimales\./,
    );
  });

  test('mínimo mayor que máximo lanza error', () => {
    assert.throws(
      () => format(range('20', '10')),
      /El importe mínimo debe ser menor o igual al máximo\./,
    );
  });

  test('mínimo mayor que máximo tras el redondeo también lanza error', () => {
    // 1,005 → 1,01 y 1,004 → 1,00 con 2 decimales.
    assert.throws(
      () => format(range('1,005', '1,004')),
      /El importe mínimo debe ser menor o igual al máximo\./,
    );
  });

  test('«Otra» sin símbolo personalizado lanza error', () => {
    assert.throws(
      () => fixed('49,90', { currency: 'Otra', symbol: '' }),
      /Escribe el símbolo de tu moneda\./,
    );
  });

  test('«Otra» con el símbolo en blanco (solo espacios) lanza error', () => {
    assert.throws(
      () => fixed('49,90', { currency: 'Otra', symbol: '   ', position: 'Antes' }),
      /Escribe el símbolo de tu moneda\./,
    );
  });
});

describe('plantillas por defecto', () => {
  test('Shopify: 49,90 €', () => {
    assert.equal(formattedAmount(defaults('Shopify')), `49,90${NBSP}€`);
  });

  test('Stripe: 89,00 €', () => {
    assert.equal(formattedAmount(defaults('Stripe')), `89,00${NBSP}€`);
  });

  test('Revolut: 89,00 €', () => {
    assert.equal(formattedAmount(defaults('Revolut')), `89,00${NBSP}€`);
  });

  test('Santander: 89,00 €', () => {
    assert.equal(formattedAmount(defaults('Santander')), `89,00${NBSP}€`);
  });
});
