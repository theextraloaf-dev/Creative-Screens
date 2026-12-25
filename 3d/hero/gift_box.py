"""The gift box of hero scene 6: a stiff box and its lid, both covered with dark paper, the tissue paper in it and the ribbons."""

import bpy
import numpy as np
from gift_finish import card, satin, tissue
from gift_forms import strap
import gift_shape as G
import paper_shape as P
from solids import sheet
from studio import box

Material = bpy.types.Material
Object = bpy.types.Object


def _walls(z0: float, z1: float, grow: float, closed_at: float, m: Material) -> list[Object]:
    """Four walls round the box's footprint, and the board that closes them."""
    w, d, t, h, z = G.BOX[0] + grow, G.BOX[2] + grow, G.BOARD, z1 - z0, (z0 + z1) / 2
    walls = [box(0, s * (d - t) / 2, z, w, t, h, m, G.BOARD * 0.3, 3) for s in (-1, 1)]
    walls += [box(s * (w - t) / 2, 0, z, t, d - 0.002, h, m, G.BOARD * 0.3, 3) for s in (-1, 1)]
    return [*walls, box(0, 0, closed_at, w - 0.001, d - 0.001, t, m, G.BOARD * 0.3, 3)]


def body() -> list[Object]:
    return _walls(0, G.OPEN, 0, G.BOARD / 2, card("box paper", G.PAPER))


def lid() -> list[Object]:
    return _walls(G.OPEN, G.BOX[1], G.LOOSE, G.BOX[1] - G.BOARD / 2, card("lid paper", G.PAPER))


class Tissue:
    """The tissue paper. open(k) puts it where it is when it has sprung up k of the way, 0 to 1."""

    def __init__(self, kind: str) -> None:
        self.shapes = P.CORNERS[kind]
        paper = tissue("tissue", G.TISSUE)
        self.corners = [sheet("tissue", P.corner(c, i), np.zeros((90, 90, 2)), paper) for i, c in enumerate(self.shapes)]
        u, v = np.meshgrid(np.linspace(-0.5, 0.5, 200), np.linspace(-0.5, 0.5, 120))
        x, y = u * (G.BOX[0] - 0.04), v * (G.BOX[2] - 0.04)
        z = P.FILL + 1.2 * P.crumple(np.stack([x, y], -1), 77, 0.24)
        self.objects = [*self.corners, sheet("filling", np.stack([x, y, z], -1), np.zeros((120, 200, 2)), paper)]
        for o in self.objects:
            o.data.set_sharp_from_angle(angle=0.35)

    def open(self, k: float) -> None:
        for i, (o, c) in enumerate(zip(self.corners, self.shapes)):
            o.data.vertices.foreach_set("co", P.corner(c, i, k).reshape(-1).astype("f"))
            o.data.update()


class Ribbons:
    """The ribbons. grow(k) lets them out to k of their length."""

    def __init__(self, kind: str) -> None:
        self.curls, self.silk, self.objects = G.RIBBONS[kind], satin("ribbon", G.SILK), []

    def grow(self, k: float) -> None:
        for o in self.objects:
            bpy.data.meshes.remove(o.data)
        self.objects = []
        for curl in self.curls:
            line, across = P.ribbon(curl)
            n = max(3, round(len(line) * k))
            if k > 0.02:
                self.objects.append(strap("ribbon", line[:n], across[:n], G.SILK_WIDTH, 0.0022, self.silk))
