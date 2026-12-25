"""The prints round the flagpole in hero scene 3: feather flags, roll-up stands and a big banner in a frame. Their sizes and
places are in display_shape.py, their artwork in art_display.py."""

from collections.abc import Callable
import math
from typing import NamedTuple

import bpy
import numpy as np
from display_shape import BANNER, BANNER_FOOT, FEATHER, PLACES, ROLL_UP, ROLL_UP_FOOT, feather_edges
from solids import bar, cloth, new_object, rod
from studio import H, box, cyl, img, mat

Material = bpy.types.Material
Object = bpy.types.Object


class Finish(NamedTuple):
    """What the stands are made of."""

    alloy: Material
    satin: Material
    dark: Material
    rope: Material


def _finish() -> Finish:
    return Finish(
        mat("pole", "#d3d7da", 0.2, metal=1),
        mat("case", "#c3c8cc", 0.33, metal=1),
        mat("base", "#171b25", 0.42, coat=0.35),
        mat("rope", "#e8eaea", 0.7),
    )


def _print(name: str, rough: float) -> Material:
    """The printed side; from behind the same print shows through, as it does on flag cloth."""
    return img(name, f"{H}art/{name}.png", rough, coat=0.08)


def feather(name: str, f: Finish) -> None:
    """A sail on a rod that bends over at the top, on a round weighted base."""
    z = np.linspace(FEATHER.foot, FEATHER.top - 0.004, 150)
    pole, free = feather_edges(z)
    u = np.linspace(0, 1, 34)
    x = pole[:, None] + (free - pole)[:, None] * u
    up = ((z - FEATHER.foot) / (FEATHER.top - FEATHER.foot))[:, None]
    # it bellies out from the wind, with soft creases that run from the rod towards the free corner
    slack = np.sin(np.pi * np.clip(u * 0.9, 0, 1)) * np.sin(np.pi * np.clip(up * 1.04, 0, 1)) ** 0.7
    crease = np.sin((up * 5.2 + x * 2.6) * 2 * np.pi) * u**1.4 * (1 - up) ** 0.6
    y = 0.085 * slack + 0.016 * crease + 0.05 * u * np.sin(up * 4.4 + 0.6)
    at = np.stack([x + 0.012, y, np.broadcast_to(z[:, None], x.shape)], 2)
    cloth(name, at, np.stack([x / FEATHER.width, np.broadcast_to(up, x.shape)], 2), _print(name, 0.5))
    pole_line = np.r_[[(0.0, 0.0, 0.09)], np.stack([pole, 0 * z, z], 1)]
    rod(pole_line, np.interp(pole_line[:, 2], [0, FEATHER.foot, FEATHER.top], [0.017, 0.016, 0.007]), f.alloy)
    sleeve = np.stack([pole, 0 * z, z], 1)
    rod(sleeve, 0.021, f.dark)
    cyl(0, 0, 0.045, 0.2, 0.09, f.dark, "Z", 0.035)
    cyl(0, 0, 0.13, 0.034, 0.1, f.dark, "Z", 0.012)


def roll_up(name: str, f: Finish) -> None:
    """A print pulled up out of its case and held by a rail along the top."""
    (w, h), half = ROLL_UP, ROLL_UP[0] / 2
    u, v = np.meshgrid(np.linspace(0, 1, 24), np.linspace(0, 1, 60))
    bow = -0.012 * np.sin(np.pi * u) * np.sin(np.pi * v) + 0.02 * (1 - v) ** 6
    at = np.stack([(u - 0.5) * w, bow, ROLL_UP_FOOT - 0.02 + v * (h + 0.02)], 2)
    cloth(name, at, np.stack([u, v], 2), _print(name, 0.36), 0.0015)
    turn = np.linspace(0, math.pi, 14)
    case = [(-0.095 * math.cos(a) + 0.01, 0.025 + 0.085 * math.sin(a) ** 0.8) for a in turn]
    bar(case, half + 0.018, f.satin)
    for side in (-1, 1):  # moulded ends and the feet that swing out under it
        end = bar([(y * 1.04, z * 1.02) for y, z in case], 0.009, f.dark, 0.002)
        end.location.x = side * (half + 0.025)
        box(side * (half - 0.12), -0.03, 0.012, 0.055, 0.36, 0.022, f.satin, 0.009, 4)
    top = ROLL_UP_FOOT + h
    bar([(-0.016, top - 0.03), (0.016, top - 0.03), (0.02, top - 0.006), (0.0, top + 0.008), (-0.02, top - 0.006)], half + 0.008, f.satin, 0.005)
    rod(np.array([(0, 0.05, 0.1), (0, 0.035, top - 0.02)]), 0.009, f.alloy)


def banner(name: str, f: Finish) -> None:
    """A wide print laced into a frame of tube, on two feet."""
    (w, h), out = BANNER, 0.1
    u, v = np.meshgrid(np.linspace(0, 1, 90), np.linspace(0, 1, 34))
    eyes = 9
    pull = np.abs(np.sin(u * eyes * np.pi)) * (0.012 * np.exp(-9 * (1 - v)) - 0.012 * np.exp(-9 * v))
    wave = 0.03 * np.sin(np.pi * v) * np.sin(u * 7 + 0.5) + 0.008 * np.sin(u * 31 + v * 4) * np.abs(v - 0.5)
    at = np.stack([(u - 0.5) * w, wave, BANNER_FOOT + v * h - pull], 2)
    cloth(name, at, np.stack([u, v], 2), _print(name, 0.44), 0.002)
    x, z0, z1 = w / 2 + out, BANNER_FOOT - out, BANNER_FOOT + h + out
    for side in (-x, x):
        rod(np.array([(side, 0, 0.02), (side, 0, z1)]), 0.026, f.alloy)
        box(side, 0, 0.022, 0.09, 0.74, 0.04, f.dark, 0.014, 4)
    for z in (z0, z1):
        rod(np.array([(-x, 0, z), (x, 0, z)]), 0.022, f.alloy)
    for i in range(eyes + 1):  # one loop of cord through each eyelet
        c = (i / eyes - 0.5) * (w - 0.08)
        for edge, tube in ((BANNER_FOOT + 0.03, z0), (BANNER_FOOT + h - 0.03, z1)):
            rod(np.array([(c - 0.012, -0.012, edge), (c + 0.014, -0.026, tube), (c + 0.02, 0.026, tube), (c, 0.01, edge)]), 0.0045, f.rope)


BUILD: dict[str, Callable[[str, Finish], None]] = {"feather": feather, "roll": roll_up, "banner": banner}


def build(kind: str) -> None:
    """Builds every piece of one layout, each where it stands."""
    f = _finish()
    for name, place in PLACES[kind].items():
        before = set(bpy.data.objects)
        BUILD[name.split("-")[0]](name, f)
        hub = new_object(f"{name} place", None)
        for o in set(bpy.data.objects) - before - {hub}:
            o.parent = hub
        hub.location = (place.x, place.y, 0)
        hub.rotation_euler.z = math.radians(place.turn)
