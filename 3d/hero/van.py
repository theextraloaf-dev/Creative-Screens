"""The van of hero scene 2: a mid-size panel van of our own. +x is the front, the near side faces -y.

van_shape.py is its form, van_skin.py draws its panel lines, van_paint.py its materials, van_body.py makes the meshes,
van_wheel.py a wheel; here they are put together, with the fittings. drive() rolls it along."""

import math
from dataclasses import dataclass

import bpy
import numpy as np
import van_paint
import van_shape as V
import van_wheel
from mathutils import Vector
from studio import box, cyl, fin, mat
from van_body import Skin

Array = np.ndarray
Object = bpy.types.Object
Material = bpy.types.Material


@dataclass(frozen=True)
class Van:
    root: Object
    body: Object  # all but the wheels, so that it can lean on its springs
    wheels: tuple[Object, ...]
    livery: bpy.types.NodeSocket  # how far forward from the back the print has come, x in metres

    def drive(self, metres: float, lean: float = 0.0) -> None:
        """Rolls it forward from where it stood, its wheels turning with the ground. `lean`: degrees the nose is up."""
        self.root.location.x = metres
        self.body.rotation_euler.y = -math.radians(lean)
        for w in self.wheels:
            w.rotation_euler.y = metres / V.WHEEL_R


