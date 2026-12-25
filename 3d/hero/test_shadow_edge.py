"""Checks of how a floor shadow ends at the side of a picture: python -m unittest discover -s 3d/hero"""

import unittest

import numpy as np
from PIL import Image
from shadow_edge import fade_right

SHADE, WIDTH = 40, 400


def picture() -> Image.Image:
    """A faint shadow all over, and something solid that reaches almost to the right side."""
    a = np.zeros((20, WIDTH, 4), np.uint8)
    a[..., 3] = SHADE
    a[:10, 100:395] = (200, 100, 50, 255)
    return Image.fromarray(a, "RGBA")


class ShadowEdge(unittest.TestCase):
    def setUp(self) -> None:
        self.before = np.asarray(picture())
        self.after = np.asarray(fade_right(picture()))

    def test_what_is_solid_stays_as_it_is(self) -> None:
        np.testing.assert_array_equal(self.after[:10, 100:395], self.before[:10, 100:395])

    def test_the_shadow_is_gone_before_the_side_and_whole_further_in(self) -> None:
        shadow = self.after[15, :, 3].astype(int)
        self.assertEqual(shadow[-WIDTH // 50 :].max(), 0)
        self.assertEqual(shadow[: WIDTH * 3 // 4].min(), SHADE)

    def test_it_fades_without_a_step(self) -> None:
        steps = np.diff(self.after[15, :, 3].astype(int))
        self.assertLessEqual(steps.max(), 0)
        self.assertGreaterEqual(steps.min(), -2)


if __name__ == "__main__":
    unittest.main()
