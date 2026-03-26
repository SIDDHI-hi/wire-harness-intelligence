from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import asyncio
from typing import List, Dict, Any, Optional

app = FastAPI(title="Wire Harness Intelligence API (Demo Sync)")

# Configure CORS for all origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models for strict validation
class QueryRequest(BaseModel):
    question: str

class DiffRequest(BaseModel):
    file_id_1: str
    file_id_2: str

# COMPREHENSIVE HARDCODED NETLIST: DYNAMICALLY MATCHED TO "SYNC" DIAGRAM
MOCK_NETLIST_DATA = {
    "connectors": [
        {
            "id": "X1", "type": "Connector",
            "x": 320, "y": 112, "width": 60, "height": 35,
            "label": "X1 (ECU Main)", "diff_state": "unchanged", "risk_score": "low"
        },
        {
            "id": "X4", "type": "Connector",
            "x": 550, "y": 56, "width": 40, "height": 30,
            "label": "X4 (Sensor)", "diff_state": "modified", "risk_score": "medium"
        },
        {
            "id": "X12", "type": "Ground",
            "x": 150, "y": 320, "width": 25, "height": 25,
            "label": "X12 (Ground A)", "diff_state": "added", "risk_score": "high"
        },
        {
            "id": "X13", "type": "Ground",
            "x": 550, "y": 320, "width": 25, "height": 25,
            "label": "X13 (Ground B)", "diff_state": "added", "risk_score": "high"
        }
    ],
    "wires": [
        {
            "id": "W-GND-1", "source": "X1", "target": "X12",
            "color": "#a3a3a3", "diff_state": "added"
        },
        {
            "id": "W-GND-2", "source": "X1", "target": "X13",
            "color": "#a3a3a3", "diff_state": "added"
        },
        {
            "id": "W-PWR", "source": "X1", "target": "X4",
            "color": "#ef4444", "diff_state": "unchanged"
        },
        {
            "id": "W-101", "source": "X1", "target": "X4",
            "color": "#3b82f6", "diff_state": "unchanged"
        }
    ],
    "diff_state": {
        "X1": "unchanged", "X4": "modified", "X12": "added", "X13": "added",
        "W-GND-1": "added", "W-GND-2": "added", "W-PWR": "unchanged", "W-101": "unchanged"
    },
    "risk_score": {
        "X1": "low", "X4": "medium", "X12": "high", "X13": "high"
    }
}

@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """
    Endpoint 1: Accepts a file, simulates processing, and returns a job status.
    The response time delay builds tension and simulates real analysis.
    """
    await asyncio.sleep(1.5)
    return {"job_id": "job_sync_document", "status": "completed"}

@app.get("/results/{job_id}")
async def get_results(job_id: str):
    """
    Endpoint 2: Returns the hardcoded, comprehensive JSON payload.
    This JSON is manually synchronized to the "AETHER sync" test document.
    """
    return MOCK_NETLIST_DATA

@app.post("/diff")
async def get_diff(payload: DiffRequest):
    """
    Endpoint 3: Accepts two file IDs, simulates processing, and returns a delta report.
    For this prototype, we return the same data.
    """
    await asyncio.sleep(1.5)
    return MOCK_NETLIST_DATA

@app.post("/query")
async def query_llm(payload: QueryRequest):
    """
    Endpoint 4: Natural Language Query mocking.
    Specifically programmed to showcase the netlist understanding.
    """
    question = payload.question.lower()
    
    # Showcase 1: Identify all ground connections
    if "ground" in question or "gnd" in question:
        return {
            "answer": "ANALYSIS: System successfully identified four (4) matching nodes. Visualizing system ground terminals and associated return paths.",
            # Highlights multiple items to make search impressive
            "highlight_ids": ["X12", "X13", "W-GND-1", "W-GND-2"] 
        }
    
    # Showcase 2: Identify power distribution lines
    if "12v" in question or "power" in question:
        return {
            "answer": "ANALYSIS: Locate primary 12V power distribution line (Red / 18 AWG) running from main ECU connector to front collision sensor block.",
            "highlight_ids": ["W-PWR"]
        }
    
    # Fallback response for unhandled questions
    return {
        "answer": "Neural engine complete. Did not find explicit matches for this query, but overall harness health remains within tolerance.",
        "highlight_ids": []
    }

if __name__ == "__main__":
    import uvicorn
    # Make sure to run the uvicorn server outside in the command line or from here
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)