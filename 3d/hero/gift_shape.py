"""The gift scene, hero scene 6: the camera, the box and its lid, and where each gift floats when it has come out. Needs no
Blender, so test_gift_shape.py can check that nothing is hidden, cut off or stuck in something else. Metres; x to the right,
y away from us, z up; the box stands round 0, 0 on the floor."""

import itertools
import math
from typing import NamedTuple

import numpy as np
from paper_shape import Curl
from sheet_size import BOX
from sheet_size import BOX_OPEN as OPEN
import view
from view import SIZE, Camera

BOARD = 0.016  # how thick the box's sides are
LOOSE = 0.012  # the lid is this much wider than the box
PAPER, TISSUE, SILK = "#10151f", "#f2416e", "#f01c56"
SILK_WIDTH = 0.084

CAMERA = {
    "wide": Camera((2.2, -6.6, 2.75), (0.1, 0, 0.82), (44, -0.094, 0.036)),
    "tall": Camera((2.2, -6.6, 2.75), (0.1, 0, 0.82), (58, -0.004, 0.335)),
}


class Float(NamedTuple):
    """Where a gift floats: its middle, its turn (degrees, about x, then y, then z), its size, how late it comes, of the
    scene's time, and how much it spins on its way."""

    x: float
    y: float
    z: float
    turn: tuple[float, float, float]
    size: float
    wait: float
    spin: float


class Extent(NamedTuple):
    """The room a gift takes as it is built: from its left, front, bottom corner to the opposite one."""

    low: tuple[float, float, float]
    high: tuple[float, float, float]

    def middle(self) -> np.ndarray:
        return (np.array(self.low) + self.high) / 2

    def corners(self) -> np.ndarray:
        return np.array(list(itertools.product(*zip(self.low, self.high))))


def _round(parts: tuple[Extent, ...]) -> Extent:
    return Extent(tuple(min(p.low[i] for p in parts) for i in range(3)), tuple(max(p.high[i] for p in parts) for i in range(3)))


# each gift as one or two boxes that fit closely round it, to see what would touch what
PARTS = {
    "tote": (Extent((-0.41, -0.10, -0.445), (0.41, 0.10, 0.452)), Extent((-0.22, -0.10, 0.34), (0.22, 0.112, 0.89))),
    "bottle": (Extent((-0.112, -0.112, 0.0), (0.112, 0.112, 0.64)), Extent((-0.10, -0.10, 0.60), (0.10, 0.10, 0.842))),
    "cap": (Extent((-0.262, -0.31, -0.005), (0.262, 0.305, 0.340)), Extent((-0.275, -0.532, -0.045), (0.275, -0.06, 0.082))),
    "mug": (Extent((-0.143, -0.143, 0.0), (0.143, 0.143, 0.326)), Extent((0.10, -0.03, 0.03), (0.262, 0.03, 0.30))),
    "notebook": (Extent((-0.262, -0.034, -0.36), (0.29, 0.034, 0.36)), Extent((-0.104, -0.034, -0.46), (0.10, 0.034, -0.34))),
    "award": (Extent((-0.18, -0.045, 0.05), (0.18, 0.045, 0.66)), Extent((-0.211, -0.088, 0.0), (0.211, 0.086, 0.09))),
    "badge": (Extent((-0.136, -0.016, -0.136), (0.136, 0.013, 0.136)),),
    "keyring": (Extent((-0.081, -0.02, -0.169), (0.081, 0.02, 0.313)),),
}
GIFTS = {name: _round(parts) for name, parts in PARTS.items()}

