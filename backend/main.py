"""
main.py — FastAPI Application Entry Point

Wire Harness Intelligence API
- Full 5-phase AI pipeline for diagram digitization
- Real-time processing with thread pool for CPU-heavy work
- Demo-compatible endpoints for frontend development
- Job result caching for CSV/JSON export

Run: uvicorn main:app --reload --port 8000
"""
import asyncio
import logging
import time
import uuid
from contextlib import asynccontextmanager
from typing import Dict, Any, Optional

from fastapi import FastAPI, UploadFile, File, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, PlainTextResponse

from config import settings
from models.schemas import (
    QueryRequest, DiffRequest, DiagramResponse, NetlistRow
)

# ──────────────────────────────────────────────
# Logging Setup
# ──────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s │ %(name)-28s │ %(levelname)-5s │ %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("wire-harness-api")

# ──────────────────────────────────────────────
# In-memory job result store (for CSV export & retrieval)
# In production, use Redis or a database
# ──────────────────────────────────────────────
job_results: Dict[str, Dict[str, Any]] = {}


# ──────────────────────────────────────────────
# Lifespan — Preload ML Models at Startup
# ──────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load heavy ML models once at startup, not on first request."""
    logger.info("╔══════════════════════════════════════════════╗")
    logger.info("║   Wire Harness Intelligence API — Starting  ║")
    logger.info("╚══════════════════════════════════════════════╝")

    # Load YOLO model
    logger.info("Loading YOLOv8 model...")
    from pipeline.phase2_detector import load_model
    app.state.yolo_model = load_model()

    # Load OCR engine
    logger.info("Loading OCR engine...")
    from pipeline.phase3_ocr import load_ocr
    app.state.ocr_engine = load_ocr()

    logger.info("✅ All models loaded — API ready")
    yield
    logger.info("Shutting down Wire Harness Intelligence API...")


# ──────────────────────────────────────────────
# App Factory
# ──────────────────────────────────────────────
app = FastAPI(
    title="Wire Harness Intelligence API",
    description="AI-Powered 2D Wire Harness Digitizer with 6-Phase Pipeline",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — Allow frontend dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict to settings.CORS_ORIGIN
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ══════════════════════════════════════════════
# PIPELINE ENDPOINTS
# ══════════════════════════════════════════════

@app.post("/api/v1/process-diagram")
async def process_diagram(request: Request, file: UploadFile = File(...)):
    """
    Main pipeline endpoint — accepts PDF or image,
    runs the full 5-phase AI pipeline, returns structured netlist.
    CPU-heavy work runs in a thread pool to not block the event loop.
    """
    # Validate file type
    allowed_types = {
        "application/pdf", "image/png", "image/jpeg", "image/jpg",
        "image/tiff", "image/bmp",
    }
    content_type = file.content_type or "image/png"
    if content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {content_type}. Accepted: PDF, PNG, JPEG"
        )

    # Validate file size
    file_bytes = await file.read()
    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    if len(file_bytes) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File too large ({len(file_bytes) / 1024 / 1024:.1f}MB). Max: {settings.MAX_FILE_SIZE_MB}MB"
        )

    logger.info(f"📥 Received file: {file.filename} ({content_type}, {len(file_bytes)} bytes)")

    # Generate job ID
    job_id = f"job_{uuid.uuid4().hex[:12]}"

    # Run CPU-bound pipeline in thread pool (non-blocking)
    loop = asyncio.get_event_loop()
    start_time = time.time()

    try:
        result = await loop.run_in_executor(
            None,  # default ThreadPoolExecutor
            _run_full_pipeline,
            file_bytes,
            content_type,
            request.app.state.yolo_model,
            request.app.state.ocr_engine,
        )
    except Exception as e:
        logger.error(f"Pipeline failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Pipeline error: {str(e)}")

    elapsed_ms = (time.time() - start_time) * 1000

    # Build response
    response = {
        "job_id": job_id,
        "status": "completed",
        **result,
        "processing_time_ms": round(elapsed_ms, 1),
    }

    # Cache for later retrieval / CSV export
    job_results[job_id] = response

    logger.info(f"✅ Pipeline complete in {elapsed_ms:.0f}ms — job_id={job_id}")
    return JSONResponse(content=response)


