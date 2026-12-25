"""The free-standing LED board of hero scene 5: the size and place of its parts, the camera that sees them, how the lime
sheet lies on it and how it is pulled off. Needs no Blender, so test_board_shape.py can check that nothing is crowded,
hidden or cut off. Metres; x to the right, y away from us, z up. Seen from above the screen bends away from us at both ends;
`across` runs along it from left to right and `up` from its foot to its top, both 0 to 1."""

import itertools
from typing import NamedTuple

import numpy as np
import view
from drop_shape import along, bend, length
from view import SIZE, Camera

WIDTH, HEIGHT = 6.0, 3.24  # the screen, measured along it
CABINETS = (10, 6)  # the panels it is made of: across, up
TURN, FACING = 72, 8  # degrees: how far it bends from end to end, and how far the whole board is turned to our right
FOOT = 0.36  # the plinth it stands on
TOP = FOOT + HEIGHT
LIP, PROUD = 0.055, 0.03  # the frame above and below the screen: its height, and how far it stands out
DEPTH = 0.30  # of its casing

CAMERA = {
    "wide": Camera((-2.3, -9.4, 1.35), (0, 0, 1.35), (39.8, -0.1922, 0.0323)),
    "tall": Camera((-2.3, -9.4, 1.35), (0, 0, 1.35), (59.0, -0.0937, 0.3601)),
}


class Bench(NamedTuple):
    """Its middle, how far it is turned to our right in degrees, and its size."""

    x: float
    y: float
    turn: float
    length: float = 1.3
    depth: float = 0.36
    height: float = 0.38


BENCHES = (Bench(-1.62, -1.02, -12), Bench(0.60, -1.12, 9))
# the lit floor fades out towards the sides and the foot of the picture, from the first share of its size to the second
FADE = {
    "wide": {"left": (0.40, 0.17), "right": (0.80, 0.985), "foot": (0.90, 0.998)},
    "tall": {"left": (0.17, 0.0), "right": (0.83, 1.0), "foot": (0.94, 0.999)},
}
BEHIND = (0.6, 4.2)  # and behind the board: y

_S = np.linspace(0, 1, 2401)


def _smooth(x: np.ndarray) -> np.ndarray:
    t = np.clip(x, 0, 1)
    return t * t * (3 - 2 * t)


def _line() -> tuple[np.ndarray, np.ndarray]:
    """The screen seen from above: its points, and which way it runs there."""
    way = np.radians(FACING + TURN * (_smooth((_S - 0.05) / 0.9) - 0.5))
    step = np.stack([np.cos(way), np.sin(way)], 1) * WIDTH * _S[1]
    at = np.concatenate([[(0, 0)], np.cumsum((step[1:] + step[:-1]) / 2, 0)])
    return at - (at[:, 0].mean(), at[:, 1].min()), way


_AT, _WAY = _line()


def face(across: np.ndarray, out: float | np.ndarray) -> np.ndarray:
    """Places on the screen seen from above, x and y, `out` metres in front of it (behind it, if less than 0)."""
    way = np.interp(across, _S, _WAY)
    beyond = (np.asarray(across, float) - np.clip(across, 0, 1)) * WIDTH  # straight on past its ends
    at = np.stack([np.interp(across, _S, _AT[:, i]) + beyond * f(way) for i, f in enumerate((np.cos, np.sin))], -1)
    return at + np.asarray(out)[..., None] * np.stack([np.sin(way), -np.cos(way)], -1)


def casing() -> np.ndarray:
    """Points round the whole board, down to the floor."""
    s = np.linspace(0, 1, 61)
    plan = np.concatenate([face(s, PROUD), face(s, -DEPTH)])
    return np.concatenate([np.c_[plan, np.full(len(plan), z)] for z in (0, FOOT, TOP + LIP)])


def bench_corners(b: Bench) -> np.ndarray:
    a = np.radians(b.turn)
    flat = [(x * b.length / 2, y * b.depth / 2, z * b.height) for x, y, z in itertools.product((-1, 1), (-1, 1), (0, 1))]
    return np.array([(b.x + x * np.cos(a) - y * np.sin(a), b.y + x * np.sin(a) + y * np.cos(a), z) for x, y, z in flat])


