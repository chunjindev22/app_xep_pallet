from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
import argparse
import json
import os
import sys
import threading
import webbrowser
from typing import Dict, Any, Optional

from app_config import (
    APP_DIR,
    BUNDLE_DIR,
    CONFIG_FILE,
    DATA_DIR,
    IS_FROZEN,
    ensure_runtime_files,
    load_app_config,
)

ensure_runtime_files()

app = FastAPI(title="Pallet Stacking 3D Simulator API")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_no_cache_headers(request: Request, call_next):
    response = await call_next(request)
    path = request.url.path
    if (
        path in ("/", "/pallet-manager.html", "/styles.css", "/api/config")
        or path.startswith("/js/")
        or path.startswith("/data/")
    ):
        response.headers["Cache-Control"] = "no-cache"
    return response

# Mount static files (read-only frontend from BUNDLE_DIR, writable data from DATA_DIR)
JS_DIR = BUNDLE_DIR / "js"
app.mount("/js", StaticFiles(directory=str(JS_DIR)), name="js")
app.mount("/data", StaticFiles(directory=str(DATA_DIR)), name="data")

@app.get("/")
async def read_index():
    """Serve the main index.html file"""
    return FileResponse(str(BUNDLE_DIR / "index.html"))

@app.get("/pallet-manager.html")
async def read_pallet_manager():
    """Serve the pallet manager page"""
    return FileResponse(str(BUNDLE_DIR / "pallet-manager.html"))

@app.get("/styles.css")
async def read_styles():
    """Serve the styles.css file"""
    return FileResponse(str(BUNDLE_DIR / "styles.css"))

@app.get("/test")
async def read_test():
    """Serve the test.html file"""
    test_path = BUNDLE_DIR / "test.html"
    if not test_path.exists():
        raise HTTPException(status_code=404, detail="test.html not found")
    return FileResponse(str(test_path))

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "message": "Pallet Simulation API is running"}

@app.get("/api/config")
async def get_config():
    """Return runtime config and default calculation parameters from config.ini"""
    return load_app_config()

# Data models
class Pallet(BaseModel):
    name: str
    length: float  # mm
    width: float   # mm
    height: float  # mm
    max_weight: float  # kg

class Box(BaseModel):
    length: float  # mm
    width: float   # mm
    height: float  # mm
    weight: float  # kg

class SimulationRequest(BaseModel):
    pallet: Pallet
    box: Box
    strategy: str = "grid"  # grid, rotated, mixed
    target_quantity: Optional[int] = None

# Data file paths
PALLET_DATA_FILE = str(DATA_DIR / "pallet.json")
SIMULATION_DATA_FILE = str(DATA_DIR / "simulations.json")

