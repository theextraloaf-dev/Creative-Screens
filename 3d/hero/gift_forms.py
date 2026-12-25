"""Shapes that several gifts of hero scene 6 share: turned bodies, straps, seams and boxes with round corners."""

import math

import bpy
import numpy as np
from solids import new_object, sheet
from studio import fillet, fin

Material = bpy.types.Material
Object = bpy.types.Object
CREASE = 0.65  # radians: a sharper edge than this is drawn as an edge


def _edges(o: Object, angle: float = CREASE) -> Object:
    o.data.set_sharp_from_angle(angle=angle)
    return o


def turned(name: str, profile: list[tuple[float, float]], m: Material, around: int = 128, girth: float | None = None) -> Object:
    """A body turned on a lathe from its (radius, height) outline. Its UV map is metres round it, 0 in front, and metres up;
    `girth` is the radius that the metres round it are measured at."""
    line = np.array(profile, float)
    a = np.linspace(-math.pi, math.pi, around + 1)
    r, z = line[:, :1], np.broadcast_to(line[:, 1:], (len(line), around + 1))
    at = np.stack([r * np.sin(a), -r * np.cos(a), z], 2)
    uv = np.stack([np.broadcast_to(a * (girth or line[:, 0].max()), z.shape), z], 2)
    return _edges(sheet(name, at, uv, m))


def rounded(points: list[tuple[float, float]], radii: float | list[float], steps: int = 7) -> list[tuple[float, float]]:
    """An open outline with its inner corners rounded; `radii` is one for all, or one for each point."""
    each = radii if isinstance(radii, list) else [0.0, *[radii] * (len(points) - 2), 0.0]
    return [tuple(p) for p in fillet(points, each, steps)]


