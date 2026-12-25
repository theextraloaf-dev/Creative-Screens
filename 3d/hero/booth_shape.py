"""The exhibition booth of hero scenes 4 and 5: the size and place of its parts, with the camera that sees them. Needs no
Blender, so test_booth_shape.py can check that nothing is crowded, hidden or cut off. Metres; x to the right, y away from
us, z up. The lime sheet lands in the screen in its back wall (WALL in sheet_size.py)."""

import itertools
from typing import NamedTuple

import numpy as np
import plant_shape
import view
from sheet_size import WALL
from view import SIZE, Camera


class Block(NamedTuple):
    """A box, from its left, front, bottom corner to the opposite one."""

    x0: float
    x1: float
    y0: float
    y1: float
    z0: float
    z1: float

    def corners(self) -> np.ndarray:
        return np.array(list(itertools.product(self[:2], self[2:4], self[4:])))

    def front(self) -> np.ndarray:
        """The corners of the side that faces us."""
        return np.array(list(itertools.product(self[:2], self[2:3], self[4:])))


class KioskShape(NamedTuple):
    """A counter with a curved front, and a sign on two posts above it."""

    x: float
    y: float  # the middle of its back
    turn: float  # to our right, in degrees
    width: float = 0.90
    depth: float = 0.42
    height: float = 0.94
    sign_foot: float = 1.56  # above the floor it stands on
    sign_height: float = 0.36


class Potted(NamedTuple):
    """Where the plant stands and how tall it is; plant_shape.py says how wide that makes it."""

    x: float
    y: float
    height: float


class Spot(NamedTuple):
    """Where something round stands, its radius and its height."""

    x: float
    y: float
    radius: float
    height: float


CAMERA = {
    "wide": Camera((-3.4, -10.2, 2.15), (0, -0.35, 1.72), (37.5, -0.165, 0.012)),
    "tall": Camera((-3.4, -10.2, 2.15), (0, -0.35, 1.72), (40, 0.0, 0.255)),
}

FLOOR = 0.10
ROOF = 2.95  # the walls' height
PLATFORM = Block(-3.15, 2.55, -1.95, 0.95, 0.0, FLOOR)
BACK = Block(-1.97, 2.30, 0.62, 0.72, FLOOR, ROOF)
SLATS = Block(-2.92, -1.99, 0.36, 0.66, FLOOR, 3.18)
SIDE = Block(2.30, 2.45, -1.30, 0.72, FLOOR, ROOF)
CANOPY = Block(-1.95, 2.45, -1.50, 0.72, ROOF, 3.42)
COUNTER = Block(0.42, 1.50, -1.44, -0.98, FLOOR, 1.08)
KIOSK = KioskShape(-2.60, -1.25, -6)
TABLE = Spot(-0.99, -1.05, 0.33, 0.74)
CHAIRS = (Spot(-1.50, -1.04, 0.26, 0.77), Spot(-0.46, -1.00, 0.26, 0.77))
PLANT = Potted(1.97, -1.24, 0.92)
SHELVES = (1.10, 1.52, 1.94)  # on the side wall: the height of their tops
SHELF_Y = (-0.98, 0.36)  # from front to back


def _frame(bar: float, front: float, back: float) -> tuple[Block, ...]:
    """The four bars round the screen: left, right, below and above."""
    x, _, z, w, h = WALL
    return (
        Block(x - bar, x, front, back, z - bar, z + h + bar),
        Block(x + w, x + w + bar, front, back, z - bar, z + h + bar),
        Block(x - bar, x + w + bar, front, back, z - bar, z),
        Block(x - bar, x + w + bar, front, back, z + h, z + h + bar),
    )


FRAME = _frame(0.045, 0.498, 0.63)


def kiosk_plan(rim: float) -> np.ndarray:
    """The kiosk seen from above, grown by `rim` all round: from its left back corner along its curved front to the right one.
    The middle of its back is at 0, 0."""
    half, deep = KIOSK.width / 2 + rim, KIOSK.depth + 2 * rim
    a = np.linspace(-np.pi / 2, np.pi / 2, 49)
    straight = 0.35  # how much of the depth is straight side before the front starts to curve
    x = half * np.sin(a)
    y = rim - deep * (straight + (1 - straight) * np.cos(a))
    return np.r_[[(-half, rim)], np.stack([x, y], 1), [(half, rim)]]


def _length(plan: np.ndarray) -> float:
    return float(np.hypot(*np.diff(plan, axis=0).T).sum())


RIM = 0.055  # the bands along the kiosk's foot and top
PANEL = (_length(kiosk_plan(0)), KIOSK.height - 2 * RIM)  # its print, unrolled: width, height
SIGN_WIDTH = KIOSK.width + 0.02


def _round(s: Spot) -> np.ndarray:
    a = np.linspace(0, 2 * np.pi, 24, endpoint=False)
    ring = np.stack([s.x + s.radius * np.cos(a), s.y + s.radius * np.sin(a)], 1)
    return np.concatenate([np.c_[ring, np.full(24, z)] for z in (FLOOR, FLOOR + s.height)])


def _kiosk() -> np.ndarray:
    k, a = KIOSK, np.radians(KIOSK.turn)
    x, y = kiosk_plan(0.02).T
    plan = np.stack([k.x + x * np.cos(a) - y * np.sin(a), k.y + x * np.sin(a) + y * np.cos(a)], 1)
    top = k.sign_foot + k.sign_height
    return np.concatenate([np.c_[plan, np.full(len(plan), z)] for z in (FLOOR, FLOOR + k.height)] + [np.c_[plan[[0, -1]], np.full(2, FLOOR + top)]])


def standing() -> dict[str, np.ndarray]:
    """Points round each thing that stands on the floor."""
    return {
        "kiosk": _kiosk(),
        "counter": COUNTER.corners(),
        "table and chairs": np.concatenate([_round(s) for s in (TABLE, *CHAIRS)]),
        "plant": plant_shape.outline(PLANT.height) + (PLANT.x, PLANT.y, FLOOR),
    }


def on_picture(points: np.ndarray, kind: str) -> tuple[float, float, float, float]:
    """The frame round points on one of the pictures: left, top, right, bottom."""
    return view.box(points, CAMERA[kind], SIZE[kind])
