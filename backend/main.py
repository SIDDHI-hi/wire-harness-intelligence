from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import google.generativeai as genai
import PIL.Image
import io
import json
import os
from dotenv import load_dotenv

# 1. Load Environment Variables & Configure Gemini
load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    print("WARNING: GEMINI_API_KEY not found in .env file!")

genai.configure(api_key=api_key)

# We use Gemini 1.5 Flash for lightning-fast vision and JSON extraction
# Upgraded to Gemini 2.5 Flash for next-gen vision parsing
model = genai.GenerativeModel('gemini-2.5-flash')

# 2. Initialize FastAPI App
app = FastAPI(title="AETHER Neural Engine - Gemini Edition")

# 3. Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"status": "AETHER Neural Engine (Gemini) Online"}

# 4. The Core Image-to-Netlist Route
@app.post("/upload-legacy-image")
async def extract_netlist_from_image(file: UploadFile = File(...)):
    try:
        # Read the image and convert it for Gemini using Pillow
        image_bytes = await file.read()
        image = PIL.Image.open(io.BytesIO(image_bytes))
        
        if file.content_type not in ["image/jpeg", "image/png"]:
             raise HTTPException(status_code=400, detail="Only JPEG or PNG images are supported.")

        # The VLM Prompt
        prompt_text = """
        You are an expert electrical engineering AI. Analyze this legacy 2D wiring diagram.
        Extract a 'draft netlist' of major components and their connections. 
        
        Because the image is complex, do your best to trace the major connections (e.g., Battery, Starter Motor, Generator, Ignition Switch).
        CRITICAL INSTRUCTION: For every connection you find, assign a "confidence" score from 0 to 100 based on how clearly you can trace the line in the image. If lines cross messily, give a lower score.
        
        You MUST output your response matching this exact schema:
        {
          "nodes": [
            { "id": "BATTERY_1", "type": "Power", "label": "Battery" },
            { "id": "STARTER_MOTOR_1", "type": "Component", "label": "Starter Motor" }
          ],
          "connections": [
            { "source": "BATTERY_1", "target": "STARTER_MOTOR_1", "wire_color": "Red" }
          ]
        }
        """

        # Call Gemini API and force strict JSON output
        response = model.generate_content(
            [prompt_text, image],
            generation_config={"response_mime_type": "application/json"}
        )

        # Parse the JSON
        netlist_json = json.loads(response.text)

        return {"status": "success", "data": netlist_json}

    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="Gemini failed to return valid JSON.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)