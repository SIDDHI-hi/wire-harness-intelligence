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


def build_adjacency(netlist: dict) -> dict:
    """
    Post-processing: recompute each node's connected_to list directly
    from the connections array. This is the authoritative source of truth
    — the AI's connected_to hints are a starting point, but the graph
    edges always win. Runs in O(E) time.

    Each connected_to entry shape:
    {
        "id":         <neighbour node id>,
        "wire_color": <colour of the joining wire>,
        "confidence": <AI confidence 0-100>
    }
    """
    nodes       = netlist.get("nodes", [])
    connections = netlist.get("connections", [])

    # Build id → node lookup
    node_map: dict = {n["id"]: n for n in nodes}

    # Reset adjacency on every node so we don't double-append on retry
    for node in nodes:
        node["connected_to"] = []

    for conn in connections:
        src_id = conn.get("source")
        tgt_id = conn.get("target")
        if not src_id or not tgt_id:
            continue

        wire_meta = {
            "wire_color": conn.get("wire_color", "Unknown"),
            "confidence": conn.get("confidence", 0),
        }

        # Source → Target
        if src_id in node_map:
            already = [c["id"] for c in node_map[src_id]["connected_to"]]
            if tgt_id not in already:
                node_map[src_id]["connected_to"].append({"id": tgt_id, **wire_meta})

        # Target → Source  (undirected harness graph)
        if tgt_id in node_map:
            already = [c["id"] for c in node_map[tgt_id]["connected_to"]]
            if src_id not in already:
                node_map[tgt_id]["connected_to"].append({"id": src_id, **wire_meta})

    netlist["nodes"] = list(node_map.values())
    return netlist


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
        # --- STAGE 1: IMAGE PROCESSING ---
        try:
            raw_bytes = await file.read()
            png_bytes = convert_to_png(raw_bytes, file.filename)
            clean_image = preprocess_image_for_ai(png_bytes)
        except ValueError as ve:
            print(f"OpenCV Error: {ve}")
            return {"error": f"IMAGE_ERROR: The uploaded file could not be read. Details: {str(ve)}"}
        except Exception as img_e:
            print(f"Format Error: {img_e}")
            return {"error": "IMAGE_ERROR: Failed to process the image format. Please ensure it is a valid JPG, PNG, PDF, or SVG."}
        
        # --- STAGE 1.5: THE GATEKEEPER (IMAGE VALIDATION) ---
        print("Running Stage 1.5: Validating Image Type...")
        try:
            validation_prompt = """
            Look at this image. Is it an electrical schematic, wire harness diagram, or circuit diagram?
            Answer strictly with a single word: YES or NO.
            """
            validation_response = model.generate_content([clean_image, validation_prompt])
            
            if "NO" in validation_response.text.upper():
                return {"error": "VALIDATION_REJECTED: The uploaded image does not appear to be a wire harness or electrical schematic. Please upload a valid circuit diagram."}
        except Exception as val_e:
            print(f"Validation Error: {val_e}")
            return {"error": f"AI_API_ERROR: Failed to validate the image with AI. Details: {str(val_e)}"}

        # --- STAGE 2: AI / GEMINI EXTRACTION ---
        # Schema now includes connected_to per node so the AI fills it in
        # as a hint; build_adjacency() will recompute it authoritatively
        # from the connections array in Stage 3.
        json_schema = """
        {
          "nodes": [
            {
              "id": "BATTERY_1",
              "label": "12V Battery",
              "coordinates_3d": {"x": 0, "y": 0, "z": 0},
              "connected_to": [
                {
                  "id": "FUSE_1",
                  "wire_color": "Red",
                  "confidence": 95
                }
              ]
            }
          ],
          "connections": [
            {
              "source": "BATTERY_1",
              "target": "FUSE_1",
              "wire_color": "Red",
              "confidence": 95
            }
          ]
        }
        """

        prompt_1 = f"""
        You are an expert electrical engineer and CAD spatial architect. Analyze this circuit diagram.
        Extract a complete netlist of ALL components and ALL wires visible in the image.

        CRITICAL 3D SPATIAL & PLANAR ROUTING INSTRUCTIONS:
        Assign logical (x, y, z) coordinates to EVERY node based on the physical topology.
        1. You have NO scale restrictions. Use whatever coordinate numbers accurately represent
           the relative distances between components.
        2. Route the graph to reflect electrical flow. Place directly connected components adjacently.
        3. The main power source goes near the origin (0, 0, 0).
        4. Spread components cleanly across the X and Z axes.
        5. Use the Y-axis to separate overlapping wire layers.

        ADJACENCY INSTRUCTIONS — connected_to field (REQUIRED on every node):
        For every node, list ALL components that are directly connected to it by a wire.
        - "id"         : exact id of the neighbouring component
        - "wire_color" : colour of the wire on that specific connection
        - "confidence" : your confidence (0-100) that this connection exists
        Rules:
        • Do NOT leave connected_to empty if the component has any connections.
        • Every pair (A→B) in "connections" MUST also appear as B in A's connected_to,
          and A in B's connected_to.
        • A component with no connections at all may have an empty connected_to array.

        You MUST return ONLY valid JSON matching this schema exactly: {json_schema}
        Do not include any markdown, code fences, or explanatory text — raw JSON only.
        """
        
        try:
            print("Running Stage 2: Extraction with Adjacency Mapping...")
            response_1 = model.generate_content([clean_image, prompt_1])
        except Exception as ai_e:
            print(f"Gemini API Error: {ai_e}")
            error_str = str(ai_e).lower()
            if "429" in error_str or "quota" in error_str:
                return {"error": "AI_QUOTA_ERROR: Google Gemini rate limit exceeded. Please wait 60 seconds and try again."}
            return {"error": f"AI_API_ERROR: Failed to communicate with Google Gemini. Details: {str(ai_e)}"}

        # --- STAGE 3: JSON PARSING + SERVER-SIDE ADJACENCY ENRICHMENT ---
        try:
            draft_json_text = extract_json_from_text(response_1.text)
            parsed = json.loads(draft_json_text)

            # Recompute connected_to from the connections array so the lists
            # are always consistent with the edges, regardless of what the AI
            # put in connected_to directly.
            print("Running Stage 3: Server-side adjacency enrichment...")
            enriched = build_adjacency(parsed)
            return enriched

        except ValueError as parse_ve:
            print(f"JSON Extraction Error: {parse_ve}")
            return {"error": "AI_PARSING_ERROR: The AI failed to generate a valid schematic layout. Please try extracting again."}
        except json.JSONDecodeError as json_e:
            print(f"JSON Decode Error: {json_e}")
            return {"error": "AI_PARSING_ERROR: The AI generated malformed JSON data. Please try extracting again."}

    except Exception as e:
        print(f"System Error: {e}")
        return {"error": f"SYSTEM_ERROR: An unexpected backend error occurred: {str(e)}"}


