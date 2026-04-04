# Wire Harness Intelligence — Backend API

## Setup
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app:app --reload --port 5000
```

## Endpoints
- `GET  /`          — API info
- `GET  /health`    — Health check
- `POST /api/analyze` — Upload diagram image for analysis

## Pipeline
1. **OpenCV Preprocessing** — denoise, threshold, morphology
2. **Florence-2 Detection** — component identification (mock, replace with real model)
3. **Netlist Builder** — geometric wire-to-connector matching

## To enable real Florence-2:
In `pipeline/detector.py`, uncomment the transformers import and replace mock data with actual inference.
