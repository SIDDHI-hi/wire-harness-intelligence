"""
phase1_preprocessor.py — Phase 1: Ingestion & Preprocessing

Accepts raw file bytes (PDF or image) and produces:
  1. A clean, high-contrast binary image for detection & routing
  2. The original grayscale image preserved for OCR (OCR is more accurate on originals)

Processing steps:
  - PDF → PNG at 300 DPI via pdf2image
  - Grayscale conversion
  - Adaptive Gaussian thresholding → clean B&W
  - Morphological dilation → repair broken wire lines
"""
import logging
import io
import numpy as np
from PIL import Image

logger = logging.getLogger(__name__)


def preprocess(file_bytes: bytes, content_type: str, dpi: int = 300) -> tuple:
    """
    Main preprocessing entry point.

    Args:
        file_bytes: Raw uploaded file bytes
        content_type: MIME type (application/pdf, image/png, image/jpeg)
        dpi: Resolution for PDF rendering (default 300)

    Returns:
        tuple: (image_original_gray, image_cleaned_binary)
            - image_original_gray: np.ndarray grayscale (for OCR — Phase 3)
            - image_cleaned_binary: np.ndarray binary (for detection & routing — Phase 2, 4)
    """
    import cv2

    logger.info(f"Phase 1: Preprocessing file (type={content_type}, size={len(file_bytes)} bytes)")

    # ── Step 1: Convert input to numpy image array ──
    if content_type == "application/pdf":
        image_np = _pdf_to_image(file_bytes, dpi)
    else:
        # PNG / JPG / JPEG
        image_np = _bytes_to_image(file_bytes)

    logger.info(f"Phase 1: Image loaded — shape={image_np.shape}")

    # ── Step 2: Convert to grayscale ──
    if len(image_np.shape) == 3:
        image_gray = cv2.cvtColor(image_np, cv2.COLOR_BGR2GRAY)
    else:
        image_gray = image_np.copy()

    # Keep original grayscale for OCR (Phase 3) — OCR works better on unprocessed images
    image_original_gray = image_gray.copy()

    # ── Step 3: Adaptive threshold → clean binary ──
    # ADAPTIVE_THRESH_GAUSSIAN_C produces cleaner results than MEAN for engineering drawings
    from config import settings
    image_binary = cv2.adaptiveThreshold(
        image_gray,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        blockSize=settings.ADAPTIVE_THRESH_BLOCK,
        C=settings.ADAPTIVE_THRESH_C
    )

    # ── Step 4: Morphological dilation → repair broken wire lines ──
    kernel_size = settings.DILATE_KERNEL_SIZE
    kernel = np.ones((kernel_size, kernel_size), np.uint8)
    # Invert first (wires should be white for dilation to connect gaps)
    image_inverted = cv2.bitwise_not(image_binary)
    image_dilated = cv2.dilate(image_inverted, kernel, iterations=1)
    # Re-invert back to standard (black wires on white background)
    image_cleaned = cv2.bitwise_not(image_dilated)

    logger.info(f"Phase 1: Preprocessing complete — output shape={image_cleaned.shape}")
    return image_original_gray, image_cleaned


def _pdf_to_image(file_bytes: bytes, dpi: int) -> np.ndarray:
    """
    Convert the first page of a PDF to a numpy array at the specified DPI.
    Requires poppler-utils installed on the system.
    """
    try:
        from pdf2image import convert_from_bytes
        images = convert_from_bytes(file_bytes, dpi=dpi, first_page=1, last_page=1)
        if not images:
            raise ValueError("PDF conversion returned no images")
        # Convert PIL Image → numpy array
        return np.array(images[0])
    except ImportError:
        logger.error("pdf2image not installed. Install with: pip install pdf2image")
        logger.error("Also requires poppler-utils: https://github.com/Belval/pdf2image#installing-poppler")
        raise
    except Exception as e:
        logger.error(f"PDF conversion failed: {e}")
        raise


def _bytes_to_image(file_bytes: bytes) -> np.ndarray:
    """Convert raw image bytes (PNG/JPG) to numpy array."""
    try:
        image = Image.open(io.BytesIO(file_bytes))
        # Convert to RGB if needed (handles RGBA, palette modes, etc.)
        if image.mode not in ("RGB", "L"):
            image = image.convert("RGB")
        return np.array(image)
    except Exception as e:
        logger.error(f"Image loading failed: {e}")
        raise
