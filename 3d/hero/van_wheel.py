"""One wheel of the van, built once and used four times. Its axle lies along y and its face looks to -y."""

import math

import bpy
import numpy as np
import van_shape as V
from mathutils import Matrix
from studio import mat

Array = np.ndarray
SPOKES = 5  # pairs
RIM = 1.115  # the rim, the spokes and the hub are drawn for a 16 inch wheel; this makes it a 17


def turned(name: str, profile: Array, material: bpy.types.Material, steps: int = 360, dent: Array | None = None) -> bpy.types.Object:
    """A shape turned on a lathe: profile is (radius, y) from the outer face in. `dent` (steps, points) cuts into it."""
    n = len(profile)
    a = np.linspace(0, 2 * np.pi, steps, endpoint=False)[:, None]
    r = profile[None, :, 0] - (0 if dent is None else dent)
    points = np.stack([r * np.cos(a), np.broadcast_to(profile[None, :, 1], (steps, n)), r * np.sin(a)], 2).reshape(-1, 3)
    i = np.arange(steps * n).reshape(steps, n)
    j = np.roll(i, -1, 0)
    quads = np.stack([i[:, :-1], j[:, :-1], j[:, 1:], i[:, 1:]], 2).reshape(-1, 4)
    return _mesh(name, points, quads, material)


def _mesh(name: str, points: Array, quads: Array, material: bpy.types.Material) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points.tolist(), [], quads.tolist())
    mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), bool))
    mesh.update()
    mesh.materials.append(material)
    thing = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(thing)
    return thing


def _fine(points: list[tuple[float, float]], step: float = 0.0012) -> Array:
    p = np.array(points)
    s = V.arc(p[:, 0], p[:, 1])
    t = np.arange(0, s[-1], step)
    q = np.stack([np.interp(t, s, p[:, k]) for k in (0, 1)], 1)
    k = np.ones(9) / 9
    soft = np.stack([np.convolve(np.pad(q[:, c], 4, "edge"), k, "valid") for c in (0, 1)], 1)
    return soft


def tyre() -> bpy.types.Object:
    R = V.WHEEL_R
    half = [(0.230, -0.088), (0.235, -0.101), (0.245, -0.107), (0.264, -0.1115), (0.290, -0.1125), (0.311, -0.1095), (0.313, -0.1115), (0.318, -0.1110),
            (0.320, -0.1080), (0.333, -0.1010), (0.343, -0.0900), (R - 0.0025, -0.0730), (R, -0.0450), (R + 0.0005, 0)]
    p = _fine(half + [(r, -y) for r, y in half[-2::-1]], 0.0018)
    steps = 1080
    a = np.linspace(0, 2 * np.pi, steps, endpoint=False)[:, None]
    r, y = p[None, :, 0], p[None, :, 1]
    tread = V.smooth((r - 0.329) / 0.012)
    lines = sum(V.smooth(1.6 - np.abs(y - c) / 0.0035) for c in (-0.062, -0.022, 0.022, 0.062))
    blocks = V.smooth((np.cos(a * 64 + np.abs(y) * 26) - 0.80) / 0.10) * V.smooth((np.abs(y) - 0.060) / 0.004)
    sipes = V.smooth((np.cos(a * 128 + y * 60) - 0.95) / 0.03) * V.smooth((0.058 - np.abs(y)) / 0.004)
    dent = tread * (0.0065 * V.clamp(lines) + 0.0055 * blocks + 0.003 * sipes)
    # raised marks on the wall, in two arcs, too small to read
    wall = V.smooth((r - 0.268) / 0.002) * V.smooth((0.288 - r) / 0.002) * (y < 0)
    marks = V.smooth((np.sin(a * 61) + 0.7 * np.sin(a * 97 + 1) + 0.6 * np.sin(a * 149 + r * 900)) / 0.25) * V.smooth((np.cos(2 * a) - 0.55) / 0.02)
    thing = turned("tyre", p, mat("tyre", "#15171a", 0.62, bump=0.12), steps, dent)
    co = np.empty(steps * len(p) * 3, "f")
    thing.data.vertices.foreach_get("co", co)
    co = co.reshape(steps, len(p), 3)
    co[..., 1] -= 0.0014 * wall * marks
    thing.data.vertices.foreach_set("co", co.reshape(-1))
    return thing


