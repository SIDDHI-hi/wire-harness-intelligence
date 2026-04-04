"""
phase3_ocr.py — Phase 3: Text & Metadata Extraction

Runs OCR on the original grayscale image (not binarized — OCR performs better
on grayscale originals) and associates each detected text label with its
nearest component using Euclidean distance.

Supports PaddleOCR (primary) with a fallback to simple text parsing
if PaddleOCR is not installed.
"""
import logging
import math
import numpy as np
from typing import List, Dict, Any, Optional, Tuple

logger = logging.getLogger(__name__)


# ──────────────────────────────────────────────
# OCR Model Loading
# ──────────────────────────────────────────────

def load_ocr():
    """
    Initialize OCR engine. Attempts PaddleOCR first, falls back to None (mock mode).
    PaddleOCR model weights auto-download on first run (~100MB).
    """
    try:
        from paddleocr import PaddleOCR
        ocr = PaddleOCR(use_angle_cls=True, lang="en", show_log=False)
        logger.info("✅ PaddleOCR loaded successfully")
        return ocr
    except ImportError:
        logger.warning("⚠️ PaddleOCR not installed — running in mock OCR mode")
        logger.warning("Install with: pip install paddlepaddle paddleocr")
        return None
    except Exception as e:
        logger.error(f"Failed to load PaddleOCR: {e}")
        return None


# ──────────────────────────────────────────────
# OCR Extraction
# ──────────────────────────────────────────────

def extract_text(
    image_original: np.ndarray,
    ocr_engine: Any,
    detections: List[Dict[str, Any]],
    distance_threshold: int = None,
) -> List[Dict[str, Any]]:
    """
    Run OCR and associate text labels with detected components.

    Args:
        image_original: Original grayscale image (from Phase 1)
        ocr_engine: Loaded PaddleOCR instance (or None for mock)
        detections: Component detections from Phase 2
        distance_threshold: Max pixel distance for text-component association

    Returns:
        Enriched detections list with 'label' field populated from OCR
    """
    from config import settings
    threshold = distance_threshold or settings.OCR_DISTANCE_THRESHOLD

    if ocr_engine is None:
        logger.info("Phase 3: Using mock OCR labels (PaddleOCR not available)")
        return _apply_mock_labels(detections)

    return _run_paddle_ocr(image_original, ocr_engine, detections, threshold)


def _run_paddle_ocr(
    image: np.ndarray,
    ocr_engine: Any,
    detections: List[Dict[str, Any]],
    threshold: int,
) -> List[Dict[str, Any]]:
    """Run PaddleOCR and associate results with nearest components."""
    logger.info("Phase 3: Running PaddleOCR on original image...")

    # PaddleOCR expects BGR or grayscale numpy array
    results = ocr_engine.ocr(image, cls=True)

    if not results or not results[0]:
        logger.warning("Phase 3: OCR returned no results")
        return detections

    # Parse OCR results into structured text blocks
    text_blocks = []
    for line in results[0]:
        bbox_points = line[0]  # [[x1,y1], [x2,y2], [x3,y3], [x4,y4]]
        text = line[1][0]
        confidence = line[1][1]

        # Compute centroid of the text bounding box
        cx = sum(p[0] for p in bbox_points) / 4
        cy = sum(p[1] for p in bbox_points) / 4

        text_blocks.append({
            "text": text.strip(),
            "confidence": confidence,
            "cx": cx,
            "cy": cy,
            "bbox": bbox_points,
        })

    logger.info(f"Phase 3: OCR found {len(text_blocks)} text blocks")

    # ── Association Algorithm ──
    # For each OCR text block, find the nearest component by Euclidean distance
    for block in text_blocks:
        min_dist = float("inf")
        nearest_det = None

        for det in detections:
            dist = math.sqrt(
                (block["cx"] - det["cx"]) ** 2 +
                (block["cy"] - det["cy"]) ** 2
            )
            if dist < min_dist:
                min_dist = dist
                nearest_det = det

        # Associate if within threshold distance
        if nearest_det and min_dist < threshold:
            existing_label = nearest_det.get("label", "")
            if existing_label:
                # Merge multiple nearby labels (e.g., "J1" + "ECU" → "J1-ECU")
                nearest_det["label"] = f"{existing_label} {block['text']}"
            else:
                nearest_det["label"] = block["text"]
            logger.debug(
                f"  Associated '{block['text']}' → {nearest_det['id']} "
                f"(dist={min_dist:.0f}px)"
            )

    # Fill unnamed detections with generated labels
    for i, det in enumerate(detections):
        if not det.get("label"):
            prefix = det["class_name"][0].upper()
            det["label"] = f"{prefix}-{i:02d}"

    return detections


def _apply_mock_labels(detections: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Apply sensible mock labels when OCR is not available.
    If detections already have labels (from mock detector), keep them.
    """
    for i, det in enumerate(detections):
        if not det.get("label"):
            class_name = det.get("class_name", "Unknown")
            if class_name == "Connector":
                det["label"] = f"X{i+1}-CONN"
            elif class_name == "Splice":
                det["label"] = f"SP-{i+1:02d}"
            elif class_name == "Pin":
                det["label"] = f"P{i+1}"
            elif class_name == "Ground":
                det["label"] = f"GND-{i+1}"
            else:
                det["label"] = f"{class_name[0]}{i+1}"

    logger.info(f"Phase 3: Applied mock labels to {len(detections)} components")
    return detections
