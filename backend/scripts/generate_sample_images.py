"""Generate synthetic test images for Smart Screening OpenCV verification and demos."""

from __future__ import annotations

import cv2
import numpy as np


def make_valid_oral_film_png(
    bgr_color: tuple[int, int, int] = (96, 152, 198),
    width: int = 640,
    height: int = 480,
) -> bytes:
    """Create a sharp, well-lit image with a centered golden-amber oral film strip on matte white card."""
    rng = np.random.default_rng(42)
    # Matte bright neutral card background with subtle paper grain for realistic Laplacian response
    img = np.full((height, width, 3), (242, 244, 245), dtype=np.uint8)
    grain = rng.integers(-3, 4, size=(height, width, 3), dtype=np.int16)
    img = np.clip(img.astype(np.int16) + grain, 0, 255).astype(np.uint8)

    # Draw subtle calibration card frame corners
    cv2.rectangle(img, (40, 35), (width - 40, height - 35), (210, 214, 216), 2)

    # Draw centered oral film strip (280x190) with realistic micro-texture
    fx1, fy1 = width // 2 - 140, height // 2 - 95
    fx2, fy2 = width // 2 + 140, height // 2 + 95
    film_patch = np.full((fy2 - fy1, fx2 - fx1, 3), bgr_color, dtype=np.uint8)
    film_grain = rng.integers(-6, 7, size=film_patch.shape, dtype=np.int16)
    film_patch = np.clip(film_patch.astype(np.int16) + film_grain, 0, 255).astype(np.uint8)
    img[fy1:fy2, fx1:fx2] = film_patch

    # Crisp edge shadow & polymer border
    cv2.rectangle(img, (fx1, fy1), (fx2, fy2), (55, 110, 145), 2)

    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


def make_blurry_oral_film_png() -> bytes:
    raw = make_valid_oral_film_png()
    arr = np.frombuffer(raw, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    blurred = cv2.GaussianBlur(img, (31, 31), 9.0)
    ok, buf = cv2.imencode(".png", blurred)
    assert ok
    return buf.tobytes()


def make_dark_oral_film_png() -> bytes:
    img = np.full((480, 640, 3), (12, 14, 15), dtype=np.uint8)
    cv2.rectangle(img, (180, 145), (460, 335), (28, 34, 42), -1)
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


def make_empty_background_png() -> bytes:
    rng = np.random.default_rng(7)
    img = np.full((480, 640, 3), (238, 240, 241), dtype=np.uint8)
    grain = rng.integers(-2, 3, size=(480, 640, 3), dtype=np.int16)
    img = np.clip(img.astype(np.int16) + grain, 0, 255).astype(np.uint8)
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


def make_offcenter_oral_film_png() -> bytes:
    rng = np.random.default_rng(11)
    img = np.full((480, 640, 3), (242, 244, 245), dtype=np.uint8)
    grain = rng.integers(-3, 4, size=(480, 640, 3), dtype=np.int16)
    img = np.clip(img.astype(np.int16) + grain, 0, 255).astype(np.uint8)
    # Place film near top-left edge outside center tolerance
    cv2.rectangle(img, (25, 25), (175, 145), (96, 152, 198), -1)
    cv2.rectangle(img, (25, 25), (175, 145), (55, 110, 145), 2)
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()
