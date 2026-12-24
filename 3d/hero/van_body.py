"""The van's bodywork as Blender meshes: van_shape.py's rings joined into one skin, and pieces of it lifted clear of the
skin or sunk under it for the glass, the lamps and the trim, so every part follows the same curves."""

import bpy
import numpy as np
import van_shape as V

Array = np.ndarray
RINGS = 440


class Skin:
    """The skin as a grid of points: one row a ring, from the middle of the back round the near side to the front and on
    round the far side to the back again."""

    def __init__(self) -> None:
        u = np.linspace(0, V.ROOF_U - 0.004, RINGS)
        rows = [V.ring(float(h), 300, 620, 60) for h in u]
        x, y, q = (np.stack([r[i] for r in rows]) for i in range(3))
        z = V.z_of(u)[:, None] + 0 * x
        y = y + V.pressed(x, z) * V.smooth((y - 0.55) / 0.2)
        both = lambda a, s: np.concatenate([s * a[:, ::-1], a[:, 1:]], 1)
        self.at = np.stack([both(x, 1), np.concatenate([-y[:, ::-1], y[:, 1:]], 1), both(z, 1)], 2)
        self.side = np.stack([self.at[..., 0], u[:, None] + 0 * self.at[..., 0], 0 * self.at[..., 0]], 2)
        self.nose = np.stack([both(q, 1), V.p_of(self.at[..., 2]), 0 * self.at[..., 0]], 2)
        across, up = np.gradient(self.at, axis=1), np.gradient(self.at, axis=0)
        out = np.cross(across, up)
        self.out = out / np.maximum(np.linalg.norm(out, axis=2), 1e-9)[..., None]

    def piece(self, name: str, material: bpy.types.Material, off: float = 0.0, keep: Array | None = None) -> bpy.types.Object:
        """The skin, or the part of it where `keep` holds, `off` metres clear of where it lies."""
        rows, cols = self.at.shape[:2]
        i = np.arange(rows * cols).reshape(rows, cols)
        quads = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], 2).reshape(-1, 4)
        if keep is not None:
            quads = quads[keep.reshape(-1)[quads].any(1)]
        used, quads = np.unique(quads, return_inverse=True)
        quads = quads.reshape(-1, 4)
        points = (self.at + self.out * off).reshape(-1, 3)[used]
        mesh = bpy.data.meshes.new(name)
        mesh.vertices.add(len(points))
        mesh.vertices.foreach_set("co", points.reshape(-1).astype("f"))
        mesh.loops.add(quads.size)
        mesh.loops.foreach_set("vertex_index", quads.reshape(-1).astype("i"))
        mesh.polygons.add(len(quads))
        mesh.polygons.foreach_set("loop_start", np.arange(0, quads.size, 4, dtype="i"))
        mesh.polygons.foreach_set("use_smooth", np.ones(len(quads), bool))
        for key, flat in (("side", self.side), ("nose", self.nose)):
            layer = mesh.attributes.new(key, "FLOAT_VECTOR", "POINT")
            layer.data.foreach_set("vector", flat.reshape(-1, 3)[used].reshape(-1).astype("f"))
        mesh.update(calc_edges=True)
        mesh.materials.append(material)
        thing = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(thing)
        return thing

    def _read(self, j: float, k0: float, k1: float) -> tuple[Array, Array]:
        """The skin between its points: j rows up, k0 along the row below and k1 along the one above."""
        a = min(int(j), self.at.shape[0] - 2)
        found = []
        for grid in (self.at, self.out):
            ends = []
            for r, k in ((a, k0), (a + 1, k1)):
                b = min(int(k), grid.shape[1] - 2)
                ends.append(grid[r, b] * (1 - k + b) + grid[r, b + 1] * (k - b))
            found.append(ends[0] * (1 - j + a) + ends[1] * (j - a))
        return found[0], found[1]

    def on(self, x: float, z: float, off: float = 0.0) -> Array:
        """A place on the near side as seen from the side, `off` clear of the skin."""
        near = self.at.shape[1] // 2
        j = float(np.interp(z, self.at[:, 0, 2], np.arange(len(self.at))))
        a = min(int(j), len(self.at) - 2)
        k = [40 + float(np.interp(x, self.at[r, 40:near, 0], np.arange(near - 40))) for r in (a, a + 1)]
        at, out = self._read(j, *k)
        return at + out * off

    def on_nose(self, q: float, p: float, off: float = 0.0, far: bool = False) -> Array:
        """A place on the nose map, on the near side or the far one, `off` clear of the skin."""
        middle = self.at.shape[1] // 2
        j = float(np.interp(p, self.nose[:, 0, 1], np.arange(len(self.at))))
        a = min(int(j), len(self.at) - 2)
        k = [float(np.interp(q, self.nose[r, middle:, 0], np.arange(middle + 1))) for r in (a, a + 1)]
        at, out = self._read(j, *((middle + v if far else middle - v) for v in k))
        return at + out * off
