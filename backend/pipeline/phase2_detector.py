"""
phase2_detector.py — Phase 2: Component & Symbol Detection

Uses YOLOv8 to locate every connector, splice, pin, and ground symbol
in the preprocessed diagram image.

Falls back gracefully to mock detections if the YOLO model file is not found,
enabling the full frontend/demo experience without requiring a trained model.
"""
import logging
import os
import numpy as np
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

# ──────────────────────────────────────────────
# Model Loading (called once at app startup via lifespan)
# ──────────────────────────────────────────────

def load_model(model_path: str = None):
    """
    Load the YOLOv8 model from disk.
    Returns the model instance, or None if file not found (triggers mock mode).
    """
    from config import settings
    path = model_path or settings.YOLO_MODEL_PATH

    if not os.path.isfile(path):
        logger.warning(f"⚠️ YOLO model not found at: {path}")
        logger.warning("⚠️ Running in MOCK DETECTION mode — upload a trained .pt to enable real detection")
        return None

    try:
        from ultralytics import YOLO
        model = YOLO(path)
        logger.info(f"✅ YOLOv8 model loaded from: {path}")
        return model
    except ImportError:
        logger.warning("ultralytics not installed — running in mock mode")
        return None
    except Exception as e:
        logger.error(f"Failed to load YOLO model: {e}")
        return None


# ──────────────────────────────────────────────
# Detection
# ──────────────────────────────────────────────

def detect_components(
    image: np.ndarray,
    model: Any = None,
) -> List[Dict[str, Any]]:
    """
    Run object detection on the preprocessed image.

    Args:
        image: Cleaned binary image from Phase 1
        model: Loaded YOLO model (or None for mock mode)

    Returns:
        List of detection dicts:
        [
            {
                "id": "C-0",
                "x1": 100, "y1": 50, "x2": 200, "y2": 100,
                "cx": 150, "cy": 75,
                "width": 100, "height": 50,
                "confidence": 0.92,
                "class_name": "Connector",
                "label": ""  # populated later by OCR
            }
        ]
    """
    if model is None:
        logger.info("Phase 2: Using MOCK detections (no YOLO model loaded)")
        return _generate_mock_detections(image)

    return _run_yolo_detection(image, model)


def _run_yolo_detection(
    image: np.ndarray,
    model: Any,
) -> List[Dict[str, Any]]:
    """Run real YOLO inference."""
    from config import settings

    logger.info("Phase 2: Running YOLOv8 inference...")
    results = model(
        image,
        conf=settings.YOLO_CONFIDENCE,
        iou=settings.YOLO_IOU,
        imgsz=settings.YOLO_IMG_SIZE,
    )

    detections = []
    class_names = model.names  # {0: 'Connector', 1: 'Splice', 2: 'Pin', ...}

    for result in results:
        boxes = result.boxes
        for i, box in enumerate(boxes):
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            conf = float(box.conf[0])
            cls_id = int(box.cls[0])
            cls_name = class_names.get(cls_id, f"Unknown-{cls_id}")

            detections.append({
                "id": f"{cls_name[0]}-{i}",
                "x1": round(x1, 1),
                "y1": round(y1, 1),
                "x2": round(x2, 1),
                "y2": round(y2, 1),
                "cx": round((x1 + x2) / 2, 1),
                "cy": round((y1 + y2) / 2, 1),
                "width": round(x2 - x1, 1),
                "height": round(y2 - y1, 1),
                "confidence": round(conf, 4),
                "class_name": cls_name,
                "label": "",
            })

    logger.info(f"Phase 2: Detected {len(detections)} components")
    return detections


def _generate_mock_detections(image: np.ndarray) -> List[Dict[str, Any]]:
    """
    Generate realistic mock detections based on image dimensions.
    Used when no YOLO model is available — produces a believable demo layout.
    """
    h, w = image.shape[:2]

    # Create a realistic harness layout with connectors and splices
    mock_components = [
        # Main ECU connector (left side)
        {"id": "C-0", "class_name": "Connector", "label": "X1-ECU",
         "cx": w * 0.15, "cy": h * 0.3, "width": 80, "height": 45},
        # Sensor block (right-upper)
        {"id": "C-1", "class_name": "Connector", "label": "X4-SENS",
         "cx": w * 0.75, "cy": h * 0.2, "width": 60, "height": 40},
        # Power distribution (right-center)
        {"id": "C-2", "class_name": "Connector", "label": "X7-PWR",
         "cx": w * 0.80, "cy": h * 0.5, "width": 70, "height": 45},
        # Ground terminal A (bottom-left)
        {"id": "C-3", "class_name": "Ground", "label": "X12-GND-A",
         "cx": w * 0.20, "cy": h * 0.75, "width": 35, "height": 35},
        # Ground terminal B (bottom-right)
        {"id": "C-4", "class_name": "Ground", "label": "X13-GND-B",
         "cx": w * 0.75, "cy": h * 0.75, "width": 35, "height": 35},
        # Fuse box (center)
        {"id": "C-5", "class_name": "Connector", "label": "F1-FUSE",
         "cx": w * 0.45, "cy": h * 0.25, "width": 55, "height": 35},
        # Body controller (center-right)
        {"id": "C-6", "class_name": "Connector", "label": "X9-BCM",
         "cx": w * 0.60, "cy": h * 0.55, "width": 65, "height": 40},
        # Splice points
        {"id": "S-0", "class_name": "Splice", "label": "SP-01",
         "cx": w * 0.35, "cy": h * 0.45, "width": 20, "height": 20},
        {"id": "S-1", "class_name": "Splice", "label": "SP-02",
         "cx": w * 0.55, "cy": h * 0.40, "width": 20, "height": 20},
    ]

    detections = []
    for comp in mock_components:
        cx, cy = comp["cx"], comp["cy"]
        w_half, h_half = comp["width"] / 2, comp["height"] / 2
        detections.append({
            "id": comp["id"],
            "x1": round(cx - w_half, 1),
            "y1": round(cy - h_half, 1),
            "x2": round(cx + w_half, 1),
            "y2": round(cy + h_half, 1),
            "cx": round(cx, 1),
            "cy": round(cy, 1),
            "width": comp["width"],
            "height": comp["height"],
            "confidence": round(0.82 + (hash(comp["id"]) % 18) / 100, 4),
            "class_name": comp["class_name"],
            "label": comp["label"],
        })

    logger.info(f"Phase 2: Generated {len(detections)} mock detections")
    return detections
