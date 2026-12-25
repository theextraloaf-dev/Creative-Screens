"""Checks of the cap and the canvas bag, which need no Blender: python -m unittest discover -s 3d/hero"""

import unittest

import cap_shape as C
import gift_shape as G
import numpy as np
import tote_shape as T
import view


class Cap(unittest.TestCase):
    def setUp(self) -> None:
        turn, up = np.meshgrid(np.linspace(-np.pi, np.pi, 181), np.linspace(0, 1, 60))
        self.crown = C.crown(turn, up)
        self.peak = C.peak(*np.meshgrid(np.linspace(-0.995, 0.995, 81), np.linspace(0, 1, 20)))

    def test_the_peak_is_sewn_on_along_the_crowns_edge(self) -> None:
        q = np.linspace(-0.995, 0.995, 81)
        between = np.linalg.norm(C.peak(q, np.zeros(81)) - C.crown(q * C.PEAK_TURN, np.zeros(81)), axis=1)
        self.assertLess(float(between.max()), 0.012)

    def test_the_peak_runs_into_the_crown_at_its_ends(self) -> None:
        for end in (-1.0, 1.0):
            along = C.peak(np.full(20, end), np.linspace(0, 1, 20))
            self.assertLess(float(np.linalg.norm(along[-1] - along[0])), 0.02)
        self.assertGreater(float(np.linalg.norm(C.peak(np.array(0.0), np.array(1.0)) - C.peak(np.array(0.0), np.array(0.0)))), 0.2)

    def test_the_whole_mark_on_it_can_be_seen(self) -> None:
        x, z = np.meshgrid(np.linspace(-0.5, 0.5, 41) * C.MARK_WIDTH, np.linspace(0, 1, 17) * C.MARK_HEIGHT)
        turn, up = C.on_front(x.ravel(), z.ravel())
        for kind, places in G.PLACES.items():
            place, tilt = places["cap"], G.turned(places["cap"].turn)
            put = lambda p: (p.reshape(-1, 3) - G.GIFTS["cap"].middle()) @ tilt.T * place.size + place[:3]
            mark, peak = put(C.crown(turn, up)), put(self.peak)
            to_us = np.array(G.CAMERA[kind].at) - mark
            to_us /= np.linalg.norm(to_us, axis=1, keepdims=True)
            facing = ((C.outward(turn, up) @ tilt.T) * to_us).sum(1)
            seen_mark, seen_peak = (view.on_picture(p, G.CAMERA[kind], view.SIZE[kind]) for p in (mark, peak))
            apart = np.linalg.norm(seen_mark[:, None] - seen_peak[None], axis=-1)
            with self.subTest(kind=kind):
                self.assertGreater(float(facing.min()), 0.35)
                self.assertGreater(float(apart.min()), 6, "the peak covers it")

    def test_the_weave_is_broken_only_at_the_seams(self) -> None:
        turn, up = np.meshgrid(C.turns(), np.linspace(0, 1, 30))
        jump = np.abs(np.diff(C.weave(turn, up)[..., 0], axis=1)) > 0.02
        wide = np.linalg.norm(np.diff(C.crown(turn, up), axis=1), axis=-1)
        self.assertTrue(jump.any())
        self.assertLess(float(wide[jump].max()), 0.0002)

    def test_it_is_the_same_on_both_sides_but_for_its_creases(self) -> None:
        self.assertLess(float(np.abs(self.crown[:, :, 2] - self.crown[:, ::-1, 2]).max()), 0.01)
        np.testing.assert_allclose(self.peak[..., 1], self.peak[:, ::-1, 1], atol=0.01)

    def test_the_cloth_faces_outwards(self) -> None:
        turn, up = np.meshgrid(np.linspace(-3, 3, 40), np.linspace(0.05, 0.9, 20))
        middle = np.array([0, 0, 0.05])
        self.assertTrue(((C.outward(turn, up) * (C.crown(turn, up) - middle)).sum(-1) > 0).all())

    def test_the_scene_leaves_it_the_room_it_takes(self) -> None:
        room = G.GIFTS["cap"]
        p = np.concatenate([self.crown.reshape(-1, 3), self.peak.reshape(-1, 3)])
        self.assertTrue((p.min(0) >= room.low).all() and (p.max(0) <= room.high).all(), (p.min(0), p.max(0)))


class Tote(unittest.TestCase):
    def setUp(self) -> None:
        self.u, self.v = np.meshgrid(np.linspace(-1, 1, 81), np.linspace(-1, 1, 81))

    def test_the_front_stays_before_the_back(self) -> None:
        self.assertTrue((T.panel(self.u, self.v, -1)[..., 1] < T.panel(self.u, self.v, 1)[..., 1]).all())

    def test_it_is_sewn_up_at_its_sides_and_bottom_and_open_on_top(self) -> None:
        apart = lambda u, v: float(np.linalg.norm(T.panel(np.array(u), np.array(v), -1) - T.panel(np.array(u), np.array(v), 1)))
        for u, v in ((-1.0, 0.0), (1.0, 0.0), (0.0, -1.0), (1.0, -1.0)):
            self.assertLess(apart(u, v), 0.01)
        self.assertGreater(apart(0.0, 1.0), 0.04)

    def test_the_handles_lie_on_the_cloth_where_they_are_sewn(self) -> None:
        for side in (-1, 1):
            line, across = T.handle(side)
            np.testing.assert_allclose(np.linalg.norm(across, axis=1), 1, atol=1e-6)
            sewn = line[line[:, 2] < T.TOP - 0.01]
            y = np.array([T.panel(x / (T.WIDTH / 2), z / (T.HEIGHT / 2), side)[1] for x, _, z in sewn])
            with self.subTest(side=side):
                self.assertLess(float(np.abs(sewn[:, 1] - y).max()), 0.03)
                self.assertTrue((side * (sewn[:, 1] - y) > 0).all(), "on the outside")

    def test_the_scene_leaves_it_the_room_it_takes(self) -> None:
        room = G.GIFTS["tote"]
        p = np.concatenate([T.panel(self.u, self.v, s).reshape(-1, 3) for s in (-1, 1)] + [T.handle(s)[0] for s in (-1, 1)])
        self.assertTrue((p.min(0) >= room.low).all() and (p.max(0) <= room.high).all(), (p.min(0), p.max(0)))


if __name__ == "__main__":
    unittest.main()
