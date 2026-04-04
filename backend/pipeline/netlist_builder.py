import time
import math

WIRE_COLORS = {
    "CAN_H": "yellow",
    "CAN_L": "green",
    "PWR_12V": "red",
    "PWR_5V": "orange",
    "GND": "black",
    "LIN_BUS": "blue",
    "SIGNAL_A": "white",
    "SIGNAL_B": "gray",
}

WIRE_VOLTAGES = {
    "CAN_H": "5V",
    "CAN_L": "5V",
    "PWR_12V": "12V",
    "PWR_5V": "5V",
    "GND": "0V",
    "LIN_BUS": "12V",
    "SIGNAL_A": "5V",
    "SIGNAL_B": "3.3V",
}

def build_netlist(components: list) -> dict:
    start = time.time()
    
    connectors = [c for c in components if c["type"] == "connector"]
    wires = [c for c in components if c["type"] == "wire"]
    
    netlist = []
    
    for wire in wires:
        wx = wire["bbox"]["x"]
        wy = wire["bbox"]["y"]
        ww = wire["bbox"]["w"]
        
        # Wire start point
        start_x = wx
        start_y = wy + wire["bbox"]["h"] // 2
        
        # Wire end point  
        end_x = wx + ww
        end_y = wy + wire["bbox"]["h"] // 2
        
        # Find nearest connector to start
        from_connector = None
        min_dist = float('inf')
        for conn in connectors:
            cx = conn["bbox"]["x"] + conn["bbox"]["w"] // 2
            cy = conn["bbox"]["y"] + conn["bbox"]["h"] // 2
            dist = math.sqrt((cx - start_x)**2 + (cy - start_y)**2)
            if dist < min_dist:
                min_dist = dist
                from_connector = conn
        
        # Find nearest connector to end
        to_connector = None
        min_dist = float('inf')
        for conn in connectors:
            if conn == from_connector:
                continue
            cx = conn["bbox"]["x"] + conn["bbox"]["w"] // 2
            cy = conn["bbox"]["y"] + conn["bbox"]["h"] // 2
            dist = math.sqrt((cx - end_x)**2 + (cy - end_y)**2)
            if dist < min_dist:
                min_dist = dist
                to_connector = conn
        
        if from_connector and to_connector:
            wire_label = wire["label"]
            netlist.append({
                "wireId": wire["id"],
                "label": wire_label,
                "from": from_connector["id"],
                "fromLabel": from_connector["label"],
                "to": to_connector["id"],
                "toLabel": to_connector["label"],
                "confidence": wire["confidence"],
                "color": WIRE_COLORS.get(wire_label, "white"),
                "voltage": WIRE_VOLTAGES.get(wire_label, "Unknown"),
            })
    
    duration = round(time.time() - start, 2)
    
    return {
        "status": "done",
        "duration": duration,
        "netlist": netlist,
        "total_connections": len(netlist)
    }
