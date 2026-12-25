"""A six-panel cap as points: its crown, its seams and its peak. Needs no Blender. Metres, about three times life size; it faces
us (its peak comes towards us, along -y), and the edge of its crown lies round 0, 0, 0, arched up over the peak."""

import numpy as np

HALF_WIDTH, HALF_LENGTH, HEIGHT = 0.255, 0.300, 0.325
SEAMS = np.radians(np.arange(0, 360, 60))  # one in the middle of the front
PANEL = np.pi / 3
PEAK_TURN = np.radians(76)  # the peak is sewn on this far to each side
PEAK_LENGTH = 0.225
PEAK_FLARE = 0.034  # its sides swing out this far before they run back into the crown
ARCH = 0.072  # the peak is bent: its middle is this much higher than its ends
SLOPE = 0.24  # how steeply it goes down towards its edge
MARK_WIDTH, MARK_FOOT = 0.255, 0.22  # the mark on its front: how wide, and how far up the crown it starts
MARK_HEIGHT = MARK_WIDTH * 176 / 520  # as its artwork


def _arch(x: np.ndarray) -> np.ndarray:
    """How high the bent peak, and the crown's edge above it, stands this far from the middle."""
    return ARCH * np.clip(1 - (x / (HALF_WIDTH * np.sin(PEAK_TURN))) ** 2, 0, 1) ** 1.3


def _creases(turn: np.ndarray, up: np.ndarray) -> np.ndarray:
    """The cloth is not quite even; the front, stiffened from behind, is the smoothest."""
    soft = 0.35 + 0.65 * (1 - np.cos(turn)) / 2
    return soft * (0.0030 * np.sin(5 * turn + 9 * up + 0.7) * np.sin(3 * turn - 7 * up) + 0.0016 * np.sin(11 * turn + 4 * up))


def _from_seam(turn: np.ndarray) -> np.ndarray:
    """How far round it is to the nearest seam."""
    return np.abs((turn + PANEL / 2) % PANEL - PANEL / 2)


def crown(turn: np.ndarray, up: np.ndarray, out: float | np.ndarray = 0.0) -> np.ndarray:
    """Where a point of the crown is: `turn` round it from the middle of its front, `up` from its edge, 0, to its top, 1.
    `out` lifts it off the cloth."""
    turn, up = np.broadcast_arrays(np.asarray(turn, float), np.asarray(up, float))
    front = (1 + np.cos(turn)) / 2
    a = up * np.pi / 2
    # it leans in from its edge all round; the front stands up straightest
    reach = np.cos(a) ** (0.86 - 0.26 * front**2)
    # each panel is a little full, and drawn in where it is sewn to the next
    full = 0.0065 * (1 - np.exp(-((_from_seam(turn) / 0.11) ** 2))) * np.sin(np.clip(up * 1.1, 0, 1) * np.pi) ** 0.6
    fold = 1 + (full + _creases(turn, up) * np.sin(np.pi * np.clip(up, 0, 1)) + out) / HALF_WIDTH
    x = HALF_WIDTH * reach * fold * np.sin(turn)
    y = -HALF_LENGTH * reach * fold * np.cos(turn) + 0.022 * up**2
    over_peak = np.where(np.cos(turn) > 0, _arch(HALF_WIDTH * np.sin(turn)), 0) * (1 - up) ** 2
    return np.stack([x, y, HEIGHT * np.sin(a) * (1 + out / HEIGHT) + over_peak], -1)


def outward(turn: np.ndarray, up: np.ndarray) -> np.ndarray:
    """The way out of the cloth at a point of the crown."""
    step = 1e-3
    across = crown(turn + step, up) - crown(turn - step, up)
    rise = crown(turn, np.minimum(up + step, 0.999)) - crown(turn, np.maximum(up - step, 0))
    n = np.cross(across, rise)
    return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)


def turns() -> np.ndarray:
    """Steps round the crown, with two at every seam, a hair apart: there the weave of one panel ends and the next begins."""
    seams = np.arange(-3, 4) * PANEL
    even = np.linspace(-np.pi, np.pi, 361)
    even = even[np.abs(even[:, None] - seams).min(1) > 1e-3]
    beside = np.concatenate([seams[1:] - 1e-4, seams[:-1] + 1e-4])
    return np.sort(np.concatenate([even, beside, [-np.pi, np.pi]]))


def on_front(across: np.ndarray, rise: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """The turn and up of a point of the mark: so many metres to the right of the front's middle, and up from the mark's foot,
    measured on the cloth."""
    n = 721
    around, ups = np.linspace(-0.9, 0.9, n), np.linspace(0, 0.9, n)
    x_at = crown(around, np.full(n, MARK_FOOT + 0.12))[:, 0]
    up_at = np.r_[0, np.cumsum(np.linalg.norm(np.diff(crown(np.zeros(n), ups), axis=0), axis=1))]
    return np.interp(across, x_at, around), np.interp(np.interp(MARK_FOOT, ups, up_at) + rise, up_at, ups)


def weave(turn: np.ndarray, up: np.ndarray) -> np.ndarray:
    """Where the points of a grid (rows upwards) lie on the cloth each panel was cut from, in metres: the weave runs straight up
    the middle of every panel, as it does on a sewn cap."""
    p = crown(turn, up)
    middle = (np.floor(turn / PANEL) + 0.5) * PANEL
    rise = np.linalg.norm(np.diff(p, axis=0, prepend=p[:1]), axis=-1)
    return np.stack([(turn - middle) * np.linalg.norm(p[..., :2], axis=-1), np.cumsum(rise, axis=0)], -1)


def _brim(across: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """The peak from above: where it is sewn on, and its outer edge; `across` from its left end, -1, to its right one, 1."""
    inner = crown(across * PEAK_TURN, np.zeros_like(across), -0.004)[..., :2]
    ends = -HALF_LENGTH * np.cos(PEAK_TURN)
    a = across * np.pi / 2
    deep = HALF_LENGTH + ends + PEAK_LENGTH
    wide = HALF_WIDTH * np.sin(PEAK_TURN) + PEAK_FLARE * np.sin(2 * np.abs(a)) ** 1.5
    outer = np.stack([wide * np.sign(a) * np.abs(np.sin(a)) ** 0.88, ends - deep * np.cos(a) ** 0.80], -1)
    return inner, outer


def peak(across: np.ndarray, out: np.ndarray) -> np.ndarray:
    """Where a point of the peak is: `across` as in _brim, `out` from the crown, 0, to its edge, 1."""
    across, out = np.broadcast_arrays(np.asarray(across, float), np.asarray(out, float))
    inner, outer = _brim(across)
    flat = inner + (outer - inner) * out[..., None]
    far = np.linalg.norm(flat - inner, axis=-1)
    return np.concatenate([flat, (_arch(flat[..., 0]) - SLOPE * far)[..., None]], -1)


def peak_row(across: np.ndarray, inside: float) -> np.ndarray:
    """A line on the peak that follows its outer edge, `inside` metres from it at the front and closer to it towards the ends;
    it stops where the crown begins."""
    inner, outer = _brim(across)
    wide = np.linalg.norm(outer - inner, axis=-1)
    there = wide > inside + 0.012
    return peak(across[there], 1 - inside / wide[there])