PLACES = {
    "wide": {
        "tote": Float(0.10, 0.42, 1.62, (6, -7, 8), 0.98, 0.050, -0.58),
        "bottle": Float(-0.66, 0.05, 1.42, (8, -13, 6), 1.0, 0.196, -0.86),
        "cap": Float(1.46, 0.10, 1.98, (11, 5, -16), 1.0, 0.003, 0.35),
        "mug": Float(-0.24, -0.42, 1.02, (16, 9, 32), 1.0, 0.079, 0.35),
        "notebook": Float(0.86, 0.02, 1.352, (6, 13, 6), 0.92, 0.203, 0.71),
        "award": Float(1.56, -0.02, 1.24, (4, 5, -4), 1.04, 0.078, 1.00),
        "badge": Float(0.36, -0.50, 0.98, (10, 8, 24), 0.98, 0.143, 1.00),
        "keyring": Float(-1.06, -0.10, 1.12, (4, -16, 20), 1.0, 0.022, 0.83),
    },
    "tall": {
        "tote": Float(-0.10, 0.42, 1.86, (6, -7, 8), 1.05, 0.068, -0.50),
        "bottle": Float(-0.92, 0.05, 1.50, (8, -13, 6), 1.05, 0.202, 0.48),
        "cap": Float(0.88, 0.10, 2.14, (11, 5, -11), 1.02, 0.020, 0.50),
        "mug": Float(-0.40, -0.42, 1.02, (16, 9, 32), 1.05, 0.196, 0.65),
        "notebook": Float(0.70, 0.02, 1.352, (6, 13, 6), 0.95, 0.257, -1.00),
        "award": Float(1.34, -0.02, 1.32, (4, 5, -4), 1.04, 0.190, 0.91),
        "badge": Float(0.22, -0.50, 0.98, (10, 8, 24), 1.0, 0.215, 1.00),
        "keyring": Float(-1.24, -0.10, 1.24, (4, -16, 20), 1.0, 0.167, -0.86),
    },
}


def turned(degrees: tuple[float, float, float]) -> np.ndarray:
    """The turn as a matrix: about x first, then y, then z."""
    a, b, c = np.radians(degrees)
    about_x = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    about_y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    about_z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return about_z @ about_y @ about_x


def corners(name: str, kind: str) -> np.ndarray:
    """The corners of the room a gift takes where it floats."""
    at, room = PLACES[kind][name], GIFTS[name]
    return (room.corners() - room.middle()) * at.size @ turned(at.turn).T + at[:3]


class Leaning(NamedTuple):
    """How the lid stands on the floor against the box: turned from the front to our right, leaning back from upright, and how
    far to the right its middle is, before it is pushed up against the box."""

    turn: float
    back: float
    x: float


LID = {"wide": Leaning(24, 24, 1.24), "tall": Leaning(36, 24, 0.90)}
MIDDLE = np.array([0, 0, (OPEN + BOX[1]) / 2])  # of the lid while it is on


def lid_points() -> np.ndarray:
    """Points all over the lid's boards, round its middle."""
    w, d, h = (BOX[0] + LOOSE) / 2, (BOX[2] + LOOSE) / 2, (BOX[1] - OPEN) / 2
    a, b = (g.ravel() for g in np.meshgrid(np.linspace(-1, 1, 61), np.linspace(-1, 1, 41)))
    long = [np.stack([a * w, np.full(a.size, s * y), b * h], 1) for s in (-1, 1) for y in (d, d - BOARD)]
    short = [np.stack([np.full(a.size, s * x), a * d, b * h], 1) for s in (-1, 1) for x in (w, w - BOARD)]
    return np.concatenate([*long, *short, *(np.stack([a * w, b * d, np.full(a.size, z)], 1) for z in (h, h - BOARD))])


def in_box(p: np.ndarray) -> bool:
    x, y, z = p.T
    return bool(((np.abs(x) < BOX[0] / 2) & (np.abs(y) < BOX[2] / 2) & (z < OPEN)).any())


def lid_rest(kind: str) -> tuple[np.ndarray, np.ndarray]:
    """Where the lid's middle comes to rest, and its turn as a matrix: standing on the floor, touching the box."""
    how = LID[kind]
    turn = turned((90 - how.back, 0, how.turn))
    p = lid_points() @ turn.T
    towards = np.array([math.sin(math.radians(how.turn)), -math.cos(math.radians(how.turn)), 0])  # out from the box, to us
    high = -p[:, 2].min()
    near, far = -1.0, 2.0
    for _ in range(40):
        half = (near + far) / 2
        near, far = (half, far) if in_box(p + [how.x, 0, high] + towards * half) else (near, half)
    return np.array([how.x, 0, high]) + towards * far, turn


