"""The gifts of hero scene 6 that are sewn: the cap and the canvas bag. Each is built round 0, 0, 0, facing us."""

import bpy
import cap_shape as C
from mathutils import Vector
import numpy as np
from gift_finish import Place, cotton, mark, twill
from gift_forms import stitches, strap, torus
import tote_shape as T
from solids import cloth, rod, sheet
from studio import H, fin, mat

Material = bpy.types.Material
Object = bpy.types.Object
INK, LIME, WHITE = "#171c28", "#bbd440", "#f3f4f0"
STITCH = (0.0085, 0.0040, 0.0012)  # on the cap: how long a stitch is, the gap after it, and half its thickness


def _raised(art: str, columns: int, rows: int) -> np.ndarray:
    """How high the thread stands where the artwork is, 0 to 1, rounded towards its edges: rows from the bottom up."""
    picture = bpy.data.images.load(f"{H}art/{art}.png", check_existing=True)
    w, h = picture.size
    alpha = np.empty(w * h * 4, "f")
    picture.pixels.foreach_get(alpha)
    alpha = alpha.reshape(h, w, 4)[..., 3]
    near = 4
    soft = sum(np.roll(alpha, (i, j), (0, 1)) for i in range(-near, near + 1, 2) for j in range(-near, near + 1, 2)) / 25
    at = lambda n, size: np.clip(np.round((np.arange(n) + 0.5) / n * size - 0.5).astype(int), 0, size - 1)
    return soft[np.ix_(at(rows, h), at(columns, w))]


def _thread() -> Material:
    """Satin stitch: fine threads side by side, with a shine."""
    m = mat("thread", WHITE, 0.42)
    nt = m.node_tree
    uv, lines, bump = (nt.nodes.new(f"ShaderNode{n}") for n in ("UVMap", "TexWave", "Bump"))
    lines.bands_direction, lines.inputs["Scale"].default_value, lines.inputs["Distortion"].default_value = "DIAGONAL", 95, 0.8
    bump.inputs["Distance"].default_value = 0.0010
    nt.links.new(uv.outputs[0], lines.inputs["Vector"])
    nt.links.new(lines.outputs[1], bump.inputs["Height"])
    nt.links.new(bump.outputs[0], nt.nodes["Principled BSDF"].inputs["Normal"])
    return m


def _embroidery() -> None:
    """The mark sewn on the front: a skin that lies under the cloth except where there is thread."""
    columns, rows = 560, 190
    high = _raised("gift-lockup", columns, rows)
    x, z = np.meshgrid(np.linspace(-0.5, 0.5, columns) * C.MARK_WIDTH, np.linspace(0, 1, rows) * C.MARK_HEIGHT)
    turn, up = C.on_front(x, z)
    at = C.crown(turn, up) + C.outward(turn, up) * (-0.006 + 0.0135 * np.clip(high * 1.5, 0, 1) ** 0.6)[..., None]
    sheet("embroidery", at, np.stack([x, z], 2), _thread())


def cap() -> None:
    """A six-panel cap in ink with an arched, stitched peak, a lime line in the peak's edge and the mark sewn on its front."""
    ink = twill("twill", INK)
    thread, lime = mat("seam thread", "#2b313d", 0.75), mat("piping", LIME, 0.7)
    turn, up = np.meshgrid(C.turns(), np.linspace(0, 1, 110))
    body = cloth("crown", C.crown(turn, up), C.weave(turn, up), ink, 0.008)
    body.modifiers["thick"].offset = -1
    _seams(thread)
    for middle in C.SEAMS + C.PANEL / 2:
        hole = C.crown(np.array(middle), np.array(0.66), 0.001)
        o = torus((0, 0, 0), 0.0105, 0.0036, thread, (0, 0, 0), 28)
        o.rotation_mode, o.location = "QUATERNION", hole
        o.rotation_quaternion = Vector(C.outward(np.array(middle), np.array(0.66))).to_track_quat("Z", "Y")
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=40, ring_count=20, location=C.crown(np.array(0.0), np.array(1.0)))
    top = fin(bpy.context.object, ink)
    top.scale = (0.023, 0.023, 0.011)
    _peak(ink, thread, lime)
    _embroidery()


