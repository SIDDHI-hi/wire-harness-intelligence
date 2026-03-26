# ⚡ AETHER: Wire Harness Intelligence

> **AI-Powered 2D Blueprint to 3D Digital Twin Digitization**

AETHER is an advanced engineering tool designed to bridge the gap between static 2D wiring schematics and interactive 3D digital environments. By simulating neural analysis of complex harness diagrams, AETHER instantly generates interactive 3D digital twins, runs delta comparisons, and allows engineers to query architectural data using Natural Language.

---

## 🚀 Core Features

* **Instant Digital Twin Generation:** Upload a 2D wiring schematic (SVG/PNG/PDF) and AETHER automatically maps coordinates to generate a fully rotatable, interactive 3D spatial representation of the harness using WebGL.
* **Natural Language Query (NLQ):** A built-in LLM interface allows engineers to "talk" to the schematic. Searching queries like *"Show me all ground paths"* or *"Locate 12V lines"* instantly highlights the relevant connectors and wire paths in both 2D and 3D space.
* **Diff Engine (Version Control):** Compares baseline schematics against updated revisions, instantly color-coding components that have been **Added (Green)**, **Removed (Red)**, or **Modified (Orange)**.
* **Fault Heat Map:** Simulates risk-scoring based on component placement and physical constraints (e.g., high-vibration engine mounts, crimp height tolerances), visually flagging high-risk nodes for engineering review.

---

## 💻 Tech Stack

### **Frontend**
* **React 18 & TypeScript:** Strict typing for robust data handling.
* **Three.js & React Three Fiber (@react-three/fiber):** Hardware-accelerated 3D rendering of the digital twin.
* **Zustand:** Lightweight, centralized state management linking the UI, 2D canvas, and 3D canvas.
* **Tailwind CSS & Framer Motion:** High-performance, cyber-industrial UI design with fluid state transitions.

### **Backend**
* **Python & FastAPI:** Asynchronous, high-speed REST API handling file ingestion and complex JSON payloads.
* **Pydantic:** Strict data validation and schema definition for the neural netlist.
* **Uvicorn:** Lightning-fast ASGI server.

---

## ⚙️ Local Development Setup

To run AETHER locally, you will need to start both the Python backend and the React frontend.

### 1. Start the Backend (FastAPI)
Navigate to the backend directory and install the requirements:
```bash
cd backend
pip install fastapi uvicorn pydantic python-multipart
Run the ASGI server:

Bash
uvicorn main:app --reload
# The server will start on [http://127.0.0.1:8000](http://127.0.0.1:8000)
2. Start the Frontend (React/Vite)
Open a new terminal, navigate to the frontend directory, and install dependencies:

Bash
cd frontend
npm install
Start the development server:

Bash
npm run dev
# The app will be available at http://localhost:5173
📊 Data Architecture & State Flow
AETHER relies on a strictly defined HarnessData interface to ensure seamless mapping between the AI analysis and the UI engines. The backend processes the blueprint and returns a flattened JSON node-link structure containing connectors, wires, diff_state, and risk_score.

The frontend uses Zustand to ingest this JSON, automatically re-rendering the Three.js canvas and passing target IDs to the glowing pulse-materials upon NLQ execution.


