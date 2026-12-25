"""Draws what is cut into the van's skin, flat, on the two maps of van_shape.py:
    python 3d/hero/van_skin.py
Writes 3d/hero/art/van-side.png and van-nose.png. Red: the gaps between panels. Green: cut right out (glass, lamps, grille).
Blue: black plastic and rubber. Run it after changing van_shape.py or a line in here, then render.py."""

import pathlib

import van_shape as V
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = pathlib.Path(__file__).resolve().parent
PER_M, FINE = 1200, 2  # pixels a metre, and how much finer it is drawn

Point = tuple[float, float]


def side(*points: Point) -> list[Point]:
    """Places seen from the side (x, z), on the side map."""
    return [(x, float(V.u_of(z))) for x, z in points]


def nose(*points: tuple[str, float, float]) -> list[Point]:
    """Places on the nose map, each seen from the front ('y', y, z) or from the side ('x', x, z)."""
    return [V.nose_from_front(a, z) if by == "y" else V.nose_from_side(a, z) for by, a, z in points]


def rounded(points: list[Point], radius: float | list[float], steps: int = 12) -> list[Point]:
    """A closed outline with its corners rounded."""
    out: list[Point] = []
    n = len(points)
    for i, (cx, cy) in enumerate(points):
        r = radius[i] if isinstance(radius, list) else radius
        ends = []
        for px, py in (points[i - 1], points[(i + 1) % n]):
            far = max(1e-6, ((px - cx) ** 2 + (py - cy) ** 2) ** 0.5)
            k = min(r, far * 0.48) / far
            ends.append((cx + (px - cx) * k, cy + (py - cy) * k))
        (ax, ay), (bx, by) = ends
        for j in range(steps + 1):
            t = j / steps
            a, b, c = (1 - t) ** 2, 2 * t * (1 - t), t * t
            out.append((a * ax + b * cx + c * bx, a * ay + b * cy + c * by))
    return out


class Sheet:
    """One map's three colours, drawn in metres."""

    def __init__(self, frame: tuple[float, float, float, float]) -> None:
        self.x0, self.y0, self.w, self.h = frame
        self.k = PER_M * FINE
        size = round(self.w * self.k), round(self.h * self.k)
        self.gap, self.cut, self.trim = (Image.new("L", size) for _ in range(3))

    def _px(self, points: list[Point]) -> list[Point]:
        return [((x - self.x0) * self.k, (self.h - (y - self.y0)) * self.k) for x, y in points]

    def line(self, layer: Image.Image, points: list[Point], width: float, closed: bool = False) -> None:
        p = self._px(points + points[:2] if closed else points)
        w = max(1, round(width * self.k))
        pen = ImageDraw.Draw(layer)
        pen.line(p, 255, w, "curve")
        for x, y in p:
            pen.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), 255)

    def fill(self, layer: Image.Image, points: list[Point], ink: int = 255) -> None:
        ImageDraw.Draw(layer).polygon(self._px(points), ink)

    def save(self, name: str) -> None:
        soft = self.gap.filter(ImageFilter.GaussianBlur(0.0011 * self.k))  # the panels' edges roll in to the gap
        bands = [soft, self.cut, ImageChops.subtract(self.trim, self.cut)]
        size = round(self.w * PER_M), round(self.h * PER_M)
        Image.merge("RGB", [b.resize(size, Image.Resampling.BOX) for b in bands]).save(HERE / "art" / f"{name}.png")


GAP = 0.0055
WINDOW = [(0.285, 1.238), (0.285, 1.748), (0.775, 1.748), (1.215, 1.275), (1.225, 1.238)]
QUARTER_X = 0.985  # the bar between the door's window and the small one in front of it


def grown(points: list[Point], by: float) -> list[Point]:
    """An outline pushed out from its middle, near enough for a rubber seal."""
    cx, cy = (sum(p[i] for p in points) / len(points) for i in (0, 1))
    return [(x + by * (1 if x > cx else -1), y + by * (1 if y > cy else -1)) for x, y in points]