def _seams(thread: Material) -> None:
    """A row of small stitches on either side of every seam, and one round the crown's edge."""
    s = np.linspace(0.02, 0.95, 160)
    for seam in C.SEAMS:
        for side in (-1, 1):
            reach = np.linalg.norm(C.crown(np.full(160, seam), s)[:, :2], axis=1)
            a = seam + side * np.minimum(0.0085 / np.maximum(reach, 0.02), 0.3)
            stitches(C.crown(a, s, 0.0006), C.outward(a, s), thread, *STITCH)
    a, foot = np.linspace(-np.pi, np.pi, 400), np.full(400, 0.045)
    stitches(C.crown(a, foot, 0.0006), C.outward(a, foot), thread, *STITCH)


def _peak(ink: Material, thread: Material, lime: Material) -> None:
    across, out = np.meshgrid(np.linspace(-1, 1, 201), np.linspace(1, 0, 40))
    at = C.peak(across, out)
    o = cloth("peak", at, at[..., :2], ink, 0.012)
    o.modifiers["thick"].offset = 0
    rod(C.peak(np.linspace(-0.995, 0.995, 240), np.ones(240)), 0.0042, lime)
    q = np.linspace(-0.97, 0.97, 600)
    for inside in np.arange(0.016, 0.20, 0.025):  # rows that follow its outer edge
        line = C.peak_row(q, inside)
        line[:, 2] += 0.0063
        stitches(line, np.array([0.0, 0.0, 1.0]), thread, *STITCH)


def tote() -> None:
    """A natural canvas bag with a screen print, a stitched hem and two webbing handles."""
    canvas, webbing = cotton("canvas", "#ddd3bd", "#f0e9da", 230, 0.0040), cotton("webbing", "#d8cdb4", "#ece4d2", 260, 0.0045)
    front = mark(cotton("front canvas", "#ddd3bd", "#f0e9da", 230, 0.0040), "gift-tote", Place(-0.315, -0.345, 0.62, 0.62 * 610 / 660), rough=0.8)
    thread = mat("canvas thread", "#f7f1e4", 0.8)
    u, v = np.meshgrid(np.linspace(-1, 1, 181), np.linspace(-1, 1, 201))
    for side, m in ((-1, front), (1, canvas)):
        at = T.panel(u if side < 0 else -u, v, side)
        cloth("panel", at, T.flat(u if side < 0 else -u, v), m, 0.006)
    x = np.linspace(-0.985, 0.985, 260)
    for level in (0.985, 0.900):
        line = T.panel(x, np.full(260, level), -1)
        stitches(line + (0, -0.0035, 0), np.array([0.0, -1.0, 0.0]), thread, 0.012, 0.006, 0.0014)
    for side in (-1, 1):
        line, across = T.handle(side)
        strap("handle", line, across, T.HANDLE_WIDTH, 0.0085, webbing)
    for x0 in (-T.HANDLE_AT, T.HANDLE_AT):  # where a handle is sewn on: a square with a cross in it
        w, z0, z1 = T.HANDLE_WIDTH / 2 - 0.006, T.HANDLE_FOOT + 0.006, T.TOP - 0.008
        for way in ([(-w, z0), (w, z0), (w, z1), (-w, z1), (-w, z0)], [(-w, z0), (w, z1)], [(w, z0), (-w, z1)]):
            p = np.array(way)
            s = np.linspace(0, len(p) - 1, 80)
            dx, z = np.interp(s, range(len(p)), p[:, 0]), np.interp(s, range(len(p)), p[:, 1])
            y = T.front(x0 + dx, z) - 0.0125
            stitches(np.stack([x0 + dx, y, z], 1), np.array([0.0, -1.0, 0.0]), thread, 0.010, 0.0045, 0.0014)
