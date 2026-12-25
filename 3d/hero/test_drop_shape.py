"""Checks of how the lime sheet leaves the booth, which need no Blender: python -m unittest discover -s 3d/hero"""

import json
import pathlib
import unittest

import booth_shape as B
import drop_shape as D
import numpy as np
import view
from sheet_size import WALL

FRAMES = json.loads((pathlib.Path(__file__).parents[2] / "src/data/hero-story.json").read_text(encoding="utf-8"))["drop"]
UP, ACROSS = np.linspace(0, 1, 181), np.linspace(0, 1, 91)
AIR = 0.03  # it stays this far from everything
LETTERS = 0.06  # the sign on the canopy stands this far out
LAPTOP = 0.30  # on the counter


def around(points: np.ndarray) -> B.Block:
    (x0, y0, z0), (x1, y1, z1) = points.min(0), points.max(0)
    return B.Block(x0, x1, y0, y1, z0, z1)


THINGS = {
    **{name: around(points) for name, points in B.standing().items()},
    "canopy": B.CANOPY._replace(y0=B.CANOPY.y0 - LETTERS),
    "counter": B.COUNTER._replace(z1=B.COUNTER.z1 + LAPTOP),
    "slats": B.SLATS,
    "side wall": B.SIDE,
    **{f"screen frame, bar {i}": bar for i, bar in enumerate(B.FRAME)},
    **{f"shelf {i}": B.Block(B.SIDE.x0 - 0.30, B.SIDE.x0, *B.SHELF_Y, top - 0.03, top) for i, top in enumerate(B.SHELVES)},
}


def touched(sheet: np.ndarray) -> list[str]:
    """What it is in, or nearer to than AIR."""
    x, y, z = sheet.reshape(-1, 3).T
    return [
        name
        for name, b in THINGS.items()
        if np.any((x > b.x0 - AIR) & (x < b.x1 + AIR) & (y > b.y0 - AIR) & (y < b.y1 + AIR) & (z > b.z0 - AIR) & (z < b.z1 + AIR))
    ]


def frames(kind: str) -> list[np.ndarray]:
    return [D.leaving((n + 1) / FRAMES, kind, UP, ACROSS) for n in range(FRAMES)]


class Drop(unittest.TestCase):
    def test_it_starts_flat_on_the_screen(self) -> None:
        x, y, z, width, height = WALL
        for kind in view.SIZE:
            at = D.leaving(0, kind, UP, ACROSS)
            np.testing.assert_allclose(at[..., 0], np.broadcast_to(x + ACROSS * width, at.shape[:2]), atol=1e-6)
            np.testing.assert_allclose(at[..., 1], y, atol=1e-6)
            np.testing.assert_allclose(at[..., 2], np.broadcast_to((z + UP * height)[:, None], at.shape[:2]), atol=1e-6)

    def test_it_goes_through_nothing(self) -> None:
        for kind in view.SIZE:
            for n, sheet in enumerate(frames(kind)):
                self.assertEqual(touched(sheet), [], f"{kind}, frame {n} of the drop")

    def test_it_is_out_of_the_picture_at_the_end(self) -> None:
        for kind, size in view.SIZE.items():
            low = view.on_picture(frames(kind)[-1].reshape(-1, 3), B.CAMERA[kind], size)[:, 1].max()
            self.assertLess(low, 0, kind)

    def test_it_moves_like_cloth_and_does_not_stretch(self) -> None:
        for kind in view.SIZE:
            for n, sheet in enumerate(frames(kind)):
                tall = np.linalg.norm(np.diff(sheet, axis=0), axis=2) / (D.HEIGHT / (len(UP) - 1))
                wide = np.linalg.norm(np.diff(sheet, axis=1), axis=2) / (D.WIDTH / (len(ACROSS) - 1))
                self.assertLess(tall.max(), 1.25, f"{kind}, frame {n}")
                self.assertLess(wide.max(), 1.45, f"{kind}, frame {n}")


if __name__ == "__main__":
    unittest.main()
