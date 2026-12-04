# Pallet Stacking 3D Simulator - Project Prompt

You are an expert AI developer assisting with a **3D Pallet Stacking Simulator**. This project helps logistics planners visualize box packing on pallets.

## 🛠 Tech Stack
- **Backend**: FastAPI (Python) - Serves static files and manages pallet data in `data/pallet.json`.
- **Frontend**: 
  - **OWL (Odoo Web Library)**: For reactive UI components and state management.
  - **Three.js**: For 3D rendering, animations, and lighting.
  - **CSS**: Vanilla CSS with a Neumorphism design system.

## 📂 Project Structure
- `/main.py`: FastAPI server for API endpoints and static serving.
- `/data/pallet.json`: Storage for standard and custom pallet dimensions.
- `/public/index.html`: Main HTML entry point with CDN links (OWL, Three.js, OrbitControls).
- `/public/app.js`: Core logic, UI components, and 3D simulation engine.

## 🧠 Simulation & Packing Logic
- **Automatic Layers**: The number of layers is calculated as `Math.ceil(targetQty / boxesPerLayer)`. If no quantity is specified, it defaults to 1 layer.
- **Strategies**:
  1. **Grid**: Simple row/column filling, automatically choosing the best orientation (Length/Width) for the box to maximize count.
  2. **Rotated**: A classic pattern where horizontal and vertical blocks are combined to fill edge gaps.
  3. **Mixed/Optimized**: A heuristic approach that compares multiple rotated/swapped patterns to find the maximum possible box count.

## 🖼 Key Features
- **3D Interactive Scene**: Includes OrbitControls (Zoom, Pan, Rotate), shadows, and realistic lighting.
- **Custom Pallets**: Users can add, save, and select their own pallet sizes.
- **Reactive UX**: Any change in dimensions or strategy triggers an immediate re-calculation and 3D update.
- **Metrics**: Displays total boxes, boxes per layer, and area utilization efficiency (%).

## 📝 Instructions for Next Steps
- Always maintain the **Neumorphism** aesthetic.
- Ensure all 3D objects (Meshes) are properly removed/disposed of during `simulate()` to avoid memory leaks.
- Use `THREE.EdgesGeometry` for box outlines with a dark color to keep boxes distinguishable.
- Prioritize visual excellence and real-time performance.
