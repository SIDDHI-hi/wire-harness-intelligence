from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from anthropic import Anthropic
import base64
import json
import os
from dotenv import load_dotenv

# 1. Load Environment Variables
load_dotenv()
api_key = os.getenv("ANTHROPIC_API_KEY")
if not api_key:
    print("WARNING: ANTHROPIC_API_KEY not found in .env file!")

client = Anthropic(api_key=api_key)

# 2. Initialize FastAPI App
app = FastAPI(title="AETHER Backend API")

# 3. Configure CORS (Crucial for connecting to your React frontend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"], # Vite's default port
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 4. Basic Health Check Route
@app.get("/")
def read_root():
    return {"status": "AETHER Neural Engine Online"}

# 5. The Core Image-to-Netlist Route
@app.post("/upload-legacy-image")
async def extract_netlist_from_image(file: UploadFile = File(...)):
    try:
        # Read and encode the image
        image_bytes = await file.read()
        base64_image = base64.b64encode(image_bytes).decode("utf-8")
        media_type = file.content_type
        
        if media_type not in ["image/jpeg", "image/png"]:
             raise HTTPException(status_code=400, detail="Only JPEG or PNG images are supported.")

        # The VLM Prompt
        prompt_text = """
        You are an expert electrical engineering AI. Analyze this legacy 2D wiring diagram.
        Extract a 'draft netlist' of major components and their connections. 
        
        You MUST output your response as a STRICT JSON object matching this schema:
        {
          "nodes": [
            { "id": "BATTERY_1", "type": "Power", "label": "Battery" }
          ],
          "connections": [
            { "source": "BATTERY_1", "target": "STARTER_MOTOR_1", "wire_color": "Red" }
          ]
        }
        Return ONLY the JSON. Do not include markdown formatting like ```json.
        """

        # Call Claude 3.5 Sonnet
        response = client.messages.create(
            model="claude-3-5-sonnet-20241022",
            max_tokens=2048,
            temperature=0.0,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "image", "source": {"type": "base64", "media_type": media_type, "data": base64_image}},
                        {"type": "text", "text": prompt_text}
                    ]
                }
            ]
        )

        raw_ai_text = response.content[0].text.strip()
        netlist_json = json.loads(raw_ai_text)

        return {"status": "success", "data": netlist_json}

    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="AI failed to return valid JSON.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)