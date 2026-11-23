"""
Re-grade "The Throne and Liberty" film frames so their backdrop matches the home page surface.

  light cuts: the warm beige backdrop (about #deddd4) becomes the page's cool blue-white
              (--home-surface, #f7f9fd → #eaf0f8); bright neutrals only, so the dark book and
              the film's words are untouched.
  dark cuts:  the grey wall (about #1a1c1d) becomes the page's navy (#16223a → #0c1424);
              dark neutrals only, so the white words and highlights are untouched.

Hue is replaced by the page tint while each pixel keeps its own brightness, so the window light,
shadows and texture stay; colourful pixels (water highlights, anything saturated) are left alone.

Usage (needs numpy + Pillow):
  python recolor-film.py <frames dir> <light|dark> [out dir]
The originals are kept in media-source/frames-original/ (re-export from media-source/films/ if lost).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def grade(rgb: np.ndarray, mode: str) -> np.ndarray:
    f = rgb.astype(np.float32)
    y = 0.2126 * f[..., 0] + 0.7152 * f[..., 1] + 0.0722 * f[..., 2]
    chroma = f.max(axis=-1) - f.min(axis=-1)
    if mode == "light":
        neutral = 1.0 - smoothstep(24.0, 52.0, chroma)  # the warm haze is fairly saturated
        tint = np.array([238, 242, 249], np.float32)  # #eef2f9, the surface's middle
        w = smoothstep(120.0, 185.0, y) * neutral
        # lift the backdrop to the page's brightness (film ≈ 215–233, page ≈ 234–247)
        y2 = np.where(y > 150, 150 + (y - 150) * 1.16, y)
    else:
        neutral = 1.0 - smoothstep(14.0, 34.0, chroma)  # leave anything colourful alone
        tint = np.array([15, 26, 48], np.float32)  # #0f1a30, the surface's middle
        # the deepest tones only (the wall), so the book's greys keep their own colour
        w = (1.0 - smoothstep(26.0, 62.0, y)) * neutral * 0.9
        y2 = y * 0.92
    ratio = tint / (0.2126 * tint[0] + 0.7152 * tint[1] + 0.0722 * tint[2])
    target = np.clip(y2[..., None] * ratio, 0, 255)
    out = f + (target - f) * w[..., None]
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)


def main():
    src = Path(sys.argv[1])
    mode = sys.argv[2]
    dst = Path(sys.argv[3]) if len(sys.argv) > 3 else src
    dst.mkdir(parents=True, exist_ok=True)
    for p in sorted(src.glob("*.webp")):
        im = Image.open(p).convert("RGB")
        Image.fromarray(grade(np.asarray(im), mode)).save(dst / p.name, "WEBP", quality=72, method=4)
    print("graded", src, "→", dst)


if __name__ == "__main__":
    main()
