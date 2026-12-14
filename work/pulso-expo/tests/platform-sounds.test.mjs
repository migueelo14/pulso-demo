// Tests de platformSounds: cada plataforma tiene su fichero de sonido
// y el fichero existe en disco en assets/sounds/.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaults, platformSounds, platforms } from '../pulso.js';

const soundsDir = fileURLToPath(new URL('../assets/sounds', import.meta.url));

describe('platformSounds', () => {
  test('cubre las cuatro plataformas con su fichero exacto', () => {
    assert.deepEqual(platformSounds, {
      Shopify: 'shopify.wav',
      Stripe: 'stripe.wav',
      Revolut: 'revolut.wav',
      Santander: 'santander.wav',
    });
  });

  test('incluye una entrada para cada plataforma de `platforms` y ninguna extra', () => {
    assert.deepEqual(Object.keys(platformSounds).sort(), [...platforms].sort());
    for (const platform of platforms) {
      assert.equal(typeof platformSounds[platform], 'string', platform);
      assert.ok(platformSounds[platform].endsWith('.wav'), platform);
    }
  });

  test('los cuatro ficheros existen en disco y no están vacíos', () => {
    for (const platform of platforms) {
      const file = path.join(soundsDir, platformSounds[platform]);
      assert.ok(existsSync(file), `falta ${platformSounds[platform]} en assets/sounds/`);
      assert.ok(statSync(file).size > 0, `${platformSounds[platform]} está vacío`);
    }
  });

  test('cada plataforma usa un fichero distinto', () => {
    const files = platforms.map(platform => platformSounds[platform]);
    assert.equal(new Set(files).size, files.length);
  });

  test('el campo sound de los defaults sigue siendo el interruptor on/off (true en las cuatro)', () => {
    for (const platform of platforms) {
      assert.equal(defaults(platform).sound, true, platform);
    }
  });
});