HALO = 1.1  # how far the glow round the lit screen reaches


def glow_there(up: np.ndarray, across: np.ndarray) -> np.ndarray:
    """How strong that glow is at places in the plane of the screen: 1 at its edge, 0 where the glow ends."""
    x, z = (np.maximum(0, np.abs(np.asarray(v, float) - 0.5) - 0.5) * size for v, size in ((across, WIDTH), (up, HEIGHT)))
    ground = _smooth((FOOT + np.asarray(up, float) * HEIGHT) / 1.1)  # none of it where the floor begins
    return ground * (1 - _smooth(np.hypot(x, z) / HALO)) ** 2


def floor_there(at: np.ndarray, kind: str) -> np.ndarray:
    """How much of the floor is there, 1 to 0, at places given as x and y: no picture of it has an edge."""
    at = np.asarray(at, float)
    x, y = (view.on_picture(np.c_[at, np.zeros(len(at))], CAMERA[kind], SIZE[kind]) / SIZE[kind]).T
    f = FADE[kind]
    gone = [_smooth((v - a) / (b - a)) for v, (a, b) in ((x, f["left"]), (x, f["right"]), (y, f["foot"]), (at[:, 1], BEHIND))]
    return np.prod([1 - g for g in gone], 0)


def on_picture(points: np.ndarray, kind: str) -> tuple[float, float, float, float]:
    """The frame round points on one of the pictures: left, top, right, bottom."""
    return view.box(points, CAMERA[kind], SIZE[kind])


def on_floor(pixels: np.ndarray, kind: str) -> np.ndarray:
    return view.on_floor(pixels, CAMERA[kind], SIZE[kind])


# ---- the lime sheet
ON = 0.012  # it lies this far off the screen
CLEAR = 0.06  # and first comes this far off it, out of its frame
LAG = {"wide": 0.30, "tall": 0.22}  # of the time: how much later its right side goes than its left
AWAY = {"wide": (2.4, 5.1), "tall": (2.8, 8.1)}  # where its bottom edge ends, up out of the picture: towards us, z
DRIFT = 0.45  # to our right, once it is off


def on_board(up: np.ndarray, across: np.ndarray, slack: float = 0) -> np.ndarray:
    """The sheet on the screen; with `slack` it still bellies out towards us."""
    up, across = up.ravel(), across.ravel()
    belly = np.sin(np.pi * across) * np.sin(np.pi * up)[:, None]
    x, y = np.moveaxis(face(np.broadcast_to(across, belly.shape), ON + slack * belly), -1, 0)
    return np.stack([x, y, np.broadcast_to((FOOT + up * HEIGHT)[:, None], belly.shape)], 2)


def _path(leaves: float, kind: str) -> np.ndarray:
    """The line it is pulled along, as the distance towards us and z: up the screen, off it at the height `leaves`, and away."""
    out, high = AWAY[kind]
    off = bend((0, leaves), (0, leaves + 1.2), (0.45 * out, high - 2.2), (out, high))
    return np.concatenate([[(0, FOOT)], off, [(out + 0.12 * HEIGHT, high + HEIGHT)]])


def leaving(t: float, kind: str, up: np.ndarray, across: np.ndarray) -> np.ndarray:
    """The sheet at the time t, 0 to 1, as it is pulled off the lit screen by its top edge, the left side first."""
    up, across = up.ravel(), across.ravel()
    q = np.clip((t - LAG[kind] * across) / (1 - LAG[kind]), 0, 1)
    gone = 2 * q**2 - q**3  # it starts from rest and is still going when it is out of sight
    columns = []
    for g in gone:
        line = _path(TOP - 1.6 * min(1.0, 2.5 * float(g)), kind)
        columns.append(along(line, up * HEIGHT + g * length(line)))
    out, z = np.stack(columns, 1).transpose(2, 0, 1)
    x, y = face(across, ON + (CLEAR - ON) * min(1.0, 12 * t)).T
    loose = np.clip(out / 1.6, 0, 1)  # it flutters once it is off
    y = y - out + loose * 0.15 * np.sin(across * 5 + up[:, None] * 2 + t * 4)
    return np.stack([x + DRIFT * loose, y, z + loose * 0.08 * np.sin(across * 6 + t * 3)], 2)
