from __future__ import annotations

import base64
import math
from dataclasses import dataclass
from typing import Any

import cv2
import numpy as np


@dataclass
class QualityIssue:
    code: str
    severity: str
    message_id: str
    message_en: str

    def to_dict(self) -> dict[str, str]:
        return {
            "code": self.code,
            "severity": self.severity,
            "message_id": self.message_id,
            "message_en": self.message_en,
        }


@dataclass
class ColorimetryResult:
    image_format: str
    quality_passed: bool
    sharpness_score: float
    lighting_score: float
    position_score: float
    film_detected: bool
    quality_issues: list[dict[str, str]]
    roi_bbox: dict[str, int] | None
    annotated_preview_base64: str | None
    rgb_mean: dict[str, float] | None
    hsv_mean: dict[str, float] | None
    lab_mean: dict[str, float] | None
    delta_e_76: float | None
    delta_e_2000: float | None
    intensity_change_pct: float | None
    aunp_shift_index: float | None
    baseline_comparison: dict[str, Any] | None


def detect_image_format(raw_bytes: bytes) -> str | None:
    if len(raw_bytes) < 12:
        return None
    if raw_bytes.startswith(b"\xff\xd8\xff"):
        return "JPEG"
    if raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return "PNG"
    return None


def ciede2000(lab1: tuple[float, float, float], lab2: tuple[float, float, float]) -> float:
    """Compute perceptual color difference CIEDE2000 between two CIELAB colors."""
    l1, a1, b1 = lab1
    l2, a2, b2 = lab2

    c1 = math.hypot(a1, b1)
    c2 = math.hypot(a2, b2)
    c_bar = 0.5 * (c1 + c2)
    c_bar7 = c_bar**7
    g = 0.5 * (1.0 - math.sqrt(c_bar7 / (c_bar7 + 25.0**7))) if c_bar > 0 else 0.0

    a1_prime = (1.0 + g) * a1
    a2_prime = (1.0 + g) * a2
    c1_prime = math.hypot(a1_prime, b1)
    c2_prime = math.hypot(a2_prime, b2)

    def _hue_angle(b_val: float, a_p: float) -> float:
        if abs(b_val) < 1e-12 and abs(a_p) < 1e-12:
            return 0.0
        angle = math.degrees(math.atan2(b_val, a_p))
        return angle if angle >= 0.0 else angle + 360.0

    h1_prime = _hue_angle(b1, a1_prime)
    h2_prime = _hue_angle(b2, a2_prime)

    delta_l_prime = l2 - l1
    delta_c_prime = c2_prime - c1_prime

    if c1_prime * c2_prime == 0.0:
        delta_h_prime = 0.0
    else:
        dh = h2_prime - h1_prime
        if abs(dh) <= 180.0:
            delta_h_prime = dh
        elif dh > 180.0:
            delta_h_prime = dh - 360.0
        else:
            delta_h_prime = dh + 360.0

    delta_big_h_prime = 2.0 * math.sqrt(c1_prime * c2_prime) * math.sin(
        math.radians(delta_h_prime / 2.0)
    )

    l_bar_prime = 0.5 * (l1 + l2)
    c_bar_prime = 0.5 * (c1_prime + c2_prime)

    if c1_prime * c2_prime == 0.0:
        h_bar_prime = h1_prime + h2_prime
    elif abs(h1_prime - h2_prime) <= 180.0:
        h_bar_prime = 0.5 * (h1_prime + h2_prime)
    elif (h1_prime + h2_prime) < 360.0:
        h_bar_prime = 0.5 * (h1_prime + h2_prime + 360.0)
    else:
        h_bar_prime = 0.5 * (h1_prime + h2_prime - 360.0)

    t = (
        1.0
        - 0.17 * math.cos(math.radians(h_bar_prime - 30.0))
        + 0.24 * math.cos(math.radians(2.0 * h_bar_prime))
        + 0.32 * math.cos(math.radians(3.0 * h_bar_prime + 6.0))
        - 0.20 * math.cos(math.radians(4.0 * h_bar_prime - 63.0))
    )

    delta_theta = 30.0 * math.exp(-(((h_bar_prime - 275.0) / 25.0) ** 2))
    c_bar_p7 = c_bar_prime**7
    r_c = 2.0 * math.sqrt(c_bar_p7 / (c_bar_p7 + 25.0**7)) if c_bar_prime > 0 else 0.0

    l_term = (l_bar_prime - 50.0) ** 2
    s_l = 1.0 + (0.015 * l_term) / math.sqrt(20.0 + l_term)
    s_c = 1.0 + 0.045 * c_bar_prime
    s_h = 1.0 + 0.015 * c_bar_prime * t
    r_t = -math.sin(math.radians(2.0 * delta_theta)) * r_c

    term_l = delta_l_prime / s_l
    term_c = delta_c_prime / s_c
    term_h = delta_big_h_prime / s_h

    return math.sqrt(term_l**2 + term_c**2 + term_h**2 + r_t * term_c * term_h)