def load_pallet_data() -> Dict[str, Any]:
    """Load pallet data from JSON file"""
    if os.path.exists(PALLET_DATA_FILE):
        with open(PALLET_DATA_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {"standard_pallets": [], "custom_pallets": []}

def save_pallet_data(data: Dict[str, Any]):
    """Save pallet data to JSON file"""
    os.makedirs(os.path.dirname(PALLET_DATA_FILE), exist_ok=True)
    with open(PALLET_DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

def load_simulation_data() -> Dict[str, Any]:
    """Load simulation data from JSON file"""
    if os.path.exists(SIMULATION_DATA_FILE):
        with open(SIMULATION_DATA_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {"saved_simulations": [], "recent_boxes": []}

def save_simulation_data(data: Dict[str, Any]):
    """Save simulation data to JSON file"""
    os.makedirs(os.path.dirname(SIMULATION_DATA_FILE), exist_ok=True)
    with open(SIMULATION_DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

@app.get("/api/simulations")
async def get_simulations():
    """Get all saved simulations and recent boxes"""
    data = load_simulation_data()
    return {
        "saved": data.get("saved_simulations", []),
        "recent_boxes": data.get("recent_boxes", [])
    }

@app.post("/api/simulations")
async def save_simulation(simulation: Dict[str, Any]):
    """Save a simulation configuration"""
    data = load_simulation_data()
    
    # Add timestamp if not present
    if "timestamp" not in simulation:
        from datetime import datetime
        simulation["timestamp"] = datetime.now().isoformat()
    
    # Add ID if not present
    if "id" not in simulation:
        simulation["id"] = f"sim_{len(data.get('saved_simulations', [])) + 1}"
    
    if "saved_simulations" not in data:
        data["saved_simulations"] = []
    
    data["saved_simulations"].append(simulation)
    save_simulation_data(data)
    
    return {"message": "Simulation saved successfully", "simulation": simulation}

@app.delete("/api/simulations/{simulation_id}")
async def delete_simulation(simulation_id: str):
    """Delete a saved simulation"""
    data = load_simulation_data()
    
    if "saved_simulations" not in data:
        raise HTTPException(status_code=404, detail="Simulation not found")
    
    original_length = len(data["saved_simulations"])
    data["saved_simulations"] = [s for s in data["saved_simulations"] if s.get("id") != simulation_id]
    
    if len(data["saved_simulations"]) == original_length:
        raise HTTPException(status_code=404, detail="Simulation not found")
    
    save_simulation_data(data)
    return {"message": "Simulation deleted successfully"}

@app.post("/api/recent-boxes")
async def add_recent_box(box: Dict[str, Any]):
    """Add a box to recent boxes"""
    data = load_simulation_data()
    
    if "recent_boxes" not in data:
        data["recent_boxes"] = []
    
    # Remove if already exists
    data["recent_boxes"] = [b for b in data["recent_boxes"] if b.get("name") != box.get("name")]
    
    # Add to beginning
    data["recent_boxes"].insert(0, box)
    
    # Keep only last 10
    data["recent_boxes"] = data["recent_boxes"][:10]
    
    save_simulation_data(data)
    return {"message": "Box added to recent", "recent_boxes": data["recent_boxes"]}

@app.get("/api/pallets")
async def get_pallets():
    """Get all available pallets (standard + custom)"""
    data = load_pallet_data()
    return {
        "standard": data.get("standard_pallets", []),
        "custom": data.get("custom_pallets", [])
    }

def _validate_pallet_list(items: Any, field_name: str):
    if not isinstance(items, list):
        raise HTTPException(status_code=400, detail=f"{field_name} must be a list")
    for idx, p in enumerate(items):
        if not isinstance(p, dict):
            raise HTTPException(status_code=400, detail=f"{field_name}[{idx}] must be an object")
        name = str(p.get("name", "")).strip()
        if not name:
            raise HTTPException(status_code=400, detail=f"{field_name}[{idx}] name is required")
        for dim in ("length", "width", "height", "max_weight"):
            val = p.get(dim)
            if not isinstance(val, (int, float)) or isinstance(val, bool) or val <= 0:
                raise HTTPException(status_code=400, detail=f"{field_name}[{idx}].{dim} must be > 0")

@app.post("/api/save-pallets")
async def save_pallets(pallets_data: Dict[str, Any]):
    """Save all pallets (standard + custom)"""
    if "standard_pallets" not in pallets_data or "custom_pallets" not in pallets_data:
        raise HTTPException(status_code=400, detail="Invalid data structure")

    _validate_pallet_list(pallets_data["standard_pallets"], "standard_pallets")
    _validate_pallet_list(pallets_data["custom_pallets"], "custom_pallets")

    try:
        save_pallet_data(pallets_data)
        return {"status": "success", "message": "Pallets saved successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error saving pallets: {str(e)}")

@app.post("/api/pallets")
async def create_pallet(pallet: Pallet):
    """Create a new custom pallet"""
    data = load_pallet_data()
    
    # Check if pallet name already exists
    all_pallets = data.get("custom_pallets", []) + data.get("standard_pallets", [])
    if any(p["name"] == pallet.name for p in all_pallets):
        raise HTTPException(status_code=400, detail="Pallet with this name already exists")
    
    # Add to custom pallets
    if "custom_pallets" not in data:
        data["custom_pallets"] = []
    
    pallet_dict = pallet.dict()
    data["custom_pallets"].append(pallet_dict)
    save_pallet_data(data)
    
    return {"message": "Pallet created successfully", "pallet": pallet_dict}

@app.delete("/api/pallets/{pallet_name}")
async def delete_pallet(pallet_name: str):
    """Delete a custom pallet"""
    data = load_pallet_data()
    
    if "custom_pallets" not in data:
        raise HTTPException(status_code=404, detail="Pallet not found")
    
    original_length = len(data["custom_pallets"])
    data["custom_pallets"] = [p for p in data["custom_pallets"] if p["name"] != pallet_name]
    
    if len(data["custom_pallets"]) == original_length:
        raise HTTPException(status_code=404, detail="Pallet not found")
    
    save_pallet_data(data)
    return {"message": "Pallet deleted successfully"}

def calculate_grid_packing(pallet: Pallet, box: Box) -> Dict[str, Any]:
    """Calculate grid-based packing"""
    # Try both orientations
    orientation1 = {
        "boxes_length": int(pallet.length // box.length),
        "boxes_width": int(pallet.width // box.width),
        "box_length": box.length,
        "box_width": box.width
    }
    
    orientation2 = {
        "boxes_length": int(pallet.length // box.width),
        "boxes_width": int(pallet.width // box.length),
        "box_length": box.width,
        "box_width": box.length
    }
    
    # Choose orientation with more boxes
    count1 = orientation1["boxes_length"] * orientation1["boxes_width"]
    count2 = orientation2["boxes_length"] * orientation2["boxes_width"]
    
    best = orientation1 if count1 >= count2 else orientation2
    best["total_boxes_per_layer"] = best["boxes_length"] * best["boxes_width"]
    best["utilization"] = (best["total_boxes_per_layer"] * box.length * box.width) / (pallet.length * pallet.width) * 100
    
    return best

def calculate_rotated_packing(pallet: Pallet, box: Box) -> Dict[str, Any]:
    """Calculate rotated pattern packing"""
    # Simple rotated pattern: alternate orientations in rows
    boxes_per_row_normal = int(pallet.length // box.length)
    boxes_per_row_rotated = int(pallet.length // box.width)
    
    max_rows_normal = int(pallet.width // box.width)
    max_rows_rotated = int(pallet.width // box.length)
    
    # Try different combinations
    best_pattern = None
    max_boxes = 0
    
    for normal_rows in range(max_rows_normal + 1):
        for rotated_rows in range(max_rows_rotated + 1):
            if normal_rows + rotated_rows == 0:
                continue
                
            total_width = normal_rows * box.width + rotated_rows * box.length
            if total_width > pallet.width:
                continue
                
            total_boxes = normal_rows * boxes_per_row_normal + rotated_rows * boxes_per_row_rotated
            
            if total_boxes > max_boxes:
                max_boxes = total_boxes
                best_pattern = {
                    "normal_rows": normal_rows,
                    "rotated_rows": rotated_rows,
                    "boxes_per_row_normal": boxes_per_row_normal,
                    "boxes_per_row_rotated": boxes_per_row_rotated,
                    "total_boxes_per_layer": total_boxes,
                    "utilization": (total_boxes * box.length * box.width) / (pallet.length * pallet.width) * 100
                }
    
    return best_pattern or {"total_boxes_per_layer": 0, "utilization": 0}

def calculate_cross_packing(pallet: Pallet, box: Box) -> Dict[str, Any]:
    """Calculate cross-stacked pattern packing"""
    # Alternate orientation between layers
    boxes_per_layer_normal = int(pallet.length // box.length) * int(pallet.width // box.width)
    boxes_per_layer_rotated = int(pallet.length // box.width) * int(pallet.width // box.length)
    
    # Use the better orientation for all layers
    if boxes_per_layer_normal >= boxes_per_layer_rotated:
        total_boxes_per_layer = boxes_per_layer_normal
        box_length_used = box.length
        box_width_used = box.width
    else:
        total_boxes_per_layer = boxes_per_layer_rotated
        box_length_used = box.width
        box_width_used = box.length
    
    utilization = (total_boxes_per_layer * box.length * box.width) / (pallet.length * pallet.width) * 100
    
    return {
        "total_boxes_per_layer": total_boxes_per_layer,
        "utilization": utilization,
        "pattern": "cross",
        "box_length": box_length_used,
        "box_width": box_width_used
    }

def calculate_brick_packing(pallet: Pallet, box: Box) -> Dict[str, Any]:
    """Calculate brick pattern packing (staggered)"""
    cols = int(pallet.length // box.length)
    rows = int(pallet.width // box.width)
    
    if cols == 0 or rows == 0:
        return {"total_boxes_per_layer": 0, "utilization": 0}
    
    # Brick pattern: stagger every other row
    total_boxes = 0
    for row in range(rows):
        if row % 2 == 0:
            # Even rows: full boxes
            total_boxes += cols
        else:
            # Odd rows: staggered (one less if offset doesn't fit)
            offset = box.length / 2
            if offset + cols * box.length <= pallet.length:
                total_boxes += cols
            else:
                total_boxes += max(0, cols - 1)
    
    utilization = (total_boxes * box.length * box.width) / (pallet.length * pallet.width) * 100
    
    return {
        "total_boxes_per_layer": total_boxes,
        "utilization": utilization,
        "pattern": "brick",
        "cols": cols,
        "rows": rows
    }

def calculate_pinwheel_packing(pallet: Pallet, box: Box, edge_type: str = "center") -> Dict[str, Any]:
    """Calculate pinwheel pattern packing"""
    # Check if pinwheel pattern is possible
    can_fit_center = (box.length + box.width <= pallet.length) and (box.length + box.width <= pallet.width)
    
    if not can_fit_center:
        # Fall back to grid packing
        return calculate_grid_packing(pallet, box)
    
    # Pinwheel pattern: 4 boxes in 2x2 arrangement with rotations
    total_boxes_per_layer = 4
    utilization = (total_boxes_per_layer * box.length * box.width) / (pallet.length * pallet.width) * 100
    
    return {
        "total_boxes_per_layer": total_boxes_per_layer,
        "utilization": utilization,
        "pattern": f"pinwheel-{edge_type}",
        "center_offset_x": (pallet.length - box.length - box.width) / 2,
        "center_offset_z": (pallet.width - box.length - box.width) / 2
    }

@app.post("/api/simulate")
async def simulate_packing(request: SimulationRequest):
    """Simulate box packing on pallet"""
    try:
        if request.strategy == "grid":
            packing_result = calculate_grid_packing(request.pallet, request.box)
        elif request.strategy == "rotated":
            packing_result = calculate_rotated_packing(request.pallet, request.box)
        elif request.strategy == "pinwheel-center":
            packing_result = calculate_pinwheel_packing(request.pallet, request.box, "center")
        elif request.strategy == "pinwheel-edge":
            packing_result = calculate_pinwheel_packing(request.pallet, request.box, "edge")
        elif request.strategy == "brick":
            packing_result = calculate_brick_packing(request.pallet, request.box)
        elif request.strategy == "cross":
            packing_result = calculate_cross_packing(request.pallet, request.box)
        else:  # mixed/optimized
            strategies = ["grid", "rotated", "pinwheel-center", "brick", "cross"]
            results = []
            
            for strategy in strategies:
                if strategy == "grid":
                    result = calculate_grid_packing(request.pallet, request.box)
                elif strategy == "rotated":
                    result = calculate_rotated_packing(request.pallet, request.box)
                elif strategy == "pinwheel-center":
                    result = calculate_pinwheel_packing(request.pallet, request.box, "center")
                elif strategy == "brick":
                    result = calculate_brick_packing(request.pallet, request.box)
                elif strategy == "cross":
                    result = calculate_cross_packing(request.pallet, request.box)
                
                results.append((strategy, result))
            
            # Choose the best result
            best_strategy, packing_result = max(results, key=lambda x: x[1]["total_boxes_per_layer"])
            request.strategy = best_strategy
        
        # Calculate layers
        boxes_per_layer = packing_result["total_boxes_per_layer"]
        if boxes_per_layer == 0:
            raise HTTPException(status_code=400, detail="Box too large for pallet")
        
        if request.target_quantity:
            layers = max(1, (request.target_quantity + boxes_per_layer - 1) // boxes_per_layer)
            total_boxes = min(request.target_quantity, layers * boxes_per_layer)
        else:
            layers = 1
            total_boxes = boxes_per_layer
        
        # Calculate total height and check limits
        total_height = layers * request.box.height
        max_layers = int(request.pallet.height // request.box.height)
        
        if layers > max_layers:
            layers = max_layers
            total_boxes = layers * boxes_per_layer
            total_height = layers * request.box.height
        
        return {
            "strategy": request.strategy,
            "packing": packing_result,
            "layers": layers,
            "total_boxes": total_boxes,
            "boxes_per_layer": boxes_per_layer,
            "total_height": total_height,
            "utilization": packing_result["utilization"],
            "max_layers_possible": max_layers
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation error: {str(e)}")

def _configure_console_utf8() -> None:
    for stream in (sys.stdout, sys.stderr):
        if stream is not None and hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


if __name__ == "__main__":
    import uvicorn

    _configure_console_utf8()

    arg_parser = argparse.ArgumentParser(description="Pallet Calculator & 3D Simulator Server")
    arg_parser.add_argument("--host", type=str, default=None, help="Override server host from config.ini")
    arg_parser.add_argument("--port", type=int, default=None, help="Override server port from config.ini")
    arg_parser.add_argument("--no-browser", action="store_true", help="Do not auto-open browser on startup")
    arg_parser.add_argument("--reload", action="store_true", help="Enable auto-reload (development mode only)")
    cli_args = arg_parser.parse_args()

    cfg = load_app_config()
    server_cfg = cfg["server"]
    host = cli_args.host if cli_args.host else server_cfg["host"]
    port = cli_args.port if (cli_args.port and 1 <= cli_args.port <= 65535) else server_cfg["port"]
    auto_open = bool(server_cfg["auto_open_browser"]) and not cli_args.no_browser and not cli_args.reload
    use_reload = bool(cli_args.reload) and not IS_FROZEN

    display_host = "localhost" if host in ("0.0.0.0", "::", "") else host
    app_url = f"http://{display_host}:{port}"

    print("=" * 64)
    print("  Pallet Calculator & 3D Simulator")
    print("=" * 64)
    print(f"  App URL   : {app_url}")
    print(f"  Config    : {CONFIG_FILE}")
    print(f"  Data dir  : {DATA_DIR}")
    print(f"  Mode      : {'EXE (Frozen)' if IS_FROZEN else 'Python'}")
    print("=" * 64)
    print("Press Ctrl+C to stop the server.\n")

    if auto_open:
        timer = threading.Timer(1.2, webbrowser.open, args=[app_url])
        timer.daemon = True
        timer.start()

    if use_reload:
        uvicorn.run("main:app", host=host, port=port, reload=True, log_level="info")
    else:
        uvicorn.run(app, host=host, port=port, reload=False, log_level="info")
