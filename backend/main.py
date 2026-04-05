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
import datetime
from dotenv import load_dotenv
import fitz  
import cairosvg  
from sqlalchemy import create_engine, Column, Integer, String, JSON, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# 1. SETUP ENVIRONMENT & AI
load_dotenv()
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
model = genai.GenerativeModel('gemini-2.5-flash')

app = FastAPI()

app.add_middleware(
    CORSMiddleware, 
    allow_origins=["*"], 
    allow_methods=["*"], 
    allow_headers=["*"]
)

# 3. DATABASE SETUP
DATABASE_URL = "sqlite:///./aether.db" 
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class Netlist(Base):
    __tablename__ = "netlists"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String) 
    name = Column(String)
    data = Column(JSON) 
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

Base.metadata.create_all(bind=engine)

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
    elif ext == 'svg':
        return cairosvg.svg2png(bytestring=raw_bytes, scale=2.0)
    return raw_bytes

def preprocess_image_for_ai(image_bytes):
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("OpenCV failed to decode the image. The file might be corrupted.")
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    thresh = cv2.adaptiveThreshold(blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2)
    return Image.fromarray(thresh)


@app.post("/api/save")
async def save_netlist(payload: dict):
    db = SessionLocal()
    try:
        new_entry = Netlist(
            user_id="demo_user",
            name=payload.get("name", f"Project_{datetime.datetime.now().strftime('%M%S')}"),
            data=payload.get("data")
        )
        db.add(new_entry)
        db.commit()
        db.refresh(new_entry)
        return {"status": "saved", "id": new_entry.id}
    finally:
        db.close() 

@app.get("/api/projects")
async def get_projects():
    db = SessionLocal()
    try:
        projects = db.query(Netlist).all()
        return projects
    finally:
        db.close()

@app.post("/api/extract")
async def extract_netlist(file: UploadFile = File(...)):
    try:
        raw_bytes = await file.read()
        png_bytes = convert_to_png(raw_bytes, file.filename)
        clean_image = preprocess_image_for_ai(png_bytes)
        
        json_schema = """
        {
          "nodes": [
            {
              "id": "BATTERY_1", 
              "label": "12V Battery",
              "coordinates_3d": {"x": 0, "y": 0, "z": 0}
            }
          ],
          "connections": [
            {"source": "BATTERY_1", "target": "FUSE_1", "wire_color": "Red", "confidence": 95}
          ]
        }
        """
        
        # --- NEW ENTERPRISE SPATIAL PROMPT ---
        prompt_1 = f"""
        You are an expert electrical engineer and CAD spatial architect. Analyze this circuit diagram.
        Extract a draft netlist of components and wires.
        
        CRITICAL 3D SPATIAL & PLANAR ROUTING INSTRUCTIONS:
        You must act as a CAD routing engine and assign (x, y, z) coordinates to EVERY node to prevent ANY overlap.
        1. Use a WIDE GRID layout to space components massively far apart (e.g., use large increments like x: 500, z: 1000).
        2. Route the graph to MINIMIZE WIRE CROSSINGS. Place directly connected components adjacent to each other.
        3. The main power source goes at (0, 0, 0).
        4. Spread out targets across the X and Z axes. 
        5. Use the Y-axis (height) specifically to separate overlapping wire layers ONLY if a crossing is unavoidable.
        
        You MUST return ONLY valid JSON matching this schema: {json_schema}
        Do not add any formatting, markdown, or conversational text.
        """
        
        response_1 = model.generate_content([clean_image, prompt_1])
        draft_json_text = extract_json_from_text(response_1.text)
        
        return json.loads(draft_json_text) 

    except Exception as e:
        return {"error": f"Failed to process file: {str(e)}"}

# ──────────────────────────────────────────────
# Entry Point
# ──────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