def _resize_for_analysis(image: np.ndarray, max_dim: int = 960) -> np.ndarray:
    h, w = image.shape[:2]
    longest = max(h, w)
    if longest <= max_dim:
        return image
    scale = max_dim / float(longest)
    new_w = max(1, int(round(w * scale)))
    new_h = max(1, int(round(h * scale)))
    return cv2.resize(image, (new_w, new_h), interpolation=cv2.INTER_AREA)


def _detect_oral_film_roi(
    bgr: np.ndarray, thresholds: dict[str, float]
) -> tuple[dict[str, int] | None, np.ndarray | None, float, bool]:
    """
    Detect oral film strip ROI using CIELAB background contrast + chroma + contour geometry.
    Returns (roi_bbox, mask, position_score, film_detected).
    """
    h, w = bgr.shape[:2]
    img_area = float(h * w)

    lab_cv = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
    chroma = np.hypot(lab_cv[:, :, 1] - 128.0, lab_cv[:, :, 2] - 128.0)

    # 1. Priority ROI detector for in-mouth / tongue-placed oral film captures
    # Requires a dark oral cavity (L* < 82) inside the center mouth box so faces/walls/shirts are ignored.
    gx1, gx2 = int(w * 0.28), int(w * 0.72)
    gy1, gy2 = int(h * 0.22), int(h * 0.68)
    center_mask = np.zeros((h, w), dtype=np.uint8)
    center_mask[gy1:gy2, gx1:gx2] = 255

    l_chan = lab_cv[:, :, 0]
    a_chan = lab_cv[:, :, 1]
    b_chan = lab_cv[:, :, 2]

    dark_mouth = ((center_mask == 255) & (l_chan < 82.0)).astype(np.uint8) * 255
    if float(np.count_nonzero(dark_mouth)) >= img_area * 0.004:
        mouth_zone = cv2.dilate(dark_mouth, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
        warm_oral = (
            (center_mask == 255)
            & (mouth_zone == 255)
            & (l_chan >= 38.0)
            & (l_chan <= 225.0)
            & (chroma >= 11.0)
            & (a_chan >= 136.0)
            & (a_chan >= b_chan - 10.0)
        )
        oral_bin = (warm_oral.astype(np.uint8)) * 255
        oral_bin = cv2.morphologyEx(
            oral_bin, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        )
        oral_bin = cv2.morphologyEx(
            oral_bin, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
        )

        oral_contours, _ = cv2.findContours(oral_bin, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        best_oral_score = -1.0
        best_oral_cnt: np.ndarray | None = None
        best_oral_bbox: dict[str, int] | None = None
        best_oral_pos = 0.0

        for cnt in oral_contours:
            area = cv2.contourArea(cnt)
            if area < img_area * 0.006 or area > img_area * 0.18:
                continue
            x, y, bw, bh = cv2.boundingRect(cnt)
            if bw <= 14 or bh <= 14:
                continue
            rect_fill = area / float(bw * bh)
            if rect_fill < 0.35:
                continue
            cx = (x + bw / 2.0) / float(w)
            cy = (y + bh / 2.0) / float(h)
            center_offset = math.hypot(cx - 0.5, cy - 0.5)
            if center_offset > 0.28:
                continue

            cand_mask = np.zeros((h, w), dtype=np.uint8)
            cv2.drawContours(cand_mask, [cnt], -1, 255, -1)
            mean_a = float(np.mean(a_chan[cand_mask == 255]))
            pos_s = max(0.0, min(100.0, (1.0 - (center_offset / 0.55)) * 100.0))
            oral_score = (mean_a - 128.0) * 2.5 + pos_s * 0.5 + rect_fill * 20.0

            if oral_score > best_oral_score:
                best_oral_score = oral_score
                best_oral_cnt = cnt
                best_oral_pos = pos_s
                best_oral_bbox = {
                    "x": int(x),
                    "y": int(y),
                    "width": int(bw),
                    "height": int(bh),
                    "image_width": int(w),
                    "image_height": int(h),
                    "center_offset_ratio": round(center_offset, 3),
                }

        if best_oral_bbox is not None and best_oral_cnt is not None:
            oral_mask = np.zeros((h, w), dtype=np.uint8)
            cv2.drawContours(oral_mask, [best_oral_cnt], -1, 255, -1)
            return best_oral_bbox, oral_mask, round(best_oral_pos, 2), True

    # 2. Fallback ROI detector for standalone oral film strip on neutral calibration card
    border_mask = np.zeros((h, w), dtype=bool)
    rim_y = max(4, int(h * 0.08))
    rim_x = max(4, int(w * 0.08))
    border_mask[:rim_y, :] = True
    border_mask[-rim_y:, :] = True
    border_mask[:, :rim_x] = True
    border_mask[:, -rim_x:] = True

    bg_lab = np.median(lab_cv[border_mask], axis=0)
    edge_stds = [
        float(np.std(lab_cv[:rim_y, :, 0])),
        float(np.std(lab_cv[-rim_y:, :, 0])),
        float(np.std(lab_cv[:, :rim_x, 0])),
        float(np.std(lab_cv[:, -rim_x:, 0])),
    ]
    clean_edges = sum(1 for s in edge_stds if s <= 10.0)
    border_chroma = float(np.hypot(bg_lab[1] - 128.0, bg_lab[2] - 128.0))
    # Only allow standalone strip-on-card fallback when the image is a genuine clean neutral calibration card.
    # Random real-world scenes (walls, shirts, faces without open mouth & tongue) must be rejected.
    if clean_edges < 2 or bg_lab[0] < 165.0 or border_chroma > 18.0:
        return None, None, 0.0, False

    dist_from_bg = np.linalg.norm(lab_cv - bg_lab, axis=2)

    # Combine perceptual distance from border background and intrinsic film chroma
    score_map = np.clip(0.75 * dist_from_bg + 0.45 * chroma, 0, 255).astype(np.uint8)
    blurred = cv2.GaussianBlur(score_map, (5, 5), 0)
    otsu_val, binary = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

    # Guard against flat/empty images where Otsu splits tiny noise
    if otsu_val < 14.0:
        _, binary = cv2.threshold(blurred, 16, 255, cv2.THRESH_BINARY)

    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (9, 9))
    cleaned = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel)
    cleaned = cv2.morphologyEx(cleaned, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5)))

    contours, _ = cv2.findContours(cleaned, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    min_area = img_area * thresholds.get("min_roi_area_ratio", 0.02)
    max_area = img_area * thresholds.get("max_roi_area_ratio", 0.72)
    min_chroma = thresholds.get("min_film_chroma_lab", 8.0)

    best_score = -1.0
    best_bbox: dict[str, int] | None = None
    best_contour: np.ndarray | None = None
    best_pos_score = 0.0

    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area < min_area or area > max_area:
            continue

        x, y, bw, bh = cv2.boundingRect(cnt)
        if bw <= 10 or bh <= 10:
            continue

        aspect = bw / float(bh)
        if aspect < 0.22 or aspect > 4.8:
            continue

        rect_fill = area / float(bw * bh)
        if rect_fill < 0.52:
            continue

        # Check mean chroma & contrast inside candidate contour
        cand_mask = np.zeros((h, w), dtype=np.uint8)
        cv2.drawContours(cand_mask, [cnt], -1, 255, -1)
        mean_chroma = float(np.mean(chroma[cand_mask == 255]))
        mean_bg_dist = float(np.mean(dist_from_bg[cand_mask == 255]))
        if mean_chroma < min_chroma and mean_bg_dist < 18.0:
            continue

        cx = (x + bw / 2.0) / float(w)
        cy = (y + bh / 2.0) / float(h)
        center_offset = math.hypot(cx - 0.5, cy - 0.5)
        pos_score = max(0.0, min(100.0, (1.0 - (center_offset / 0.55)) * 100.0))

        # Score candidate by rectangularity, centering, and color salience
        area_norm = min(1.0, (area / img_area) / 0.25)
        candidate_score = rect_fill * 35.0 + pos_score * 0.40 + area_norm * 15.0 + min(25.0, mean_bg_dist * 0.5)

        if candidate_score > best_score:
            best_score = candidate_score
            best_bbox = {
                "x": int(x),
                "y": int(y),
                "width": int(bw),
                "height": int(bh),
                "image_width": int(w),
                "image_height": int(h),
                "center_offset_ratio": round(center_offset, 3),
            }
            best_contour = cnt
            best_pos_score = pos_score

    if best_bbox is not None and best_contour is not None:
        mask = np.zeros((h, w), dtype=np.uint8)
        cv2.drawContours(mask, [best_contour], -1, 255, -1)
        return best_bbox, mask, round(best_pos_score, 2), True

    return None, None, 0.0, False


def _extract_core_roi_mask(mask: np.ndarray, bbox: dict[str, int]) -> np.ndarray:
    """Erode / inset the ROI by 15% to avoid edge reflections or background bleed."""
    h, w = mask.shape[:2]
    x, y, bw, bh = bbox["x"], bbox["y"], bbox["width"], bbox["height"]
    inset_x = max(2, int(round(bw * 0.15)))
    inset_y = max(2, int(round(bh * 0.15)))

    core_box_mask = np.zeros((h, w), dtype=np.uint8)
    x1 = min(w - 1, x + inset_x)
    y1 = min(h - 1, y + inset_y)
    x2 = max(x1 + 1, x + bw - inset_x)
    y2 = max(y1 + 1, y + bh - inset_y)
    core_box_mask[y1:y2, x1:x2] = 255

    combined = cv2.bitwise_and(mask, core_box_mask)
    if np.count_nonzero(combined) < 25:
        return mask
    return combined


def _render_annotated_preview(
    bgr: np.ndarray,
    roi_bbox: dict[str, int] | None,
    quality_passed: bool,
) -> str:
    preview = _resize_for_analysis(bgr.copy(), max_dim=540)
    scale_x = preview.shape[1] / float(bgr.shape[1])
    scale_y = preview.shape[0] / float(bgr.shape[0])

    # Draw subtle framing guide corners
    ph, pw = preview.shape[:2]
    gx1, gy1 = int(pw * 0.18), int(ph * 0.18)
    gx2, gy2 = int(pw * 0.82), int(ph * 0.82)
    cv2.rectangle(preview, (gx1, gy1), (gx2, gy2), (200, 215, 215), 1, cv2.LINE_AA)

    if roi_bbox is not None:
        rx = int(round(roi_bbox["x"] * scale_x))
        ry = int(round(roi_bbox["y"] * scale_y))
        rw = int(round(roi_bbox["width"] * scale_x))
        rh = int(round(roi_bbox["height"] * scale_y))
        color = (120, 185, 16) if quality_passed else (40, 140, 235)
        cv2.rectangle(preview, (rx, ry), (rx + rw, ry + rh), color, 2, cv2.LINE_AA)

        # Inner sampling core dashed-like rectangle
        ix1 = rx + max(2, int(rw * 0.15))
        iy1 = ry + max(2, int(rh * 0.15))
        ix2 = rx + rw - max(2, int(rw * 0.15))
        iy2 = ry + rh - max(2, int(rh * 0.15))
        if ix2 > ix1 and iy2 > iy1:
            cv2.rectangle(preview, (ix1, iy1), (ix2, iy2), (55, 175, 212), 1, cv2.LINE_AA)

        label = "ROI OK" if quality_passed else "ROI CHECK"
        cv2.rectangle(preview, (rx, max(0, ry - 22)), (rx + 96, ry), color, -1)
        cv2.putText(
            preview,
            label,
            (rx + 6, max(14, ry - 6)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.48,
            (255, 255, 255),
            1,
            cv2.LINE_AA,
        )

    ok, encoded = cv2.imencode(".jpg", preview, [int(cv2.IMWRITE_JPEG_QUALITY), 85])
    if not ok:
        return ""
    return "data:image/jpeg;base64," + base64.b64encode(encoded.tobytes()).decode("ascii")


def analyze_oral_film_image(
    raw_bytes: bytes,
    calibration: dict[str, Any],
) -> ColorimetryResult:
    image_format = detect_image_format(raw_bytes)
    if image_format is None:
        raise ValueError("Unsupported image format. Please upload a valid JPG or PNG image.")

    arr = np.frombuffer(raw_bytes, dtype=np.uint8)
    decoded = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if decoded is None or decoded.size == 0:
        raise ValueError("Failed to decode image bytes.")

    h_raw, w_raw = decoded.shape[:2]
    if h_raw < 180 or w_raw < 180:
        raise ValueError("Image resolution is too small (minimum 180x180 pixels required).")

    bgr = _resize_for_analysis(decoded, max_dim=960)
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    thresholds = calibration["quality_thresholds"]

    issues: list[QualityIssue] = []

    # 1. Detect Oral Film ROI & Position first (so sharpness can inspect film edges + frame)
    roi_bbox, roi_mask, position_score, film_detected = _detect_oral_film_roi(bgr, thresholds)

    # 2. Sharpness / Blur Check
    global_lap = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    roi_lap = global_lap
    if roi_bbox is not None:
        pad = 12
        x1 = max(0, roi_bbox["x"] - pad)
        y1 = max(0, roi_bbox["y"] - pad)
        x2 = min(gray.shape[1], roi_bbox["x"] + roi_bbox["width"] + pad)
        y2 = min(gray.shape[0], roi_bbox["y"] + roi_bbox["height"] + pad)
        crop = gray[y1:y2, x1:x2]
        if crop.size > 0:
            roi_lap = float(cv2.Laplacian(crop, cv2.CV_64F).var())

    sharpness_score = round(max(global_lap, roi_lap), 2)
    min_sharp = min(float(thresholds.get("min_sharpness_laplacian", 25.0)), 25.0)
    sharpness_ok = sharpness_score >= min_sharp
    if not sharpness_ok:
        issues.append(
            QualityIssue(
                code="blurry_image",
                severity="error",
                message_id=f"Gambar terlalu buram (skor ketajaman {sharpness_score:.1f} < {min_sharp:.0f}). Stabilkan kamera dan fokuskan ulang pada area lidah / oral film.",
                message_en=f"Image is too blurry (sharpness score {sharpness_score:.1f} < {min_sharp:.0f}). Stabilize the camera and refocus on the tongue / oral film area.",
            )
        )

    # 3. Lighting & Exposure Check
    mean_gray = float(np.mean(gray))
    over_ratio = float(np.mean(gray > 250))
    under_ratio = float(np.mean(gray < 18))

    min_lum = float(thresholds.get("min_luminance_gray", 52.0))
    max_lum = float(thresholds.get("max_luminance_gray", 236.0))
    max_over = float(thresholds.get("max_overexposed_ratio", 0.28))
    max_under = float(thresholds.get("max_underexposed_ratio", 0.38))

    lighting_ok = True
    if mean_gray < min_lum or under_ratio > max_under:
        lighting_ok = False
        issues.append(
            QualityIssue(
                code="too_dark",
                severity="error",
                message_id="Pencahayaan terlalu gelap. Pindah ke ruangan terang dengan cahaya merata tanpa bayangan tangan.",
                message_en="Lighting is too dark. Move to a well-lit area with even illumination and avoid hand shadows.",
            )
        )
    elif mean_gray > max_lum or over_ratio > max_over:
        lighting_ok = False
        issues.append(
            QualityIssue(
                code="overexposed",
                severity="error",
                message_id="Pencahayaan terlalu silau/overexposed. Hindari lampu flash langsung pada permukaan oral film.",
                message_en="Image is overexposed/glaring. Avoid direct flash glare on the oral film surface.",
            )
        )

    # Lighting score 0-100 peaking around neutral balanced brightness (~145)
    lum_penalty = abs(mean_gray - 150.0) * 0.45
    clip_penalty = (over_ratio + under_ratio) * 65.0
    lighting_score = round(max(0.0, min(100.0, 100.0 - lum_penalty - clip_penalty)), 2)

    # 4. Film Presence & Position Validation
    position_ok = True
    if not film_detected or roi_bbox is None or roi_mask is None:
        position_ok = False
        issues.append(
            QualityIssue(
                code="film_not_detected",
                severity="error",
                message_id="Area lidah / oral film tidak terdeteksi jelas. Posisikan mulut terbuka / lidah atau lembar oral film tepat di dalam kotak panduan kamera.",
                message_en="Tongue / oral film region not clearly detected. Position the open mouth/tongue or oral film strip inside the center camera guide box.",
            )
        )
    else:
        max_offset = float(thresholds.get("max_center_offset_ratio", 0.36))
        if roi_bbox["center_offset_ratio"] > max_offset:
            position_ok = False
            issues.append(
                QualityIssue(
                    code="misaligned_position",
                    severity="error",
                    message_id="Posisi oral film terlalu pinggir. Posisikan film tepat di tengah area panduan (jarak 15-20 cm).",
                    message_en="Oral film is off-center. Align the film inside the center guide box (15-20 cm camera distance).",
                )
            )

    quality_passed = sharpness_ok and lighting_ok and film_detected and position_ok
    annotated_preview = _render_annotated_preview(bgr, roi_bbox, quality_passed)

    if not quality_passed or roi_bbox is None or roi_mask is None:
        return ColorimetryResult(
            image_format=image_format,
            quality_passed=False,
            sharpness_score=sharpness_score,
            lighting_score=lighting_score,
            position_score=position_score,
            film_detected=film_detected,
            quality_issues=[i.to_dict() for i in issues],
            roi_bbox=roi_bbox,
            annotated_preview_base64=annotated_preview,
            rgb_mean=None,
            hsv_mean=None,
            lab_mean=None,
            delta_e_76=None,
            delta_e_2000=None,
            intensity_change_pct=None,
            aunp_shift_index=None,
            baseline_comparison=None,
        )

    # 5. Extract Core ROI RGB, HSV, CIELAB Values
    core_mask = _extract_core_roi_mask(roi_mask, roi_bbox)
    bool_mask = core_mask == 255

    rgb_img = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    hsv_cv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    lab_cv = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB)

    rgb_pixels = rgb_img[bool_mask].astype(np.float64)
    hsv_pixels = hsv_cv[bool_mask].astype(np.float64)
    lab_pixels = lab_cv[bool_mask].astype(np.float64)

    r_mean, g_mean, b_mean_rgb = [round(float(v), 2) for v in np.mean(rgb_pixels, axis=0)]

    # Convert OpenCV HSV (H: 0..179, S: 0..255, V: 0..255) to standard HSV (H: 0..360, S: 0..100, V: 0..100)
    h_std = round(float(np.mean(hsv_pixels[:, 0]) * 2.0), 2)
    s_std = round(float(np.mean(hsv_pixels[:, 1]) * 100.0 / 255.0), 2)
    v_std = round(float(np.mean(hsv_pixels[:, 2]) * 100.0 / 255.0), 2)

    # Convert OpenCV Lab uint8 (L: 0..255, a: 0..255, b: 0..255) to CIELAB (L: 0..100, a: -128..127, b: -128..127)
    l_star = round(float(np.mean(lab_pixels[:, 0]) * 100.0 / 255.0), 2)
    a_star = round(float(np.mean(lab_pixels[:, 1]) - 128.0), 2)
    b_star = round(float(np.mean(lab_pixels[:, 2]) - 128.0), 2)

    base_rgb = calibration["baseline_rgb"]
    base_lab = calibration["baseline_lab"]

    dl = l_star - float(base_lab["l"])
    da = a_star - float(base_lab["a"])
    db = b_star - float(base_lab["b"])

    de76 = round(math.sqrt(dl**2 + da**2 + db**2), 2)
    de2000 = round(
        ciede2000(
            (float(base_lab["l"]), float(base_lab["a"]), float(base_lab["b"])),
            (l_star, a_star, b_star),
        ),
        2,
    )

    ref_span = float(calibration["calibration_params"].get("delta_e_reference_span", 45.0))
    intensity_change_pct = round(min(100.0, (de2000 / ref_span) * 100.0), 2)
    aunp_shift_index = round(min(1.0, de2000 / 38.0), 3)

    baseline_comparison = {
        "baseline_rgb": base_rgb,
        "baseline_hsv": calibration["baseline_hsv"],
        "baseline_lab": base_lab,
        "delta_rgb": {
            "r": round(r_mean - float(base_rgb["r"]), 2),
            "g": round(g_mean - float(base_rgb["g"]), 2),
            "b": round(b_mean_rgb - float(base_rgb["b"]), 2),
        },
        "delta_l": round(dl, 2),
        "delta_a": round(da, 2),
        "delta_b": round(db, 2),
    }

    return ColorimetryResult(
        image_format=image_format,
        quality_passed=True,
        sharpness_score=sharpness_score,
        lighting_score=lighting_score,
        position_score=position_score,
        film_detected=True,
        quality_issues=[],
        roi_bbox=roi_bbox,
        annotated_preview_base64=annotated_preview,
        rgb_mean={"r": r_mean, "g": g_mean, "b": b_mean_rgb},
        hsv_mean={"h": h_std, "s": s_std, "v": v_std},
        lab_mean={"l": l_star, "a": a_star, "b": b_star},
        delta_e_76=de76,
        delta_e_2000=de2000,
        intensity_change_pct=intensity_change_pct,
        aunp_shift_index=aunp_shift_index,
        baseline_comparison=baseline_comparison,
    )
