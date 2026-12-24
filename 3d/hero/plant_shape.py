"""A pot plant as points: arching stems with leaves in pairs. Needs no Blender, so the booth's layout can be checked with the
plant's true size. Metres, round 0, 0 on the floor."""

from typing import NamedTuple

import numpy as np


class Plant(NamedTuple):
    stems: list[np.ndarray]  # points up each one
    leaves: np.ndarray
    faces: np.ndarray


POT_HEIGHT = 0.34  # of the plant's own height
POT_RADIUS = 0.17
STEMS, JOINTS = 11, 15


def _leaf(base: np.ndarray, out: np.ndarray, up: np.ndarray, length: float, width: float) -> np.ndarray:
    """One pointed leaf, folded a little along its middle: 7 rows of 3 points."""
    side = np.cross(out, up)
    side = side / np.linalg.norm(side)
    t = np.linspace(0, 1, 7)[:, None]
    half = width * np.sin(np.pi * t**0.8) ** 0.85
    spine = base + out * length * t - up * 0.18 * length * t**2
    return np.stack([spine - side * half + up * half * 0.28, spine, spine + side * half + up * half * 0.28], 1).reshape(-1, 3)


def _stem(i: int, height: float) -> tuple[np.ndarray, np.ndarray]:
    """The way it leans, and its points from the pot to its tip."""
    turn, spread = i * 2.39996, 0.25 + 0.75 * ((i * 5) % STEMS) / STEMS
    away = np.array([np.cos(turn), np.sin(turn), 0.0])
    tall = height * (1 - POT_HEIGHT) * (1.0 - 0.42 * spread**2) * 0.93
    t = np.linspace(0, 1, JOINTS)[:, None]
    out = away * height * spread * (POT_RADIUS * 0.35 + 0.20 * t**1.7)
    return away, out + np.array([0, 0, height]) * POT_HEIGHT * 0.86 + np.array([0, 0, 1.0]) * tall * (t - 0.10 * t**3) / 0.9


def _leaves(line: np.ndarray, away: np.ndarray, height: float) -> list[np.ndarray]:
    """Pairs of them up a stem, and one at its tip."""
    made = []
    for j in range(2, JOINTS, 2):
        along = line[j] - line[j - 1]
        along = along / np.linalg.norm(along)
        across = np.cross(along, away)
        across = across / np.linalg.norm(across)
        size = height * 0.155 * (1.05 - 0.45 * abs(j - 8) / 7)
        for side in (-1, 1) if j < JOINTS - 1 else (0,):
            out = along * (0.72 if side else 1.0) + across * side * 0.69
            made.append(_leaf(line[j], out / np.linalg.norm(out), np.cross(across, along), size, size * 0.27))
    return made


def grow(height: float) -> Plant:
    """The whole plant, pot excepted."""
    stems = [_stem(i, height) for i in range(STEMS)]
    leaves = [leaf for away, line in stems for leaf in _leaves(line, away, height)]
    k = (np.arange(6)[:, None] * 3 + np.arange(2)).ravel()
    one = np.stack([k, k + 1, k + 4, k + 3], 1)
    return Plant([line for _, line in stems], np.concatenate(leaves), np.concatenate([one + 21 * n for n in range(len(leaves))]))


def outline(height: float) -> np.ndarray:
    """Points all round it: every leaf, and the rims of its pot."""
    a = np.linspace(0, 2 * np.pi, 24, endpoint=False)
    r = POT_RADIUS * height
    rim = np.stack([r * np.cos(a), r * np.sin(a)], 1)
    return np.concatenate([grow(height).leaves, np.c_[rim, np.zeros(24)], np.c_[rim, np.full(24, POT_HEIGHT * height)]])
