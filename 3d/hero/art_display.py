"""The artwork on the roll-ups, feather flags and big banner of hero scene 3, as SVG. art.py draws it into 3d/hero/art/.
Only words that promise nothing: no prices, offers or contact details. Units are millimetres of the real thing."""

import base64

from brand import INK, LIME, LOGO, LOGO_BOTTOM, LOGO_TOP, PAPER, PINK, ROOT, WHITE_LOGO, blocks, page
from display_shape import BANNER, FEATHER, ROLL_UP

PHOTO = ROOT / "public/fill/print-stationery.webp"
# line icons, 24 across: a printed sheet, a lit sign, a stage
ICONS = {
    "PRINT": "M6 9V3h12v6M6 17H3V9h18v8h-3M7 14h10v7H7z",
    "SIGNS": "M3 4h18v10H3zM8 14v7M16 14v7M8 9h8",
    "EVENTS": "M2 20h20M4 20V6l8-3 8 3v14M9 20v-7h6v7",
}


def _icon(name: str, x: float) -> str:
    return (
        f'<circle cx="{x}" cy="1545" r="88" fill="{LIME}"/><path transform="translate({x - 48} 1497) scale(4)" d="{ICONS[name]}" '
        f'fill="none" stroke="{INK}" stroke-width="1.7"/><text x="{x}" y="1700" font-size="46" text-anchor="middle">{name}</text>'
    )


def roll_up_photo() -> tuple[str, int, int]:
    """A photo over a white half, the mark in a circle where they meet."""
    photo = base64.b64encode(PHOTO.read_bytes()).decode()
    top = "M0 0H850V770L425 930L0 770Z"
    body = f"""<defs><clipPath id="top"><path d="{top}"/></clipPath></defs><rect width="850" height="2000" fill="{PAPER}"/>
<path d="M0 800L425 960L850 800V850L425 1010L0 850Z" fill="{INK}"/>
<image href="data:image/webp;base64,{photo}" x="-260" y="0" width="1390" height="930" preserveAspectRatio="xMidYMid slice" clip-path="url(#top)"/>
<circle cx="425" cy="800" r="222" fill="{LIME}"/><circle cx="425" cy="800" r="192" fill="{PAPER}"/>
<image href="{LOGO_TOP}" x="275" y="752" width="300" height="40"/><image href="{LOGO_BOTTOM}" x="275" y="810" width="300" height="40"/>
<text x="425" y="1230" font-size="212" letter-spacing="-10" text-anchor="middle">STAND</text>
<text x="425" y="1410" font-size="212" letter-spacing="-10" text-anchor="middle" style="fill:{PINK}">OUT</text>
{_icon("PRINT", 160)}{_icon("SIGNS", 425)}{_icon("EVENTS", 690)}
<path d="M0 1800H850V2000H0Z" fill="{INK}"/><image href="{LOGO}" x="125" y="1870" width="600" {WHITE_LOGO}/>"""
    return page(body, ROLL_UP[0] * 1000, ROLL_UP[1] * 1000, 1.0)


def roll_up_ink() -> tuple[str, int, int]:
    """A dark one that says welcome in Arabic, then in English."""
    body = f"""<rect width="850" height="2000" fill="{INK}"/>{blocks(500, 0, 70, LIME)}
<text class="ar" x="780" y="640" font-size="330" direction="rtl" style="fill:{LIME}">أهلاً</text>
<text class="ar" x="780" y="960" font-size="330" direction="rtl" style="fill:{PAPER}">بكم</text>
<path d="M0 1250L850 1080V2000H0Z" fill="{LIME}"/><path d="M0 1190L850 1020V1080L0 1250Z" fill="#fff"/>
<text x="66" y="1560" font-size="166" letter-spacing="-8">WELCOME</text>
<image href="{LOGO}" x="70" y="1840" width="620"/>"""
    return page(body, ROLL_UP[0] * 1000, ROLL_UP[1] * 1000, 1.0)


def _feather(words: str, ground: str, letters: str, art: str) -> tuple[str, int, int]:
    """A sail with its words running up it."""
    w, h = FEATHER.width * 1000, (FEATHER.top - FEATHER.foot) * 1000
    text = f'<text transform="translate({w * 0.66:.0f} {h * 0.79:.0f}) rotate(-90)" font-size="330" letter-spacing="-14" style="fill:{letters}">{words}</text>'
    return page(f'<rect width="{w}" height="{h}" fill="{ground}"/>{art}{text}', w, h, 0.8)


def feather_white() -> tuple[str, int, int]:
    waves = f'<path d="M0 1990C260 1900 480 2080 740 1900V2500H0Z" fill="{LIME}"/><path d="M0 2150C260 2060 480 2240 740 2060V2500H0Z" fill="{INK}"/>'
    return _feather("THIS WAY", PAPER, INK, waves + f'<path d="M0 0H740V330C520 250 260 420 0 300Z" fill="{LIME}"/>')


def feather_pink() -> tuple[str, int, int]:
    waves = f'<path d="M0 2010C260 1920 480 2100 740 1920V2500H0Z" fill="#fff"/><path d="M0 2070C260 1980 480 2160 740 1980V2500H0Z" fill="{INK}"/>'
    return _feather("COME IN", PINK, "#fff", waves)


def banner() -> tuple[str, int, int]:
    """The big one."""
    body = f"""<rect width="2900" height="1000" fill="{INK}"/><path d="M2020 1000L2440 0H2900V1000Z" fill="{LIME}"/><path d="M1930 1000L2350 0H2440L2020 1000Z" fill="#fff"/>
{blocks(2468, 330, 86)}<text x="120" y="500" font-size="440" letter-spacing="-20" style="fill:#fff">THINK</text>
<text x="120" y="880" font-size="440" letter-spacing="-20" style="fill:{LIME}">BIG</text>
<image href="{LOGO}" x="1010" y="800" width="800" {WHITE_LOGO}/>"""
    return page(body, BANNER[0] * 1000, BANNER[1] * 1000, 0.7)


PIECES = {
    "roll-up-photo": roll_up_photo,
    "roll-up-ink": roll_up_ink,
    "feather-white": feather_white,
    "feather-pink": feather_pink,
    "banner": banner,
}
