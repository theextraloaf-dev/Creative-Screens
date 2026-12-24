"""Hero scenes 4 and 5: an exhibition booth with a kiosk in front. By day the screen in its back wall is the lime sheet; with
the lights down that screen is an LED wall and the booth's own lights glow. The layout is in booth_shape.py, the kiosk's
artwork in art_booth.py. build() returns the parts that arrive while the booth is set up, and what glows at night."""

from collections.abc import Callable
import math
from typing import NamedTuple

import booth_props as props
import booth_shape as B
import bpy
from booth_wood import oak, planks
from mathutils import Matrix, Vector
import numpy as np
from sheet_size import WALL
from solids import cloth, slab
from stand import led, letters
from studio import H, box, cyl, fillet, img, light, mat, prism

Material = bpy.types.Material
Object = bpy.types.Object
Socket = bpy.types.NodeSocket

TAKES = 0.28  # how much of the scene's time one part needs to arrive


class Part(NamedTuple):
    """Something that arrives: after `wait` it grows out of the point `root` along the axes of `grow`, or, with no root,
    comes in from as far off as `way` and bounces once."""

    objects: list[Object]
    wait: float
    root: tuple[float, float, float] | None = None
    grow: tuple[float, float, float] = (0, 0, 1)
    way: tuple[float, float, float] = (0, 0, 0)

    def moved(self, k: float) -> Matrix:
        """How it is moved when it is k of the way there: 0 at the start, 1 in place, a little over 1 as it swings past."""
        if self.root is None:
            return Matrix.Translation(Vector(self.way) * abs(1 - k))
        at = Matrix.Translation(self.root)
        return at @ Matrix.Diagonal([max(0.002, 1 + g * (k - 1)) for g in self.grow] + [1]) @ at.inverted()


class Booth(NamedTuple):
    parts: list[Part]
    screen: Socket  # how bright the LED wall is
    night: list[tuple[Socket, float]]  # what glows when the lights are down, and how strongly


class Finish(NamedTuple):
    """What the booth is made of."""

    white: Material
    ink: Material
    pink: Material
    oak: Material
    oak_flat: Material
    steel: Material
    leaf: Material
    face: Material  # these four are lit
    lens: Material
    warm: Material
    edge: Material


def _finish() -> Finish:
    return Finish(
        white=mat("white", "#f0f1ee", 0.42, coat=0.2),
        ink=mat("dark", "#12161f", 0.42, coat=0.3),
        pink=mat("pink", "#ff2d62", 0.42, coat=0.3),
        oak=oak("oak"),
        oak_flat=oak("oak flat", 0),
        steel=mat("grey", "#b9bec3", 0.26, metal=1),
        leaf=props.greens(),
        face=mat("face", "#ffffff", 0.3, coat=0.4, emit=0.001),
        lens=mat("lens", "#fff4da", 0.2, emit=1.0),
        warm=mat("warm", "#ffe2b4", 0.3, emit=1.6),
        edge=mat("glow", "#bbd440", 0.4, emit=0.001),
    )


def _strength(m: Material) -> Socket:
    return m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]


def _lit_print(name: str) -> Material:
    """A print that can also be lit from behind."""
    m = img(name, f"{H}art/{name}.png", 0.5, coat=0.06)
    nt = m.node_tree
    picture = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    nt.links.new(picture.outputs[0], nt.nodes["Principled BSDF"].inputs["Emission Color"])
    _strength(m).default_value = 0
    return m


def _made(build: Callable[..., None], *args: object, at: Matrix | None = None) -> list[Object]:
    """Everything a builder makes, moved to its place."""
    before = set(bpy.data.objects)
    build(*args)
    bpy.context.view_layer.update()
    new = [o for o in bpy.data.objects if o not in before]
    for o in new if at else ():
        o.matrix_world = at @ o.matrix_world
    return new


def _place(x: float, y: float, z: float, turn: float = 0, size: float = 1) -> Matrix:
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Scale(size, 4)


