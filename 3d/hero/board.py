"""Hero scene 5: a free-standing LED board, curved like the screen on the corner of a building, over a polished dark floor
that carries its colours, with two benches in front. Its layout is in board_shape.py, its picture in art_board.py."""

import math
from typing import NamedTuple

import board_shape as B
import bpy
from mathutils import Matrix
import numpy as np
from solids import sheet, slab
from studio import H, box, img, lin, mat

Material = bpy.types.Material
Object = bpy.types.Object
Socket = bpy.types.NodeSocket

LAMPS = 300  # points of light across the screen
SPILL = 6.5  # how much more light falls on the floor than the picture of the screen shows
SEAM = 0.006  # between the cabinets, metres
STEPS = 160


class Board(NamedTuple):
    screen: Socket  # how bright it is: 0 while the lime sheet lies on it, 1 once it is lit
    halo: Object  # only there while it is lit
    floor: Object


def _math(nt: bpy.types.NodeTree, kind: str, *inputs: Socket | float) -> Socket:
    node = nt.nodes.new("ShaderNodeMath")
    node.operation = kind
    for at, value in zip(node.inputs, inputs):
        if isinstance(value, (int, float)):
            at.default_value = value
        else:
            nt.links.new(value, at)
    return node.outputs[0]


def _screen() -> tuple[Material, Socket]:
    """The picture as rows of small lamps, cabinet by cabinet, and the socket that turns it on."""
    m = img("screen", f"{H}art/led-board.png", 0.5, emit=1, coat=0)
    nt = m.node_tree
    face = nt.nodes["Principled BSDF"]
    face.inputs["Specular IOR Level"].default_value = 0.12
    face.inputs["Base Color"].default_value = lin("#1a1e25")  # what a screen that is off looks like
    split = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(nt.nodes.new("ShaderNodeUVMap").outputs[0], split.inputs[0])

    def off_centre(axis: int, count: float) -> Socket:
        """How far from the middle of its cell a place is: 0 in the middle, 0.5 at the edge."""
        cell = _math(nt, "FRACT", _math(nt, "MULTIPLY", split.outputs[axis], count))
        return _math(nt, "ABSOLUTE", _math(nt, "SUBTRACT", cell, 0.5))

    lamp = _math(nt, "MULTIPLY", *(_math(nt, "SUBTRACT", 1.0, _math(nt, "MULTIPLY", off_centre(i, n), k)) for i, n, k in ((0, LAMPS, 0.62), (1, LAMPS * B.HEIGHT / B.WIDTH, 0.34))))
    seams = [_math(nt, "LESS_THAN", off_centre(i, n), 0.5 - SEAM / 2 * n / size) for i, n, size in ((0, B.CABINETS[0], B.WIDTH), (1, B.CABINETS[1], B.HEIGHT))]
    shown = _math(nt, "MULTIPLY", _math(nt, "MULTIPLY", lamp, 1.22), _math(nt, "ADD", 0.45, _math(nt, "MULTIPLY", _math(nt, "MULTIPLY", *seams), 0.55)))
    side = nt.nodes.new("ShaderNodeLayerWeight")
    side.inputs["Blend"].default_value = 0.5
    shown = _math(nt, "MULTIPLY", shown, _math(nt, "SUBTRACT", 1.0, _math(nt, "MULTIPLY", side.outputs["Facing"], 0.42)))  # dimmer from the side
    seen = nt.nodes.new("ShaderNodeLightPath").outputs["Is Camera Ray"]
    strength = _math(nt, "ADD", _math(nt, "MULTIPLY", seen, shown), _math(nt, "MULTIPLY", _math(nt, "SUBTRACT", 1.0, seen), SPILL))
    lit = nt.nodes.new("ShaderNodeValue").outputs[0]
    nt.links.new(_math(nt, "MULTIPLY", strength, lit), face.inputs["Emission Strength"])
    return m, lit


def _halo() -> Object:
    """The glow a camera sees round something this bright: the screen's own colours, blurred, behind it."""
    n = 90
    reach = (B.HALO / B.WIDTH, B.HALO / B.HEIGHT)
    s, up = np.meshgrid(np.linspace(-reach[0], 1 + reach[0], n), np.linspace(-reach[1], 1 + reach[1], n))
    x, y = np.moveaxis(B.face(s, -B.DEPTH - 0.05), -1, 0)
    m = mat("halo", "#000000", 1)
    glow = sheet("halo", np.stack([x, y, B.FOOT + up * B.HEIGHT], 2), np.stack([s, up], 2), m)
    glow.data.attributes.new("there", "FLOAT", "POINT").data.foreach_set("value", B.glow_there(up, s).ravel().astype("f"))
    for ray in ("diffuse", "glossy", "transmission", "shadow"):
        setattr(glow, f"visible_{ray}", False)
    picture = bpy.data.images.load(f"{H}art/led-board.png")
    picture.scale(12, 7)
    nt = m.node_tree
    face, blurred, amount = nt.nodes["Principled BSDF"], nt.nodes.new("ShaderNodeTexImage"), nt.nodes.new("ShaderNodeAttribute")
    face.inputs["Specular IOR Level"].default_value, face.inputs["Emission Strength"].default_value = 0, 1
    blurred.image, blurred.interpolation, blurred.extension, amount.attribute_name = picture, "Cubic", "EXTEND", "there"
    nt.links.new(blurred.outputs[0], face.inputs["Emission Color"])
    on = nt.nodes.new("ShaderNodeValue").outputs[0]
    on.default_value = 0.30
    nt.links.new(_math(nt, "MULTIPLY", amount.outputs["Fac"], on), face.inputs["Alpha"])
    return glow