def _frames(line: np.ndarray, across: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Along a line: the way across a strap, square to the line, and the way out of its face."""
    along = np.gradient(line, axis=0)
    along /= np.linalg.norm(along, axis=1, keepdims=True)
    wide = across - along * (across * along).sum(1, keepdims=True)
    wide /= np.linalg.norm(wide, axis=1, keepdims=True)
    return wide, np.cross(wide, along)


def strap(name: str, line: np.ndarray, across: np.ndarray, width: float, thick: float, m: Material, columns: int = 9) -> Object:
    """A flat band along a line; `across` says which way its width goes at each point."""
    wide, _ = _frames(line, np.broadcast_to(np.asarray(across, float), line.shape))
    u = np.linspace(-0.5, 0.5, columns)
    at = line[:, None] + wide[:, None] * (u * width)[None, :, None]
    far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    uv = np.stack(np.broadcast_arrays(far[:, None], u * width), 2)
    o = sheet(name, at, uv, m)
    solid = o.modifiers.new("thick", "SOLIDIFY")
    solid.thickness, solid.offset = thick, 0
    if thick > 0.004:
        soft = o.modifiers.new("soft", "BEVEL")
        soft.width, soft.segments = thick * 0.35, 3
    return o


def tube(name: str, line: np.ndarray, across: np.ndarray, half: np.ndarray, m: Material, around: int = 28) -> Object:
    """An oval bar bent along a line: `half` is, at each point, half its width (along `across`) and half its thickness."""
    wide, out = _frames(line, np.broadcast_to(np.asarray(across, float), line.shape))
    a = np.linspace(0, 2 * np.pi, around + 1)
    size = np.broadcast_to(half, (len(line), 2))
    at = line[:, None] + wide[:, None] * (size[:, :1] * np.cos(a))[..., None] + out[:, None] * (size[:, 1:] * np.sin(a))[..., None]
    return _edges(sheet(name, at, np.zeros((*at.shape[:2], 2)), m), 1.2)


def through(*points: tuple[float, float, float], steps: int = 14) -> np.ndarray:
    """A smooth line through points (a Catmull-Rom curve)."""
    p = np.array(points, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    t = np.linspace(0, 1, steps, endpoint=False)[:, None]
    parts = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        parts.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    return np.vstack([*parts, p[-2:-1]])


def stitches(line: np.ndarray, out: np.ndarray, m: Material, length: float = 0.011, gap: float = 0.0055, radius: float = 0.0016) -> Object:
    """A row of stitches along a line on a surface; `out` is the way out of the surface at each point."""
    far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    count = max(1, int(far[-1] / (length + gap)))
    s = (np.arange(count) + 0.5) * far[-1] / count
    put = lambda q: np.stack([np.interp(s, far, q[:, i]) for i in range(3)], 1)
    centre, normal = put(line), put(np.broadcast_to(out, line.shape))
    along = put(np.gradient(line, axis=0))
    along /= np.linalg.norm(along, axis=1, keepdims=True)
    normal /= np.linalg.norm(normal, axis=1, keepdims=True)
    side = np.cross(along, normal)
    points, faces = _bead()
    n = len(points)
    size = points * (length / 2, radius, radius)
    at = centre[:, None] + size[None, :, :1] * along[:, None] + size[None, :, 1:2] * side[:, None] + size[None, :, 2:] * normal[:, None]
    mesh = bpy.data.meshes.new("stitches")
    mesh.from_pydata(at.reshape(-1, 3).tolist(), [], np.concatenate([faces + n * i for i in range(count)]).tolist())
    return fin(new_object("stitches", mesh), m)


def _bead(rings: int = 6, around: int = 8) -> tuple[np.ndarray, np.ndarray]:
    """A small round grain, 1 in radius: its points and four-sided faces."""
    t, a = np.linspace(0, np.pi, rings + 1)[:, None], np.linspace(0, 2 * np.pi, around, endpoint=False)
    points = np.stack(np.broadcast_arrays(-np.cos(t), np.sin(t) * np.cos(a), np.sin(t) * np.sin(a)), 2).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(rings), np.arange(around), indexing="ij")
    k, right = i * around + j, i * around + (j + 1) % around
    return points, np.stack([k, right, right + around, k + around], 2).reshape(-1, 4)


def block(name: str, width: float, height: float, depth: float, corner: float | list[float], m: Material, bevel: float = 0.004) -> Object:
    """A slab that faces us, round 0, 0, 0, with rounded corners. Its UV map is metres across and up, from its middle."""
    w, h, d = width / 2, height / 2, depth / 2
    outline = fillet([(-w, -h), (w, -h), (w, h), (-w, h)], corner, 8)
    return plate(name, outline, -d, d, m, bevel)


def plate(name: str, outline: list[tuple[float, float]], front: float, back: float, m: Material, bevel: float = 0.004) -> Object:
    """An outline (x, z) given a thickness, from y = front to y = back; its UV map is metres across and up."""
    n = len(outline)
    points = [(x, y, z) for y in (front, back) for x, z in outline]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1)), *((i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n))]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    uv = mesh.uv_layers.new()
    corner = np.empty(len(mesh.loops), int)
    mesh.loops.foreach_get("vertex_index", corner)
    uv.data.foreach_set("uv", np.array(points)[corner][:, [0, 2]].reshape(-1).astype("f"))
    o = fin(new_object(name, mesh), None, 0)
    o.data.materials.append(m)
    if bevel:
        round_ = o.modifiers.new("round", "BEVEL")
        round_.width, round_.segments, round_.limit_method, round_.angle_limit = bevel, 4, "ANGLE", 0.6
    return _edges(o)


def torus(at: tuple[float, float, float], big: float, small: float, m: Material, turn: tuple[float, float, float] = (math.pi / 2, 0, 0), steps: int = 72) -> Object:
    """A ring; as it comes it faces us."""
    bpy.ops.mesh.primitive_torus_add(location=at, rotation=turn, major_radius=big, minor_radius=small, major_segments=steps, minor_segments=18)
    return fin(bpy.context.object, m)
