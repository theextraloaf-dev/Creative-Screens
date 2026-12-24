"""What stands in the exhibition booth and can be carried in: chairs, a table, plants, leaflets and a laptop. Each is built
round 0, 0 on the floor, facing us, and put in its place by booth.py."""

import math

import bpy
import numpy as np
from plant_shape import POT_HEIGHT, POT_RADIUS, grow
from solids import cloth, new_object, rod, slab
from studio import H, box, cyl, fin, img, mat

Material = bpy.types.Material
Object = bpy.types.Object


def ring(radius: float, n: int = 64, scale_y: float = 1.0) -> np.ndarray:
    """An outline seen from above, anticlockwise."""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    return np.stack([radius * np.cos(a), radius * scale_y * np.sin(a)], 1)


def _flow(v: np.ndarray, at: list[float], values: list[float]) -> np.ndarray:
    """A smooth line near the given points, without a kink at any of them."""
    near = np.linspace(-0.14, 0.14, 29)
    weight = 1 - np.abs(near) / 0.15
    return sum(w * np.interp(v + n, at, values) for n, w in zip(near, weight)) / weight.sum()


def chair(shell: Material, wood: Material) -> None:
    """A moulded shell that turns up into its back, on four slim splayed legs."""
    u, v = np.meshgrid(np.linspace(-1, 1, 41), np.linspace(0, 1, 73))
    y = _flow(v, [0, 0.10, 0.30, 0.50, 0.62, 0.74, 0.88, 1.0], [-0.225, -0.215, -0.07, 0.09, 0.175, 0.215, 0.24, 0.255])
    z = _flow(v, [0, 0.10, 0.30, 0.50, 0.62, 0.74, 0.88, 1.0], [0.425, 0.445, 0.435, 0.425, 0.465, 0.560, 0.680, 0.770])
    half = _flow(v, [0, 0.12, 0.5, 0.75, 1], [0.18, 0.225, 0.235, 0.22, 0.16])
    lift = _flow(v, [0, 0.15, 0.5, 0.7, 1], [0.0, 0.03, 0.10, 0.05, 0.0])  # the sides rise into low arms
    wrap = _flow(v, [0, 0.45, 0.75, 1], [0, 0.02, 0.09, 0.06])  # and the back curls round
    edge = np.abs(u) ** 2.6
    at = np.stack([u * half, y - wrap * edge, z + lift * edge], 2)
    o = cloth("shell", at, np.stack([u, v], 2), shell, 0.018)
    o.modifiers["thick"].offset = 0
    round_ = o.modifiers.new("round", "BEVEL")
    round_.width, round_.segments = 0.007, 3
    box(0, 0.0, 0.405, 0.22, 0.20, 0.022, wood, 0.008, 3)
    for sx in (-1, 1):
        for y0, y1 in ((-0.08, -0.19), (0.08, 0.21)):
            rod(np.array([(sx * 0.09, y0, 0.41), (sx * 0.205, y1, 0.0)]), np.array([0.016, 0.0095]), wood)


def table(radius: float, height: float, top: Material, leg: Material) -> None:
    """Round, on one leg with a flat disc for a foot."""
    slab(ring(radius, 96), height - 0.028, height, top, 0.010)
    cyl(0, 0, height / 2, 0.026, height - 0.03, leg, "Z", 0.004)
    cyl(0, 0, 0.011, radius * 0.62, 0.022, leg, "Z", 0.008)
    cyl(0, 0, height - 0.036, 0.09, 0.016, leg, "Z", 0.004)


def leaflets(cover: Material, page: Material) -> None:
    """Three A4 leaflets in a loose stack, the topmost with its cover up."""
    w, h = 0.21, 0.297
    u, v = np.meshgrid([0.0, 1.0], [0.0, 1.0])
    for i in range(3):
        at = np.stack([(u - 0.5) * w + 0.006 * (i - 1), (v - 0.5) * h, np.full_like(v, 0.004 + 0.005 * i)], 2)
        cloth("leaflet", at, np.stack([u, v], 2), cover if i == 2 else page, 0.0025)


def cover() -> Material:
    return img("leaflet", f"{H}art/leaflet.png", 0.3, coat=0.4)


def laptop(case: Material) -> None:
    """Open, showing what the booth's screen shows at night."""
    box(0, 0, 0.008, 0.33, 0.23, 0.014, case, 0.006, 3)
    tilt, w, h = math.radians(17), 0.33, 0.215
    c, s = math.cos(tilt), math.sin(tilt)
    lid = box(0, 0.115 + s * h / 2, 0.016 + c * h / 2, w, 0.009, h, case, 0.004, 3)
    lid.rotation_euler.x = -tilt
    u, v = np.meshgrid([0.0, 1.0], [0.0, 1.0])
    at = np.stack([(u - 0.5) * (w - 0.018), 0.115 + s * (0.009 + v * (h - 0.018)) - 0.0062, 0.016 + c * (0.009 + v * (h - 0.018))], 2)
    cloth("picture", at, np.stack([u, v], 2), img("laptop", f"{H}led.png", 0.2, emit=0.8, coat=0.5), 0.0004)


def plant(height: float, pot: Material, leaf: Material) -> None:
    """The plant of plant_shape.py in a round pot that narrows to its foot."""
    r, tall = POT_RADIUS * height, POT_HEIGHT * height
    a = np.linspace(0, 2 * np.pi, 49)
    profile = [(0.72, 0.0), (0.80, 0.02), (0.97, 0.80), (1.0, 0.97), (0.97, 1.0), (0.90, 0.99), (0.88, 0.88), (0.0, 0.88)]
    at = np.array([[(r * q * math.cos(b), r * q * math.sin(b), tall * z) for b in a] for q, z in profile])
    cloth("pot", at, np.zeros((*at.shape[:2], 2)), pot, 0.004)
    shape = grow(height)
    for line in shape.stems:
        rod(line, np.linspace(0.0085, 0.003, len(line)) * height, leaf)
    mesh = bpy.data.meshes.new("leaves")
    mesh.from_pydata(shape.leaves.tolist(), [], shape.faces.tolist())
    fin(new_object("leaves", mesh), leaf)


def greens() -> Material:
    return mat("leaf", "#3d7a3c", 0.36, coat=0.25)
