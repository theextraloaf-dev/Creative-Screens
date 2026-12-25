"""Hero scene 6: a stiff gift box opens, tissue paper springs up, ribbons curl out and eight gifts rise from it. The layout
and the movement are in gift_shape.py, the paper in paper_shape.py, the gifts themselves in gift_ware.py, gift_desk.py and
gift_cloth.py, their prints in art_gifts.py. The lime sheet wraps the box's front and the top of its lid."""

from collections.abc import Callable

import bpy
import gift_cloth
import gift_desk
import gift_shape as G
import gift_ware
from gift_box import Ribbons, Tissue, body, lid
from mathutils import Matrix
import numpy as np
from solids import new_object

Object = bpy.types.Object
MAKERS: dict[str, Callable[[], None]] = {
    "tote": gift_cloth.tote,
    "bottle": gift_ware.bottle,
    "cap": gift_cloth.cap,
    "mug": gift_ware.mug,
    "notebook": gift_desk.notebook,
    "award": gift_ware.award,
    "badge": gift_ware.badge,
    "keyring": gift_desk.keyring,
}
SLACK = 0.002  # metres a gift may reach out of its boxes

__all__ = ["Gifts", "body", "lid", "lid_matrix"]


def _matrix(turn: np.ndarray, at: np.ndarray, size: float = 1.0) -> Matrix:
    m = Matrix((turn * size).tolist()).to_4x4()
    m.translation = at.tolist()
    return m


def lid_matrix(t: float, kind: str) -> Matrix:
    """How the lid, built in its place on the box, is moved at the time t."""
    at, turn = G.lid_at(t, kind)
    return _matrix(turn, at) @ Matrix.Translation((-G.MIDDLE).tolist())


def _points(o: Object) -> np.ndarray:
    """All points of an object as it is drawn, with its bevels and thickness."""
    drawn = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = drawn.to_mesh()
    p = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get("co", p)
    drawn.to_mesh_clear()
    m = np.array(o.matrix_basis)
    return p.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]


def _check_room(name: str, parts: list[Object]) -> None:
    """Stops the render if a gift is larger than gift_shape.PARTS says: the tests would then miss what it touches."""
    p = np.concatenate([_points(o) for o in parts])
    out = np.min([np.maximum(np.array(room.low) - p, p - np.array(room.high)).max(1) for room in G.PARTS[name]], 0).max()
    if out > SLACK:
        raise ValueError(f"The {name} reaches {out:.3f} m out of its boxes in gift_shape.PARTS")


class _Gift:
    """One gift, all its parts on one hub at its middle."""

    def __init__(self, name: str) -> None:
        before = set(bpy.data.objects)
        MAKERS[name]()
        self.name, self.parts = name, [o for o in bpy.data.objects if o not in before]
        _check_room(name, self.parts)
        self.hub = new_object(name, None)
        shift = Matrix.Translation((-G.GIFTS[name].middle()).tolist())
        for o in self.parts:
            o.matrix_world = shift @ o.matrix_basis
            o.parent = self.hub

    def put(self, pose: G.Pose | None) -> None:
        for o in self.parts:
            o.hide_render = pose is None
        if pose:
            self.hub.matrix_world = _matrix(G.turned(pose.turn), pose.at, pose.size)


class Gifts:
    """All that comes out of the box. at(t) puts everything where it is at the time t, 0 to 1."""

    def __init__(self, kind: str) -> None:
        self.kind = kind
        self.gifts = [_Gift(name) for name in G.GIFTS]
        self.tissue, self.ribbons = Tissue(kind), Ribbons(kind)

    def at(self, t: float) -> None:
        for gift in self.gifts:
            gift.put(G.gift_at(gift.name, self.kind, t))
        self.tissue.open(G.sprung(t))
        self.ribbons.grow(G.ease(t, 0.20, 0.96))
