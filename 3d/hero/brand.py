"""The colours, lettering and marks that the hero's artwork scripts (art.py, art_display.py) share."""

import pathlib

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
LIME, INK, PINK, PAPER = "#bbd440", "#0b0f17", "#ff2d62", "#f6f7f3"
FONT = (ROOT / "node_modules/@fontsource-variable/space-grotesk/wght.css").as_uri()
ARABIC = (ROOT / "node_modules/@fontsource/ibm-plex-sans-arabic/700.css").as_uri()
LOGO = (ROOT / "public/img/logo-wordmark.svg").as_uri()
LOGO_TOP = (ROOT / "public/img/logo-creative.svg").as_uri()
LOGO_BOTTOM = (ROOT / "public/img/logo-screens.svg").as_uri()

STYLE = f"""<style>@import url("{FONT}");@import url("{ARABIC}");*{{margin:0}}svg{{display:block}}
text{{font-family:'Space Grotesk Variable';font-weight:700;fill:{INK}}}.ar{{font-family:'IBM Plex Sans Arabic'}}</style>"""
WHITE_LOGO = 'style="filter:brightness(0) invert(1)"'

# the chequered corner of the sheet: (column, row) of its squares
BLOCKS = ((0, 0), (2, 0), (4, 0), (1, 1), (3, 1), (0, 2), (2, 2))
PINK_BLOCKS = ((1, 0), (3, 2))


def blocks(x: float, y: float, size: float, dark: str = INK) -> str:
    """The chequered corner as SVG, its top left at x, y."""

    def square(cell: tuple[int, int], colour: str) -> str:
        side = f"{size + 0.2:.1f}"
        return f'<rect x="{x + size * cell[0]:.1f}" y="{y + size * cell[1]:.1f}" width="{side}" height="{side}" fill="{colour}"/>'

    return "".join(square(c, dark) for c in BLOCKS) + "".join(square(c, PINK) for c in PINK_BLOCKS)


def page(body: str, width: float, height: float, scale: float) -> tuple[str, int, int]:
    """The artwork as a web page, and the size of its picture."""
    w, h = round(width * scale), round(height * scale)
    return f'{STYLE}<svg width="{w}" height="{h}" viewBox="0 0 {width} {height}">{body}</svg>', w, h
