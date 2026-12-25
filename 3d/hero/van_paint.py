"""What the van is made of. The bodywork's one material reads the flat maps van_skin.py drew: the gaps between panels dent
it, black plastic replaces the paint, and glass, lamps, grille and wheel arches are cut clean through."""

import bpy
import van_shape as V
from studio import H, lin, mat

Socket = bpy.types.NodeSocket
Material = bpy.types.Material


class Graph:
    """Short names for wiring a material's nodes."""

    def __init__(self, material: Material) -> None:
        self.tree = material.node_tree

    def node(self, kind: str, **settings: object) -> bpy.types.Node:
        n = self.tree.nodes.new("ShaderNode" + kind)
        for k, v in settings.items():
            setattr(n, k, v)
        return n

    def join(self, a: Socket, b: Socket) -> None:
        self.tree.links.new(a, b)

    def math(self, how: str, *values: Socket | float) -> Socket:
        n = self.node("Math", operation=how)
        for i, v in enumerate(values):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                self.join(v, n.inputs[i])
        return n.outputs[0]

    def ramp(self, x: Socket, lo: float, hi: float) -> Socket:
        n = self.node("MapRange", interpolation_type="SMOOTHSTEP")
        self.join(x, n.inputs["Value"])
        n.inputs["From Min"].default_value, n.inputs["From Max"].default_value = lo, hi
        return n.outputs[0]

    def mix(self, k: Socket, a: Socket | tuple, b: Socket | tuple) -> Socket:
        n = self.node("Mix", data_type="RGBA")
        self.join(k, n.inputs[0])
        for i, v in ((6, a), (7, b)):
            if isinstance(v, tuple):
                n.inputs[i].default_value = v
            else:
                self.join(v, n.inputs[i])
        return n.outputs[2]

    def parts(self, vector: Socket) -> list[Socket]:
        n = self.node("SeparateXYZ")
        self.join(vector, n.inputs[0])
        return list(n.outputs)

    def map(self, attribute: str, frame: tuple[float, ...], path: str, colour: bool = False) -> bpy.types.Node:
        """A picture laid on one of the flat maps."""
        at = self.node("Attribute", attribute_name=attribute)
        place = self.node("Mapping")
        x, y, w, h = frame
        place.inputs["Location"].default_value = (-x / w, -y / h, 0)
        place.inputs["Scale"].default_value = (1 / w, 1 / h, 1)
        self.join(at.outputs["Vector"], place.inputs[0])
        pic = self.node("TexImage", extension="CLIP", interpolation="Linear")
        pic.image = bpy.data.images.load(path)
        if not colour:
            pic.image.colorspace_settings.name = "Non-Color"
        self.join(place.outputs[0], pic.inputs[0])
        return pic


def _split(g: Graph, pic: bpy.types.Node) -> list[Socket]:
    n = g.node("SeparateColor")
    g.join(pic.outputs[0], n.inputs[0])
    return list(n.outputs)


