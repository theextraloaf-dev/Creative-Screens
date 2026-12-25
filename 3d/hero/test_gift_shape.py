"""Checks of the gift scene's layout and movement, which need no Blender: python -m unittest discover -s 3d/hero"""

import itertools
import json
import math
import pathlib
import unittest

import gift_shape as G
import numpy as np
from sheet_size import BOX
from view import SIZE

# On the pictures, in pixels: the part that is on the page and clear of the words. Wide: in Arabic the picture stands further
# left, and the round buttons at its left end at 661. Tall: a phone cuts both sides.
CLEAR = {"wide": (668, 1860), "tall": (126, 992)}
TOP = {"wide": 84, "tall": 760}  # below the page's bar; on a phone below the words and buttons
STORY = json.loads((pathlib.Path(__file__).parent / "../../src/data/hero-story.json").read_text())
TIMES = [(n + 1) / STORY["open"] for n in range(STORY["open"])]
BETWEEN = np.linspace(0, 1, 3 * STORY["open"] + 1)[1:]  # also between the frames, where a slip would show as a jump
LID_ROOM = G.Extent(tuple(-np.array([BOX[0] + G.LOOSE, BOX[2] + G.LOOSE, BOX[1] - G.OPEN]) / 2), tuple(np.array([BOX[0] + G.LOOSE, BOX[2] + G.LOOSE, BOX[1] - G.OPEN]) / 2))


def solid(room: G.Extent, at: np.ndarray, turn: np.ndarray, size: float = 1.0) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """A box anywhere: its middle, its three directions as rows, and half its size along each."""
    return np.asarray(at, float), turn.T, (np.array(room.high) - room.low) / 2 * size


def gap(a: tuple[np.ndarray, ...], b: tuple[np.ndarray, ...]) -> float:
    """The room between two boxes that stand at any angle; below 0 they are into each other (separating axes)."""
    crossed = np.cross(a[1][:, None], b[1][None]).reshape(-1, 3)
    axes = np.concatenate([a[1], b[1], crossed[np.linalg.norm(crossed, axis=1) > 1e-6]])
    axes = axes / np.linalg.norm(axes, axis=1, keepdims=True)
    reach = (np.abs(axes @ a[1].T) @ a[2]) + (np.abs(axes @ b[1].T) @ b[2])
    return float((np.abs(axes @ (a[0] - b[0])) - reach).max())


def gift(name: str, kind: str, t: float) -> list[tuple[np.ndarray, ...]]:
    """The boxes that fit round a gift, where it is at the time t; none while it is still in the box."""
    if not (pose := G.gift_at(name, kind, t)):
        return []
    turn, middle = G.turned(pose.turn), G.GIFTS[name].middle()
    return [solid(part, pose.at + turn @ (part.middle() - middle) * pose.size, turn, pose.size) for part in G.PARTS[name]]


def top(part: tuple[np.ndarray, ...]) -> float:
    """How high a box reaches."""
    at, directions, half = part
    return float(at[2] + np.abs(directions[:, 2]) @ half)


def room_between(some: list[tuple[np.ndarray, ...]], others: list[tuple[np.ndarray, ...]]) -> float:
    return min((gap(a, b) for a in some for b in others), default=math.inf)


def skin(part: tuple[np.ndarray, ...]) -> np.ndarray:
    """Points all over the faces of a box."""
    at, directions, half = part
    grid = np.array(list(itertools.product(np.linspace(-1, 1, 9), repeat=3)))
    return at + (grid[np.abs(grid).max(1) == 1] * half) @ directions


class Layout(unittest.TestCase):
    def test_every_gift_the_words_name_is_there(self) -> None:
        self.assertLessEqual({"mug", "cap", "badge", "keyring", "award"}, set(G.GIFTS))
        for kind in SIZE:
            self.assertEqual(set(G.PLACES[kind]), set(G.GIFTS))

    def test_nothing_is_cut_off_or_under_the_words(self) -> None:
        for kind, (left, right) in CLEAR.items():
            at, turn = G.lid_rest(kind)
            things = {name: G.corners(name, kind) for name in G.GIFTS} | {"lid": G.lid_points() @ turn.T + at}
            for name, points in things.items():
                with self.subTest(kind=kind, thing=name):
                    x0, y0, x1, y1 = G.on_picture(points, kind)
                    self.assertGreaterEqual(x0, left)
                    self.assertLessEqual(x1, right)
                    self.assertGreater(y0, TOP[kind])
                    self.assertLess(y1, SIZE[kind][1])