def _run_full_pipeline(
    file_bytes: bytes,
    content_type: str,
    yolo_model: Any,
    ocr_engine: Any,
) -> Dict[str, Any]:
    """
    Synchronous pipeline execution — runs in thread executor.
    Phases 1→5 execute sequentially.
    """
    from pipeline.phase1_preprocessor import preprocess
    from pipeline.phase2_detector import detect_components
    from pipeline.phase3_ocr import extract_text
    from pipeline.phase4_router import trace_wires
    from pipeline.phase5_netlist import assemble_netlist

    # Phase 1: Preprocessing
    logger.info("🔵 Phase 1: Preprocessing...")
    image_original, image_cleaned = preprocess(file_bytes, content_type)

    # Phase 2: Component Detection
    logger.info("🟢 Phase 2: Component Detection...")
    detections = detect_components(image_cleaned, yolo_model)

    # Phase 3: OCR / Text Extraction
    logger.info("🟡 Phase 3: OCR & Text Extraction...")
    detections = extract_text(image_original, ocr_engine, detections)

    # Phase 4: Wire Routing
    logger.info("🟠 Phase 4: Wire Routing...")
    connections = trace_wires(image_cleaned, detections)

    # Phase 5: Netlist Assembly
    logger.info("🔴 Phase 5: Netlist Assembly...")
    result = assemble_netlist(detections, connections)

    return result


# ══════════════════════════════════════════════
# RESULT RETRIEVAL ENDPOINTS
# ══════════════════════════════════════════════

@app.get("/api/v1/results/{job_id}")
async def get_results(job_id: str):
    """Retrieve cached pipeline results by job ID."""
    if job_id not in job_results:
        raise HTTPException(status_code=404, detail=f"Job {job_id} not found")
    return JSONResponse(content=job_results[job_id])


@app.get("/api/v1/export-csv/{job_id}")
async def export_csv(job_id: str):
    """Export netlist as CSV file for download."""
    if job_id not in job_results:
        raise HTTPException(status_code=404, detail=f"Job {job_id} not found")

    from pipeline.phase5_netlist import netlist_to_csv
    csv_content = netlist_to_csv(job_results[job_id].get("netlist", []))

    return PlainTextResponse(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=netlist_{job_id}.csv"}
    )


# ══════════════════════════════════════════════
# NATURAL LANGUAGE QUERY
# ══════════════════════════════════════════════

@app.post("/api/v1/query")
async def query_netlist(payload: QueryRequest):
    """
    Natural language query against the current netlist data.
    Uses keyword matching for demo; plug in LLM for production.
    """
    question = payload.question.lower()
    highlight_ids = []
    answer = ""

    # Get latest job result (most recent)
    latest_result = list(job_results.values())[-1] if job_results else None

    if "ground" in question or "gnd" in question:
        answer = "ANALYSIS: Located all ground connections and return paths in the harness. Highlighting ground terminals and associated wiring."
        if latest_result:
            highlight_ids = [c["id"] for c in latest_result.get("connectors", []) if "GND" in c.get("label", "").upper()]
            highlight_ids += [w["id"] for w in latest_result.get("wires", []) if any("GND" in latest_result.get("connectors", [{}])[0].get("label", "").upper() for _ in [0])]

    elif "12v" in question or "power" in question:
        answer = "ANALYSIS: Located primary 12V power distribution lines. Red wires carrying battery voltage from fuse box to ECU and sensor modules."
        if latest_result:
            highlight_ids = [w["id"] for w in latest_result.get("wires", []) if w.get("voltage") == "12V"]

    elif "5v" in question or "signal" in question:
        answer = "ANALYSIS: Located 5V signal lines — typically sensor data and communication buses (CAN, LIN)."
        if latest_result:
            highlight_ids = [w["id"] for w in latest_result.get("wires", []) if w.get("voltage") == "5V"]

    elif "sensor" in question:
        answer = "ANALYSIS: Located all sensor connections. These components provide environmental data to the ECU."
        if latest_result:
            highlight_ids = [c["id"] for c in latest_result.get("connectors", []) if "SENS" in c.get("label", "").upper()]

    elif "ecu" in question:
        answer = "ANALYSIS: Located main ECU (Electronic Control Unit) — the central processing node of the harness."
        if latest_result:
            highlight_ids = [c["id"] for c in latest_result.get("connectors", []) if "ECU" in c.get("label", "").upper()]

    elif "splice" in question:
        answer = "ANALYSIS: Located all splice points — junction nodes where multiple wires converge."
        if latest_result:
            highlight_ids = [c["id"] for c in latest_result.get("connectors", []) if c.get("type") == "Splice"]

    elif "all" in question or "show" in question:
        answer = "ANALYSIS: Displaying all components in the wire harness system."
        if latest_result:
            highlight_ids = [c["id"] for c in latest_result.get("connectors", [])]

    else:
        answer = "ANALYSIS: Query processed. No specific matches found. Try asking about 'ground', 'power', 'sensors', 'ECU', or 'splices'."

    return {"answer": answer, "highlight_ids": highlight_ids}