def _block(b: B.Block, m: Material, bevel: float = 0.006) -> Object:
    return box((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2, b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0, m, bevel, 3)


# ---- always there: the floor, and the back wall with the screen in it
def _shell(f: Finish) -> None:
    p, w = B.PLATFORM, B.BACK
    _block(p._replace(z1=p.z1 - 0.012), f.white, 0.008)
    _block(B.Block(p.x0 + 0.03, p.x1 - 0.03, p.y0 + 0.03, p.y1 - 0.03, p.z1 - 0.02, p.z1), planks("floor"), 0.002)
    for b in (
        B.Block(p.x0 + 0.03, p.x1 - 0.03, p.y0 - 0.006, p.y0 + 0.01, 0.022, 0.050),
        B.Block(p.x0 - 0.006, p.x0 + 0.01, p.y0 + 0.03, p.y1 - 0.03, 0.022, 0.050),
        B.Block(p.x1 - 0.01, p.x1 + 0.006, p.y0 + 0.03, p.y1 - 0.03, 0.022, 0.050),
    ):
        _block(b, f.edge, 0.004)
    _block(w, f.white)
    _block(B.Block(B.SLATS.x0, B.SLATS.x1, 0.58, 0.68, B.FLOOR, B.ROOF), f.ink)
    _block(B.Block(B.SLATS.x1 - 0.005, w.x0 + 0.03, 0.592, 0.612, B.FLOOR + 0.03, B.ROOF - 0.03), f.warm, 0.003)
    _block(B.Block(w.x0 + 0.1, w.x1 - 0.05, 0.585, 0.615, B.ROOF - 0.035, B.ROOF - 0.012), f.warm, 0.003)  # washes the wall from above
    for b in B.FRAME:
        _block(b, f.ink, 0.004)


# ---- what arrives
def _fin(i: int, n: int, m: Material) -> None:
    s = B.SLATS
    x = s.x0 + 0.03 + (s.x1 - s.x0 - 0.06) * i / (n - 1)
    box(x, s.y0 + 0.07, (s.z0 + s.z1) / 2, 0.048, 0.14, s.z1 - s.z0, m, 0.005, 3)


def _side_wall(f: Finish) -> None:
    s = B.SIDE
    _block(s, f.oak)
    _block(s._replace(y0=s.y0 - 0.02, y1=s.y0, z1=s.z1), f.white, 0.004)
    _block(B.Block((s.x0 + s.x1) / 2 - 0.012, (s.x0 + s.x1) / 2 + 0.012, s.y0 - 0.026, s.y0 - 0.018, s.z0 + 0.12, s.z1 - 0.12), f.edge, 0.003)


def _shelves(f: Finish) -> None:
    """A white panel with a warm rim of light behind it, and three shelves lit from below."""
    (y0, y1), z0, z1 = B.SHELF_Y, B.SHELVES[0] - 0.14, B.SHELVES[-1] + 0.44
    turn = Matrix.Translation((B.SIDE.x0, 0, 0)) @ Matrix.Rotation(math.radians(-90), 4, "Z")

    def panel(grow: float, front: float, back: float, m: Material) -> None:
        a, b = -y1 - grow, -y0 + grow  # turned to the wall, y runs the other way
        shape = [(a, z0 - grow), (b, z0 - grow), (b, z1 + grow), (a, z1 + grow)]
        prism("panel", fillet(shape, 0.11), -front, -back, m, 0.004, 3)

    for args in ((-0.012, 0.022, 0.002, f.warm), (0, 0.045, 0.024, f.white)):
        _made(panel, *args, at=turn)
    for top in B.SHELVES:
        x = B.SIDE.x0 - 0.045
        _block(B.Block(x - 0.24, x, y0 + 0.07, y1 - 0.07, top - 0.026, top), f.oak_flat, 0.005)
        _block(B.Block(x - 0.05, x - 0.03, y0 + 0.10, y1 - 0.10, top - 0.034, top - 0.026), f.warm, 0.002)


def _samples() -> list[list[Object]]:
    """Printed pieces on the shelves, turned a little towards us: those that come out of the gift box in the last scene."""
    import gifts

    x, (low, middle, high) = B.SIDE.x0 - 0.175, B.SHELVES
    rows = (
        (gifts.mug, -0.58, low, 0.84), (gifts.notebook, -0.10, low, 0.70),
        (gifts.cap, -0.60, middle + 0.01, 0.66), (gifts.award, -0.06, middle, 0.50),
        (gifts.notebook, -0.58, high, 0.74), (gifts.mug, -0.10, high, 0.84),
    )
    return [_made(make, at=_place(x, y, z, -48, size)) for make, y, z, size in rows]


def _canopy(f: Finish) -> None:
    """A deep dark frame that carries the name, open in the middle, oak and lights on its underside."""
    c, front, side = B.CANOPY, 0.34, 0.28
    beams = (
        c._replace(y1=c.y0 + front), c._replace(y0=c.y1 - 0.26),
        c._replace(x1=c.x0 + side, y0=c.y0 + front - 0.01, y1=c.y1 - 0.25), c._replace(x0=c.x1 - side, y0=c.y0 + front - 0.01, y1=c.y1 - 0.25),
    )
    for b in beams:
        _block(b, f.ink, 0.008)
        _block(B.Block(b.x0 + 0.012, b.x1 - 0.012, b.y0 + 0.012, b.y1 - 0.012, b.z0 - 0.012, b.z0 + 0.01), f.oak_flat, 0.003)
    _block(B.Block(c.x0 + 0.08, c.x1 - 0.08, c.y0 + 0.035, c.y0 + 0.062, c.z0 - 0.019, c.z0 - 0.011), f.warm, 0.002)
    for x in np.linspace(c.x0 + 0.5, c.x1 - 0.5, 5):
        cyl(x, c.y0 + 0.2, c.z0 - 0.018, 0.042, 0.014, f.steel, "Z", 0.003)
        cyl(x, c.y0 + 0.2, c.z0 - 0.024, 0.032, 0.008, f.lens, "Z", 0.002)


def _counter(f: Finish) -> None:
    """The reception: white with rounded ends and an oak top, light under its foot."""
    c, r = B.COUNTER, 0.15

    def plan(grow: float) -> np.ndarray:
        x0, x1, y0, y1 = c.x0 - grow, c.x1 + grow, c.y0 - grow, c.y1 + grow
        return np.array(fillet([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], r + grow, 13))

    slab(plan(-0.06), c.z0, c.z0 + 0.08, f.ink)
    slab(plan(-0.022), c.z0 + 0.058, c.z0 + 0.078, f.edge, 0.003)
    slab(plan(-0.02), c.z0 + 0.08, c.z1 - 0.04, f.white, 0.006)
    slab(plan(0), c.z1 - 0.04, c.z1, f.oak_flat, 0.008)
    letters(0.76, (c.x0 + c.x1) / 2, c.y0 + 0.027, c.z0 + 0.52, 0.002, f.ink, f.ink, 0.0004)  # 3 mm proud of it


def _kiosk(f: Finish, prints: tuple[Material, Material]) -> None:
    """A counter with a printed, curved front between two dark rims."""
    k, plan = B.KIOSK, B.kiosk_plan(0)
    far = np.r_[0, np.cumsum(np.hypot(*np.diff(plan, axis=0).T))]
    up = np.linspace(0, 1, 5)
    z = np.broadcast_to((B.RIM + up * B.PANEL[1])[:, None], (5, len(plan)))
    at = np.stack([np.broadcast_to(plan[:, 0], z.shape), np.broadcast_to(plan[:, 1], z.shape), z], 2)
    uv = np.stack([np.broadcast_to(far / far[-1], z.shape), np.broadcast_to(up[:, None], z.shape)], 2)
    cloth("kiosk print", at, uv, prints[0], 0.004)
    slab(B.kiosk_plan(-0.006), 0.01, k.height - 0.01, f.ink)
    slab(B.kiosk_plan(0.014), 0, B.RIM, f.ink, 0.008)
    slab(B.kiosk_plan(0.014), k.height - B.RIM, k.height - 0.012, f.ink, 0.006)
    slab(B.kiosk_plan(0.02), k.height - 0.016, k.height, f.ink, 0.006)


def _kiosk_sign(f: Finish, prints: tuple[Material, Material]) -> None:
    """Two posts and the sign on them."""
    k, y = B.KIOSK, -0.07
    top = k.sign_foot + k.sign_height
    for side in (-1, 1):
        x = side * (k.width / 2 - 0.075)
        cyl(x, y, (k.height + k.sign_foot) / 2 + 0.03, 0.017, k.sign_foot - k.height + 0.06, f.ink, "Z", 0.002)
        cyl(x, y, k.height + 0.006, 0.034, 0.012, f.ink, "Z", 0.003)
    half = B.SIGN_WIDTH / 2
    box(0, y, (k.sign_foot + top) / 2, B.SIGN_WIDTH, 0.052, k.sign_height, f.ink, 0.006, 3)
    x, z = np.meshgrid([-half + 0.006, half - 0.006], [k.sign_foot + 0.006, top - 0.006])
    u, v = np.meshgrid([0.0, 1.0], [0.0, 1.0])
    cloth("kiosk sign", np.stack([x, np.full_like(x, y - 0.0285), z], 2), np.stack([u, v], 2), prints[1], 0.002)


def _parts(f: Finish, prints: tuple[Material, Material]) -> list[Part]:
    floor, all_round = B.FLOOR, (1, 1, 1)
    c, k, t = B.COUNTER, B.KIOSK, B.TABLE
    kiosk = _place(k.x, k.y, floor, k.turn)
    cover, page = props.cover(), mat("page", "#f4f3ec", 0.7)
    fins = 8
    parts = [Part(_made(_fin, i, fins, f.oak), 0.04 + 0.030 * i, (0, 0, floor)) for i in range(fins)]
    parts.append(Part(_made(_side_wall, f), 0.16, (0, 0, floor)))
    parts.append(Part(_made(_canopy, f), 0.34, way=(0, 0, 2.6)))
    parts.append(Part(_made(_shelves, f), 0.40, (B.SIDE.x0, 0, 0), (1, 0, 0)))
    parts += [Part(o, 0.50 + 0.030 * i, (B.SIDE.x0 - 0.175, *o[0].matrix_world.translation[1:]), all_round) for i, o in enumerate(_samples())]
    canopy = B.CANOPY
    sign = letters(3.25, (canopy.x0 + canopy.x1) / 2, canopy.y0 - 0.012, canopy.z0 + 0.10, 0.035, f.face, f.ink)
    parts += [Part(pair, 0.52 + 0.20 * i / len(sign), way=(0, 0, 1.7)) for i, pair in enumerate(sign)]
    parts.append(Part(_made(_counter, f), 0.30, (0, 0, floor)))
    top = c.z1
    small = (
        (_made(props.laptop, f.steel, at=_place(c.x0 + 0.72, c.y0 + 0.20, top, -14)), (c.x0 + 0.72, c.y0 + 0.20, top)),
        (_made(props.leaflets, cover, page, at=_place(c.x0 + 0.30, c.y0 + 0.21, top, 12, 0.82)), (c.x0 + 0.30, c.y0 + 0.21, top)),
        (_made(props.leaflets, cover, page, at=_place(t.x + 0.02, t.y - 0.06, floor + t.height, -16, 0.86)), (t.x, t.y, floor + t.height)),
    )
    parts.append(Part(_made(props.table, t.radius, t.height, f.white, f.ink, at=_place(t.x, t.y, floor)), 0.42, (t.x, t.y, floor), all_round))
    shells = (mat("shell", "#f3f3f0", 0.38, coat=0.3), f.pink)
    for i, (s, turn, shell) in enumerate(zip(B.CHAIRS, (62, -58), shells)):
        parts.append(Part(_made(props.chair, shell, f.oak, at=_place(s.x, s.y, floor, turn)), 0.48 + 0.06 * i, (s.x, s.y, floor), all_round))
    parts += [Part(o, 0.62 + 0.03 * i, root, all_round) for i, (o, root) in enumerate(small)]
    p = B.PLANT
    parts.append(Part(_made(props.plant, p.height, f.ink, f.leaf, at=_place(p.x, p.y, floor)), 0.56, (p.x, p.y, floor), all_round))
    parts.append(Part(_made(_kiosk, f, prints, at=kiosk), 0.22, (k.x, k.y, floor)))
    parts.append(Part(_made(_kiosk_sign, f, prints, at=kiosk), 0.46, (k.x, k.y, floor + k.height)))
    return parts


def wall_washer() -> Object:
    """The lamps in the canopy that light the screen's wall by day."""
    c = B.CANOPY
    return light((c.x0 + c.x1) / 2, c.y0 + 0.55, c.z0 - 0.06, 0, WALL[1], 1.25, 34, c.x1 - c.x0 - 0.5, 0.25, (1, 0.96, 0.89))


def build() -> Booth:
    f, prints = _finish(), (_lit_print("kiosk"), _lit_print("kiosk-sign"))
    _shell(f)
    screen = led()
    glow = ((f.face, 5), (f.lens, 9), (f.warm, 4), (f.edge, 1.5), (prints[0], 0.28), (prints[1], 0.7))
    return Booth(_parts(f, prints), screen, [(_strength(m), k) for m, k in glow])
