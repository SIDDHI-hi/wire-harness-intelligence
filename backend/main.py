from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
import google.generativeai as genai
import cv2
import numpy as np
from PIL import Image
import io
import os
import json
import re
from dotenv import load_dotenv
import fitz  # PyMuPDF for handling PDFs
import cairosvg  # For handling SVGs

# 1. SETUP
load_dotenv()
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
model = genai.GenerativeModel('gemini-2.5-flash')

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
        # Open PDF from memory and grab the first page
        doc = fitz.open(stream=raw_bytes, filetype="pdf")
        # Scale by 2 (approx 300 DPI) for crisp schematic lines
        matrix = fitz.Matrix(2.0, 2.0) 
        pix = doc[0].get_pixmap(matrix=matrix)
        return pix.tobytes("png")
        
    elif ext == 'svg':
        print("Normalizing SVG to PNG...")
        # Scale vector by 2.0 to ensure high resolution
        return cairosvg.svg2png(bytestring=raw_bytes, scale=2.0)
        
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

# --- STAGE 2 & 3: THE AI PIPELINE ---
@app.post("/api/extract")
async def extract_netlist(file: UploadFile = File(...)):
    try:
        raw_bytes = await file.read()
        
        # STAGE 0: Convert PDF/SVG to standard PNG pixels
        png_bytes = convert_to_png(raw_bytes, file.filename)
        
        # STAGE 1: Clean the image
        clean_image = preprocess_image_for_ai(png_bytes)
        
        json_schema = """
        {
          "nodes": [{"id": "BATTERY_1", "label": "12V Battery"}],
          "connections": [{"source": "BATTERY_1", "target": "FUSE_1", "wire_color": "Red", "confidence": 95}]
        }
        """

        print("Running Stage 2: Initial Extraction...")
        prompt_1 = f"""
        You are an expert electrical engineer. Analyze this circuit diagram.
        Extract a draft netlist of components and wires. Give every connection a confidence score (0-100).
        You MUST return ONLY valid JSON matching this schema: {json_schema}
        Do not add any formatting, markdown, or conversational text.
        """
        response_1 = model.generate_content([clean_image, prompt_1])
        draft_json_text = extract_json_from_text(response_1.text)

        # (If you disabled Stage 3 earlier for quota limits, keep it disabled/commented out here)
        # print("Running Stage 3: Self-Correction Proofreading...")
        # prompt_2 = f""" ... """
        # response_2 = model.generate_content([clean_image, prompt_2])
        # final_json_text = extract_json_from_text(response_2.text)
        
        return json.loads(draft_json_text) # (Or final_json_text if using Stage 3)

    except Exception as e:
        print(f"Error: {e}")
        return {"error": f"Failed to process file: {str(e)}"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)