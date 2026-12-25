"""What fills the gift box of hero scene 6, as points: crumpled tissue paper with its corners standing up out of the box, and
satin ribbons that curl. Needs no Blender. Metres; the box stands round 0, 0 on the floor."""

from typing import NamedTuple

import numpy as np
from sheet_size import BOX, BOX_OPEN


class Corner(NamedTuple):
    """One corner of a sheet of tissue paper that stands up out of the box."""

    x: float
    y: float
    turn: float  # which way it leans out, in degrees from the right, anticlockwise from above
    lean: float  # how far out, 0 upright to 1 flat
    height: float  # how far its tip is from the box's edge, along the paper
    width: float


_CORNERS = (
    Corner(-0.50, 0.24, 126, 0.42, 0.44, 0.66),
    Corner(-0.06, 0.30, 94, 0.26, 0.36, 0.70),
    Corner(0.40, 0.27, 70, 0.34, 0.42, 0.64),
    Corner(0.60, 0.08, 14, 0.44, 0.42, 0.60),
    Corner(-0.62, -0.02, 188, 0.46, 0.42, 0.58),
    Corner(-0.50, -0.24, 228, 0.50, 0.30, 0.56),
    Corner(-0.08, -0.28, 262, 0.40, 0.19, 0.60),
    Corner(0.38, -0.26, 290, 0.44, 0.24, 0.60),
    Corner(-0.26, 0.04, 160, 0.20, 0.24, 0.54),
    Corner(0.22, 0.02, 30, 0.22, 0.25, 0.56),
)
CORNERS = {
    "wide": _CORNERS,
    # on a phone the lid leans closer in: the three corners it would stand in come up beside it
    "tall": (
        *_CORNERS[:3],
        Corner(0.60, 0.14, 64, 0.44, 0.42, 0.60),
        *_CORNERS[4:7],
        Corner(0.10, -0.26, 290, 0.44, 0.24, 0.46),
        _CORNERS[8],
        Corner(0.22, 0.08, 30, 0.22, 0.25, 0.56),
    ),
}
FILL = 0.565  # how high the box is filled
ROOTED = 0.26  # how far down below the box's edge each corner starts
WALL = 0.030  # paper stays this far inside the box's outer faces, up to its edge


def crumple(p: np.ndarray, seed: int, size: float, rounds: int = 9) -> np.ndarray:
    """How far paper that was crumpled and opened again stands off its plane at places p (..., 2): straight creases that cross
    each other every way, with flat faces between them."""
    dice = np.random.default_rng(seed)
    high = np.zeros(p.shape[:-1])
    q = p + 0.05 * np.stack([np.sin(p[..., 1] * 11 + seed), np.sin(p[..., 0] * 13 + 2 * seed)], -1)
    for k in range(rounds):
        a, start = dice.uniform(0, np.pi), dice.uniform(0, 9)
        step = size * dice.uniform(0.6, 1.5) * 0.80**k
        across = (q[..., 0] * np.cos(a) + q[..., 1] * np.sin(a)) / step + start
        other = (q[..., 1] * np.cos(a) - q[..., 0] * np.sin(a)) / (2.7 * step) + 2 * start
        fold = np.abs(across % 2 - 1) - 0.5
        high = high + step * 0.34 * fold * (0.35 + 0.65 * np.abs(other % 2 - 1))
    return high


def _within(p: np.ndarray) -> np.ndarray:
    """Keeps paper off the box's sides: inside them up to their edge, and above that further out the higher it is."""
    out = p.copy()
    for axis, half in ((0, BOX[0] / 2), (1, BOX[2] / 2)):
        room = half - WALL + 1.5 * np.clip(p[..., 2] - BOX_OPEN - 0.012, 0, None)
        soft = 0.12  # it bends along the side before it would touch it
        over = np.clip(np.abs(p[..., axis]) - (room - soft), 0, None)
        out[..., axis] = np.sign(p[..., axis]) * (np.abs(p[..., axis]) - over + soft * np.tanh(over / soft))
    return out


def corner(c: Corner, seed: int, spread: float = 1.0, steps: int = 90) -> np.ndarray:
    """The points of one corner of tissue, a square grid with its tip at the last point. `spread`: 0, still pressed down under
    the lid; 1, sprung open."""
    a, b = np.meshgrid(np.linspace(0, 1, steps), np.linspace(0, 1, steps))
    turn = np.radians(c.turn)
    out, along = np.array([np.cos(turn), np.sin(turn)]), np.array([-np.sin(turn), np.cos(turn)])
    length = ROOTED + c.height
    far, side = (a + b) / 2 * length, (a - b) * c.width
    # upright in the box, then further and further out over its edge
    s = np.linspace(0, length, 400)
    bend = np.radians(4 + 105 * c.lean * np.clip((s - ROOTED * 0.8) / (length - ROOTED * 0.8), 0, 1))
    reach, climb = (np.interp(far, s, np.cumsum(f(bend)) * s[1]) for f in (np.sin, np.cos))
    lean = np.interp(far, s, bend)
    flat = np.stack([side, far], -1)
    off = crumple(flat, seed, 0.17) - 0.24 * np.abs(side)  # folded along its middle, as it was in its pack
    ripple = 0.6 * crumple(flat + 3.7, seed + 50, 0.20, 6)
    level = reach - off * np.cos(lean)
    wide = side * 0.72 + ripple
    p = np.stack([c.x + out[0] * level + along[0] * wide, c.y + out[1] * level + along[1] * wide, climb + off * np.sin(lean)], -1)
    k = 0.25 + 0.75 * spread
    p = np.stack([c.x + (p[..., 0] - c.x) * k, c.y + (p[..., 1] - c.y) * k, BOX_OPEN - ROOTED + p[..., 2] * (0.35 + 0.65 * spread)], -1)
    return _within(p)


class Curl(NamedTuple):
    """A ribbon: where it starts, which way it goes and which way its width lies, and how it bends and twists along itself."""

    start: tuple[float, float, float]
    ahead: tuple[float, float, float]
    across: tuple[float, float, float]
    bends: tuple[tuple[float, float], ...]  # (how far along, 0 to 1; how sharply, 1 / metre)
    twists: tuple[tuple[float, float], ...]  # the same, in radians a metre
    length: float


def ribbon(c: Curl, steps: int = 260) -> tuple[np.ndarray, np.ndarray]:
    """The line along the middle of a ribbon, and which way its width goes at each point. It only bends the way a real one can:
    flat, never edgeways."""
    unit = lambda v: v / np.linalg.norm(v)
    ahead = unit(np.array(c.ahead, float))
    wide = unit(np.array(c.across, float) - ahead * np.dot(ahead, c.across))
    s = np.linspace(0, 1, steps)
    bend, twist = (np.interp(s, *np.array(k).T) for k in (c.bends, c.twists))
    step, at = c.length / (steps - 1), np.array(c.start, float)
    line, across = [at], [wide]
    for b, t in zip(bend[1:], twist[1:]):
        face = np.cross(wide, ahead)
        ahead = unit(ahead + face * b * step)
        wide = unit(wide + np.cross(ahead, wide) * t * step)
        wide = unit(wide - ahead * np.dot(ahead, wide))
        at = at + ahead * step
        line.append(at)
        across.append(wide)
    return np.array(line), np.array(across)
