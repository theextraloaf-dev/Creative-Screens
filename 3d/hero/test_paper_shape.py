"""Checks of the gift box's tissue paper and ribbons, which need no Blender: python -m unittest discover -s 3d/hero"""

import json
import pathlib
import unittest

import gift_shape as G
import numpy as np
import paper_shape as P
from sheet_size import BOX, BOX_OPEN

STORY = json.loads((pathlib.Path(__file__).parent / "../../src/data/hero-story.json").read_text())
INSIDE = np.array([BOX[0], BOX[2]]) / 2 - G.BOARD


SHAPES = [(kind, i, c) for kind, corners in P.CORNERS.items() for i, c in enumerate(corners)]


class Tissue(unittest.TestCase):
    def test_it_stays_inside_the_box_below_its_edge(self) -> None:
        for spread in (0.0, 0.3, 0.7, 1.0):
            for kind, i, c in SHAPES:
                p = P.corner(c, i, spread).reshape(-1, 3)
                with self.subTest(kind=kind, corner=i, spread=spread):
                    self.assertTrue((np.abs(p[p[:, 2] < BOX_OPEN][:, :2]) < INSIDE).all())
                    self.assertGreater(p[:, 2].min(), G.BOARD)

    def test_the_lid_closes_over_it(self) -> None:
        for kind, i, c in SHAPES:
            p = P.corner(c, i, 0.0).reshape(-1, 3)
            with self.subTest(kind=kind, corner=i):
                self.assertLess(p[:, 2].max(), BOX[1] - G.BOARD)
                self.assertTrue((np.abs(p[:, :2]) < INSIDE).all())

    def test_it_springs_up_over_the_edge_of_the_box(self) -> None:
        tips = [P.corner(c, i)[..., 2].max() - BOX_OPEN for _, i, c in SHAPES]
        self.assertGreater(min(tips), 0.08)
        self.assertLess(max(tips), 0.50)

    def test_the_lid_never_goes_through_it(self) -> None:
        half = np.array([BOX[0] + G.LOOSE, BOX[2] + G.LOOSE, BOX[1] - BOX_OPEN]) / 2
        for kind, i, c in SHAPES:
            for t in np.linspace(0, 1, STORY["open"] + 1)[1:]:
                at, turn = G.lid_at(t, kind)
                p = (P.corner(c, i, G.sprung(t)).reshape(-1, 3) - at) @ turn
                in_lid = (np.abs(p) < half).all(1)
                if np.allclose(turn, np.eye(3)):  # level over the box, it is open to the paper: only its boards count
                    in_lid &= (np.abs(p[:, :2]) > half[:2] - G.BOARD).any(1) | (p[:, 2] > half[2] - G.BOARD)
                with self.subTest(kind=kind, corner=i, t=round(float(t), 2)):
                    self.assertFalse(in_lid.any())

    def test_it_leaves_the_words_on_the_front_in_sight(self) -> None:
        for kind, i, c in SHAPES:
            p = P.corner(c, i).reshape(-1, 3)
            before = p[p[:, 1] < -BOX[2] / 2]
            with self.subTest(kind=kind, corner=i):
                self.assertTrue(before.size == 0 or before[:, 2].min() > BOX_OPEN)

    def test_it_is_crumpled_the_same_way_every_time(self) -> None:
        p = np.stack(np.meshgrid(np.linspace(0, 1, 60), np.linspace(0, 1, 60)), -1)
        np.testing.assert_array_equal(P.crumple(p, 4, 0.2), P.crumple(p, 4, 0.2))
        self.assertGreater(float(np.abs(P.crumple(p, 4, 0.2) - P.crumple(p, 5, 0.2)).max()), 0.01)


class Ribbon(unittest.TestCase):
    def test_it_keeps_its_length_and_never_bends_edgeways(self) -> None:
        for kind, curls in G.RIBBONS.items():
            for i, curl in enumerate(curls):
                line, across = P.ribbon(curl)
                step = np.diff(line, axis=0)
                with self.subTest(kind=kind, ribbon=i):
                    self.assertAlmostEqual(float(np.linalg.norm(step, axis=1).sum()), curl.length, 6)
                    self.assertLess(float(np.abs((step / np.linalg.norm(step, axis=1, keepdims=True) * across[1:]).sum(1)).max()), 0.02)

    def test_it_starts_in_the_box_and_goes_through_no_side_of_it(self) -> None:
        for kind, curls in G.RIBBONS.items():
            for i, curl in enumerate(curls):
                line, across = P.ribbon(curl)
                edges = np.concatenate([line - across * G.SILK_WIDTH / 2, line + across * G.SILK_WIDTH / 2])
                low = edges[edges[:, 2] < BOX_OPEN]
                near = (np.abs(low[:, 0]) < BOX[0] / 2 + 0.01) & (np.abs(low[:, 1]) < BOX[2] / 2 + 0.01)
                with self.subTest(kind=kind, ribbon=i):
                    self.assertTrue((np.abs(low[near][:, :2]) < INSIDE).all(), "it goes over the edge, not through the side")
                    self.assertGreater(float(edges[:, 2].min()), 0)


if __name__ == "__main__":
    unittest.main()
