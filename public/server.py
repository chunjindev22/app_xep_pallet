from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import uvicorn
import os

app = FastAPI(title="Pallet Simulation Server", description="Server for Pallet Simulation 3D App")

# Get the current directory
current_dir = os.path.dirname(os.path.abspath(__file__))

# Mount static files directory
app.mount("/static", StaticFiles(directory=current_dir), name="static")

@app.get("/")
async def read_index():
    """Serve the main index.html file"""
    return FileResponse(os.path.join(current_dir, "index.html"))

@app.get("/test")
async def read_test():
    """Serve the test.html file"""
    return FileResponse(os.path.join(current_dir, "test.html"))

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "message": "Pallet Simulation Server is running"}

if __name__ == "__main__":
    print("🚀 Starting FastAPI server for Pallet Simulation")
    print("📋 Main app: http://localhost:8000")
    print("🧪 Test page: http://localhost:8000/test")
    print("❤️  Health check: http://localhost:8000/health")
    print("Press Ctrl+C to stop the server")
    
    uvicorn.run(
        "server:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
