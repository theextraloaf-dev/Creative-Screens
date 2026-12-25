"""The gifts of hero scene 6 for the desk and the pocket: a notebook with its pen, and a key ring. Each is built round
0, 0, 0, facing us."""

import math

import bpy
import numpy as np
from gift_finish import Place, bamboo, leather, mark, steel
from gift_forms import block, plate, rounded, strap, through, torus, turned
from solids import rod
from studio import cyl, fillet, mat

Material = bpy.types.Material
Object = bpy.types.Object
INK, PINK = "#0f141d", "#e9275a"
LOCKUP = 520 / 176  # the two-line mark: its width against its height


def _paper() -> Material:
    """The edges of a stack of pages: fine lines all round."""
    m = mat("pages", "#f3efe3", 0.85)
    nt = m.node_tree
    place, lines, bump = (nt.nodes.new(f"ShaderNode{n}") for n in ("TexCoord", "TexWave", "Bump"))
    lines.bands_direction, lines.inputs["Scale"].default_value, lines.inputs["Distortion"].default_value = "Y", 70, 0.6
    bump.inputs["Distance"].default_value = 0.0012
    nt.links.new(place.outputs["Object"], lines.inputs["Vector"])
    nt.links.new(lines.outputs[1], bump.inputs["Height"])
    nt.links.new(bump.outputs[0], nt.nodes["Principled BSDF"].inputs["Normal"])
    return m


def _band(x: float, half_height: float, half_depth: float) -> np.ndarray:
    """The way of an elastic band round the closed book, starting behind it."""
    corners = [(half_depth, 0.0), (half_depth, half_height), (-half_depth, half_height), (-half_depth, -half_height), (half_depth, -half_height), (half_depth, 0.0)]
    loop = rounded(corners, 0.006, 5)
    line = np.array([(x, y, z) for y, z in loop])
    far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    s = np.linspace(0, far[-1], 220)
    return np.stack([np.interp(s, far, line[:, i]) for i in range(3)], 1)


def pen(x: float, y: float, z: float, m: Material) -> None:
    """A slim metal ball pen, its point down."""
    outline = rounded([(0, -0.232), (0.0022, -0.232), (0.0030, -0.222), (0.0105, -0.176), (0.0115, -0.16), (0.0115, 0.17), (0.0095, 0.176), (0.0095, 0.186), (0, 0.186)], 0.0015, 4)
    shape = [turned("pen", outline, m, 48), turned("push", rounded([(0, 0.18), (0.0062, 0.18), (0.0062, 0.212), (0, 0.212)], 0.0025, 5), steel("push", 0.16), 40)]
    shape.append(turned("grip", [(0.0119, -0.158), (0.0122, -0.154), (0.0122, -0.075), (0.0119, -0.071)], mat("grip", INK, 0.6), 48))
    clip = through((0, -0.009, 0.176), (0, -0.0215, 0.178), (0, -0.0225, 0.12), (0, -0.0185, 0.045), (0, -0.0195, 0.036))
    shape.append(strap("clip", clip, (1, 0, 0), 0.0092, 0.0024, steel("clip", 0.16)))
    for o in shape:
        o.location = (x, y, z)


def notebook() -> None:
    """A soft leather cover round a block of pages, an elastic band, a ribbon, and a pen in a loop at its side."""
    w, h, deep = 0.50, 0.70, 0.060
    hide = leather("cover", PINK)
    front = mark(leather("front cover", PINK), "gift-lockup", Place(-0.150, -0.222, 0.27, 0.27 / LOCKUP), "#f3f4f1", 0.28, 0.85, -0.0014)
    skin = 0.007
    outline = fillet([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], [0.008, 0.032, 0.032, 0.008], 9)
    plate("front cover", outline, -deep / 2, -deep / 2 + skin, front, 0.0030)
    plate("back cover", outline, deep / 2 - skin, deep / 2, hide, 0.0030)
    a = np.linspace(-math.pi / 2, math.pi / 2, 17)  # the rounded back
    spine = [(-w / 2 + 0.006 - 0.012 * math.cos(b), (deep / 2 - 0.0005) * math.sin(b)) for b in a]
    strap("spine", np.array([(x, y, 0) for x, y in spine]), (0, 0, 1), h - 0.006, 0.006, hide)
    block("pages", w - 0.016, h - 0.022, deep - 2 * skin, [0.004, 0.026, 0.026, 0.004], _paper(), 0.001).location.x = -0.002
    strap("band", _band(0.172, h / 2 + 0.0018, deep / 2 + 0.0018), (1, 0, 0), 0.0165, 0.0028, mat("elastic", INK, 0.75))
    ribbon = through((-0.09, 0.004, -h / 2 + 0.04), (-0.092, 0.002, -h / 2 - 0.02), (-0.086, -0.012, -h / 2 - 0.065), (-0.094, -0.004, -h / 2 - 0.105))
    strap("ribbon", ribbon, (1, 0.25, 0), 0.0145, 0.0012, mat("marker", INK, 0.45))
    x = w / 2 + 0.0165
    a = np.linspace(-0.35 * math.pi, 1.35 * math.pi, 40)
    loop = np.stack([x + 0.0150 * np.sin(a), -0.004 - 0.0150 * np.cos(a), 0 * a + 0.045], 1)
    loop = np.vstack([[(w / 2 - 0.02, deep / 2 - 0.010, 0.045)], loop[::-1], [(w / 2 - 0.02, deep / 2 - 0.012, 0.045)]])
    strap("pen loop", loop, (0, 0, 1), 0.062, 0.0022, mat("loop", INK, 0.7))
    pen(x, -0.004, 0.075, steel("pen body", 0.22))


def keyring() -> None:
    """A split ring, a leather tab with a rivet and a bamboo tag with the mark burnt in."""
    bright = steel("ring", 0.13)
    a = np.linspace(0.3, 0.3 + 4.1 * math.pi, 180)  # a split ring goes round twice
    rod(np.stack([0.076 * np.cos(a), 0.0046 * (a - a.mean()) / math.pi, 0.232 + 0.076 * np.sin(a)], 1), 0.0044, bright)
    line = through((0, 0.0085, 0.066), (0, 0.0095, 0.110), (0, 0.0100, 0.146), (0, 0.0015, 0.1655), (0, -0.0075, 0.146), (0, -0.0095, 0.110), (0, -0.0095, 0.066))
    strap("tab", line, (1, 0, 0), 0.046, 0.0052, leather("tab", INK))
    for y in (-0.0145, 0.0145):
        cyl(0, y, 0.098, 0.0112, 0.005, mat("rivet", "#d9a94a", 0.2, metal=1), "Y", 0.002, 40)
    wood = mark(bamboo("tag"), "gift-lockup", Place(-0.0305, -0.150, 0.18, 0.18 / LOCKUP), "#4a2c14", 0.7, relief=-0.0018, upright=True)
    tag = fillet([(-0.056, -0.168), (0.056, -0.168), (0.056, 0.052), (0.030, 0.082), (-0.030, 0.082), (-0.056, 0.052)], [0.018, 0.018, 0.018, 0.010, 0.010, 0.018], 7)
    plate("tag", tag, -0.0068, 0.0068, wood, 0.0035)
    torus((0, 0, 0.1555), 0.0125, 0.0024, bright, (0, 0, 0), 40)
