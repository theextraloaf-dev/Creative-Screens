"""The van's skin as plain numbers: no Blender in here, so van_skin.py (which draws its panel lines) can use it too.

A mid-size panel van of our own, not any maker's: 5.0 m long, 2.0 m high. +x is the front, z is up, metres. The skin is a
stack of level rings from the sill to the middle of the roof. Each ring has a width, a front, a back, and a place where its
side starts to bend round to the front; those numbers are smooth curves up the van, so the paint reflects cleanly.

Two flat maps are laid over it, in metres, and everything drawn on the skin is drawn on one of them:
  side (x, u)   u runs up the side and on over the roof
  nose (q, p)   q runs round each ring from the middle of the front, p up the middle of the front"""

import numpy as np

Array = np.ndarray

WHEELS = (-1.55, 1.60)  # where the axles are
WHEEL_R, WHEEL_Y = 0.352, 0.80  # a wheel's radius, and the middle of its tyre
ARCH_R = 0.415

ROWS = [
    # z, width, front, back, bend, square
    (0.270, 0.850, 2.330, -2.360, 1.60, 2.7),
    (0.330, 0.905, 2.440, -2.430, 1.57, 2.8),
    (0.450, 0.934, 2.500, -2.455, 1.53, 2.9),
    (0.600, 0.949, 2.515, -2.462, 1.50, 3.0),
    (0.780, 0.958, 2.500, -2.460, 1.46, 3.0),
    (0.920, 0.961, 2.450, -2.457, 1.42, 3.0),
    (1.010, 0.960, 2.360, -2.454, 1.38, 3.0),
    (1.080, 0.957, 2.190, -2.451, 1.34, 3.1),
    (1.145, 0.952, 1.950, -2.448, 1.28, 3.2),
    (1.205, 0.946, 1.715, -2.445, 1.20, 3.2),
    (1.300, 0.935, 1.560, -2.440, 1.11, 3.1),
    (1.450, 0.913, 1.395, -2.430, 0.98, 3.0),
    (1.600, 0.888, 1.235, -2.418, 0.83, 3.0),
    (1.740, 0.862, 1.080, -2.402, 0.69, 3.0),
    (1.830, 0.838, 0.960, -2.385, 0.57, 3.0),
    (1.900, 0.795, 0.820, -2.372, 0.43, 3.0),
    (1.950, 0.725, 0.660, -2.345, 0.28, 2.9),
    (1.980, 0.610, 0.480, -2.290, 0.12, 2.8),
    (2.000, 0.430, 0.250, -2.180, -0.08, 2.6),
    (2.011, 0.220, 0.000, -1.950, -0.30, 2.4),
    (2.015, 0.004, -0.350, -1.200, -0.56, 2.2),
]
FRONT_POW, BACK_POW, BACK_SQUARE, BACK_BEND = 2.15, 2.3, 9.0, 0.17

# the two maps' corners and sizes: x0, y0, width, height
SIDE = (-2.65, -0.05, 5.30, 2.60)
NOSE = (0.0, 0.0, 2.0, 3.95)

# pressed into the panels: the blanked-off side windows (x0, x1, z0, z1, corner), and a cup behind each door handle
BLANKS = [(-0.665, 0.125, 1.245, 1.765, 0.075), (-2.235, -0.785, 1.245, 1.765, 0.075)]
HANDLES = [(0.375, 1.070), (0.075, 1.070)]


def clamp(x: Array) -> Array:
    return np.clip(x, 0, 1)


def smooth(x: Array) -> Array:
    c = clamp(x)
    return c * c * (3 - 2 * c)


def arc(*columns: Array) -> Array:
    """How far along a line each of its points is."""
    return np.r_[0, np.cumsum(np.sqrt(sum(np.diff(c) ** 2 for c in columns)))]


def _spline(t: Array, y: Array, s: Array) -> Array:
    """A natural cubic spline through (t, y), read at s."""
    n, h = len(t), np.diff(t)
    a, b = np.eye(n), np.zeros(n)
    for i in range(1, n - 1):
        a[i, i - 1 : i + 2] = h[i - 1], 2 * (h[i - 1] + h[i]), h[i]
        b[i] = 6 * ((y[i + 1] - y[i]) / h[i] - (y[i] - y[i - 1]) / h[i - 1])
    m = np.linalg.solve(a, b)
    k = np.clip(np.searchsorted(t, s) - 1, 0, n - 2)
    u, w, g = t[k + 1] - s, s - t[k], h[k]
    bend = (m[k] * u**3 + m[k + 1] * w**3) / (6 * g)
    return bend + (y[k] / g - m[k] * g / 6) * u + (y[k + 1] / g - m[k + 1] * g / 6) * w


def _soften(y: Array, steps: int) -> Array:
    """Blurs a curve along itself, its ends held."""
    pad = 3 * steps
    k = np.exp(-0.5 * (np.arange(-pad, pad + 1) / steps) ** 2)
    ends = 2 * y[0] - y[pad:0:-1], 2 * y[-1] - y[-2 : -pad - 2 : -1]
    return np.convolve(np.r_[ends[0], y, ends[1]], k / k.sum(), "valid")


def _dense_rows(count: int = 2400) -> Array:
    rows = np.array(ROWS)
    t = arc(rows[:, 0], rows[:, 1])
    s = np.linspace(0, t[-1], count)
    return np.stack([_soften(_spline(t, rows[:, i], s), 22) for i in range(6)], 1)


