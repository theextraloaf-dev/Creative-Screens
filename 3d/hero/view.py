"""How a camera sees a scene, as a sum: where points in metres lie on the picture. Needs no Blender, so the tests can check
that nothing in a scene is crowded, hidden or cut off."""

from typing import NamedTuple

import numpy as np

SIZE = {"wide": (1920, 1080), "tall": (1120, 1820)}


class Camera(NamedTuple):
    """Where it stands, what it looks at, and (lens in mm, shift across, shift up). x to the right, y away from us, z up."""

    at: tuple[float, float, float]
    to: tuple[float, float, float]
    view: tuple[float, float, float]


def on_picture(points: np.ndarray, camera: Camera, size: tuple[int, int]) -> np.ndarray:
    """Where points lie on the picture, in pixels from its top left corner."""
    w, h = size
    ahead = np.subtract(camera.to, camera.at)
    ahead = ahead / np.linalg.norm(ahead)
    right = np.cross(ahead, (0, 0, 1))
    right = right / np.linalg.norm(right)
    seen = np.asarray(points, float) - camera.at
    lens, across, up = camera.view
    k = lens / 36 / (seen @ ahead)
    x = 0.5 + k * (seen @ right) - across
    y = h / w / 2 - k * (seen @ np.cross(right, ahead)) + up
    return np.stack([x * w, y * w], 1)


def box(points: np.ndarray, camera: Camera, size: tuple[int, int]) -> tuple[float, float, float, float]:
    """The frame round points on the picture: left, top, right, bottom."""
    at = on_picture(points, camera, size)
    return (*at.min(0), *at.max(0))
