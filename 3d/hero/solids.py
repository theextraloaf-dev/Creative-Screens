"""Meshes made from points, shared by the prints round the flagpole (display.py), the exhibition booth (booth.py) and the gifts
(gift_forms.py)."""

import bpy
import numpy as np
from studio import fin

Material = bpy.types.Material
Object = bpy.types.Object


def new_object(name: str, data: bpy.types.ID) -> Object:
    o = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(o)
    return o


def sheet(name: str, at: np.ndarray, uv: np.ndarray, m: Material) -> Object:
    """A skin from a grid of points (rows from the bottom up, each from left to right) and where each is on the artwork."""
    rows, cols = at.shape[:2]
    k = np.arange((rows - 1) * cols).reshape(rows - 1, cols)[:, :-1].ravel()
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(at.reshape(-1, 3).tolist(), [], np.stack([k, k + 1, k + cols + 1, k + cols], 1).tolist())
    corner = np.empty(len(mesh.loops), int)
    mesh.loops.foreach_get("vertex_index", corner)
    mesh.uv_layers.new().data.foreach_set("uv", uv.reshape(-1, 2)[corner].reshape(-1).astype("f"))
    return fin(new_object(name, mesh), m)


def cloth(name: str, at: np.ndarray, uv: np.ndarray, m: Material, thick: float = 0.003) -> Object:
    """A sheet with a thickness."""
    o = sheet(name, at, uv, m)
    o.modifiers.new("thick", "SOLIDIFY").thickness = thick
    return o


def rod(points: np.ndarray, radius: float | np.ndarray, m: Material) -> Object:
    """A round rod through points; its radius may change along the way."""
    curve = bpy.data.curves.new("rod", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = "3D", 1, 6, True
    line = curve.splines.new("POLY")
    line.points.add(len(points) - 1)
    line.points.foreach_set("co", np.c_[points, np.ones(len(points))].reshape(-1).astype("f"))
    line.points.foreach_set("radius", np.broadcast_to(radius, len(points)).astype("f"))
    line.use_smooth = True
    curve.materials.append(m)
    return new_object("rod", curve)


def bar(profile: list[tuple[float, float]], half: float, m: Material, bevel: float = 0.004) -> Object:
    """A length of extrusion lying across, from its (y, z) outline."""
    n = len(profile)
    points = [(x, y, z) for x in (-half, half) for y, z in profile]
    faces = [tuple(range(n))[::-1], tuple(range(n, 2 * n)), *((i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n))]
    mesh = bpy.data.meshes.new("bar")
    mesh.from_pydata(points, [], faces)
    o = fin(new_object("bar", mesh), m, bevel, 3)
    o.data.validate()
    return o


def slab(plan: np.ndarray, z0: float, z1: float, m: Material, bevel: float = 0.0) -> Object:
    """An upright solid from its outline seen from above, a list of (x, y) that runs anticlockwise."""
    n = len(plan)
    points = [(x, y, z) for z in (z0, z1) for x, y in plan]
    faces = [tuple(range(n))[::-1], tuple(range(n, 2 * n)), *((i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n))]
    mesh = bpy.data.meshes.new("slab")
    mesh.from_pydata(points, [], faces)
    return fin(new_object("slab", mesh), m, bevel, 3)