class Lid(unittest.TestCase):
    def test_it_stands_on_the_floor_against_the_box(self) -> None:
        for kind in SIZE:
            at, turn = G.lid_rest(kind)
            p = G.lid_points() @ turn.T + at
            with self.subTest(kind=kind):
                self.assertAlmostEqual(float(p[:, 2].min()), 0, 6)
                self.assertFalse(G.in_box(p))
                self.assertTrue(G.in_box(p - np.array([turn[0, 2], turn[1, 2], 0]) * 0.01), "a hair further back and it would touch")

    def test_it_starts_on_the_box_and_ends_at_rest(self) -> None:
        for kind in SIZE:
            at, turn = G.lid_at(0, kind)
            np.testing.assert_allclose(at, G.MIDDLE, atol=1e-9)
            np.testing.assert_allclose(turn, np.eye(3), atol=1e-9)
            np.testing.assert_allclose(G.lid_at(1, kind)[0], G.lid_rest(kind)[0], atol=1e-9)

    def test_it_goes_through_neither_the_box_nor_the_floor(self) -> None:
        for kind in SIZE:
            for t in TIMES:
                at, turn = G.lid_at(t, kind)
                p = G.lid_points() @ turn.T + at
                with self.subTest(kind=kind, t=round(t, 2)):
                    self.assertGreater(float(p[:, 2].min()), -1e-6)
                    self.assertFalse(G.in_box(p))


class Gifts(unittest.TestCase):
    def test_none_goes_through_another(self) -> None:
        for kind in SIZE:
            for t in BETWEEN:
                out = {name: parts for name in G.GIFTS if (parts := gift(name, kind, t))}
                for a, b in itertools.combinations(out, 2):
                    # where they would meet below the box's edge, the box and the paper hide it
                    seen = [(p, q) for p in out[a] for q in out[b] if min(top(p), top(q)) > G.OPEN]
                    with self.subTest(kind=kind, gifts=(a, b), t=round(t, 2)):
                        self.assertGreater(min((gap(p, q) for p, q in seen), default=math.inf), 0)

    def test_none_goes_through_the_lid(self) -> None:
        for kind in SIZE:
            for t in TIMES:
                lid = solid(LID_ROOM, *G.lid_at(t, kind))
                for name in G.GIFTS:
                    with self.subTest(kind=kind, gift=name, t=round(t, 2)):
                        self.assertGreater(room_between(gift(name, kind, t), [lid]), 0)

    def test_none_goes_through_the_sides_of_the_box(self) -> None:
        inside = np.array([BOX[0], BOX[2]]) / 2 - G.BOARD
        for kind in SIZE:
            for t in BETWEEN:
                for name in G.GIFTS:
                    if parts := gift(name, kind, t):
                        p = np.concatenate([skin(part) for part in parts])
                        low = p[p[:, 2] < G.OPEN]
                        with self.subTest(kind=kind, gift=name, t=round(t, 2)):
                            self.assertTrue((np.abs(low[:, :2]) < inside).all(), low)

    def test_each_ends_in_its_place_and_is_still_moving_late_in_the_scene(self) -> None:
        for kind in SIZE:
            for name, place in G.PLACES[kind].items():
                pose = G.gift_at(name, kind, 1)
                with self.subTest(kind=kind, gift=name):
                    np.testing.assert_allclose(pose.at, place[:3], atol=1e-9)
                    self.assertAlmostEqual(pose.size, place.size)
            moves = [np.linalg.norm(G.gift_at(n, kind, 0.8).at - G.gift_at(n, kind, 1).at) for n in G.GIFTS]
            self.assertGreater(max(moves), 0.05)


if __name__ == "__main__":
    unittest.main()
