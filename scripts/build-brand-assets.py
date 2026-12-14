"""Rasterize the code-native pixel-S geometry for browser/app icons.

The geometry is traced from the user's supplied logo, in public/brand/pixel-s.svg.
This does not process the supplied poster or customer business logos.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
BLOCKS = [(30, 0, 30, 15), (15, 15, 15, 15), (60, 15, 15, 15),
          (22.5, 30, 30, 15), (0, 45, 15, 15), (45, 45, 15, 15), (15, 60, 30, 15)]


def mark(size, color, background=(0, 0, 0, 0), padding=0):
    scale = 4
    image = Image.new('RGBA', (size * scale, size * scale), background)
    draw = ImageDraw.Draw(image)
    unit = (size - padding * 2) * scale / 75
    offset = padding * scale
    for x, y, w, h in BLOCKS:
        draw.rectangle((round(offset + x * unit), round(offset + y * unit),
                        round(offset + (x + w) * unit) - 1,
                        round(offset + (y + h) * unit) - 1), fill=color)
    return image.resize((size, size), Image.Resampling.LANCZOS)


if __name__ == '__main__':
    mark(300, 'white').save(ROOT / 'public/logo-mark-white.png', optimize=True)
    mark(300, '#101419').save(ROOT / 'public/logo-mark-dark.png', optimize=True)
    mark(64, 'white', '#101419', 9).save(ROOT / 'public/favicon.png', optimize=True)
    mark(512, 'white', '#101419', 72).save(ROOT / 'app/icon.png', optimize=True)
    mark(180, 'white', '#101419', 25).save(ROOT / 'public/apple-touch-icon.png', optimize=True)
    print('Updated white/dark marks, favicon, app icon and Apple touch icon.')
