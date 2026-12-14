"""Genera el mosaico de Santander (llama blanca sobre rojo) desde el SVG oficial.

El SVG de Wikimedia/Banco Santander traza la llama en relleno plano. Al renderizarlo
con librsvg sale sobre fondo blanco opaco, así que primero se renderiza en negro y
después se invierten los colores: la llama pasa a blanco y el fondo a rojo corporativo.
Uso: python work/expo-tools/santander-png.py
"""
from pathlib import Path
import subprocess

from PIL import Image, ImageChops

here = Path(__file__).resolve().parent
root = here.parent.parent
svg = here / 'santander-flame.svg'
black_svg = here / 'santander-black.svg'
black = here / 'santander-black.png'

black_svg.write_text(svg.read_text(encoding='utf-8').replace('#ffffff', '#000000'), encoding='utf-8')
script = (
    "require('sharp')({!r})"
    ".resize(320, 320, {{ fit: 'contain', background: '#ffffff' }})"
    ".png().toBuffer()"
    ".then(function (b) {{ require('fs').writeFileSync({!r}, b); }});"
).format(str(black_svg), str(black))
subprocess.run(['node', '-e', script], check=True, cwd=str(here))

rendered = Image.open(black).convert('RGBA')
gray = rendered.convert('L')
# La llama es negra y opaca; los huecos entre llamas son transparentes y el fondo
# del SVG es blanco opaco. La máscara debe marcar solo la llama.
mask = ImageChops.multiply(
    rendered.getchannel('A'),
    Image.eval(gray, lambda value: 255 - value),
)
red = Image.new('RGB', gray.size, (236, 0, 0))
white = Image.new('RGB', gray.size, (255, 255, 255))
logo = Image.composite(white, red, mask)

final = Image.new('RGB', (512, 512), (236, 0, 0))
final.paste(logo, ((512 - logo.width) // 2, (512 - logo.height) // 2))
for target in (
    root / 'work/pulso-expo/assets/SantanderLogo.png',
    root / 'work/LarpLocal/LarpLocal/Resources/SantanderLogo.png',
):
    final.save(target)
    print('OK', target)
black.unlink(missing_ok=True)
black_svg.unlink(missing_ok=True)
