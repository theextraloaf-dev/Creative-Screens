"""What the gifts of hero scene 6 are made of: cloth, leather, bamboo, metal, paper, and the prints, foils and engravings on
them. Patterns are made of noise, so no photos are needed. The `art` UV map of a gift is in metres, so a print keeps its size."""

from typing import NamedTuple

import bpy
from studio import H, lin, mat

Material = bpy.types.Material
Nodes = bpy.types.NodeTree
Socket = bpy.types.NodeSocket


class Place(NamedTuple):
    """Where a print lies on the gift's UV map: its left bottom corner and its size."""

    left: float
    foot: float
    width: float
    height: float


def shader(m: Material) -> bpy.types.Node:
    return next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


def _noise(nt: Nodes, scale: tuple[float, float, float], detail: float = 4, by: str = "Object") -> Socket:
    """Noise with its own scale along each axis; a large one across and a small one along makes a grain."""
    place, stretch, noise = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeVectorMath"), nt.nodes.new("ShaderNodeTexNoise")
    stretch.operation = "MULTIPLY"
    stretch.inputs[1].default_value = scale
    noise.inputs["Scale"].default_value = 1
    noise.inputs["Detail"].default_value = detail
    nt.links.new(place.outputs[by], stretch.inputs[0])
    nt.links.new(stretch.outputs[0], noise.inputs["Vector"])
    return noise.outputs[0]


def _bump(m: Material, height: Socket, depth: float) -> None:
    """Adds a relief of so many metres on top of the one that is there."""
    nt, b = m.node_tree, shader(m)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Distance"].default_value = depth
    if b.inputs["Normal"].links:
        nt.links.new(b.inputs["Normal"].links[0].from_socket, bump.inputs["Normal"])
    nt.links.new(height, bump.inputs["Height"])
    nt.links.new(bump.outputs[0], b.inputs["Normal"])


def _tones(m: Material, amount: Socket, dark: str, light: str, low: float = 0.35, high: float = 0.65) -> None:
    """Colours it from one tone to the other as the noise says."""
    ramp = m.node_tree.nodes.new("ShaderNodeValToRGB")
    first, last = ramp.color_ramp.elements
    first.position, last.position = low, high
    first.color, last.color = lin(dark), lin(light)
    m.node_tree.links.new(amount, ramp.inputs[0])
    m.node_tree.links.new(ramp.outputs[0], shader(m).inputs["Base Color"])


def _sheen(m: Material, amount: float, rough: float = 0.4) -> Material:
    b = shader(m)
    b.inputs["Sheen Weight"].default_value = amount
    b.inputs["Sheen Roughness"].default_value = rough
    return m


def cotton(name: str, dark: str, light: str, thread: float = 170.0, relief: float = 0.0035) -> Material:
    """Woven cloth: threads across and up, a little uneven, as in canvas."""
    m = _sheen(mat(name, light, 0.92), 0.25)
    nt = m.node_tree
    across, up = (_noise(nt, scale, 3, "UV") for scale in ((thread * 0.12, thread, 1), (thread, thread * 0.12, 1)))
    both = nt.nodes.new("ShaderNodeMath")
    both.operation = "MULTIPLY_ADD"
    both.inputs[1].default_value = 0.5
    half = nt.nodes.new("ShaderNodeMath")
    half.operation = "MULTIPLY"
    half.inputs[1].default_value = 0.5
    nt.links.new(up, half.inputs[0])
    nt.links.new(across, both.inputs[0])
    nt.links.new(half.outputs[0], both.inputs[2])
    _tones(m, both.outputs[0], dark, light, 0.36, 0.56)
    _bump(m, both.outputs[0], relief)
    return m


