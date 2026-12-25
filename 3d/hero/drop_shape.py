"""How the lime sheet leaves the booth for the LED board: it is pulled off by its top edge, up the screen, forward under
the canopy and only then up past us, so that it goes through nothing. Needs no Blender, so test_drop_shape.py can check
that. The board (board_shape.py) uses the same way of following a line. Metres."""

import numpy as np
from booth_shape import CANOPY, ROOF
from sheet_size import WALL

X, Y, Z, WIDTH, HEIGHT = WALL
EDGE = (CANOPY.y0 - 0.20, ROOF - 0.24)  # it passes here, under the canopy's front edge: y, z
AWAY = {"wide": (-4.2, 5.0), "tall": (-4.2, 9.0)}  # where its bottom edge ends, up out of the picture: y, z
LAG = 0.14  # of the time: how much later its right side goes than its left
DRIFT = 0.30  # to our right, on its whole way
CLEAR = 0.06  # it first comes this far off the screen, out of its frame
STEPS = 60  # points on each bend of its path


def bend(*corners: tuple[float, float]) -> np.ndarray:
    """A curve from the first point to the last, pulled towards the two between them (a cubic Bezier curve)."""
    a, b, c, d = np.array(corners, float)
    t = np.linspace(0, 1, STEPS)[:, None]
    return a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t**2 * (1 - t) + d * t**3


def path(leaves: float, kind: str) -> np.ndarray:
    """The line it is pulled along, as y, z: up the screen, off it at the height `leaves`, under the canopy's edge and away."""
    (ey, ez), (ay, az) = EDGE, AWAY[kind]
    foot = [(Y, Z)]
    under = bend((Y, leaves), (Y, leaves + 0.55 * (ez - leaves) + 0.12), (ey + 0.90, ez - 0.05), (ey, ez))
    over = bend((ey, ez), (ey - 0.50, ez + 0.03), (ay + 0.80, az - 1.70), (ay, az))
    beyond = [(ay - 0.25 * HEIGHT, az + HEIGHT)]
    return np.concatenate([foot, under, over[1:], beyond])


def along(line: np.ndarray, s: np.ndarray) -> np.ndarray:
    """The points `s` metres along it."""
    at = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]
    return np.stack([np.interp(s, at, line[:, 0]), np.interp(s, at, line[:, 1])], 1)


def length(line: np.ndarray) -> float:
    """Of the way its bottom edge goes."""
    return float(np.hypot(*np.diff(line[:-1], axis=0).T).sum())


def leaving(t: float, kind: str, up: np.ndarray, across: np.ndarray) -> np.ndarray:
    """The sheet at the time t, 0 to 1. `up` and `across` say which of its points are wanted, each 0 to 1."""
    up, across = up.ravel(), across.ravel()
    q = np.clip((t - LAG * across) / (1 - LAG), 0, 1)
    gone = 2 * q**2 - q**3  # it starts from rest and is still going when it is out of sight
    columns = []
    for g in gone:
        line = path(Z + HEIGHT - 1.30 * min(1.0, 3 * float(g)), kind)
        columns.append(along(line, up * HEIGHT + g * length(line)))
    y, z = np.stack(columns, 1).transpose(2, 0, 1)
    loose = np.clip((EDGE[0] - y) / 1.5, 0, 1)  # it flutters once it is out in front
    x = X + across * WIDTH + DRIFT * gone
    y = y - CLEAR * min(1.0, 12 * t) + loose * 0.16 * np.sin(across * 5 + up[:, None] * 2 + t * 4)
    return np.stack([np.broadcast_to(x, y.shape), y, z + loose * 0.08 * np.sin(across * 6 + t * 3)], 2)


def clear(kind: str) -> float:
    """The time from which the whole sheet is out from under the canopy. Until then what stands in the booth hides parts of it."""
    line = path(Z + HEIGHT - 1.30, kind)
    out = length(np.concatenate([line[: STEPS + 1], line[-1:]])) + 0.35  # as far as the canopy's edge, and a little on
    gone = np.linspace(0, 1, 2001)
    q = float(np.interp(out / length(line), 2 * gone**2 - gone**3, gone))
    return LAG + (1 - LAG) * q
