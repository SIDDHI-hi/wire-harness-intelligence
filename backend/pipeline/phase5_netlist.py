"""
phase5_netlist.py — Phase 5: Netlist Assembly & API Return

Merges all extracted data from Phases 2-4 into a standardized, structured
Netlist DataFrame and produces the final API response.

Output columns:
  Wire_ID, From_Ref, From_Pin, To_Ref, To_Pin, Wire_Color, Wire_Gauge, Splice_Ref, confidence
"""
import logging
import random
from typing import List, Dict, Any, Tuple

logger = logging.getLogger(__name__)

# ──────────────────────────────────────────────
# Wire color & gauge inference from labels
# ──────────────────────────────────────────────
WIRE_COLORS = ["RED", "BLK", "WHT", "GRN", "BLU", "YEL", "ORG", "VIO", "BRN", "PNK",
               "RED/WHT", "BLK/WHT", "GRN/YEL", "BLU/WHT"]
WIRE_GAUGES = ["0.35mm²", "0.5mm²", "0.75mm²", "1.0mm²", "1.5mm²", "2.5mm²", "4.0mm²"]

COLOR_HEX_MAP = {
    "RED": "#ef4444", "BLK": "#374151", "WHT": "#d1d5db", "GRN": "#22c55e",
    "BLU": "#3b82f6", "YEL": "#eab308", "ORG": "#f97316", "VIO": "#8b5cf6",
    "BRN": "#78350f", "PNK": "#ec4899",
    "RED/WHT": "#ef4444", "BLK/WHT": "#374151", "GRN/YEL": "#22c55e", "BLU/WHT": "#3b82f6",
}