# ─────────────────────────────────────────────────────────────────────────────
# ELECTRICAL ANALYSIS ENGINE  (8-step pipeline — zero AI calls)
# ─────────────────────────────────────────────────────────────────────────────

DEFAULT_RESISTANCE  = 1.0    # Ω  — node component resistance
DEFAULT_MAX_TEMP    = 100.0  # °C — failure threshold
DEFAULT_MAX_CURRENT = 5.0    # A  — failure threshold
AMBIENT_TEMP        = 25.0   # °C
THERMAL_FACTOR      = 1.0    # °C / W  (k_thermal — calibrated for realistic range)
WIRE_RESISTANCE     = 0.1    # Ω  — default resistance per wire/edge
NODE_LOAD_THRESHOLD = 10.0   # A  — node load warning

# Temperature classification thresholds (absolute, °C)
TEMP_HIGH   = 70.0   # > 70°C → HIGH   (red)
TEMP_MEDIUM = 35.0   # > 35°C → MEDIUM (amber), else LOW (blue)


def _derive_status(current: float, temperature: float,
                   max_current: float, max_temp: float) -> str:
    if current > max_current or temperature > max_temp:
        return "FAILURE"
    if temperature > 0.8 * max_temp:
        return "WARNING"
    return "SAFE"


def _classify_temp(t: float) -> str:
    if t > TEMP_HIGH:   return "HIGH"
    if t > TEMP_MEDIUM: return "MEDIUM"
    return "LOW"


