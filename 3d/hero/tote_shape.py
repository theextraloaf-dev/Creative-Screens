"""A canvas bag as points: its two panels, a little full and creased, and its handles. Needs no Blender. Metres, round 0, 0, 0;
x across, z up, its front towards us (-y)."""

import numpy as np

WIDTH, HEIGHT = 0.80, 0.88
FULL = 0.060  # how far each panel bulges
TOP = HEIGHT / 2
HANDLE_AT, HANDLE_WIDTH, HANDLE_RISE = 0.185, 0.052, 0.40
HANDLE_FOOT = TOP - 0.085


def flat(u: np.ndarray, v: np.ndarray) -> np.ndarray:
    """Where a point lies on the cloth before it is sewn, in metres; u and v go from -1 to 1."""
    return np.stack(np.broadcast_arrays(u * WIDTH / 2, v * HEIGHT / 2), -1)


def _creases(u: np.ndarray, v: np.ndarray) -> np.ndarray:
    """Soft folds: down from the handles, which pull the cloth up, and out of the bottom corners."""
    down = np.clip((1 - v) / 2, 0, 1)
    x = u * WIDTH / 2
    folds = np.zeros(np.broadcast(u, v).shape)
    for at, lean, size, wide in ((-0.185, -0.10, 0.011, 0.030), (-0.120, 0.13, 0.008, 0.026), (0.185, 0.12, 0.012, 0.030), (0.110, -0.10, 0.007, 0.024), (0.02, 0.06, 0.006, 0.045), (-0.30, -0.02, 0.007, 0.035), (0.31, 0.03, 0.008, 0.035)):
        off = x - at - lean * down
        folds = folds + size * np.exp(-((off / (wide * (1 + 2.2 * down))) ** 2)) * np.sin(np.pi * np.clip(down * 1.25, 0, 1)) ** 0.7
    for side in (-1, 1):  # fans out of each bottom corner
        dx, dz = (1 - side * u) * WIDTH / 2, (v + 1) * HEIGHT / 2
        far, turn = np.hypot(dx, dz), np.arctan2(dz, dx)
        folds = folds + 0.0085 * np.sin(turn * 9 + side) * np.exp(-((far - 0.13) / 0.11) ** 2)
    return folds + 0.0035 * np.sin(x * 21 + v * 5) * np.sin(v * 7 - x * 6)


def panel(u: np.ndarray, v: np.ndarray, side: int) -> np.ndarray:
    """A point of the front (side -1) or the back (1) panel."""
    u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float))
    edge = (1 - np.abs(u) ** 3.2) * (1 - np.clip(-v, 0, 1) ** 5)  # sewn up at its sides and its bottom, open on top
    fold = _creases(u if side < 0 else -u, v)
    y = side * (FULL * edge * (0.62 + 0.38 * np.cos((v + 0.25) * 1.3)) + 0.002) + fold * np.clip(edge * 1.8, 0, 1) * (-side if side > 0 else 1)
    drawn = 1 - 0.030 * np.cos(np.clip(v, -1, 1) * np.pi / 2) + 0.006 * np.sin(v * 9)  # the sides are pulled in a little
    sag = 0.016 * np.cos(u * np.pi) * np.clip(v, 0, 1) ** 4  # and the hem hangs between the handles
    foot = 0.012 * np.abs(u) ** 6 * np.clip(-v, 0, 1) ** 3
    return np.stack([u * WIDTH / 2 * drawn, y, v * HEIGHT / 2 - sag * 0.6 + foot], -1)


def front(x: np.ndarray, z: np.ndarray) -> np.ndarray:
    """How far forward the front panel is at a place."""
    return panel(np.asarray(x) / (WIDTH / 2), np.asarray(z) / (HEIGHT / 2), -1)[..., 1]


def handle(side: int) -> tuple[np.ndarray, np.ndarray]:
    """The line along the front (-1) or back (1) handle, and which way its width goes: flat on the bag where it is sewn on, and
    turned square to that at the top of its bend, as webbing does."""
    a = np.linspace(0, np.pi, 90)
    lean = 0.035 if side < 0 else -0.03
    arch = np.stack([-HANDLE_AT * np.cos(a) * (1 - 0.10 * np.sin(a)) + lean * np.sin(a) ** 2, np.full(90, 0.0), TOP + 0.01 + (HANDLE_RISE + 0.03 * side) * np.sin(a) ** 0.62], 1)
    foot = np.linspace(HANDLE_FOOT, TOP, 14)[:-1]
    left = np.stack([np.full(13, -HANDLE_AT), np.zeros(13), foot], 1)
    line = np.vstack([left, arch, (left * (-1, 1, 1))[::-1]])
    sewn = np.clip((line[:, 2] - TOP) / HANDLE_RISE, 0, 1)
    y = side * np.abs(front(np.clip(line[:, 0], -HANDLE_AT, HANDLE_AT), np.minimum(line[:, 2], TOP))) + side * 0.0085
    line[:, 1] = y * (1 - 0.35 * sewn) + side * 0.05 * np.sin(np.pi * np.clip(sewn, 0, 1)) + 0.012 * sewn
    along = np.gradient(line, axis=0)
    along /= np.linalg.norm(along, axis=1, keepdims=True)
    flat_ = np.cross(along, (0, 1, 0))  # lies in the plane of the bag
    turn = 0.44 * np.pi * np.clip(sewn * 1.12, 0, 1) ** 1.6
    across = flat_ * np.cos(turn)[:, None] + np.array([0, 1.0, 0]) * np.sin(turn)[:, None]
    return line, across / np.linalg.norm(across, axis=1, keepdims=True)
