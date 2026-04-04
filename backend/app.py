from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pipeline.preprocessor import preprocess
from pipeline.detector import detect
from pipeline.netlist_builder import build_netlist
import time

app = FastAPI(title="Wire Harness Intelligence API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {"message": "Wire Harness Intelligence API", "status": "running"}

@app.get("/health")
def health():
    return {"status": "healthy", "version": "1.0.0"}

@app.post("/api/analyze")
async def analyze_diagram(diagram: UploadFile = File(...)):
    total_start = time.time()
    
    image_bytes = await diagram.read()
    
    # Stage 1: OpenCV Preprocessing
    preprocess_result = preprocess(image_bytes)
    
    # Stage 2: Florence-2 Detection
    detection_result = detect(image_bytes)
    
    # Stage 3: OpenCV Post-processing (Netlist Building)
    netlist_result = build_netlist(detection_result["components"])
    
    total_duration = round(time.time() - total_start, 2)
    
    return {
        "status": "success",
        "totalDuration": total_duration,
        "pipeline": {
            "preprocessing": preprocess_result,
            "detection": detection_result,
            "netlist": netlist_result
        },
        "components": detection_result["components"],
        "netlist": netlist_result["netlist"],
        "summary": {
            "totalComponents": detection_result["total_found"],
            "totalConnections": netlist_result["total_connections"],
            "avgConfidence": round(
                sum(c["confidence"] for c in detection_result["components"]) / len(detection_result["components"]) * 100, 1
            ),
            "processedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ")
        }
    }
