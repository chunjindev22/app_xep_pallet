"""Data storage operations for JSON files."""
import json
import os
from typing import Dict, Any
from pathlib import Path


class StorageManager:
    """Manages JSON file storage operations."""
    
    def __init__(self, data_dir: str = "data"):
        self.data_dir = Path(data_dir)
        self.pallet_file = self.data_dir / "pallet.json"
        self.simulation_file = self.data_dir / "simulations.json"
        self._ensure_data_dir()
    
    def _ensure_data_dir(self):
        """Ensure data directory exists."""
        self.data_dir.mkdir(exist_ok=True)
    
    def load_pallet_data(self) -> Dict[str, Any]:
        """Load pallet data from JSON file."""
        if self.pallet_file.exists():
            with open(self.pallet_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        return {"standard_pallets": [], "custom_pallets": []}
    
    def save_pallet_data(self, data: Dict[str, Any]):
        """Save pallet data to JSON file."""
        with open(self.pallet_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
    
    def load_simulation_data(self) -> Dict[str, Any]:
        """Load simulation data from JSON file."""
        if self.simulation_file.exists():
            with open(self.simulation_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        return {"saved_simulations": [], "recent_boxes": []}
    
    def save_simulation_data(self, data: Dict[str, Any]):
        """Save simulation data to JSON file."""
        with open(self.simulation_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)


# Global storage instance
storage = StorageManager()
