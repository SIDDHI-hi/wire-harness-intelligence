"""
schemas.py — Pydantic request/response models for strict API validation.
Defines the Netlist data structure that flows through the entire system.
"""
from pydantic import BaseModel, Field
from typing import Optional, List
from enum import Enum


# ──────────────────────────────────────────────
# Enums
# ──────────────────────────────────────────────
class ComponentClass(str, Enum):
    """Valid YOLO detection classes for wire harness components."""
    CONNECTOR = "Connector"
    SPLICE = "Splice"
    PIN = "Pin"
    GROUND = "Ground"
    FUSE = "Fuse"


class DiffState(str, Enum):
    ADDED = "added"
    REMOVED = "removed"
    MODIFIED = "modified"
    UNCHANGED = "unchanged"


class RiskLevel(str, Enum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


# ──────────────────────────────────────────────
# Pipeline Data Models
# ──────────────────────────────────────────────
class BoundingBox(BaseModel):
    """A detected component bounding box from YOLO."""
    x1: float
    y1: float
    x2: float
    y2: float
    confidence: float
    class_name: str
    label: Optional[str] = None  # Populated by OCR in Phase 3


class OCRResult(BaseModel):
    """A single OCR text detection."""
    text: str
    confidence: float
    bbox: List[List[float]]  # [[x1,y1], [x2,y2], [x3,y3], [x4,y4]]
    centroid_x: float
    centroid_y: float


class WireConnection(BaseModel):
    """A traced wire connection between two components."""
    from_ref: Optional[str] = None
    from_pin: Optional[str] = None
    to_ref: Optional[str] = None
    to_pin: Optional[str] = None
    splice_ref: Optional[str] = None
    path_length: Optional[float] = None


# ──────────────────────────────────────────────
# API Response Models
# ──────────────────────────────────────────────
class NetlistRow(BaseModel):
    """A single row in the output netlist table."""
    Wire_ID: str = Field(..., description="Unique wire identifier, e.g. W001")
    From_Ref: Optional[str] = Field(None, description="Source connector name")
    From_Pin: Optional[str] = Field(None, description="Pin number at source")
    To_Ref: Optional[str] = Field(None, description="Destination connector name")
    To_Pin: Optional[str] = Field(None, description="Pin number at destination")
    Wire_Color: Optional[str] = Field(None, description="Wire color code, e.g. RED")
    Wire_Gauge: Optional[str] = Field(None, description="Wire gauge, e.g. 0.5mm²")
    Splice_Ref: Optional[str] = Field(None, description="Splice reference if present")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Overall confidence 0-1")


class DetectedComponent(BaseModel):
    """A component for the 2D/3D viewer."""
    id: str
    type: str
    x: float
    y: float
    width: float
    height: float
    label: str
    diff_state: str = "unchanged"
    risk_score: str = "low"


class DetectedWire(BaseModel):
    """A wire connection for the 2D/3D viewer."""
    id: str
    source: str
    target: str
    color: str = "#4b5563"
    label: Optional[str] = None
    voltage: Optional[str] = None
    diff_state: str = "unchanged"


class DiagramResponse(BaseModel):
    """Full pipeline response returned to the frontend."""
    job_id: str
    status: str
    netlist: List[NetlistRow]
    connectors: List[DetectedComponent]
    wires: List[DetectedWire]
    component_count: int
    wire_count: int
    processing_time_ms: float
    diff_state: dict = {}
    risk_score: dict = {}


# ──────────────────────────────────────────────
# Request Models
# ──────────────────────────────────────────────
class QueryRequest(BaseModel):
    """Natural language query against the netlist."""
    question: str


class DiffRequest(BaseModel):
    """Request to compare two diagram versions."""
    file_id_1: str
    file_id_2: str
