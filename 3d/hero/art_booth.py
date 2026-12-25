"""The artwork on the exhibition booth of hero scenes 4 and 5, as SVG. art.py draws it into 3d/hero/art/. Only words that
promise nothing: no prices, offers or contact details. Units are millimetres of the real thing."""

from booth_shape import KIOSK, PANEL, SIGN_WIDTH
from brand import INK, LIME, LOGO, PAPER, WHITE_LOGO, blocks, page


def kiosk() -> tuple[str, int, int]:
    """The print round the kiosk's curved front. Its outer ends run back along the sides, so the words keep to the middle."""
    w, h = PANEL[0] * 1000, PANEL[1] * 1000
    left = w / 2 - 330
    body = f"""<rect width="{w}" height="{h}" fill="{LIME}"/>
<path d="M0 {h - 90}L{w} {h - 330}V{h}H0Z" fill="{INK}"/><path d="M0 {h - 128}L{w} {h - 368}V{h - 330}L0 {h - 90}Z" fill="#fff"/>
<text x="{left}" y="190" font-size="150" letter-spacing="-3" style="font-weight:300">LET'S</text>
<text x="{left}" y="345" font-size="176" letter-spacing="-9">TALK</text>
<text class="ar" x="{left + 268}" y="500" font-size="134" direction="rtl">اسألنا</text>
<text transform="translate({left + 650} 500) rotate(-90)" font-size="30" letter-spacing="4">PRINT  /  SIGNS  /  EVENTS</text>
<image href="{LOGO}" x="{left + 210}" y="{h - 108}" width="430" {WHITE_LOGO}/>"""
    return page(body, w, h, 1.4)


def kiosk_sign() -> tuple[str, int, int]:
    """The sign on its posts, a lightbox when the lights go down."""
    w, h = SIGN_WIDTH * 1000, KIOSK.sign_height * 1000
    body = f"""<rect width="{w}" height="{h}" fill="{LIME}"/>{blocks(w - 262, 0, 52.4)}
<text x="58" y="160" font-size="118" letter-spacing="-3" style="font-weight:300">COME</text>
<text x="58" y="296" font-size="146" letter-spacing="-8">ASK US</text>"""
    return page(body, w, h, 1.6)


def leaflet() -> tuple[str, int, int]:
    """The cover of the leaflets on the counter and the table."""
    body = f"""<rect width="210" height="297" fill="{PAPER}"/><path d="M0 170L210 120V297H0Z" fill="{INK}"/><path d="M0 158L210 108V120L0 170Z" fill="{LIME}"/>
<text x="16" y="62" font-size="50" letter-spacing="-2">OUR</text><text x="16" y="106" font-size="50" letter-spacing="-2">WORK</text>
<image href="{LOGO}" x="16" y="262" width="130" {WHITE_LOGO}/>"""
    return page(body, 210, 297, 2.0)


PIECES = {"kiosk": kiosk, "kiosk-sign": kiosk_sign, "leaflet": leaflet}