_BOW = ((0, 0.4), (0.25, 3.2), (0.48, 2.6), (0.60, -5.5), (0.80, -8.5), (1, -17.0))
RIBBONS = {
    kind: (
        Curl((-0.60, -0.10, 0.48), (-0.12, -0.10, 1.0), (0.25, 1.0, 0.1), ((0, 0.0), (0.10, -0.6), (0.20, -5.4), (0.40, -3.4), (0.55, 4.8), (0.78, 7.5), (1, 15.0)), ((0, 0.4), (0.5, 1.2), (1, -0.8)), 1.80),
        Curl((0.55, 0.12, 0.45), (0.30, 0.10, 1.0), (0.1, 1.0, 0.0), _BOW, ((0, -0.5), (0.5, -1.4), (1, 1.5)), 1.30 if kind == "wide" else 1.05),
    )
    for kind in SIZE
}


SWING = 0.52  # how far the lid swings out towards us on its way down


def ease(t: float, start: float = 0.0, end: float = 1.0) -> float:
    """From 0 to 1 between two moments, gently at both ends."""
    q = min(1.0, max(0.0, (t - start) / (end - start)))
    return q * q * (3 - 2 * q)


def lid_at(t: float, kind: str) -> tuple[np.ndarray, np.ndarray]:
    """Where the lid's middle is at the time t, 0 to 1, and its turn as a matrix: straight up off the box, out in front of what
    comes after it, and down on to the floor."""
    home, _ = lid_rest(kind)
    how, up, over, tilt = LID[kind], ease(t, 0, 0.24), ease(t, 0.08, 0.56), ease(t, 0.12, 0.50)
    aside = math.sin(math.pi * over) * SWING * np.array([math.sin(math.radians(how.turn)), -math.cos(math.radians(how.turn)), 0])
    middle = MIDDLE + (home - MIDDLE) * over + aside
    middle[2] += 1.05 * up * (1 - over) + 1.10 * over * (1 - over)
    return middle, turned(((90 - how.back) * tilt, 0, how.turn * tilt))


class Path(NamedTuple):
    """How the gifts come out. They start close together in the box, at `x` and `y` of the way to their places' x and y; they
    are over their places' y after `y_by` of their own time, and go to their sides from `x_from` to `x_by`. `takes`: how long
    each is under way, of the scene's time."""

    x: float
    y: float
    y_by: float
    x_from: float
    x_by: float
    takes: float


# These, and each gift's wait and spin in PLACES, were searched for together, so that no gift goes through another, the lid
# or the box on its way. Change one and test_gift_shape.py says what touches.
PATHS = {
    "wide": Path(0.302, 0.357, 0.831, 0.078, 0.874, 0.556),
    "tall": Path(0.254, 0.050, 0.963, 0.000, 0.846, 0.539),
}
SPIN = (52.0, -40.0, 126.0)  # how much further a gift with a spin of 1 is turned when it sets out, in degrees
SETS_OUT = 0.20


def sprung(t: float) -> float:
    """How far the tissue paper has sprung up at the time t, 0 to 1."""
    return ease(t, 0.06, 0.46)


class Pose(NamedTuple):
    at: np.ndarray
    turn: tuple[float, float, float]
    size: float


def gift_at(name: str, kind: str, t: float) -> Pose | None:
    """Where a gift is at the time t, 0 to 1; None while it is still in the box."""
    place, path = PLACES[kind][name], PATHS[kind]
    k = min(1.0, (t - SETS_OUT - place.wait) / path.takes)
    if k <= 0:
        return None
    q = k - 1
    rise = 1 + 1.35 * q**3 + 0.35 * q**2  # quick at first; it runs a touch past its place and settles
    x = path.x + (1 - path.x) * ease(k, path.x_from, path.x_by)
    y = path.y + (1 - path.y) * ease(k, 0, path.y_by)
    at = np.array([place.x * x, place.y * y, 0.20 + (place.z - 0.20) * rise])
    turn = tuple(a + (1 - rise) * place.spin * b for a, b in zip(place.turn, SPIN))
    return Pose(at, turn, place.size * (0.42 + 0.58 * ease(k, 0, 0.62)))


def on_picture(points: np.ndarray, kind: str) -> tuple[float, float, float, float]:
    """The frame round points on one of the pictures: left, top, right, bottom."""
    return view.box(points, CAMERA[kind], SIZE[kind])
