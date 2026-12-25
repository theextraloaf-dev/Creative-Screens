"""Checks of the exhibition booth's layout, which need no Blender: python -m unittest discover -s 3d/hero"""

import itertools
import unittest

import booth_shape as B
import numpy as np
from sheet_size import WALL
from view import SIZE

# On the pictures, in pixels: the part that is on the page and clear of the words and of the round buttons in the corner.
# Wide: in Arabic the picture stands further left, and the buttons at its left end at 661. Tall: a phone cuts both sides.
CLEAR = {"wide": (668, 1860), "tall": (126, 992)}
BUTTONS = (1790, 884)  # wide, in English: the round buttons' corner, from here right and down
TOP = {"wide": 110, "tall": 760}  # below the page's bar; on a phone below the words and buttons
AIR = {"wide": 16, "tall": 8}

X, Y, Z, WIDTH, HEIGHT = WALL
SCREEN = np.array([(X, Y, Z), (X, Y, Z + HEIGHT), (X + WIDTH, Y, Z), (X + WIDTH, Y, Z + HEIGHT)])
# the words on it by day and by night: how far along it each reaches, and how far down from its top
WORDS = {"MEET": (0.07, 0.66, 0.21, 0.51), "US": (0.07, 0.38, 0.54, 0.84), "WOW": (0.16, 0.89, 0.28, 0.70)}


def word(name: str) -> np.ndarray:
    a, b, top, foot = WORDS[name]
    return np.array([(X + q * WIDTH, Y, Z + HEIGHT * (1 - p)) for q in (a, b) for p in (top, foot)])


def boxes(kind: str) -> dict[str, tuple[float, float, float, float]]:
    return {name: B.on_picture(points, kind) for name, points in B.standing().items()}


def apart(a: tuple[float, ...], b: tuple[float, ...]) -> float:
    """The clear space between two boxes, or how far they are into each other, below 0."""
    return max(a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3])


class Layout(unittest.TestCase):
    def test_it_has_a_kiosk_a_counter_and_a_place_to_sit(self) -> None:
        self.assertEqual(set(B.standing()), {"kiosk", "counter", "table and chairs", "plant"})

    def test_what_stands_on_the_floor_stands_apart(self) -> None:
        for kind in SIZE:
            for (n, a), (m, b) in itertools.combinations(boxes(kind).items(), 2):
                with self.subTest(kind=kind, pieces=(n, m)):
                    self.assertGreater(apart(a, b), AIR[kind])

    def test_nothing_stands_before_the_words_on_the_screen(self) -> None:
        for kind in SIZE:
            for (name, a), says in itertools.product(boxes(kind).items(), WORDS):
                with self.subTest(kind=kind, piece=name, word=says):
                    self.assertGreater(apart(a, B.on_picture(word(says), kind)), 0)

    def test_the_kiosk_and_the_canopy_leave_the_whole_screen_in_sight(self) -> None:
        for kind in SIZE:
            screen = B.on_picture(SCREEN, kind)
            for name, a in (("kiosk", boxes(kind)["kiosk"]), ("canopy", B.on_picture(B.CANOPY.front(), kind))):
                with self.subTest(kind=kind, piece=name):
                    self.assertGreater(apart(a, screen), 0)

    def test_nothing_is_cut_off_or_under_the_words_and_buttons(self) -> None:
        for kind, (left, right) in CLEAR.items():
            built = {"canopy": B.CANOPY, "side wall": B.SIDE, "slats": B.SLATS}
            for name, (x0, y0, x1, y1) in (boxes(kind) | {n: B.on_picture(b.corners(), kind) for n, b in built.items()}).items():
                with self.subTest(kind=kind, piece=name):
                    self.assertGreaterEqual(x0, left if name != "slats" else left - 20)
                    self.assertLessEqual(x1, right)
                    self.assertGreater(y0, TOP[kind])
                    if kind == "wide":
                        self.assertTrue(x1 < BUTTONS[0] or y1 < BUTTONS[1], (x1, y1))

    def test_everything_stands_on_the_platform(self) -> None:
        p = B.PLATFORM
        for name, points in B.standing().items():
            x, y, z = points.T
            with self.subTest(piece=name):
                self.assertGreater(x.min(), p.x0)
                self.assertLess(x.max(), p.x1)
                self.assertGreater(y.min(), p.y0)
                self.assertAlmostEqual(float(z.min()), p.z1)

    def test_the_plant_grows_into_neither_the_wall_nor_the_shelves(self) -> None:
        x, y, z = B.standing()["plant"].T
        self.assertLess(x.max(), B.SIDE.x0 - 0.02)
        self.assertGreater(x.min(), B.COUNTER.x1)
        self.assertTrue(y.max() < B.SHELF_Y[0] or z.max() < B.SHELVES[0] - 0.14, (y.max(), z.max()))


class Kiosk(unittest.TestCase):
    def test_its_front_is_curved_and_its_back_flat(self) -> None:
        plan = B.kiosk_plan(0)
        x, y = plan.T
        self.assertAlmostEqual(float(np.ptp(x)), B.KIOSK.width, 3)
        self.assertAlmostEqual(float(np.ptp(y)), B.KIOSK.depth, 3)
        self.assertAlmostEqual(float(plan[0, 1]), float(plan[-1, 1]), msg="both back corners lie on one line")
        (ax, ay), (bx, by) = np.diff(plan, axis=0)[1:-2].T, np.diff(plan, axis=0)[2:-1].T
        self.assertTrue((ax * by - ay * bx > 0).all(), "the front bulges out all the way")

    def test_a_rim_goes_round_it_at_an_even_distance(self) -> None:
        inner, outer = B.kiosk_plan(0), B.kiosk_plan(0.02)
        self.assertAlmostEqual(float(np.ptp(outer[:, 0]) - np.ptp(inner[:, 0])), 0.04, 3)


if __name__ == "__main__":
    unittest.main()
