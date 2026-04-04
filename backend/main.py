from fastapi import FastAPI, File, UploadFile, Request
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
import cv2
import numpy as np
from PIL import Image
import os
import json
import re
from dotenv import load_dotenv
import fitz  # PyMuPDF for handling PDFs

# 1. SETUP - Using the new official google-genai SDK
load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

def extract_json_from_text(text):
    match = re.search(r'\{.*\}', text, re.DOTALL)
    if match:
        return match.group(0)
    raise ValueError("No JSON found in AI response")

# --- STAGE 0: FORMAT NORMALIZER ---
def convert_to_png(raw_bytes, filename):
    ext = filename.lower().split('.')[-1]
    if ext == 'pdf':
        print("Normalizing PDF to PNG...")
        doc = fitz.open(stream=raw_bytes, filetype="pdf")
        matrix = fitz.Matrix(2.0, 2.0) 
        pix = doc[0].get_pixmap(matrix=matrix)
        return pix.tobytes("png")
    # If it's already a PNG or JPG, just return it
    return raw_bytes

# --- STAGE 1: THE CAR WASH ---
def preprocess_image_for_ai(image_bytes):
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    thresh = cv2.adaptiveThreshold(blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2)
    return Image.fromarray(thresh)

# --- ENDPOINT 1: EXTRACT NETLIST FROM IMAGE ---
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

        print("Running Extraction...")
        prompt = f"""
        You are an expert electrical engineer. Analyze this circuit diagram.
        Extract a draft netlist of components and wires. Give every connection a confidence score (0-100).
        You MUST return ONLY valid JSON matching this schema: {json_schema}
        """
        
        # New SDK syntax
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=[clean_image, prompt],
            config=types.GenerateContentConfig(response_mime_type="application/json")
        )
        
        return json.loads(response.text)

    except Exception as e:
        print(f"Error: {e}")
        return {"error": f"Failed to process file: {str(e)}"}

# --- ENDPOINT 2: AI FAULT PREDICTION ---
@app.post("/api/predict-faults")
async def predict_faults(request: Request):
    try:
        # Get the netlist data sent from Zustand
        data = await request.json()
        topology_str = json.dumps(data, indent=2)

        prompt = f"""
        You are an expert Automotive Reliability Engineer. Analyze the following wire harness topology (nodes and edges).
        Identify potential architectural risks such as:
        - Single points of failure
        - Nodes with too many connections (bottlenecks/overheating risk)
        - Lack of grounding redundancy

        Topology:
        {topology_str}

        Return exactly this JSON format:
        {{
          "predictions": [
            {{
              "id": "String (The Node ID from the topology)",
              "risk_percentage": integer (0 to 100),
              "reason": "String (Short, highly technical reason)",
              "severity": "high" | "medium" | "low"
            }}
          ]
        }}
        """

        print("Running AI Fault Prediction...")
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json")
        )
        
        return json.loads(response.text)
        
    except Exception as e:
        print(f"Prediction Error: {e}")
        return {"error": str(e)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)