def bodywork(livery: str | None = None) -> tuple[Material, Socket]:
    """The painted skin. Returns it and the socket that says how far the livery has come: metres forward from the back."""
    m = mat("bodywork", "#eceeef", 0.45, coat=1)
    g = Graph(m)
    paint = m.node_tree.nodes["Principled BSDF"]
    paint.inputs["Coat Roughness"].default_value, paint.inputs["Specular IOR Level"].default_value = 0.025, 0.15
    side = _split(g, g.map("side", V.SIDE, H + "art/van-side.png"))
    nose = _split(g, g.map("nose", V.NOSE, H + "art/van-nose.png"))
    x, y, z = g.parts(g.node("TexCoord").outputs["Object"])
    out = g.math("ABSOLUTE", y)
    flank = g.math("GREATER_THAN", out, 0.55)  # the side map also reaches the van's ends and roof, where it must not show
    gap, cut, trim = (g.math("MAXIMUM", g.math("MULTIPLY", a, flank), b) for a, b in zip(side, nose))
    trim = g.math("MAXIMUM", trim, g.math("MULTIPLY", g.math("LESS_THAN", z, 0.50), g.math("LESS_THAN", x, -2.20)))  # bumper across the back

    # paint, or printed film on it
    way = g.node("Value")
    way.name, way.outputs[0].default_value = "livery", -9
    colour: Socket | tuple = lin("#eceeef")
    if livery:
        art = g.map("side", V.SIDE, livery, colour=True)
        on = g.math("MULTIPLY", art.outputs["Alpha"], g.math("LESS_THAN", x, way.outputs[0]))
        colour = g.mix(on, colour, art.outputs["Color"])
    core = g.ramp(gap, 0.50, 0.95)
    g.join(g.mix(core, colour, (0.004, 0.004, 0.005, 1)), paint.inputs["Base Color"])

    bump = g.node("Bump")
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 1, 0.0035
    g.join(g.math("SUBTRACT", 1, gap), bump.inputs["Height"])
    g.join(bump.outputs[0], paint.inputs["Normal"])
    g.join(g.math("SUBTRACT", 1, core), paint.inputs["Coat Weight"])

    plastic = g.node("BsdfPrincipled")
    plastic.inputs["Base Color"].default_value, plastic.inputs["Roughness"].default_value = lin("#1b1e23"), 0.52
    grain, grained = g.node("TexNoise"), g.node("Bump")
    grain.inputs["Scale"].default_value = 420
    grained.inputs["Strength"].default_value, grained.inputs["Distance"].default_value = 0.25, 0.001
    g.join(g.node("TexCoord").outputs["Object"], grain.inputs["Vector"])
    g.join(grain.outputs[0], grained.inputs["Height"])
    g.join(bump.outputs[0], grained.inputs["Normal"])
    g.join(grained.outputs[0], plastic.inputs["Normal"])
    skin = g.node("MixShader")
    g.join(g.ramp(trim, 0.4, 0.6), skin.inputs[0])
    g.join(paint.outputs[0], skin.inputs[1])
    g.join(plastic.outputs[0], skin.inputs[2])

    # the arches: clean circles round the axles
    hole = g.ramp(cut, 0.42, 0.58)
    for w in V.WHEELS:
        far = g.math("SQRT", g.math("ADD", g.math("POWER", g.math("SUBTRACT", x, w), 2), g.math("POWER", g.math("SUBTRACT", z, V.WHEEL_R), 2)))
        hole = g.math("MAXIMUM", hole, g.math("MULTIPLY", g.math("LESS_THAN", far, V.ARCH_R), g.math("GREATER_THAN", out, 0.45)))
    open_ = g.node("MixShader")
    g.join(hole, open_.inputs[0])
    g.join(skin.outputs[0], open_.inputs[1])
    g.join(g.node("BsdfTransparent").outputs[0], open_.inputs[2])
    g.join(open_.outputs[0], next(n for n in m.node_tree.nodes if n.type == "OUTPUT_MATERIAL").inputs[0])
    return m, way.outputs[0]


def glass(name: str, tint: str, clear: float, rough: float = 0.0) -> Material:
    """Thin car glass: a mirror-smooth face over a tint. `clear` is how much of what is behind it shows."""
    m = mat(name, tint, rough, coat=1)
    g = Graph(m)
    face = m.node_tree.nodes["Principled BSDF"]
    face.inputs["Coat Roughness"].default_value = 0.0
    see = g.node("MixShader")
    see.inputs[0].default_value = clear
    through = g.node("BsdfTransparent")
    shine, sum_ = g.node("BsdfGlossy"), g.node("MixShader")
    shine.inputs["Roughness"].default_value = 0.0
    bounce = g.node("Fresnel")
    bounce.inputs[0].default_value = 1.5
    g.join(face.outputs[0], see.inputs[1])
    g.join(through.outputs[0], see.inputs[2])
    g.join(bounce.outputs[0], sum_.inputs[0])
    g.join(see.outputs[0], sum_.inputs[1])
    g.join(shine.outputs[0], sum_.inputs[2])
    g.join(sum_.outputs[0], next(n for n in m.node_tree.nodes if n.type == "OUTPUT_MATERIAL").inputs[0])
    return m


def screen_border(m: Material) -> None:
    """The black band printed round the inside of the windscreen: glass() with less to see through near its edge."""
    g = Graph(m)
    q, p, _ = g.parts(g.node("Attribute", attribute_name="nose").outputs["Vector"])
    y = g.math("ABSOLUTE", g.parts(g.node("TexCoord").outputs["Object"])[1])
    inner = g.math("MINIMUM", g.ramp(g.math("SUBTRACT", 0.765, y), 0, 0.02), g.ramp(g.math("SUBTRACT", p, float(V.p_of(1.262))), 0, 0.03))
    inner = g.math("MINIMUM", inner, g.ramp(g.math("SUBTRACT", float(V.p_of(1.795)), p), 0, 0.03))
    see = next(n for n in m.node_tree.nodes if n.type == "MIX_SHADER" and not n.inputs[0].is_linked)
    g.join(g.math("MULTIPLY", inner, see.inputs[0].default_value), see.inputs[0])
