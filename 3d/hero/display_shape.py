"""The pieces round the flagpole in hero scene 3: their sizes, the outline of a feather flag, and where each one stands,
with a sum that says where that is on the picture. Needs no Blender, so test_display_shape.py can check that nothing is
crowded or cut off. Metres; x to the right, y away from us, z up."""

from typing import NamedTuple

import numpy as np
import view
from view import SIZE, Camera


class Place(NamedTuple):
    """Where a piece stands, and how far it is turned to our right, in degrees."""

    x: float
    y: float
    turn: float


class Feather(NamedTuple):
    """A feather flag: its top, the sail's lowest point, the sail's width."""

    top: float = 3.05
    foot: float = 0.62
    width: float = 0.74


CAMERA = {
    "wide": Camera((-1.6, -10.5, 1.25), (0, 0, 2.15), (34, -0.172, -0.012)),
    "tall": Camera((-1.6, -10.5, 1.25), (0, 0, 2.15), (44, 0.0, 0.225)),
}
FEATHER = Feather()
ROLL_UP = (0.85, 2.0)  # its print: width, height
ROLL_UP_FOOT = 0.10  # how high the print starts, at the top of its case
BANNER = (2.9, 1.0)
BANNER_FOOT = 0.42

PLACES: dict[str, dict[str, Place]] = {
    "wide": {
        "roll-up-photo": Place(-2.98, 0.0, 20),
        "feather-white": Place(-2.46, 4.2, 0),
        "banner": Place(0.39, 2.6, -5),
        "feather-pink": Place(3.09, 4.2, 0),
        "roll-up-ink": Place(3.15, 0.35, -40),
    },
    "tall": {
        "roll-up-photo": Place(-2.75, 0.0, 24),
        "banner": Place(0.48, 2.6, -5),
        "feather-pink": Place(3.02, 4.2, 0),
        "roll-up-ink": Place(3.0, 0.0, -40),
    },
}


def feather_edges(z: np.ndarray, shape: Feather = FEATHER) -> tuple[np.ndarray, np.ndarray]:
    """The sail's two edges at height z, measured from the pole: up the pole, which bends over at the top, and down the
    free side, which is cut at a slant at the foot."""
    bend = shape.foot + 0.58 * (shape.top - shape.foot)
    up = np.clip((z - bend) / (shape.top - bend), 0, 1)
    down = np.clip((z - shape.foot) / (0.17 * (shape.top - shape.foot)), 0, 1)
    pole = shape.width * (1 - np.sqrt(1 - up**2))
    return pole, np.maximum(pole, shape.width * down**0.72)


def corners(name: str, place: Place) -> np.ndarray:
    """Points round a piece, where it stands."""
    if name.startswith("feather"):
        z = np.linspace(FEATHER.foot, FEATHER.top, 40)
        pole, free = feather_edges(z)
        flat = [(-0.2, 0.0), (0.2, 0.0), *zip(pole, z), *zip(free, z)]
    elif name.startswith("roll-up"):
        half, top = ROLL_UP[0] / 2 + 0.03, ROLL_UP_FOOT + ROLL_UP[1]
        flat = [(x, z) for x in (-half, half) for z in (0.0, top)]
    else:
        half, top = BANNER[0] / 2 + 0.14, BANNER_FOOT + BANNER[1] + 0.12
        flat = [(x, z) for x in (-half, half) for z in (0.0, top)]
    x, z = np.array(flat).T
    a = np.radians(place.turn)
    return np.stack([place.x + x * np.cos(a), place.y + x * np.sin(a), z], 1)


def box(points: np.ndarray, kind: str) -> tuple[float, float, float, float]:
    """The frame round points on one of the pictures: left, top, right, bottom."""
    return view.box(points, CAMERA[kind], SIZE[kind])
