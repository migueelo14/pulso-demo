from pathlib import Path
from math import exp, pi, sin
from struct import pack
from PIL import Image, ImageDraw
import json
import wave

root = Path(__file__).parent / "LarpLocal" / "LarpLocal"
assets = root / "Assets.xcassets"
resources = root / "Resources"
sounds = root / "Sounds"
for folder in (assets, resources, sounds):
    folder.mkdir(parents=True, exist_ok=True)


def catalog(folder, payload):
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "Contents.json").write_text(json.dumps({
        **payload, "info": {"author": "xcode", "version": 1}
    }, indent=2) + "\n", encoding="utf-8")


def base(top, bottom):
    bitmap = Image.new("RGB", (1024, 1024))
    lines = ImageDraw.Draw(bitmap)
    for y in range(1024):
        blend = y / 1023
        shade = tuple(round(a + (b - a) * blend) for a, b in zip(top, bottom))
        lines.line((0, y, 1024, y), fill=shade)
    return bitmap


def stroke(draw, points, color, width):
    draw.line(points, fill=color, width=width, joint="curve")
    for x, y in (points[0], points[-1]):
        half = width / 2
        draw.ellipse((x - half, y - half, x + half, y + half), fill=color)


def signal_art():
    icon = base((55, 42, 91), (22, 18, 38))
    drawing = ImageDraw.Draw(icon)
    drawing.ellipse((205, 205, 819, 819), outline="#635783", width=4)
    drawing.ellipse((251, 251, 773, 773), fill="#302549", outline="#8C79B4", width=4)
    stroke(drawing, [(312, 523), (410, 523), (467, 417), (538, 608), (602, 488), (712, 488)],
           "#E7DFFF", 29)
    drawing.ellipse((693, 469, 731, 507), fill="#AFF1D7")
    return icon


def product_art(order):
    pastel = "#C4F1DF" if order else "#D9CBFF"
    backdrop = base((20, 54, 51), (13, 30, 34)) if order else base((67, 45, 99), (34, 24, 58))
    drawing = ImageDraw.Draw(backdrop)
    for inset in (112, 142, 172):
        drawing.arc((inset, inset, 1024 - inset, 1024 - inset), 212, 337,
                    fill="#689A8C" if order else "#937DB3", width=3)
    drawing.rounded_rectangle((245, 245, 779, 779), radius=109, fill="#233A3C" if order else "#412F5F")
    if order:
        outer = [(327, 432), (512, 335), (697, 432), (697, 611), (512, 709),
                 (327, 611), (327, 432), (512, 527), (697, 432)]
        stroke(drawing, outer, pastel, 21)
        stroke(drawing, [(512, 527), (512, 709)], pastel, 21)
        stroke(drawing, [(409, 385), (595, 481)], "#7BBCA7", 15)
    else:
        drawing.rounded_rectangle((318, 376, 706, 645), radius=38, outline=pastel, width=21)
        stroke(drawing, [(328, 463), (696, 463)], pastel, 20)
        stroke(drawing, [(378, 572), (468, 572)], "#AA94E1", 17)
        stroke(drawing, [(596, 555), (620, 579), (654, 541)], "#ADF0D4", 17)
    return backdrop


catalog(assets, {})
icon_folder = assets / "AppIcon.appiconset"
mark_folder = assets / "PulsoMark.imageset"
catalog(icon_folder, {"images": [{"filename": "PulsoIcon.png", "idiom": "universal",
                                   "platform": "ios", "size": "1024x1024"}]})
catalog(mark_folder, {"images": [{"filename": "PulsoMark.png", "idiom": "universal", "scale": "1x"}]})
catalog(assets / "LaunchSurface.colorset", {
    "colors": [{"idiom": "universal", "color": {"color-space": "srgb", "components": {
        "red": "0.100", "green": "0.090", "blue": "0.150", "alpha": "1.000"
    }}}]
})
icon = signal_art()
icon.save(icon_folder / "PulsoIcon.png", optimize=True)
icon.resize((96, 96), Image.Resampling.LANCZOS).save(mark_folder / "PulsoMark.png", optimize=True)
for order, name in [(True, "Pedido"), (False, "Pago")]:
    product_art(order).resize((512, 512), Image.Resampling.LANCZOS).save(resources / (name + ".png"), optimize=True)


def tone(file, notes):
    rate = 44_100
    with wave.open(str(file), "wb") as track:
        track.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        audio = bytearray()
        for sample in range(int(rate * 0.67)):
            t = sample / rate
            amplitude = 0.0
            for start, frequency, volume in notes:
                dt = t - start
                if 0 <= dt <= 0.43:
                    envelope = min(1.0, dt / 0.012, (0.43 - dt) / 0.05) * exp(-dt * 9)
                    amplitude += volume * envelope * (
                        sin(2 * pi * frequency * dt) + 0.11 * sin(4 * pi * frequency * dt)
                    )
            audio.extend(pack("<h", round(amplitude * 32767)))
        track.writeframes(audio)


tone(sounds / "pedido.wav", [(0, 523.25, 0.25), (0.115, 783.99, 0.21)])
tone(sounds / "pago.wav", [(0, 659.25, 0.22), (0.08, 880.0, 0.16), (0.18, 1046.5, 0.17)])
