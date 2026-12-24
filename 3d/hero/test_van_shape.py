"""Checks of the van's form, which needs no Blender: python -m unittest discover -s 3d/hero"""

import unittest

import numpy as np
import sheet_size
import van_shape as V


class VanShape(unittest.TestCase):
    def test_it_is_the_size_of_a_mid_size_van(self) -> None:
        length = V.RINGS[:, 2].max() - V.RINGS[:, 3].min()
        self.assertAlmostEqual(length, 5.0, delta=0.1)
        self.assertAlmostEqual(float(V.RING_Z[-1]), 2.0, delta=0.05)

    def test_heights_and_the_way_up_the_side_turn_into_each_other(self) -> None:
        z = np.linspace(0.3, 1.95, 60)
        np.testing.assert_allclose(V.z_of(V.u_of(z)), z, atol=1e-3)

    def test_the_wheels_stand_on_the_ground_inside_their_arches_and_under_the_skin(self) -> None:
        self.assertGreater(V.ARCH_R, V.WHEEL_R)
        for x in V.WHEELS:
            skin = float(V.half_width(np.array(x), V.u_of(np.array(V.WHEEL_R))))
            self.assertGreater(skin, V.WHEEL_Y)

    def test_a_ring_runs_from_the_middle_of_the_front_to_the_middle_of_the_back(self) -> None:
        x, y, way = V.ring(float(V.u_of(0.7)))
        self.assertAlmostEqual(float(y[0]), 0, places=3)
        self.assertAlmostEqual(float(y[-1]), 0, places=3)
        self.assertGreater(x[0], x[-1])
        self.assertTrue((np.diff(way) >= 0).all())

    def test_the_sheet_fits_between_the_van_s_tail_and_its_front_door(self) -> None:
        self.assertGreater(sheet_size.VAN_X0, float(V.RINGS[:, 3].min()))
        self.assertLess(sheet_size.VAN_X1, 0.215)
        self.assertLess(sheet_size.VAN_X0, V.WHEELS[0] - V.ARCH_R)

    def test_the_sheet_lies_clear_of_the_skin_all_the_way_up(self) -> None:
        skin = V.section(-1.1, 0.5, pressings=False)
        lifted = V.section(-1.1, 0.5, 0.009, pressings=False)
        np.testing.assert_allclose(np.linalg.norm(lifted - skin, axis=1), 0.009, atol=1e-6)
        self.assertTrue((lifted[: len(lifted) // 2, 0] < skin[: len(skin) // 2, 0]).all())


if __name__ == "__main__":
    unittest.main()