def tube(name: str, points: list | Array, radius: float, material: Material, squash: float = 1.0) -> Object:
    """A rod along a line of points. `squash` flattens it top to bottom."""
    c = bpy.data.curves.new(name, "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = "3D", radius, 5, True
    s = c.splines.new("POLY")
    s.points.add(len(points) - 1)
    middle = Vector(np.mean(np.array(points), 0))
    for at, p in zip(s.points, points):
        d = Vector(p) - middle
        at.co = (d.x, d.y, d.z / squash, 1)
    s.use_smooth = True
    o = bpy.data.objects.new(name, c)
    bpy.context.collection.objects.link(o)
    o.location, o.scale.z = middle, squash
    c.materials.append(material)
    return o


def blob(name: str, at: tuple, size: tuple, material: Material, square: float = 3.5, taper: float = 0.0, rot: tuple = (0, 0, 0)) -> Object:
    """A soft-cornered solid: between a ball and a box. `taper` narrows its top."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=1)
    o = bpy.context.object
    o.name = name
    for v in o.data.vertices:
        c = v.co
        k = (abs(c.x) ** square + abs(c.y) ** square + abs(c.z) ** square) ** (-1 / square)
        narrow = 1 - taper * c.z * k
        v.co = (c.x * k * size[0] / 2 * narrow, c.y * k * size[1] / 2 * narrow, c.z * k * size[2] / 2)
    o.location, o.rotation_euler = at, rot
    return fin(o, material)


def _openings(skin: Skin) -> None:
    """Glass in the doors and the screen, lenses over the lamps, and what lies behind each."""
    x, y, z = np.moveaxis(skin.at, 2, 0)
    q, p = skin.nose[..., 0], skin.nose[..., 1]
    doors = (x > 0.24) & (x < 1.27) & (z > 1.20) & (z < 1.79) & (np.abs(y) > 0.5) & (q > 0.5)
    skin.piece("doorglass", van_paint.glass("doorglass", "#07090b", 0.62), -0.006, doors)
    front = (p > V.p_of(1.19)) & (p < V.p_of(1.87)) & (np.abs(y) < 0.86) & (q < 1.05) & (x > 0.6)
    screen = van_paint.glass("screen", "#07090b", 0.66)
    van_paint.screen_border(screen)
    skin.piece("screen", screen, -0.006, front)

    lamp = (q > 0.46) & (q < 1.12) & (p > V.p_of(0.79)) & (p < V.p_of(1.055)) & (x > 1.7)
    skin.piece("lens", van_paint.glass("lens", "#dfe6ec", 0.94), -0.002, lamp)
    skin.piece("bucket", mat("bucket", "#23272d", 0.18, metal=0.7, coat=1), -0.060, lamp)
    mesh = mat("mesh", "#08090b", 0.45)
    skin.piece("grille", mesh, -0.045, (q < 0.62) & (p > V.p_of(0.84)) & (p < V.p_of(0.965)))
    skin.piece("mouth", mesh, -0.060, (q < 1.0) & (p > V.p_of(0.37)) & (p < V.p_of(0.565)))


def _lamps(skin: Skin) -> None:
    chrome = mat("chrome", "#e4e8ec", 0.06, metal=1)
    white = mat("daylight", "#f4f8ff", 0.2, emit=7)
    amber = mat("amber", "#ff8a1a", 0.25, coat=1, emit=0.5)
    beam = mat("beam", "#9fb0c4", 0.03, metal=0.6, coat=1, emit=0.35)
    line = [("y", 0.572, 0.868), ("y", 0.68, 0.855), ("y", 0.780, 0.845), ("x", 2.100, 0.893), ("x", 2.035, 0.945), ("x", 1.985, 1.010)]
    flat = np.array([V.nose_from_front(a, h) if by == "y" else V.nose_from_side(a, h) for by, a, h in line])
    s = V.arc(flat[:, 0], flat[:, 1])
    t = np.linspace(0, s[-1], 60)
    way = np.stack([V._soften(np.interp(t, s, flat[:, k]), 4) for k in (0, 1)], 1)
    for far in (False, True):
        tube("daylight", [skin.on_nose(a, b, -0.016, far) for a, b in way], 0.0062, white)
        for y, z, r in ((0.655, 0.920, 0.040), (0.775, 0.928, 0.043)):
            c = skin.on_nose(*V.nose_from_front(y, z), -0.045, far)
            cyl(*c, r + 0.007, 0.05, chrome, "X", 0.004)
            cyl(c[0] + 0.004, c[1], c[2], r, 0.05, mat("dish", "#0c0e12", 0.15, coat=1), "X", 0.004)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r * 0.86, location=(c[0] + 0.012, c[1], c[2]))
            fin(bpy.context.object, beam)
        a = [skin.on_nose(*V.nose_from_side(px, pz), -0.022, far) for px, pz in ((2.075, 0.965), (2.045, 0.985), (2.01, 1.005))]
        tube("indicator", a, 0.008, amber)
        c = skin.on_nose(*V.nose_from_front(0.765, 0.480), -0.030, far)
        cyl(*c, 0.040, 0.03, chrome, "X", 0.006)
        cyl(c[0] + 0.008, c[1], c[2], 0.034, 0.03, beam, "X", 0.01)


def _front(skin: Skin) -> None:
    satin, black = mat("satin", "#b9bfc6", 0.22, metal=1), mat("gloss", "#0a0c0f", 0.12, coat=1)
    for z, m, r in ((0.884, black, 0.010), (0.926, satin, 0.0085)):
        edge = V.nose_from_front(0.505, z)[0]
        both = [skin.on_nose(a, float(V.p_of(z)), -0.012, a_far) for a_far, a in [(False, a) for a in np.linspace(edge, 0, 40)] + [(True, a) for a in np.linspace(0.01, edge, 40)]]
        tube("slat", both, r, m, 0.7)
    for z in (0.440, 0.475, 0.510):
        edge = V.nose_from_front(0.60, z)[0]
        both = [skin.on_nose(a, float(V.p_of(z)), -0.030, f) for f, a in [(False, a) for a in np.linspace(edge, 0, 40)] + [(True, a) for a in np.linspace(0.01, edge, 40)]]
        tube("bar", both, 0.008, black)
    box(2.503, 0, 0.690, 0.024, 0.545, 0.130, mat("holder", "#121418", 0.5), 0.006)
    box(2.514, 0, 0.690, 0.012, 0.52, 0.112, mat("plate", "#eef0f1", 0.35), 0.003)
    # wipers, lying in the tray
    rubber = mat("rubber", "#0b0c0e", 0.55)
    for y0, y1 in ((0.62, -0.02), (0.02, -0.66)):
        a = [skin.on_nose(*V.nose_from_front(y, 1.232 + 0.020 * abs(y)), 0.014, y > 0) for y in np.linspace(y0, y1, 24)]
        tube("wiper", a, 0.0075, rubber)


def _fittings(skin: Skin) -> None:
    black, dark = mat("trim", "#15181c", 0.42), mat("cup", "#0d0f12", 0.4)

    def handle(x: float, hx: float, hz: float) -> Array:
        """A bar across the cup, its ends turned in to the door."""
        ends = [skin.on(hx + d, hz + 0.004, 0) for d in (-0.115, 0.115)]
        t = (x - hx + 0.115) / 0.23
        return ends[0] * (1 - t) + ends[1] * t + np.array([0, -0.026 + 0.030 * abs((x - hx) / 0.095) ** 5, 0])

    for hx, hz in V.HANDLES:
        for side in (-1, 1):
            a = [(handle(x, hx, hz)) * np.array([1, -side, 1]) for x in np.linspace(hx - 0.095, hx + 0.095, 40)]
            tube("handle", a, 0.0145, black, 1.15)
    for side in (-1, 1):
        blob("mirrorfoot", (1.105, side * 0.955, 1.262), (0.15, 0.10, 0.060), black, 3)
        tube("mirrorarm", [(1.105, side * 0.955, 1.265), (1.100, side * 1.020, 1.300), (1.090, side * 1.070, 1.345)], 0.024, black)
        blob("mirror", (1.085, side * 1.115, 1.425), (0.135, 0.205, 0.275), black, 3.6, 0.10, (0, 0, side * -0.12))
        blob("mirrorcap", (1.098, side * 1.116, 1.478), (0.132, 0.209, 0.172), mat("cap", "#e6e8ea", 0.3, coat=1), 3.8, 0.10, (0, 0, side * -0.12))
        blob("repeater", (1.150, side * 1.165, 1.398), (0.030, 0.105, 0.020), mat("repeat", "#ff9a2e", 0.15, coat=1, emit=0.25), 3, 0, (0, 0, side * -0.30))
    tube("aerial", [(0.34, 0, 2.00), (0.20, 0, 2.075), (0.03, 0, 2.17)], 0.0045, black)
    blob("aerialfoot", (0.345, 0, 2.005), (0.09, 0.05, 0.035), dark, 2.5)
    # tail lamps up the back corners
    x, y, z = np.moveaxis(skin.at, 2, 0)
    corner = (x < -2.345) & (np.abs(y) > 0.70)
    red = mat("taillamp", "#b00d1e", 0.08, coat=1, emit=0.55)
    skin.piece("tail", mat("tailback", "#14060a", 0.2, coat=1), 0.0035, corner & (z > 0.965) & (z < 1.655))
    for z0, z1, m in ((0.985, 1.13, red), (1.155, 1.215, mat("tailclear", "#e9edf0", 0.1, coat=1)), (1.24, 1.635, red)):
        skin.piece("taillens", m, 0.0075, corner & (z > z0) & (z < z1))
    # the back doors, seldom seen
    line = mat("shut", "#050607", 0.6)
    box(-2.460, 0, 1.18, 0.012, 0.008, 1.28, line, 0.001)
    box(-2.464, 0, 0.80, 0.014, 0.52, 0.112, mat("plate2", "#eef0f1", 0.35), 0.005)
    # arches: a black lip that follows the skin, and a dark well behind
    well = mat("well", "#07080a", 0.85)
    for w in V.WHEELS:
        lip = []
        for t in np.linspace(-0.12, math.pi + 0.12, 90):
            px, pz = w + V.ARCH_R * math.cos(t), V.WHEEL_R + V.ARCH_R * math.sin(t)
            lip.append(skin.on(px, max(pz, 0.275), -0.004))
        for side in (1, -1):
            tube("lip", [p * np.array([1, side, 1]) for p in lip], 0.0085, black)
        top = [(w + (V.ARCH_R + 0.012) * math.cos(t), V.WHEEL_R + (V.ARCH_R + 0.012) * math.sin(t)) for t in np.linspace(0, math.pi, 72)]
        roof = [(x, z) for x, z in [(w + V.ARCH_R + 0.012, 0.28), *top, (w - V.ARCH_R - 0.012, 0.28)]]
        n = len(roof)
        tunnel = bpy.data.meshes.new("well")
        tunnel.from_pydata([(x, y, z) for y in (-0.93, 0.93) for x, z in roof], [], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)])
        tunnel.materials.append(well)
        bpy.context.collection.objects.link(bpy.data.objects.new("well", tunnel))
        box(w, 0, 0.52, 0.84, 1.16, 0.46, well, 0.01)
    box(0.025, 0, 0.33, 2.28, 1.62, 0.11, well, 0.02)
    box(-2.18, 0, 0.34, 0.36, 1.50, 0.10, well, 0.03)


def _inside(skin: Skin) -> None:
    cloth, soft, dark = mat("cloth", "#24282e", 0.85), mat("dash", "#1a1d22", 0.6), mat("cabin", "#0d0f12", 0.8)
    box(0.13, 0, 1.12, 0.03, 1.62, 1.36, dark, 0.01)  # the wall behind the seats
    box(0.75, 0, 0.62, 1.3, 1.6, 0.05, dark, 0.01)
    blob("dash", (1.33, 0, 1.08), (0.52, 1.62, 0.34), soft, 4)
    for y in (-0.42, 0.42):
        blob("seat", (0.50, y, 0.86), (0.50, 0.50, 0.18), cloth, 3.5)
        blob("back", (0.29, y, 1.18), (0.16, 0.48, 0.66), cloth, 3.5, 0.10, (0, -0.16, 0))
        blob("rest", (0.215, y, 1.585), (0.10, 0.27, 0.19), cloth, 3.2, 0.05, (0, -0.12, 0))
        for d in (-0.06, 0.06):
            cyl(0.228, y + d, 1.49, 0.007, 0.14, dark, "Z", 0.001, 16)
    bpy.ops.mesh.primitive_torus_add(location=(0.98, 0.42, 1.19), rotation=(0, 1.12, 0), major_radius=0.185, minor_radius=0.015, major_segments=72)
    fin(bpy.context.object, dark)
    blob("boss", (0.99, 0.42, 1.185), (0.14, 0.13, 0.05), dark, 3, 0, (0, 1.12, 0))
    for side in (-1, 1):  # inner door tops
        box(0.75, side * 0.865, 1.215, 0.98, 0.05, 0.03, soft, 0.012)


def _wheels(root: Object) -> tuple[Object, ...]:
    turning, brake = van_wheel.build()
    hubs = []
    for w in V.WHEELS:
        for side in (1, -1):
            still = bpy.data.objects.new("axle", None)
            spin = bpy.data.objects.new("spin", None)
            for e in (still, spin):
                bpy.context.collection.objects.link(e)
                e.parent, e.location = root, (w, -side * (V.WHEEL_Y + 0.012), V.WHEEL_R)
            for parts, on in ((turning, spin), (brake, still)):
                for p in parts:
                    o = bpy.data.objects.new(p.name, p.data)
                    bpy.context.collection.objects.link(o)
                    o.parent = on
                    o.scale.y = side
            hubs.append(spin)
    for o in turning + brake:
        bpy.data.objects.remove(o)
    return tuple(hubs)


def build(livery: str | None = None) -> Van:
    """The whole van, standing at the origin. `livery` is a picture on the side map to print on it (van_skin.py)."""
    root, body = (bpy.data.objects.new(n, None) for n in ("van", "sprung"))
    for e in (root, body):
        bpy.context.collection.objects.link(e)
    body.parent, body.location = root, (0, 0, V.WHEEL_R)
    before = set(bpy.data.objects)
    skin = Skin()
    paint, way = van_paint.bodywork(livery)
    skin.piece("body", paint)
    for part in (_openings, _lamps, _front, _fittings, _inside):
        part(skin)
    for o in set(bpy.data.objects) - before:
        o.parent = body
        o.location.z -= V.WHEEL_R
    return Van(root, body, _wheels(root), way)