def twill(name: str, colour: str, rib: float = 0.0054) -> Material:
    """Brushed cotton twill: one even colour, fine slanting ribs `rib` metres apart, and a soft bloom where light grazes it.
    Its UV map is in metres."""
    m = _sheen(mat(name, colour, 0.88), 0.30, 0.45)
    nt = m.node_tree
    place, ribs = nt.nodes.new("ShaderNodeUVMap"), nt.nodes.new("ShaderNodeTexWave")
    ribs.bands_direction = "DIAGONAL"
    ribs.inputs["Scale"].default_value = 0.444 / rib  # its slanting bands are 0.444 / scale apart
    ribs.inputs["Distortion"].default_value = 0.6
    nt.links.new(place.outputs[0], ribs.inputs["Vector"])
    _bump(m, ribs.outputs[1], rib * 0.05)
    _bump(m, _noise(nt, (420, 420, 1), 2, "UV"), 0.0006)
    return m


def leather(name: str, colour: str) -> Material:
    """Soft, with a fine pebbled grain."""
    m = mat(name, colour, 0.46, coat=0.06)
    nt = m.node_tree
    cells, place = nt.nodes.new("ShaderNodeTexVoronoi"), nt.nodes.new("ShaderNodeTexCoord")
    cells.inputs["Scale"].default_value = 210
    nt.links.new(place.outputs["Object"], cells.inputs["Vector"])
    _bump(m, cells.outputs["Distance"], 0.0010)
    _bump(m, _noise(nt, (9, 9, 9), 2), 0.003)
    return m


def bamboo(name: str, along: int = 2) -> Material:
    """Pale strips with a fine straight grain along one axis (0, 1, 2)."""
    m = mat(name, "#d8b27a", 0.42, coat=0.12)
    grain = _noise(m.node_tree, tuple(2.2 if i == along else 60 for i in range(3)), 6)
    _tones(m, grain, "#b28549", "#e3c08b", 0.30, 0.68)
    _bump(m, grain, 0.0012)
    return m


def steel(name: str = "steel", rough: float = 0.24, along: int | None = None) -> Material:
    """Polished, or brushed along one axis."""
    m = mat(name, "#d4d7da", rough, metal=1)
    if along is not None:
        _bump(m, _noise(m.node_tree, tuple(3 if i == along else 160 for i in range(3)), 3), 0.0011)
    return m


def powder(name: str, colour: str) -> Material:
    """The matt coat baked on to a steel bottle: a very fine orange peel."""
    m = mat(name, colour, 0.44)
    _bump(m, _noise(m.node_tree, (210, 210, 210), 2), 0.0005)
    return m


