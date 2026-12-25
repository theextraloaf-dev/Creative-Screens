"""The artwork on the gifts of hero scene 6, as SVG on a clear ground. art.py draws it into 3d/hero/art/. Only words that
promise nothing: no prices, offers or contact details."""

from brand import INK, LIME, LOGO_BOTTOM, LOGO_TOP, blocks, page

LOCKUP = (520.0, 176.0)  # the mark in two lines: CREATIVE over SCREENS
LINE = 66 / 487  # the height of one line of it, against its width


def _lockup(x: float, y: float, width: float, white: bool = False) -> str:
    """The mark in two lines, its top left at x, y."""
    high = width * LINE
    look = 'style="filter:brightness(0) invert(1)"' if white else ""
    return "".join(f'<image href="{logo}" x="{x}" y="{y + i * high * 1.42:.1f}" width="{width}" height="{high:.1f}" {look}/>' for i, logo in enumerate((LOGO_TOP, LOGO_BOTTOM)))


def lockup() -> tuple[str, int, int]:
    """The mark alone. Its shape says where thread, foil or an engraving goes; the gift gives the colour."""
    w, h = LOCKUP
    return page(_lockup(16, 8, w - 32), w, h, 2.4)


def tote() -> tuple[str, int, int]:
    """The screen print on the canvas bag."""
    body = f"""{blocks(20, 0, 62, INK)}
<text x="8" y="420" font-size="216" letter-spacing="-11">CARRY</text><text x="8" y="596" font-size="216" letter-spacing="-11">ON</text>
<path d="M318 452H640V596H318Z" fill="{LIME}"/>{_lockup(346, 491, 264)}"""
    return page(body, 660, 610, 2.0)


def mug() -> tuple[str, int, int]:
    """Good morning, in Arabic, over the mark."""
    body = f"""<text class="ar" x="480" y="170" font-size="158" direction="rtl">صباح</text>
<text class="ar" x="480" y="330" font-size="158" direction="rtl">الخير</text>
<path d="M20 400H480V416H20Z" fill="{LIME}"/>{_lockup(20, 446, 300)}"""
    return page(body, 500, 560, 2.0)


def badge() -> tuple[str, int, int]:
    """What stands up as metal on the enamel badge: its rings and the chequered corner of the sheet."""
    ring = lambda r, w: f'<circle cx="300" cy="300" r="{r}" fill="none" stroke="#000" stroke-width="{w}"/>'
    cells = [(0, 0), (2, 0), (1, 1), (0, 2), (2, 2)]
    squares = "".join(f'<rect x="{183 + 78 * i + 4}" y="{183 + 78 * j + 4}" width="70" height="70" rx="5"/>' for i, j in cells)
    return page(f"{ring(286, 28)}{ring(222, 9)}{squares}", 600, 600, 2.0)


PIECES = {"gift-lockup": lockup, "gift-tote": tote, "gift-mug": mug, "gift-badge": badge}