def face(material: bpy.types.Material) -> bpy.types.Object:
    """The spokes: a dished disc with rounded bars standing on it and nothing between them."""
    r = np.linspace(0.024, 0.2005, 140)[None, :]
    steps = 1440
    a = np.linspace(0, 2 * np.pi, steps, endpoint=False)[:, None]
    k = (r - 0.05) / 0.15
    turn = 2 * np.pi / SPOKES
    near = (a + turn / 2) % turn - turn / 2
    apart = 0.17 + 0.085 * V.clamp(k)  # each pair starts together at the hub and opens towards the rim
    thick = 0.0148 - 0.0040 * V.clamp(k)
    bar = np.minimum(np.abs(near - apart), np.abs(near + apart)) * r - thick
    hub = r - 0.066 - 0.006 * np.cos(SPOKES * a)
    rim = 0.1915 - r
    soft = 0.006  # where bars meet the hub and the rim they flow together
    d = -soft * np.log(sum(np.exp(-np.clip(v / soft, -60, 60)) for v in (bar, hub + 0 * bar, rim + 0 * bar)))
    dish = -0.092 + 0.016 * np.cos(np.pi * V.clamp((r - 0.05) / 0.13)) ** 2 + 0.010 * V.smooth(1 - r / 0.07)
    round_ = 1 - np.sqrt(np.maximum(0, 1 - V.clamp((d + 0.0065) / 0.0075) ** 2))
    y = dish + 0.010 * round_ + 0.036 * V.smooth((d - 0.0005) / 0.0030)
    points = np.stack([r * np.cos(a), y, r * np.sin(a)], 2)
    n = r.shape[1]
    i = np.arange(steps * n).reshape(steps, n)
    j = np.roll(i, -1, 0)
    quads = np.stack([i[:, :-1], j[:, :-1], j[:, 1:], i[:, 1:]], 2)
    keep = (d < 0.0036)[:, :-1]
    return _mesh("spokes", points.reshape(-1, 3), quads[keep], material)


def build() -> tuple[list[bpy.types.Object], list[bpy.types.Object]]:
    """The parts that turn, and the brake behind them, which does not."""
    silver = mat("alloy", "#c9cdd2", 0.24, metal=0.85, coat=1)
    barrel = mat("barrel", "#5c6066", 0.35, metal=0.9)
    dark = mat("hubdark", "#0c0e11", 0.45)
    iron = mat("disc", "#8d9196", 0.28, metal=1)
    turning = [tyre(), face(silver)]
    lip = [(0.1925, -0.060), (0.1935, -0.090), (0.1975, -0.0985), (0.2030, -0.1020), (0.2085, -0.1010), (0.2110, -0.0960), (0.2115, -0.0850)]
    turning.append(turned("lip", _fine(lip, 0.0008), silver))
    turning.append(turned("barrel", _fine([(0.2000, -0.085), (0.1880, -0.070), (0.1830, -0.030), (0.1860, 0.05), (0.2050, 0.095)]), barrel))
    turning.append(turned("cap", _fine([(0.0325, -0.080), (0.0325, -0.0935), (0.0300, -0.0965), (0.0200, -0.0985), (0.0005, -0.0990)], 0.0006), dark))
    turning.append(turned("capring", _fine([(0.0345, -0.080), (0.0345, -0.0940), (0.0325, -0.0955), (0.0315, -0.0930)], 0.0005), silver))
    for k in range(5):  # wheel nuts, sunk between the pairs
        t = (k + 0.5) * math.tau / 5
        nut = turned(f"nut{k}", _fine([(0.0085, -0.05), (0.0085, -0.0860), (0.0070, -0.0885), (0.0005, -0.0890)], 0.0006), dark, 24)
        nut.data.transform(Matrix.Translation((0.052 * math.cos(t), -0.0005, 0.052 * math.sin(t))))
        turning.append(nut)
    for o in turning[1:]:
        o.data.transform(Matrix.Diagonal((RIM, 1, RIM, 1)))
    brake = [turned("disc", _fine([(0.060, -0.020), (0.070, -0.034), (0.156, -0.034), (0.1565, -0.012), (0.07, -0.012)]), iron)]
    brake.append(turned("hubback", _fine([(0.001, -0.048), (0.058, -0.046), (0.062, -0.01)]), dark, 96))
    return turning, brake