def _creased(nt: Nodes, scale: float) -> Socket:
    """The relief of crumpled paper: every cell a face, tilted its own way up to the crease round it."""
    place, bent, noise = (nt.nodes.new(f"ShaderNode{n}") for n in ("TexCoord", "VectorMath", "TexNoise"))
    cells = nt.nodes.new("ShaderNodeTexVoronoi")
    noise.inputs["Scale"].default_value = scale * 0.7
    bent.operation, bent.inputs[1].default_value = "MULTIPLY_ADD", (0.35 / scale,) * 3
    cells.feature, cells.inputs["Scale"].default_value = "DISTANCE_TO_EDGE", scale
    nt.links.new(place.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Color"], bent.inputs[0])
    nt.links.new(place.outputs["Object"], bent.inputs[2])
    nt.links.new(bent.outputs[0], cells.inputs["Vector"])
    return cells.outputs["Distance"]


def tissue(name: str, colour: str) -> Material:
    """Thin paper that lets some light through."""
    m = mat(name, colour, 0.62)
    nt, b = m.node_tree, shader(m)
    for scale, depth in ((6.5, 0.022), (15, 0.010), (34, 0.004)):  # creases with flat faces between them, large and small
        _bump(m, _creased(nt, scale), depth)
    through, mix, out = nt.nodes.new("ShaderNodeBsdfTranslucent"), nt.nodes.new("ShaderNodeMixShader"), next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    through.inputs[0].default_value = lin(colour)
    mix.inputs[0].default_value = 0.34
    nt.links.new(b.inputs["Normal"].links[0].from_socket, through.inputs["Normal"])
    nt.links.new(b.outputs[0], mix.inputs[1])
    nt.links.new(through.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    return m


def satin(name: str, colour: str) -> Material:
    """Ribbon: its shine runs along the threads."""
    m = _sheen(mat(name, colour, 0.27, metal=0.35), 0.5, 0.3)
    b = shader(m)
    b.inputs["Specular IOR Level"].default_value = 0.8
    b.inputs["Anisotropic"].default_value = 0.7
    _bump(m, _noise(m.node_tree, (4, 420, 1), 2, "UV"), 0.0006)
    return m


def card(name: str, colour: str) -> Material:
    """The paper a stiff box is covered with."""
    m = mat(name, colour, 0.58, coat=0.04)
    _bump(m, _noise(m.node_tree, (130, 130, 130), 5), 0.0009)
    return m


def _mix(nt: Nodes, amount: Socket, into: bpy.types.NodeSocket, value: Socket | float | tuple[float, ...]) -> None:
    """Where the print is, an input of the shader turns from what it was into something else."""
    colour = into.type == "RGBA"
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA" if colour else "FLOAT"
    a, b, result = (mix.inputs[6], mix.inputs[7], mix.outputs[2]) if colour else (mix.inputs[2], mix.inputs[3], mix.outputs[0])
    if into.links:
        nt.links.new(into.links[0].from_socket, a)
    else:
        a.default_value = into.default_value
    if isinstance(value, bpy.types.NodeSocket):
        nt.links.new(value, b)
    else:
        b.default_value = value
    nt.links.new(amount, mix.inputs[0])
    nt.links.new(result, into)


def _picture(nt: Nodes, name: str, at: Place, upright: bool) -> bpy.types.Node:
    """The artwork at its place on the UV map; `upright` turns it a quarter, to read from the bottom up."""
    uv, shift, turn, size, picture = (nt.nodes.new(f"ShaderNode{n}") for n in ("UVMap", "VectorMath", "VectorRotate", "VectorMath", "TexImage"))
    shift.operation, size.operation, turn.rotation_type = "SUBTRACT", "DIVIDE", "Z_AXIS"
    shift.inputs[1].default_value = (at.left + (at.height if upright else 0), at.foot, 0)
    turn.inputs["Angle"].default_value = -1.5707963 if upright else 0
    size.inputs[1].default_value = (at.width, at.height, 1)
    picture.image = bpy.data.images.load(f"{H}art/{name}.png", check_existing=True)
    picture.extension = "CLIP"
    nt.links.new(uv.outputs[0], shift.inputs[0])
    nt.links.new(shift.outputs[0], turn.inputs["Vector"])
    nt.links.new(turn.outputs[0], size.inputs[0])
    nt.links.new(size.outputs[0], picture.inputs[0])
    return picture


def mark(m: Material, art: str, at: Place, colour: str | None = None, rough: float | None = None, metal: float | None = None, relief: float = 0.0, upright: bool = False) -> Material:
    """Puts artwork on a material: in its own colours, or in one colour as a foil, an engraving or a stamp. `relief` lifts it
    (or, below 0, sinks it) by so many metres."""
    nt, b = m.node_tree, shader(m)
    picture = _picture(nt, art, at, upright)
    there = picture.outputs["Alpha"]
    _mix(nt, there, b.inputs["Base Color"], lin(colour) if colour else picture.outputs["Color"])
    for name, value in (("Roughness", rough), ("Metallic", metal)):
        if value is not None:
            _mix(nt, there, b.inputs[name], value)
    if relief:
        _bump(m, there, relief)
    return m


def cut_out(m: Material, art: str, at: Place) -> Material:
    """Leaves only the shape of the artwork and makes the rest clear."""
    nt = m.node_tree
    nt.links.new(_picture(nt, art, at, False).outputs["Alpha"], shader(m).inputs["Alpha"])
    return m
