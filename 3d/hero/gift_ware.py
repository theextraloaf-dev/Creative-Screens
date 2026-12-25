"""The gifts of hero scene 6 that are turned or cast: the mug, the steel bottle, the enamel badge and the acrylic award. Each
is built round 0, 0, 0, facing us."""

import math

import numpy as np
from gift_finish import Place, bamboo, cut_out, mark, powder, steel
from gift_forms import plate, rounded, through, torus, tube, turned
from solids import rod, sheet
from studio import box, fillet, mat

LIME, INK, WHITE = "#bbd440", "#0f141d", "#f4f4f0"
LOCKUP = 520 / 176  # the two-line mark: its width against its height


def mug() -> None:
    """White glaze outside, lime inside, a print on the front and the handle to the right."""
    r, h, wall = 0.142, 0.325, 0.0125
    glaze, inside = mat("glaze", WHITE, 0.16, coat=0.6), mat("lime glaze", LIME, 0.2, coat=0.6)
    lip = wall / 2
    a = np.linspace(0, math.pi / 2, 7)
    out = rounded([(0, 0.008), (0.094, 0.008), (0.099, 0.0), (0.109, 0.0), (r, 0.024), (r, h - lip)], [0, 0.003, 0.003, 0.004, 0.03, 0])
    out += [(r - lip + lip * math.cos(b), h - lip + lip * math.sin(b)) for b in a[1:]]
    within = [(r - lip - lip * math.sin(b), h - lip + lip * math.cos(b)) for b in a] + rounded([(r - wall, h - lip), (r - wall, 0.022), (0, 0.022)], 0.03)[1:]
    turned("mug", out, mark(glaze, "gift-mug", Place(-0.142, 0.030, 0.245, 0.2744), rough=0.24))
    turned("mug inside", within[::-1], inside)
    line = through((r - 0.012, 0, 0.262), (r + 0.040, 0, 0.270), (r + 0.092, 0, 0.236), (r + 0.106, 0, 0.170), (r + 0.084, 0, 0.104), (r + 0.036, 0, 0.066), (r - 0.012, 0, 0.066))
    t = np.linspace(-1, 1, len(line))
    foot = np.exp(-((1 - np.abs(t)) / 0.11) ** 2)[:, None]  # it widens where it joins the body
    tube("handle", line, (0, 1, 0), np.array([0.0205, 0.0125]) + foot * (0.010, 0.012), mat("handle", WHITE, 0.16, coat=0.6))


def bottle() -> None:
    """A steel bottle with a matt coat, the mark engraved up its side, and a bamboo lid with a carrying loop."""
    r = 0.112
    coat = mark(powder("coat", INK), "gift-lockup", Place(-0.0762, 0.100, 0.45, 0.45 / LOCKUP), "#dfe2e4", 0.26, 1.0, -0.0006, upright=True)
    bare, wood = steel("bottle steel", 0.22, along=2), bamboo("lid", along=0)
    turned("bottle", rounded([(0, 0.006), (0.088, 0.006), (0.094, 0), (r, 0.012), (r, 0.560), (0.066, 0.655), (0.066, 0.668)], [0, 0.004, 0.006, 0.012, 0.075, 0.03, 0], 14), coat)
    turned("neck", rounded([(0.060, 0.664), (0.0665, 0.666), (0.0665, 0.692), (0.060, 0.694)], 0.002), bare)
    turned("collar", rounded([(0.05, 0.694), (0.080, 0.694), (0.080, 0.738), (0.05, 0.738)], 0.004), bare)
    turned("lid", rounded([(0.05, 0.738), (0.082, 0.738), (0.082, 0.776), (0, 0.776)], 0.007), wood)
    a = np.linspace(0, math.pi, 40)
    loop = np.stack([0.087 * np.cos(a), -0.050 * np.sin(a) ** 0.9, 0.716 + 0.118 * np.sin(a) ** 0.8], 1)
    rod(loop, 0.0056, steel("loop", 0.16))
    for side in (-1, 1):
        rod(np.array([(side * 0.076, 0, 0.716), (side * 0.096, 0, 0.716)]), 0.011, steel("pin", 0.2))


def badge() -> None:
    """A gold badge with dark enamel: its rings and squares stand up as metal."""
    r = 0.135
    gold = mat("gold", "#e3b04b", 0.2, metal=1)
    enamel = mark(mat("enamel", INK, 0.12, coat=1), "gift-badge", Place(-r, -r, 2 * r, 2 * r), "#e9b955", 0.2, 1.0, 0.004)
    round_ = lambda k: [(k * math.cos(a), k * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 144, endpoint=False)]
    plate("badge", round_(r), -0.008, 0.012, gold, 0.004)
    plate("face", round_(r - 0.004), -0.0105, 0.0, enamel, 0)
    torus((0, -0.009, 0), r - 0.006, 0.0062, gold, steps=144)


def award() -> None:
    """A thick acrylic slab with polished edges on a dark foot; the mark is printed inside it."""
    clear = mat("acrylic", "#e9f6f2", 0.012, trans=1)
    clear.node_tree.nodes["Principled BSDF"].inputs["IOR"].default_value = 1.49
    outline = fillet([(-0.165, 0.072), (0.165, 0.072), (0.165, 0.660), (-0.165, 0.500)], [0.004, 0.004, 0.022, 0.022], 6)
    plate("slab", outline, -0.030, 0.030, clear, 0.011).modifiers["round"].segments = 1  # one flat facet all round catches the light
    lacquer = mat("foot", INK, 0.14, coat=1)
    box(0, 0, 0.036, 0.42, 0.17, 0.072, lacquer, 0.007, 4)
    box(0, -0.0855, 0.036, 0.20, 0.002, 0.030, steel("plaque", 0.3, along=0), 0.001, 2)
    frost = cut_out(mat("print", INK, 0.4), "gift-lockup", Place(0, 0, 1, 1))
    w, x, z = 0.262, 0.0, 0.300
    u, v = np.meshgrid([0.0, 1.0], [0.0, 1.0])
    sheet("print", np.stack([x + (u - 0.5) * w, 0 * u - 0.004, z + v * w / LOCKUP], 2), np.stack([u, v], 2), frost)
    stripe = mat("stripe", LIME, 0.35)
    at = lambda q, up: (q, 0.0, up)
    band = np.array([[at(-0.163, 0.175), at(0.02, 0.175), at(0.163, 0.232)], [at(-0.163, 0.214), at(0.012, 0.214), at(0.163, 0.274)]])
    sheet("stripe", band, np.zeros((2, 3, 2)), stripe)
