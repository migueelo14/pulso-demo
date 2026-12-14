"""Genera los tonos WAV de cada plataforma para Expo y para la app nativa.

Fuentes (extraídas/verificadas el 2026-12-14; originales en %TEMP%\\pulso-sounds-research):
- Shopify: asset OFICIAL `res/raw/order_notification.m4a` del APK de Shopify
  (XAPK de APKPure, paquete com.shopify.mobile). Es el cha-ching real de nuevo pedido.
- Stripe: NO tiene sonido propio (su app usa el del teléfono y el APK no lleva audio).
  Se usa «Rebound», el tono por defecto de iOS desde iOS 17 (MyInstants), recortado a 1 s.
- Revolut: NO tiene sonido propio (su ayuda oficial remite a los ajustes del teléfono
  y el APK no lleva audio válido). Se usa «Argon», el default de AOSP/Android
  (frameworks/base data/sounds/notifications/ogg/Argon.ogg).
- Santander: asset OFICIAL `res/raw/bell.wav` del APK de Banco Santander España
  (es.bancosantander.apps, XAPK de APKPure); único audio del paquete, campanita bancaria.

Nota de licencia: Shopify, Santander, Apple y Revolut son titulares de sus assets;
su uso aquí es para la preview/demo local. No publicar comercialmente sin permiso.

Uso: python work/expo-tools/make-platform-sounds.py
Requiere ffmpeg en el PATH y los originales en %TEMP%\\pulso-sounds-research
(shopify.m4a, stripe.mp3, revolut.ogg, santander.wav).
Salida: WAV PCM 16 bits mono 44100 Hz en work/pulso-expo/assets/sounds/ y
work/LarpLocal/LarpLocal/Sounds/, recortados con fundido de salida y normalizados a -1 dB.
"""
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
TMP = Path.home() / 'AppData/Local/Temp/pulso-sounds-research'
TMP.mkdir(parents=True, exist_ok=True)
SR = 44100

# (destino, origen, inicio_s, fin_s o None)
JOBS = [
    ('shopify.wav', TMP / 'shopify.m4a', 0.0, None),
    ('stripe.wav', TMP / 'stripe.mp3', 0.0, None),
    ('revolut.wav', TMP / 'revolut.ogg', 0.0, None),
    ('santander.wav', TMP / 'santander.wav', 0.0, None),
]


def load(path):
    raw = subprocess.check_output(
        ['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'])
    return np.frombuffer(raw, dtype=np.float32).copy()


def clean(samples):
    peak = float(np.max(np.abs(samples))) if len(samples) else 0.0
    if peak <= 0:
        raise ValueError('Audio vacío')
    active = np.where(np.abs(samples) > peak * 0.03)[0]
    samples = samples[max(0, active[0] - int(0.02 * SR)):active[-1] + int(0.05 * SR)]
    samples = samples / float(np.max(np.abs(samples))) * 0.8913  # -1 dB
    fade = int(0.08 * SR)
    if len(samples) > fade:
        samples[-fade:] *= np.linspace(1.0, 0.0, fade)
    return samples


def save(samples, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = np.clip(samples * 32767, -32768, 32767).astype('<i2')
    with wave.open(str(path), 'wb') as track:
        track.setparams((1, 2, SR, 0, 'NONE', 'not compressed'))
        track.writeframes(pcm.tobytes())
    print('OK', path, f'({len(samples) / SR:.2f} s)')


def main():
    for _, source, _, _ in JOBS:
        if not source.exists():
            sys.exit(f'Falta {source}: extrae el asset oficial (ver docstring) y vuelve a ejecutar.')
    targets = [
        ROOT / 'work/pulso-expo/assets/sounds',
        ROOT / 'work/LarpLocal/LarpLocal/Sounds',
    ]
    for name, source, start, end in JOBS:
        audio = load(source)
        segment = audio[int(start * SR):int(end * SR) if end else len(audio)]
        cleaned = clean(segment)
        for folder in targets:
            save(cleaned, folder / name)


if __name__ == '__main__':
    main()
