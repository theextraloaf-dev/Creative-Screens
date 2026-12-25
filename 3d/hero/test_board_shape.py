"""Checks of the LED board of hero scene 5 and of how the lime sheet leaves it, which need no Blender:
python -m unittest discover -s 3d/hero"""

import json
import pathlib
import unittest

import board_shape as B
import numpy as np
import view

FRAMES = json.loads((pathlib.Path(__file__).parents[2] / "src/data/hero-story.json").read_text(encoding="utf-8"))["drop"]
UP, ACROSS = np.linspace(0, 1, 121), np.linspace(0, 1, 161)
SHEET = 0.54  # the stretch of artwork on it is this high, against its width
WORDS = {"wide": (0.345, 0.0), "tall": (0.0, 0.475)}  # how much of the picture, from the left and from the top, the page's words need
EDGE = {"wide": (0.0, 0.975), "tall": (0.10, 0.90)}  # a tall phone shows no more of the picture than this


def share(points: np.ndarray, kind: str) -> tuple[float, float, float, float]:
    """Where they are on the picture: left, top, right, bottom, each 0 to 1."""
    w, h = view.SIZE[kind]
    left, top, right, bottom = B.on_picture(points, kind)
    return left / w, top / h, right / w, bottom / h


def sizes(sheet: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """The length of each little piece of it up and across, against its length on the board."""
    tall = np.linalg.norm(np.diff(sheet, axis=0), axis=2) / (B.HEIGHT / (len(UP) - 1))
    wide = np.linalg.norm(np.diff(sheet, axis=1), axis=2) / (B.WIDTH / (len(ACROSS) - 1))
    return tall, wide


class Board(unittest.TestCase):
    def test_the_screen_has_the_shape_of_the_sheet_that_covers_it(self) -> None:
        self.assertAlmostEqual(B.HEIGHT / B.WIDTH, SHEET)
        for size in sizes(B.on_board(UP, ACROSS)):
            np.testing.assert_allclose(size, 1, atol=0.02)

    def test_it_bends_away_from_us_at_both_ends(self) -> None:
        _, y = B.face(ACROSS, 0).T
        nearest = int(y.argmin())
        self.assertTrue(len(y) * 0.2 < nearest < len(y) * 0.8)
        self.assertGreater(min(y[0], y[-1]) - y.min(), 0.5)
        self.assertLess(np.abs(np.diff(y, 3)).max(), 1e-3, "without a kink")

    def test_it_is_large_on_the_picture_and_leaves_room_for_the_words(self) -> None:
        for kind, least in {"wide": 0.5, "tall": 0.76}.items():
            left, top, right, bottom = share(B.casing(), kind)
            self.assertGreaterEqual(left, max(WORDS[kind][0], EDGE[kind][0]), kind)
            self.assertLessEqual(right, EDGE[kind][1], kind)
            self.assertGreaterEqual(top, max(WORDS[kind][1], 0.06), kind)
            self.assertGreater(right - left, least, kind)
            self.assertLess(bottom, 0.93, kind)

    def test_the_benches_stand_clear_of_it_and_hide_none_of_the_screen(self) -> None:
        for kind in view.SIZE:
            for bench in B.BENCHES:
                corners = B.bench_corners(bench)
                left, top, right, bottom = share(corners, kind)
                self.assertGreater(min(left, 1 - right), 0.03, kind)
                self.assertLess(bottom, 0.97, kind)
                across = np.linspace(0, 1, 400)
                x, y = B.face(across, 0).T
                foot = view.on_picture(np.c_[x, y, np.full(400, B.FOOT)], B.CAMERA[kind], view.SIZE[kind]) / view.SIZE[kind]
                under = foot[(foot[:, 0] > left) & (foot[:, 0] < right), 1]
                self.assertGreater(top, under.max(), f"{kind}: a bench in front of the picture")
                self.assertLess(corners[:, 1].max(), y.min() - 0.4, "room to walk between them")

    def test_on_a_phone_the_line_of_scenes_hides_neither_the_benches_nor_all_of_the_floor(self) -> None:
        bar = 0.89 * view.SIZE["tall"][1]  # on the smallest phones it begins here
        for bench in B.BENCHES:
            self.assertLess(B.on_picture(B.bench_corners(bench), "tall")[3], bar)

    def test_the_floor_ends_before_the_picture_does(self) -> None:
        for kind, (w, h) in view.SIZE.items():
            x, y = np.meshgrid(np.linspace(0, w, 60), np.linspace(0, h, 60))
            edge = (x == 0) | (x == w) | (y == h)
            at = B.on_floor(np.stack([x[edge], y[edge]], 1), kind)
            at = at[np.isfinite(at[:, 0])]
            self.assertGreater(len(at), 60)
            self.assertLess(B.floor_there(at, kind).max(), 0.004, kind)
            self.assertGreater(B.floor_there(np.array([[0.0, -1.0]]), kind)[0], 0.95)


    def test_the_glow_is_strongest_at_the_screen_and_ends_softly(self) -> None:
        far = np.linspace(0, B.HALO, 50)
        for across, up in ((1 + far / B.WIDTH, 0.5), (0.5, 1 + far / B.HEIGHT), (-far / B.WIDTH, 0.5)):
            glow = B.glow_there(up, across)
            self.assertAlmostEqual(glow[0], 1)
            self.assertAlmostEqual(glow[-1], 0)
            self.assertLessEqual(np.diff(glow).max(), 0)
        self.assertEqual(B.glow_there(0.5, 0.5), 1)


class Drop(unittest.TestCase):
    def frames(self, kind: str) -> list[np.ndarray]:
        return [B.leaving((n + 1) / FRAMES, kind, UP, ACROSS) for n in range(FRAMES)]

    def test_it_starts_flat_on_the_screen(self) -> None:
        for kind in view.SIZE:
            np.testing.assert_allclose(B.leaving(0, kind, UP, ACROSS), B.on_board(UP, ACROSS), atol=1e-6)

    def test_it_never_goes_into_the_board(self) -> None:
        x, y = B.face(np.linspace(0, 1, 2001), 0).T
        for kind in view.SIZE:
            for n, sheet in enumerate(self.frames(kind)):
                p = sheet.reshape(-1, 3)
                p = p[(p[:, 2] < B.TOP + B.LIP) & (p[:, 0] > x[0]) & (p[:, 0] < x[-1])]
                if len(p):
                    self.assertGreater((np.interp(p[:, 0], x, y) - p[:, 1]).min(), 0.004, f"{kind}, frame {n}")

    def test_the_screen_shows_from_one_side_to_the_other(self) -> None:
        for kind in view.SIZE:
            low = self.frames(kind)[FRAMES // 2][0, :, 2]
            self.assertGreater(low[0] - low[-1], 0.6, kind)

    def test_it_is_out_of_the_picture_at_the_end(self) -> None:
        for kind, size in view.SIZE.items():
            low = view.on_picture(self.frames(kind)[-1].reshape(-1, 3), B.CAMERA[kind], size)[:, 1].max()
            self.assertLess(low, 0, kind)

    def test_it_never_folds_over_its_own_words(self) -> None:
        for kind, size in view.SIZE.items():
            for n, sheet in enumerate(self.frames(kind)):
                down = view.on_picture(sheet.reshape(-1, 3), B.CAMERA[kind], size)[:, 1].reshape(sheet.shape[:2])
                seen = down[:-1] > 0  # what is above the picture's edge may do as it likes
                self.assertLess(np.where(seen, np.diff(down, axis=0), -1).max(), 0, f"{kind}, frame {n}")

    def test_it_moves_like_cloth_and_does_not_stretch(self) -> None:
        for kind in view.SIZE:
            for n, sheet in enumerate(self.frames(kind)):
                tall, wide = sizes(sheet)
                self.assertLess(tall.max(), 1.25, f"{kind}, frame {n}")
                self.assertLess(wide.max(), 1.6, f"{kind}, frame {n}")


if __name__ == "__main__":
    unittest.main()
