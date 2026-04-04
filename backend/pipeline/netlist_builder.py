import time
import math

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
            netlist.append({
                "wireId": wire["id"],
                "label": wire["label"],
                "from": from_connector["id"],
                "fromLabel": from_connector["label"],
                "to": to_connector["id"],
                "toLabel": to_connector["label"],
                "confidence": wire["confidence"]
            })
    
    duration = round(time.time() - start, 2)
    
    return {
        "status": "done",
        "duration": duration,
        "netlist": netlist,
        "total_connections": len(netlist)
    }
