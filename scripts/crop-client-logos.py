"""Crop the client logos from page 14 ("Our clients") of the company profile PDF into public/clients/.

One-off tool, not part of the build. Needs PyMuPDF, Pillow and NumPy (keep them out of the project):
    python -m venv .venv-logos && .venv-logos/Scripts/pip install pymupdf pillow numpy
    .venv-logos/Scripts/python scripts/crop-client-logos.py <profile.pdf> public/clients

The boxes are in PDF points on that page (842 x 595), found by detecting the ink on the white logo panel; each crop is
trimmed to its ink, padded, scaled to 400 px wide and saved as a WebP with the white background made transparent.
"""
import sys

import numpy as np
import pymupdf
from PIL import Image

# (slug, x0, y0, x1, y1) in PDF points, in the profile's order
BOXES = [
    ('lulu', 36.0, 152.4, 210.2, 193.0),
    ('slb', 218.9, 140.2, 319.2, 204.7),
    ('abq', 344.6, 137.3, 431.3, 199.7),
    ('mhd-acere', 461.0, 131.8, 555.6, 213.8),
    ('muc', 594.0, 145.4, 773.3, 203.8),
    ('saud-bahwan', 59.0, 216.0, 192.5, 290.9),
    ('avice', 224.9, 212.6, 308.9, 296.4),
    ('ambition-unlimited', 342.0, 213.8, 424.3, 292.8),
    ('fifty-five-coffee', 452.4, 223.9, 554.9, 294.7),
    ('middle-east-college', 577.4, 213.8, 686.9, 298.3),
    ('isg', 701.8, 219.4, 790.1, 307.4),
    ('petrogas', 61.9, 306.7, 176.6, 384.5),
    ('lt', 226.6, 303.4, 297.8, 374.6),
    ('omanoil', 320.6, 314.4, 441.4, 369.1),
    ('gulf', 468.7, 301.2, 557.5, 383.8),
    ('renaissance', 599.5, 303.6, 674.6, 380.4),
    ('alsi', 725.0, 308.4, 778.3, 380.9),
    ('tecs', 62.9, 394.6, 171.4, 436.8),
    ('omaleen', 205.2, 390.5, 332.2, 431.0),
    ('thermotech', 369.8, 389.0, 474.5, 440.6),
    ('client-diamond', 535.4, 379.7, 608.9, 452.9),
    ('asoud', 637.7, 390.7, 777.8, 430.3),
    ('asharqiyah', 50.4, 447.4, 229.4, 512.4),
    ('moh', 275.8, 441.6, 358.1, 524.4),
    ('maple-bear', 436.8, 438.7, 523.4, 528.7),
    ('biscoff', 588.5, 453.1, 708.7, 514.3),
]

DPI = 400
WIDTH = 400
WHITE = 245  # a pixel this light on every channel counts as background


def main(pdf_path: str, out_dir: str) -> None:
    page = pymupdf.open(pdf_path)[13]
    for slug, x0, y0, x1, y1 in BOXES:
        pix = page.get_pixmap(dpi=DPI, clip=pymupdf.Rect(x0, y0, x1, y1))
        rgb = np.asarray(Image.frombytes('RGB', (pix.width, pix.height), pix.samples)).astype(np.uint8)
        ink = rgb.min(axis=2) < WHITE
        ys, xs = np.where(ink)
        rgb = rgb[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        # soft edge: fully clear at paper white, fully solid once a pixel is a little darker, so anti-aliasing stays smooth
        alpha = np.clip((255 - rgb.min(axis=2).astype(int)) * 255 // (255 - WHITE + 25), 0, 255).astype(np.uint8)
        img = Image.fromarray(np.dstack([rgb, alpha]), 'RGBA')
        pad = round(max(img.size) * 0.08)
        canvas = Image.new('RGBA', (img.width + 2 * pad, img.height + 2 * pad), (255, 255, 255, 0))
        canvas.paste(img, (pad, pad))
        h = round(canvas.height * WIDTH / canvas.width)
        canvas.resize((WIDTH, h), Image.LANCZOS).save(f'{out_dir}/{slug}.webp', quality=88, method=6)
        print(slug, WIDTH, h)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
