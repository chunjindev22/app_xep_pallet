#!/usr/bin/env python3
"""FastAPI server with pallet management API"""
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import json
import os
from typing import List

app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pallet models
class Pallet(BaseModel):
    name: str
    length: int
    width: int
    height: int
    max_weight: int

class PalletData(BaseModel):
    standard_pallets: List[Pallet]
    custom_pallets: List[Pallet]

# API endpoints
@app.post("/api/save-pallets")
async def save_pallets(data: PalletData):
    """Save pallet data to JSON file"""
    try:
        pallet_file = "data/pallet.json"
        
        # Convert to dict
        pallet_dict = {
            "standard_pallets": [p.dict() for p in data.standard_pallets],
            "custom_pallets": [p.dict() for p in data.custom_pallets]
        }
        
        # Save to file
        with open(pallet_file, 'w', encoding='utf-8') as f:
            json.dump(pallet_dict, f, indent=2, ensure_ascii=False)
        
        return {"status": "success", "message": "Pallets saved successfully"}
    except Exception as e:
        print(f"Error saving pallets: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/pallets")
async def get_pallets():
    """Get all pallets"""
    try:
        with open("data/pallet.json", 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"Error loading pallets: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# HTML pages
@app.get("/")
async def read_root():
    return FileResponse("index.html")

@app.get("/pallet-manager.html")
async def pallet_manager():
    return FileResponse("pallet-manager.html")

@app.get("/index.html")
async def index_page():
    return FileResponse("index.html")

# Serve CSS
@app.get("/styles.css")
async def styles():
    return FileResponse("styles.css")

# Mount static directories - order matters!
app.mount("/js", StaticFiles(directory="js"), name="js")
app.mount("/data", StaticFiles(directory="data"), name="data")

if __name__ == "__main__":
    import uvicorn
    print("=" * 60)
    print("🚀 Pallet Simulation API Server")
    print("=" * 60)
    print("✅ Server đang chạy tại: http://localhost:8000")
    print("📦 Quản lý Pallet: http://localhost:8000/pallet-manager.html")
    print("=" * 60)
    print("\nNhấn Ctrl+C để dừng server\n")
    
    uvicorn.run(app, host="0.0.0.0", port=8000)
