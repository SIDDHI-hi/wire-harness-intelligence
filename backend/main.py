from fastapi import FastAPI, File, UploadFile, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai
from google.genai import types
import cv2
import numpy as np
from PIL import Image
import os
import json
import re
from dotenv import load_dotenv
import fitz

# 1. SETUP
load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

def extract_json_from_text(text):
    match = re.search(r'\{.*\}', text, re.DOTALL)
    if match:
        return match.group(0)
    raise ValueError("No JSON found in AI response")

def convert_to_png(raw_bytes, filename):
    ext = filename.lower().split('.')[-1]
    if ext == 'pdf':
        doc = fitz.open(stream=raw_bytes, filetype="pdf")
        matrix = fitz.Matrix(2.0, 2.0) 
        pix = doc[0].get_pixmap(matrix=matrix)
        return pix.tobytes("png")
    return raw_bytes

def preprocess_image_for_ai(image_bytes):
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    thresh = cv2.adaptiveThreshold(blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2)
    return Image.fromarray(thresh)

# --- ENDPOINT 1: EXTRACTION ---
@app.post("/api/extract")
async def extract_netlist(file: UploadFile = File(...)):
    try:
        raw_bytes = await file.read()
        png_bytes = convert_to_png(raw_bytes, file.filename)
        clean_image = preprocess_image_for_ai(png_bytes)
        
        json_schema = """
        {
          "nodes": [{"id": "BATTERY_1", "label": "12V Battery"}],
          "connections": [{"source": "BATTERY_1", "target": "FUSE_1", "wire_color": "Red", "confidence": 95}]
        }
        """

        prompt = f"""
        You are an expert electrical engineer. Analyze this circuit diagram.
        Extract a draft netlist of components and wires. Give every connection a confidence score (0-100).
        You MUST return ONLY valid JSON matching this schema: {json_schema}
        """
        
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=[clean_image, prompt],
            config=types.GenerateContentConfig(response_mime_type="application/json")
        )
        return json.loads(response.text)
    except Exception as e:
        return {"error": str(e)}

# --- ENDPOINT 2: FAULT PREDICTION ---
@app.post("/api/predict-faults")
async def predict_faults(request: Request):
    try:
        data = await request.json()
        topology_str = json.dumps(data, indent=2)

        prompt = f"""
        You are an expert Automotive Reliability Engineer. Analyze the following wire harness topology.
        Identify architectural risks (Single points of failure, bottlenecks, grounding issues).
        Topology: {topology_str}

        Return exactly this JSON format:
        {{
          "predictions": [
            {{
              "id": "String (Node ID)",
              "risk_percentage": integer (0 to 100),
              "reason": "String (Short technical reason)",
              "severity": "high" | "medium" | "low"
            }}
          ]
        }}
        """

        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json")
        )
        return json.loads(response.text)
    except Exception as e:
        return {"error": str(e)}

# --- ENDPOINT 3: NATURAL LANGUAGE QUERY ---
class QueryData(BaseModel):
    query: str
    netlist: dict

@app.post("/api/query-nodes")
async def process_natural_query(data: QueryData):
    try:
        topology_str = json.dumps(data.netlist, indent=2)

        prompt = f"""
        You are an AI assistant for a wire harness diagram. 
        The user asked: "{data.query}"
        
        Find all Node IDs matching the query based on this topology:
        {topology_str}

        Return exactly this JSON format:
        {{
          "message": "String (A dense, highly technical explanation answering the query. It MUST be exactly one paragraph and strictly a MAXIMUM of 3 to 4 lines long. Do not exceed this length. Explain the components' roles within the wire harness.)",
          "target_ids": ["ID_1", "ID_2"]
        }}
        """

        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json")
        )
        return json.loads(response.text)
    except Exception as e:
        return {"error": str(e), "target_ids": []}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000) 