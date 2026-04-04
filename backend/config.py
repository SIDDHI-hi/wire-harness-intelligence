"""
config.py — Centralized application settings using pydantic-settings.
All configurable thresholds, paths, and environment variables are defined here.
Reads from a .env file if present, otherwise uses defaults.
"""
from pydantic_settings import BaseSettings
from typing import Optional
import os


class Settings(BaseSettings):
    """
    Application settings. Override any of these via environment variables
    or a .env file in the backend directory.
    """

    # ──────────────────────────────────────────────
    # Server
    # ──────────────────────────────────────────────
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    CORS_ORIGIN: str = "http://localhost:5173"  # Vite dev server default

    # ──────────────────────────────────────────────
    # YOLO Object Detection
    # ──────────────────────────────────────────────
    # ⚠️ PLACEHOLDER: Replace with absolute path to your trained .pt file
    YOLO_MODEL_PATH: str = os.path.join(
        os.path.dirname(__file__), "models", "yolo_harness.pt"
    )
    YOLO_CONFIDENCE: float = 0.4
    YOLO_IOU: float = 0.5
    YOLO_IMG_SIZE: int = 1280

    # ──────────────────────────────────────────────
    # OCR
    # ──────────────────────────────────────────────
    OCR_LANGUAGE: str = "en"
    # Maximum Euclidean distance (pixels at 300 DPI) to associate
    # an OCR label with a detected component
    OCR_DISTANCE_THRESHOLD: int = 80

    # ──────────────────────────────────────────────
    # Image Processing
    # ──────────────────────────────────────────────
    PDF_DPI: int = 300
    MAX_FILE_SIZE_MB: int = 50
    # Morphological dilation kernel size for repairing broken lines
    DILATE_KERNEL_SIZE: int = 2
    # Adaptive threshold block size (must be odd)
    ADAPTIVE_THRESH_BLOCK: int = 15
    ADAPTIVE_THRESH_C: int = 9

    # ──────────────────────────────────────────────
    # Pipeline
    # ──────────────────────────────────────────────
    # Use mock/demo mode when YOLO model file doesn't exist
    USE_MOCK_FALLBACK: bool = True

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


# Singleton instance — import this everywhere
settings = Settings()