RINGS = _dense_rows()
RING_Z = np.maximum.accumulate(RINGS[:, 0])
RING_U = arc(RINGS[:, 0], RINGS[:, 1])  # each ring's height on the side map
RING_P = arc(RINGS[:, 0], RINGS[:, 2])  # and on the nose map
ROOF_U = float(RING_U[-1])


def u_of(z: Array) -> Array:
    return np.interp(z, RING_Z, RING_U)


def z_of(u: Array) -> Array:
    return np.interp(u, RING_U, RING_Z)


def p_of(z: Array) -> Array:
    return np.interp(z, RING_Z, RING_P)


def row(u: Array) -> Array:
    return np.stack([np.interp(u, RING_U, RINGS[:, i]) for i in range(6)], -1)


def half_width(x: Array, u: Array) -> Array:
    """How far out the plain skin is at a place on the side map."""
    _, w, front, back, bend, square = np.moveaxis(row(u), -1, 0)
    f = clamp((x - bend) / np.maximum(front - bend, 1e-6))
    b = clamp((back + BACK_BEND - x) / BACK_BEND)
    round_front = np.maximum(1 - f**FRONT_POW, 0) ** (1 / square)
    return w * round_front * np.maximum(1 - b**BACK_POW, 0) ** (1 / BACK_SQUARE)


def ring(u: float, n_front: int = 420, n_side: int = 760, n_back: int = 90) -> tuple[Array, Array, Array]:
    """One side of a ring, from the middle of the front round to the middle of the back: x, y (0 and up), way along."""
    _, w, front, back, bend, square = row(u)
    a, b = np.linspace(0, np.pi / 2, 900), np.linspace(0, np.pi / 2, 400)
    fx, fy = bend + (front - bend) * np.cos(a) ** (2 / FRONT_POW), w * np.sin(a) ** (2 / square)
    bx = back + BACK_BEND - BACK_BEND * np.sin(b) ** (2 / BACK_POW)
    by = w * np.cos(b) ** (2 / BACK_SQUARE)
    x, y = np.r_[fx, bx], np.r_[fy, by]
    far = arc(x, y)
    c0, c1 = far[len(a) - 1], far[len(a)]
    side = np.linspace(c0, c1, n_side + 2)[1:-1]
    s = np.r_[np.linspace(0, c0, n_front), side, np.linspace(c1, far[-1], n_back)]
    return np.interp(s, far, x), np.interp(s, far, y), s


def _inside(x: Array, z: Array, box: tuple[float, ...]) -> Array:
    """How deep inside a rounded rectangle a place is (below 0: outside)."""
    x0, x1, z0, z1, r = box
    dx = np.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r
    dz = np.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + r
    return r - np.hypot(np.maximum(dx, 0), np.maximum(dz, 0)) - np.minimum(np.maximum(dx, dz), 0)


def pressed(x: Array, z: Array) -> Array:
    """What is pressed into the side panels at a place seen from the side: metres outwards."""
    d = np.zeros(np.broadcast(x, z).shape)
    body = smooth((x + 2.42) / 0.15) * smooth((2.25 - x) / 0.5)
    d -= 0.010 * smooth((z - 1.150) / 0.040) * body  # the shoulder
    away = np.ones_like(d)
    for w in WHEELS:
        away = away * smooth((np.abs(x - w) - 0.40) / 0.25)
    d += 0.013 * smooth((0.700 - z) / 0.035) * away * body  # the sill stands proud below its crease
    for box in BLANKS:
        d -= 0.0085 * smooth(_inside(x, z, box) / 0.020)
    for w in WHEELS:  # the arches swell out round the wheels
        r = np.hypot(x - w, z - WHEEL_R)
        d += 0.024 * smooth((ARCH_R + 0.115 - r) / 0.10) * smooth((z - 0.20) / 0.1)
    for hx, hz in HANDLES:
        d -= 0.022 * smooth(1.25 - 1.25 * np.hypot((x - hx) / 0.105, (z - hz) / 0.043))
    return d


def section(x: float, z0: float, off: float = 0.0, step: float = 0.004, pressings: bool = True) -> Array:
    """The van cut across at x: (y, z) up the near side from z0 and over the roof to its middle, `off` clear of the skin."""
    u = np.arange(float(u_of(z0)), ROOF_U, step)
    z = z_of(u)
    line = np.stack([-half_width(x, u) - (pressed(x, z) if pressings else 0), z], 1)
    way = np.gradient(line, axis=0)
    way /= np.linalg.norm(way, axis=1)[:, None]
    return line + np.stack([-way[:, 1], way[:, 0]], 1) * off


def nose_from_side(x: float, z: float) -> tuple[float, float]:
    """A place seen from the side (x, z), on the nose map."""
    rx, _, s = ring(float(u_of(z)))
    return float(np.interp(-x, -rx, s)), float(p_of(z))


def nose_from_front(y: float, z: float) -> tuple[float, float]:
    """A place seen from the front (y, z), on the nose map."""
    _, ry, s = ring(float(u_of(z)))
    turn = int(np.argmax(ry > 0.98 * ry.max()))
    return float(np.interp(abs(y), ry[: turn + 1], s[: turn + 1])), float(p_of(z))
