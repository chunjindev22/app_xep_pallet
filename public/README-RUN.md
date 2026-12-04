# How to Run the Refactored Pallet Simulation App

## Problem: CORS Error
You're getting a CORS error because you're opening the HTML file directly (`file://` protocol). ES6 modules require an HTTP server.

## Solutions (Choose one):

### Option 1: FastAPI Server (Recommended)
1. Make sure you have Python installed
2. Open Command Prompt or PowerShell
3. Navigate to the project directory:
   ```
   cd d:\coding\xep_pallet_windsurf\public
   ```
4. Install dependencies:
   ```
   pip install -r requirements.txt
   ```
5. Run the FastAPI server:
   ```
   python server.py
   ```
6. Open your browser and go to:
   - Main app: http://localhost:8000
   - Test page: http://localhost:8000/test
   - Health check: http://localhost:8000/health

### Option 2: Use the Batch File (FastAPI)
1. Double-click `start-fastapi.bat` in the `public` folder
2. Wait for dependencies to install and server to start
3. Open your browser and go to the URLs shown

### Option 3: Python Simple Server
1. Open Command Prompt or PowerShell
2. Navigate to the project directory:
   ```
   cd d:\coding\xep_pallet_windsurf\public
   ```
3. Run:
   ```
   python -m http.server 8080
   ```
4. Open your browser and go to:
   - Main app: http://localhost:8080/index.html
   - Test page: http://localhost:8080/test.html

### Option 4: Node.js Server (if you have Node.js)
1. Install http-server globally:
   ```
   npm install -g http-server
   ```
2. Navigate to the project directory:
   ```
   cd d:\coding\xep_pallet_windsurf\public
   ```
3. Run:
   ```
   http-server -p 8080
   ```
4. Open browser to http://localhost:8080

### Option 5: VS Code Live Server
1. Open the project in VS Code
2. Install the "Live Server" extension
3. Right-click on `index.html` and select "Open with Live Server"

### Option 6: PHP Server (if you have PHP)
1. Navigate to the project directory:
   ```
   cd d:\coding\xep_pallet_windsurf\public
   ```
2. Run:
   ```
   php -S localhost:8080
   ```

## FastAPI Features
- ✅ Auto-reload when files change
- ✅ Better performance than simple HTTP server
- ✅ Health check endpoint
- ✅ Proper static file serving
- ✅ Ready for future API extensions

## What Was Fixed
- ✅ OWL CDN integration (using global window.owl instead of ES6 imports)
- ✅ All component classes now properly extend window.owl.Component
- ✅ Module imports work correctly with HTTP server
- ✅ No more lint errors
- ✅ Proper DOM lifecycle management with onMounted()

## Testing
1. First visit: http://localhost:8000/test (FastAPI) or http://localhost:8080/test.html (Python server)
2. This will test all module imports and basic functionality
3. Then visit: http://localhost:8000 (FastAPI) or http://localhost:8080/index.html (Python server)
4. The main application should load and work normally

## Troubleshooting
- If you see "Address already in use", try a different port (8081, 3000, etc.)
- Make sure you're not opening the file directly (file://)
- Check that all files are in the correct `public/js/` directory
- For FastAPI: Make sure dependencies are installed with `pip install -r requirements.txt`
