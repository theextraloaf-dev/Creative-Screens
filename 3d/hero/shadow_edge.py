"""Lets the exhibition booth's floor shadow fade out before the right side of its picture. In Arabic that side stands in the
middle of the page, where a shadow that is simply cut off shows as an upright line."""

import numpy as np
from PIL import Image

FADE = (0.78, 0.975)  # of the picture's width: the shadow is whole up to here, and gone from here on
SOLID = (110, 190)  # a pixel this opaque is part shadow, part booth, and from the second on all booth


def _rise(x: np.ndarray, start: float, end: float) -> np.ndarray:
    """0 up to the start, 1 from the end on, and soft in between."""
    t = np.clip((x - start) / (end - start), 0, 1)
    return t * t * (3 - 2 * t)


def fade_right(picture: Image.Image) -> Image.Image:
    """A copy of an RGBA picture whose shadow is gone at the right side. What stands in it stays as it is."""
    alpha = np.asarray(picture.getchannel("A"), np.float32)
    across = (np.arange(picture.width) + 0.5) / picture.width
    kept = 1 - _rise(across, *FADE) * (1 - _rise(alpha, *SOLID))
    faded = picture.copy()
    faded.putalpha(Image.fromarray(np.rint(alpha * kept).astype(np.uint8), "L"))
    return faded