# ─────────────────────────────────────────────────────────────────────────────
# FAILURE PREDICTION ENGINE  (Arrhenius-simplified TTF + rule-based actions)
# ─────────────────────────────────────────────────────────────────────────────

BASELINE_HOURS = 10_000  # rated component lifetime (10 000 h ≈ 1 yr 24/7)


def _compute_ttf(temperature: float, max_temp: float,
                 current: float, max_current: float) -> dict:
    """
    Arrhenius-simplified Time-To-Failure:
        stress = operating / max
        TTF    = BASELINE × (1 − stress)²   (stress ≥ 1 → TTF = 0)
    Combined TTF = min(thermal TTF, current TTF).
    """
    thermal_stress = temperature / max_temp
    current_stress = current     / max_current

    ttf_thermal = 0.0 if thermal_stress >= 1.0 else BASELINE_HOURS * (1 - thermal_stress) ** 2
    ttf_current = 0.0 if current_stress >= 1.0 else BASELINE_HOURS * (1 - current_stress) ** 2
    ttf_hours   = min(ttf_thermal, ttf_current)

    # Urgency category
    if ttf_hours == 0:          category = "IMMEDIATE"
    elif ttf_hours < 50:        category = "CRITICAL"
    elif ttf_hours < 500:       category = "WARNING"
    else:                       category = "STABLE"

    # Human-readable label
    if ttf_hours == 0:          label = "Immediate"
    elif ttf_hours < 1:         label = f"{ttf_hours * 60:.0f} min"
    elif ttf_hours < 1_000:     label = f"{ttf_hours:.1f} hrs"
    else:                       label = "> 1,000 hrs"

    # Primary risk driver
    if   current_stress >= 1.0: primary_risk = "Overcurrent"
    elif thermal_stress >= 1.0: primary_risk = "Overheating"
    elif current_stress >= 0.8: primary_risk = "Current Stress"
    elif thermal_stress >= 0.8: primary_risk = "Thermal Stress"
    elif thermal_stress >= 0.5: primary_risk = "Thermal Stress"
    else:                       primary_risk = "None"

    return {
        "ttf_hours":    round(ttf_hours, 2),
        "ttf_label":    label,
        "ttf_category": category,
        "primary_risk": primary_risk,
    }


def _generate_actions(thermal_stress: float, current_stress: float,
                      degree: int, ttf_hours: float,
                      is_edge: bool = False) -> list:
    """Rule-based preventive action recommender."""
    actions = []

    # Immediate failures
    if current_stress >= 1.0:
        actions += [
            "De-energize circuit immediately — overcurrent detected",
            "Replace fuse or circuit protection device",
            "Inspect wiring for thermal damage or burn marks",
        ]
    if thermal_stress >= 1.0:
        actions += [
            "Thermal shutdown required — halt operation now",
            "Allow component 30-minute cool-down before inspection",
            "Inspect wire insulation for melting" if is_edge
            else "Check component mounting and thermal interface material",
        ]

    # Approaching limits
    if 0.8 <= current_stress < 1.0:
        actions += [
            "Current approaching rated limit — reduce load immediately",
            "Consider parallel wiring to distribute current load",
            "Upgrade to higher-rated component or wire gauge",
        ]
    if 0.8 <= thermal_stress < 1.0:
        actions += [
            "Temperature nearing limit — improve thermal management",
            "Re-route wire away from heat sources; add thermal sleeving" if is_edge
            else "Install heat sink or increase airflow over component",
            "Reduce duty cycle to limit heat accumulation",
        ]

    # Moderate stress
    if 0.5 <= thermal_stress < 0.8:
        actions += [
            "Monitor temperature trend at next maintenance interval",
            "Verify wire gauge for sustained current load" if is_edge
            else "Verify thermal interface quality and contact pressure",
        ]
    if 0.5 <= current_stress < 0.8:
        actions.append("Monitor current draw — potential for load imbalance")

    # Topology advice
    if not is_edge:
        if degree >= 4:
            actions.append(
                f"High-connectivity node ({degree} connections) — flag for priority inspection"
            )
        if degree == 0:
            actions.append("Isolated node — verify intentional disconnection from circuit")

    # Scheduled maintenance
    if 0 < ttf_hours < 500:
        actions.append(
            f"Schedule preventive maintenance in ~{int(ttf_hours * 0.5)} hours to avoid failure"
        )

    # Safe default
    if not actions:
        next_insp = int(min(ttf_hours * 0.1, 2000))
        actions += [
            "No immediate action required",
            "Continue routine monitoring schedule",
            f"Next inspection recommended in ~{next_insp} hours",
        ]

    return actions