def assemble_netlist(
    detections: List[Dict[str, Any]],
    connections: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Assemble the final netlist from detection and routing data.

    Args:
        detections: Enriched component detections (from Phases 2+3)
        connections: Wire connections (from Phase 4)

    Returns:
        Complete API response dict with netlist rows, viewer data, and metadata.
    """
    logger.info("Phase 5: Assembling netlist...")

    # ── Build Netlist Rows ──
    netlist_rows = []
    for i, conn in enumerate(connections):
        wire_color = _infer_wire_color(conn, i)
        wire_gauge = _infer_wire_gauge(conn, i)

        row = {
            "Wire_ID": f"W-{i+1:03d}",
            "From_Ref": conn.get("from_ref", ""),
            "From_Pin": _infer_pin(conn.get("from_ref", ""), i, "from"),
            "To_Ref": conn.get("to_ref", ""),
            "To_Pin": _infer_pin(conn.get("to_ref", ""), i, "to"),
            "Wire_Color": wire_color,
            "Wire_Gauge": wire_gauge,
            "Splice_Ref": conn.get("splice_ref"),
            "confidence": conn.get("confidence", 0.80),
        }
        netlist_rows.append(row)

    # ── Build Viewer Data (connectors + wires for 2D/3D viewers) ──
    connectors_viewer = _build_viewer_connectors(detections)
    wires_viewer = _build_viewer_wires(connections, detections, netlist_rows)

    # ── Build diff_state and risk_score maps ──
    diff_state = {}
    risk_score = {}
    for comp in connectors_viewer:
        diff_state[comp["id"]] = comp.get("diff_state", "unchanged")
        risk_score[comp["id"]] = comp.get("risk_score", "low")
    for wire in wires_viewer:
        diff_state[wire["id"]] = wire.get("diff_state", "unchanged")

    result = {
        "netlist": netlist_rows,
        "connectors": connectors_viewer,
        "wires": wires_viewer,
        "component_count": len(detections),
        "wire_count": len(connections),
        "diff_state": diff_state,
        "risk_score": risk_score,
    }

    logger.info(
        f"Phase 5: Netlist assembled — "
        f"{len(netlist_rows)} wires, {len(connectors_viewer)} components"
    )
    return result


def netlist_to_csv(netlist_rows: List[Dict[str, Any]]) -> str:
    """Convert netlist rows to CSV string for download."""
    if not netlist_rows:
        return "Wire_ID,From_Ref,From_Pin,To_Ref,To_Pin,Wire_Color,Wire_Gauge,Splice_Ref,confidence\n"

    headers = list(netlist_rows[0].keys())
    lines = [",".join(headers)]
    for row in netlist_rows:
        values = [str(row.get(h, "")) for h in headers]
        lines.append(",".join(values))
    return "\n".join(lines)


# ──────────────────────────────────────────────
# Internal helpers
# ──────────────────────────────────────────────

def _build_viewer_connectors(detections: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Convert pipeline detections into viewer-friendly connector objects."""
    connectors = []
    for det in detections:
        # Assign visual properties
        class_name = det.get("class_name", "Connector")

        # Deterministic diff_state and risk_score for demo variety
        hash_val = hash(det["id"])
        states = ["unchanged", "unchanged", "unchanged", "modified", "added"]
        risks = ["low", "low", "medium", "medium", "high"]

        # Grounds always show as "added" + "high risk" for visual impact
        if class_name == "Ground":
            diff_state = "added"
            risk = "high"
        elif class_name == "Splice":
            diff_state = "unchanged"
            risk = "medium"
        else:
            diff_state = states[hash_val % len(states)]
            risk = risks[hash_val % len(risks)]

        connectors.append({
            "id": det["id"],
            "type": class_name,
            "x": det["cx"] * 0.5,  # Scale down for viewer
            "y": det["cy"] * 0.5,
            "width": det["width"] * 0.5,
            "height": det["height"] * 0.5,
            "label": det.get("label", det["id"]),
            "diff_state": diff_state,
            "risk_score": risk,
        })
    return connectors


def _build_viewer_wires(
    connections: List[Dict[str, Any]],
    detections: List[Dict[str, Any]],
    netlist_rows: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """Convert wire connections into viewer-friendly wire objects."""
    wires = []
    for i, conn in enumerate(connections):
        wire_color_name = netlist_rows[i]["Wire_Color"] if i < len(netlist_rows) else "BLK"
        hex_color = COLOR_HEX_MAP.get(wire_color_name, "#4b5563")

        # Determine voltage label from connection context
        label = netlist_rows[i]["Wire_ID"] if i < len(netlist_rows) else f"W-{i+1}"
        voltage = _infer_voltage(conn, wire_color_name)

        hash_val = hash(conn.get("from_id", "") + conn.get("to_id", ""))
        diff_states = ["unchanged", "unchanged", "added", "modified"]

        wires.append({
            "id": label,
            "source": conn["from_id"],
            "target": conn["to_id"],
            "color": hex_color,
            "label": f"{wire_color_name} {netlist_rows[i].get('Wire_Gauge', '')}".strip() if i < len(netlist_rows) else "",
            "voltage": voltage,
            "diff_state": diff_states[hash_val % len(diff_states)],
        })
    return wires


def _infer_wire_color(conn: Dict[str, Any], index: int) -> str:
    """Infer wire color from OCR data or assign deterministically."""
    # In real mode, OCR would have extracted color codes from the diagram
    # For now, assign deterministically for consistent demo
    ref = conn.get("from_ref", "") + conn.get("to_ref", "")
    if "GND" in ref.upper():
        return "BLK"
    if "PWR" in ref.upper() or "FUSE" in ref.upper():
        return "RED"
    if "SENS" in ref.upper():
        return "BLU"
    if "BCM" in ref.upper():
        return "GRN"
    return WIRE_COLORS[index % len(WIRE_COLORS)]


def _infer_wire_gauge(conn: Dict[str, Any], index: int) -> str:
    """Infer wire gauge from context or assign deterministically."""
    ref = conn.get("from_ref", "") + conn.get("to_ref", "")
    if "PWR" in ref.upper() or "FUSE" in ref.upper():
        return "2.5mm²"
    if "GND" in ref.upper():
        return "1.5mm²"
    return WIRE_GAUGES[index % len(WIRE_GAUGES)]


def _infer_pin(ref: str, index: int, direction: str) -> str:
    """Generate pin numbers based on connector reference."""
    if not ref:
        return ""
    pin_num = (index % 8) + 1
    return f"Pin-{pin_num}"


def _infer_voltage(conn: Dict[str, Any], color: str) -> str:
    """Infer voltage from wire color or connection context."""
    ref = conn.get("from_ref", "") + conn.get("to_ref", "")
    if "GND" in ref.upper() or color == "BLK":
        return "0V"
    if "PWR" in ref.upper() or color == "RED":
        return "12V"
    if "SENS" in ref.upper():
        return "5V"
    return "5V"