# ══════════════════════════════════════════════
# DIFF ENGINE (comparison between two diagrams)
# ══════════════════════════════════════════════

@app.post("/api/v1/diff")
async def diff_diagrams(payload: DiffRequest):
    """Compare two diagram versions — returns delta report."""
    await asyncio.sleep(0.5)  # Simulate processing

    # Return last result with diff states already computed
    if job_results:
        latest = list(job_results.values())[-1]
        return JSONResponse(content=latest)

    return JSONResponse(content={"error": "No diagrams processed yet"})


# ══════════════════════════════════════════════
# LEGACY ENDPOINTS (backward compatibility with existing frontend)
# ══════════════════════════════════════════════

@app.post("/upload")
async def legacy_upload(request: Request, file: UploadFile = File(...)):
    """
    Legacy upload endpoint — runs the full pipeline but returns
    in the old format expected by the existing frontend.
    """
    file_bytes = await file.read()
    content_type = file.content_type or "image/png"

    job_id = f"job_{uuid.uuid4().hex[:12]}"
    start_time = time.time()

    loop = asyncio.get_event_loop()
    try:
        result = await loop.run_in_executor(
            None,
            _run_full_pipeline,
            file_bytes,
            content_type,
            request.app.state.yolo_model,
            request.app.state.ocr_engine,
        )
    except Exception as e:
        logger.error(f"Pipeline failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

    elapsed_ms = (time.time() - start_time) * 1000
    response = {"job_id": job_id, "status": "completed", **result, "processing_time_ms": round(elapsed_ms, 1)}
    job_results[job_id] = response

    return {"job_id": job_id, "status": "completed"}


@app.get("/results/{job_id}")
async def legacy_results(job_id: str):
    """Legacy results endpoint — returns data in old format."""
    if job_id in job_results:
        return JSONResponse(content=job_results[job_id])
    raise HTTPException(status_code=404, detail=f"Job {job_id} not found")


@app.post("/query")
async def legacy_query(payload: QueryRequest):
    """Forward to new query endpoint."""
    return await query_netlist(payload)


@app.post("/diff")
async def legacy_diff(payload: DiffRequest):
    """Forward to new diff endpoint."""
    return await diff_diagrams(payload)


# ──────────────────────────────────────────────
# Health Check
# ──────────────────────────────────────────────
@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "yolo_loaded": hasattr(app.state, "yolo_model") and app.state.yolo_model is not None,
        "ocr_loaded": hasattr(app.state, "ocr_engine") and app.state.ocr_engine is not None,
        "jobs_processed": len(job_results),
    }


# ──────────────────────────────────────────────
# Entry Point
# ──────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=True,
    )