@app.post("/api/analyze")
async def analyze_netlist(payload: dict):
    """
    Physics-based electrical analysis  (zero AI / Gemini calls):
      Step 1 – Build adjacency graph + edge list
      Step 2 – Assign defaults (R=1Ω, max_temp=100°C, max_current=5A)
      Step 3 – Total series resistance  R_total = ΣR
      Step 4 – Series current          I = V / R  (Ohm's Law)
      Step 5 – Node current            I_node = I × degree  (Kirchhoff KCL)
      Step 6 – Per-node power/temp     P = I²R,  T = T_amb + P×k
      Step 7 – Per-edge power/temp     P = I²R_wire,  T = T_amb + P×k
      Step 8 – Status + node load analysis
    """
    try:
        voltage     = float(payload.get("voltage", 12.0))
        nodes       = payload.get("nodes", []) or payload.get("connectors", [])
        connections = payload.get("connections", []) or payload.get("wires", [])

        # ── STEP 1: Build adjacency + edge list ─────────────────────────────
        adjacency: dict = {n["id"]: set() for n in nodes}
        edge_list = []
        for conn in connections:
            src = conn.get("source") or conn.get("from")
            tgt = conn.get("target") or conn.get("to")
            if not src or not tgt:
                continue
            adjacency.setdefault(src, set()).add(tgt)
            adjacency.setdefault(tgt, set()).add(src)
            edge_list.append({
                "from":       src,
                "to":         tgt,
                "wire_color": conn.get("wire_color", "Unknown"),
            })

        # ── STEP 2: Assign defaults ─────────────────────────────────────────
        enriched = [{
            **n,
            "resistance":  float(n.get("resistance",  DEFAULT_RESISTANCE)),
            "max_temp":    float(n.get("max_temp",    DEFAULT_MAX_TEMP)),
            "max_current": float(n.get("max_current", DEFAULT_MAX_CURRENT)),
        } for n in nodes]

        # ── STEP 3: Total series resistance ─────────────────────────────────
        total_resistance = sum(n["resistance"] for n in enriched) or DEFAULT_RESISTANCE

        # ── STEP 4: Series current  I = V / R ───────────────────────────────
        I_series = voltage / total_resistance

        # ── STEPS 5–6: Per-node physics ──────────────────────────────────────
        # Kirchhoff KCL: current at junction = sum of branch currents
        #   I_node = I_series × degree(node)
        # Power:         P_node = I_node² × R_node
        # Temperature:   T_node = T_ambient + P_node × k_thermal
        components, node_map_res = [], {}
        failure_count = warning_count = safe_count = 0
        total_power = 0.0

        for n in enriched:
            degree = len(adjacency.get(n["id"], set()))
            I_node = I_series * max(degree, 1)           # at least 1× for isolated
            power  = (I_node ** 2) * n["resistance"]    # P = I²R
            temp   = AMBIENT_TEMP + power * THERMAL_FACTOR
            status = _derive_status(I_node, temp, n["max_current"], n["max_temp"])
            temp_level = _classify_temp(temp)
            total_power += power

            if   status == "FAILURE": failure_count += 1
            elif status == "WARNING": warning_count += 1
            else:                     safe_count    += 1

            node_map_res[n["id"]] = {
                "degree": degree, "current": I_node, "power": power, "temperature": temp
            }

            # Failure prediction
            ttf_data  = _compute_ttf(temp, n["max_temp"], I_node, n["max_current"])
            t_stress  = temp   / n["max_temp"]
            c_stress  = I_node / n["max_current"]
            pred_actions = _generate_actions(t_stress, c_stress, degree,
                                             ttf_data["ttf_hours"], is_edge=False)

            components.append({
                "id":                n["id"],
                "label":             n.get("label", n["id"]),
                "degree":            degree,
                "resistance":        round(n["resistance"],  4),
                "max_current":       round(n["max_current"], 4),
                "max_temp":          round(n["max_temp"],    4),
                "current":           round(I_node,           4),
                "power":             round(power,            4),
                "temperature":       round(temp,             2),
                "temperature_level": temp_level,
                "status":            status,
                "connections":       list(adjacency.get(n["id"], [])),
                "prediction": {
                    **ttf_data,
                    "actions": pred_actions,
                },
            })

        # ── STEP 7: Per-edge physics ─────────────────────────────────────────
        # Each wire carries the series current; wire has its own resistance
        edges = []
        for e in edge_list:
            I_edge     = I_series
            P_edge     = (I_edge ** 2) * WIRE_RESISTANCE
            T_edge     = AMBIENT_TEMP + P_edge * THERMAL_FACTOR
            e_status   = _derive_status(I_edge, T_edge, DEFAULT_MAX_CURRENT, DEFAULT_MAX_TEMP)

            # Edge failure prediction
            e_ttf     = _compute_ttf(T_edge, DEFAULT_MAX_TEMP, I_edge, DEFAULT_MAX_CURRENT)
            e_t_stress = T_edge  / DEFAULT_MAX_TEMP
            e_c_stress = I_edge / DEFAULT_MAX_CURRENT
            e_actions  = _generate_actions(e_t_stress, e_c_stress, 0,
                                           e_ttf["ttf_hours"], is_edge=True)

            edges.append({
                "from":              e["from"],
                "to":               e["to"],
                "wire_color":        e["wire_color"],
                "current":           round(I_edge,   4),
                "resistance":        WIRE_RESISTANCE,
                "power":             round(P_edge,   4),
                "temperature":       round(T_edge,   2),
                "temperature_level": _classify_temp(T_edge),
                "status":            e_status,
                "prediction": {
                    **e_ttf,
                    "actions": e_actions,
                },
            })

        # ── STEP 8: Node load analysis ───────────────────────────────────────
        node_loads = []
        for n in enriched:
            nm = node_map_res.get(n["id"], {})
            I_load = nm.get("current", 0.0)
            node_loads.append({
                "node_id":       n["id"],
                "label":         n.get("label", n["id"]),
                "degree":        nm.get("degree", 0),
                "total_current": round(I_load, 4),
                "status":        "WARNING" if I_load > NODE_LOAD_THRESHOLD else "SAFE",
            })

        overall = (
            "FAILURE" if failure_count > 0 else
            "WARNING" if warning_count > 0 else
            "SAFE"
        )

        # Prediction summary counts
        immediate_count = sum(1 for c in components if c["prediction"]["ttf_category"] == "IMMEDIATE")
        immediate_count += sum(1 for e in edges      if e["prediction"]["ttf_category"] == "IMMEDIATE")
        critical_count  = sum(1 for c in components if c["prediction"]["ttf_category"] == "CRITICAL")
        critical_count  += sum(1 for e in edges      if e["prediction"]["ttf_category"] == "CRITICAL")

        return {
            "summary": {
                "voltage":          round(voltage,          2),
                "total_resistance": round(total_resistance, 4),
                "total_current":    round(I_series,         4),
                "total_power":      round(total_power,      4),
                "overall_status":   overall,
                "component_count":  len(enriched),
                "edge_count":       len(edges),
                "failure_count":    failure_count,
                "warning_count":    warning_count,
                "safe_count":       safe_count,
                "immediate_count":  immediate_count,
                "critical_count":   critical_count,
            },
            "components": components,
            "edges":       edges,
            "node_loads":  node_loads,
        }

    except Exception as e:
        print(f"Analysis Error: {e}")
        return {"error": f"ANALYSIS_ERROR: {str(e)}"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)