def _floor(kind: str) -> Object:
    """Large polished slabs, a little uneven, gone towards the edges of the picture."""
    n = 220
    x, y = np.meshgrid(np.linspace(-7, 7, n), np.linspace(-6, 6, n))
    flat = np.stack([x, y], 2)
    m = mat("floor", "#141922", 0.2)
    ground = sheet("floor", np.dstack([flat, np.zeros_like(x)]), flat, m)
    there = B.floor_there(flat.reshape(-1, 2), kind)
    ground.data.attributes.new("there", "FLOAT", "POINT").data.foreach_set("value", there.astype("f"))
    nt = m.node_tree
    face, new, join = nt.nodes["Principled BSDF"], nt.nodes.new, nt.links.new
    place = new("ShaderNodeUVMap").outputs[0]

    def noise(scale: float, detail: float) -> Socket:
        node = new("ShaderNodeTexNoise")
        node.inputs["Scale"].default_value, node.inputs["Detail"].default_value = scale, detail
        join(place, node.inputs["Vector"])
        return node.outputs[0]

    tiles = new("ShaderNodeTexBrick")
    tiles.offset, tiles.inputs["Scale"].default_value = 0, 1
    for name, value in {"Brick Width": 1.2, "Row Height": 1.2, "Mortar Size": 0.006, "Mortar Smooth": 0.4}.items():
        tiles.inputs[name].default_value = value
    join(place, tiles.inputs["Vector"])
    joint = tiles.outputs["Fac"]
    worn = _math(nt, "ADD", _math(nt, "MULTIPLY", noise(1.6, 6), 0.26), _math(nt, "MULTIPLY", noise(9, 8), 0.12))
    join(_math(nt, "ADD", _math(nt, "ADD", worn, 0.05), _math(nt, "MULTIPLY", joint, 0.4)), face.inputs["Roughness"])
    bump = new("ShaderNodeBump")
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.25, 0.004
    join(_math(nt, "SUBTRACT", _math(nt, "MULTIPLY", noise(5, 5), 0.5), joint), bump.inputs["Height"])
    join(bump.outputs[0], face.inputs["Normal"])
    amount = new("ShaderNodeAttribute")
    amount.attribute_name = "there"
    join(amount.outputs["Fac"], face.inputs["Alpha"])
    return ground


def _bench(b: B.Bench, wood: Material, legs: Material) -> None:
    turn = Matrix.Translation((b.x, b.y, 0)) @ Matrix.Rotation(math.radians(b.turn), 4, "Z")
    top = 0.055
    parts = [box(0, 0, b.height - top / 2, b.length, b.depth, top, wood, 0.006, 3)]
    parts += [box(side * (b.length / 2 - 0.045), 0, (b.height - top) / 2, 0.05, b.depth - 0.02, b.height - top, legs, 0.004, 3) for side in (-1, 1)]
    bpy.context.view_layer.update()
    for o in parts:
        o.matrix_world = turn @ o.matrix_world


def build(kind: str) -> Board:
    s = np.linspace(0, 1, STEPS + 1)
    dark, frame = mat("casing", "#0e131b", 0.42, coat=0.25), mat("frame", "#10151e", 0.3, metal=0.6)
    back = B.face(s, -B.DEPTH)[::-1]
    slab(np.r_[B.face(s, -0.004), back], B.FOOT - B.LIP, B.TOP + B.LIP, dark, 0.004)
    for z0, z1 in ((B.FOOT - B.LIP, B.FOOT), (B.TOP, B.TOP + B.LIP)):
        slab(np.r_[B.face(s, B.PROUD), B.face(s, -0.01)[::-1]], z0, z1, frame, 0.004)
    for end in (0.0, 1.0):
        near = np.clip(end + np.array([-0.0045, 0.0045]), 0, 1)
        slab(np.r_[B.face(near, B.PROUD), B.face(near, -0.01)[::-1]], B.FOOT, B.TOP, frame, 0.002)
    inset = np.linspace(0.012, 0.988, STEPS + 1)
    slab(np.r_[B.face(inset, -0.07), B.face(inset, -B.DEPTH + 0.04)[::-1]], 0, B.FOOT - B.LIP, dark)
    up = np.array([0.0, 1.0])
    x, y = np.moveaxis(B.face(np.broadcast_to(s, (2, len(s))), 0), -1, 0)
    screen, lit = _screen()
    sheet("screen", np.stack([x, y, np.broadcast_to((B.FOOT + up * B.HEIGHT)[:, None], x.shape)], 2), np.stack(np.broadcast_arrays(s, up[:, None]), 2), screen)
    top, legs = mat("bench", "#3a3f47", 0.72), mat("bench legs", "#1b2029", 0.6)
    for b in B.BENCHES:
        _bench(b, top, legs)
    return Board(lit, _halo(), _floor(kind))
