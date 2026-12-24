"""Checks of the display pieces round the flagpole, which need no Blender: python -m unittest discover -s 3d/hero"""

import itertools
import unittest

import display_shape as D
import numpy as np
from sheet_size import FLAG, FLAG_DROOP

# On the pictures, in pixels: the part that is on the page and clear of the words and of the round buttons in the corner.
# Wide: in Arabic the picture stands further left, and the buttons at its left end at 661. Tall: a phone cuts both sides.
CLEAR = {"wide": (668, 1860), "tall": (126, 992)}
BUTTONS = (1790, 884)  # wide, in English: the round buttons' corner, from here right and down
AIR = {"wide": 22, "tall": 16}

X0, Z0, WIDTH, HEIGHT = FLAG
SHAFT = np.array([(X0 - 0.09, 0, 0), (X0 - 0.01, 0, Z0 + HEIGHT + 0.36)])
FOOT = np.array([(X0 - 0.39, 0, 0), (X0 + 0.29, 0, 0), (X0 - 0.05, 0.34, 0.17), (X0 - 0.05, -0.34, 0)])
LIME = np.array([(X0, 0, Z0), (X0, 0, Z0 + HEIGHT), (X0 + 0.97 * WIDTH, 0.2, Z0 - FLAG_DROOP), (X0 + 0.97 * WIDTH, -0.3, Z0 + HEIGHT)])


def boxes(kind: str) -> dict[str, tuple[float, float, float, float]]:
    return {name: D.box(D.corners(name, place), kind) for name, place in D.PLACES[kind].items()}


def apart(a: tuple[float, ...], b: tuple[float, ...]) -> float:
    """The clear space between two boxes, or how far they are into each other, below 0."""
    return max(a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3])


class Pieces(unittest.TestCase):
    def test_every_piece_stands_clear_of_the_others(self) -> None:
        for kind in D.PLACES:
            for (n, a), (m, b) in itertools.combinations(boxes(kind).items(), 2):
                with self.subTest(kind=kind, pieces=(n, m)):
                    self.assertGreater(apart(a, b), AIR[kind])

    def test_the_big_flag_and_its_pole_hide_none_of_them(self) -> None:
        for kind in D.PLACES:
            for (n, a), (m, points) in itertools.product(boxes(kind).items(), {"shaft": SHAFT, "foot": FOOT, "flag": LIME}.items()):
                with self.subTest(kind=kind, pieces=(n, m)):
                    self.assertGreater(apart(a, D.box(points, kind)), 6)

    def test_nothing_is_cut_off_or_under_the_words_and_buttons(self) -> None:
        for kind, (left, right) in CLEAR.items():
            for name, (x0, y0, x1, y1) in boxes(kind).items():
                with self.subTest(kind=kind, piece=name):
                    self.assertGreaterEqual(x0, left)
                    self.assertLessEqual(x1, right)
                    self.assertGreater(y0, 0)
                    self.assertLess(y1, D.SIZE[kind][1])
                    if kind == "wide":
                        self.assertTrue(x1 < BUTTONS[0] or y1 < BUTTONS[1], (x1, y1))

    def test_a_scene_holds_a_few_pieces_of_every_sort_and_no_more(self) -> None:
        for kind, places in D.PLACES.items():
            sorts = {name.split("-")[0] for name in places}
            self.assertEqual(sorts, {"roll", "feather", "banner"}, kind)
            self.assertLessEqual(len(places), 5)


class FeatherFlag(unittest.TestCase):
    def test_its_sail_runs_up_the_pole_and_closes_at_the_tip(self) -> None:
        z = np.linspace(D.FEATHER.foot, D.FEATHER.top, 200)
        pole, free = D.feather_edges(z)
        self.assertAlmostEqual(float(pole[0]), 0)
        self.assertAlmostEqual(float(free[-1] - pole[-1]), 0)
        self.assertAlmostEqual(float(free.max()), D.FEATHER.width)
        self.assertTrue((np.diff(pole) >= 0).all())
        self.assertTrue((free[1:-1] > pole[1:-1]).all(), "the sail is open all the way between its foot and its tip")


if __name__ == "__main__":
    unittest.main()