def draw_side() -> None:
    s = Sheet(V.SIDE)
    glass = side(*rounded(WINDOW, [0.035, 0.05, 0.07, 0.03, 0.015]))
    s.fill(s.trim, side(*rounded(grown(WINDOW, 0.016), [0.045, 0.06, 0.08, 0.04, 0.02])))
    s.fill(s.cut, glass)
    bar = side((QUARTER_X - 0.017, 1.2), (QUARTER_X - 0.017, 1.8), (QUARTER_X + 0.017, 1.8), (QUARTER_X + 0.017, 1.2))
    s.fill(s.cut, bar, 0)
    # front door, sliding door
    door = [(0.215, 0.405), (0.215, 1.815), (0.795, 1.815), (1.300, 1.250), (1.315, 0.930), (1.205, 0.800), (1.085, 0.600), (1.060, 0.405)]
    s.line(s.gap, side(*rounded(door, [0.02, 0.06, 0.10, 0.05, 0.12, 0.2, 0.15, 0.02])), GAP, closed=True)
    sliding = [(-0.725, 0.405), (-0.725, 1.835), (0.200, 1.835), (0.200, 0.405)]
    s.line(s.gap, side(*rounded(sliding, [0.05, 0.06, 0.02, 0.02])), GAP, closed=True)
    rail = side((-0.735, 1.188), (-2.290, 1.188))
    s.line(s.trim, rail, 0.019)
    s.line(s.gap, side((-0.735, 1.199), (-2.290, 1.199)), 0.004)
    s.line(s.gap, side((-0.735, 1.177), (-2.290, 1.177)), 0.004)
    s.line(s.gap, side(*rounded([(-0.955, 0.925), (-0.955, 1.080), (-0.800, 1.080), (-0.800, 0.925)], 0.03)), 0.004, closed=True)
    # the roof's gutter, the black strip along the doors, the back bumper
    s.line(s.trim, side((0.50, 1.906), (-2.26, 1.906)), 0.010)
    s.line(s.gap, side((0.50, 1.906), (-2.26, 1.906)), 0.012)
    for x0, x1 in ((-0.985, -0.730), (-0.720, 0.196), (0.219, 1.045)):
        part = side(*rounded([(x0, 0.425), (x0, 0.488), (x1, 0.488), (x1, 0.425)], 0.012))
        s.fill(s.trim, part)
        s.line(s.gap, part, 0.004, closed=True)
    s.fill(s.trim, side((-2.65, 0.26), (-2.65, 0.500), (-2.06, 0.500), (-2.06, 0.26)))
    s.line(s.gap, side((-2.65, 0.503), (-2.04, 0.503)), GAP)
    s.fill(s.trim, side((-2.65, 0.26), (-2.65, 0.335), (2.6, 0.335), (2.6, 0.26)))
    s.save("van-side")


LAMP = [("y", 0.545, 0.850), ("y", 0.515, 0.950), ("y", 0.715, 0.992), ("x", 1.955, 1.030), ("x", 2.075, 0.880), ("y", 0.790, 0.815)]


def draw_nose() -> None:
    s = Sheet(V.NOSE)
    lamp = rounded(nose(*LAMP), [0.03, 0.03, 0.06, 0.02, 0.06, 0.07])
    s.fill(s.cut, lamp)
    s.line(s.gap, lamp, GAP, closed=True)
    # grille, and the wide mouth low in the bumper
    grille = [(-0.02, V.p_of(0.862)), (-0.02, V.p_of(0.948)), *nose(("y", 0.490, 0.942), ("y", 0.515, 0.862))]
    s.fill(s.trim, rounded(grown(grille, 0.012), 0.02))
    s.fill(s.cut, rounded(grille, 0.018))
    s.fill(s.trim, nose(("y", 0, 0.26), ("y", 0, 0.585), ("y", 0.62, 0.585), ("y", 0.80, 0.560), ("x", 2.085, 0.555), ("x", 1.96, 0.555), ("x", 1.96, 0.26)))
    s.line(s.gap, nose(("y", 0, 0.588), ("y", 0.62, 0.588), ("y", 0.80, 0.563), ("x", 2.085, 0.558), ("x", 1.96, 0.558)), GAP)
    s.fill(s.cut, rounded([(-0.02, V.p_of(0.400)), (-0.02, V.p_of(0.545)), *nose(("y", 0.560, 0.545), ("y", 0.600, 0.400))], 0.02))
    s.fill(s.cut, rounded(nose(("y", 0.700, 0.425), ("y", 0.690, 0.535), ("y", 0.835, 0.525), ("y", 0.845, 0.435)), 0.02))
    # the bonnet: across above the grille, along the lamp, back to the screen
    edge = nose(("y", 0, 0.978), ("y", 0.40, 0.976), ("y", 0.53, 0.985), ("y", 0.72, 1.018), ("x", 1.95, 1.050), ("x", 1.72, 1.105), ("x", 1.50, 1.152), ("x", 1.36, 1.182))
    s.line(s.gap, edge, GAP)
    s.line(s.gap, nose(("x", 2.090, 0.875), ("x", 2.080, 0.740), ("x", 2.060, 0.558)), GAP)  # bumper to wing
    # the windscreen, its black border, and the tray the wipers sit in
    screen = [(-0.02, V.p_of(1.222)), (-0.02, V.p_of(1.842)), *nose(("y", 0.55, 1.838), ("y", 0.722, 1.805), ("y", 0.775, 1.600), ("y", 0.808, 1.400), ("y", 0.822, 1.262), ("y", 0.60, 1.228))]
    screen = rounded(screen, [0, 0, 0.3, 0.09, 0.2, 0.2, 0.06, 0.3])
    s.line(s.gap, screen, 0.008, closed=True)
    s.fill(s.cut, screen)
    s.fill(s.trim, nose(("y", 0, 1.180), ("y", 0, 1.224), ("y", 0.60, 1.230), ("y", 0.828, 1.258), ("y", 0.850, 1.215), ("y", 0.60, 1.190)))
    s.save("van-nose")


if __name__ == "__main__":
    (HERE / "art").mkdir(exist_ok=True)
    draw_side()
    draw_nose()
