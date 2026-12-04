// Local Storage Manager for pallets and simulations
const STORAGE_KEYS = {
    CUSTOM_PALLETS: 'pallet_custom_pallets',
    SAVED_SIMULATIONS: 'pallet_saved_simulations',
    RECENT_BOXES: 'pallet_recent_boxes'
};

export class StorageManager {
    static getCustomPallets() {
        const data = localStorage.getItem(STORAGE_KEYS.CUSTOM_PALLETS);
        return data ? JSON.parse(data) : [];
    }

    static saveCustomPallet(pallet) {
        const pallets = this.getCustomPallets();
        
        // Check if pallet name already exists
        if (pallets.some(p => p.name === pallet.name)) {
            throw new Error('Pallet với tên này đã tồn tại');
        }
        
        pallets.push(pallet);
        localStorage.setItem(STORAGE_KEYS.CUSTOM_PALLETS, JSON.stringify(pallets));
        return pallet;
    }

    static deleteCustomPallet(palletName) {
        const pallets = this.getCustomPallets();
        const filtered = pallets.filter(p => p.name !== palletName);
        
        if (filtered.length === pallets.length) {
            throw new Error('Pallet không tìm thấy');
        }
        
        localStorage.setItem(STORAGE_KEYS.CUSTOM_PALLETS, JSON.stringify(filtered));
    }

    static getSavedSimulations() {
        const data = localStorage.getItem(STORAGE_KEYS.SAVED_SIMULATIONS);
        return data ? JSON.parse(data) : [];
    }

    static saveSimulation(simulation) {
        const simulations = this.getSavedSimulations();
        
        // Add timestamp and ID
        if (!simulation.timestamp) {
            simulation.timestamp = new Date().toISOString();
        }
        if (!simulation.id) {
            simulation.id = `sim_${Date.now()}`;
        }
        
        simulations.push(simulation);
        localStorage.setItem(STORAGE_KEYS.SAVED_SIMULATIONS, JSON.stringify(simulations));
        return simulation;
    }

    static deleteSimulation(simulationId) {
        const simulations = this.getSavedSimulations();
        const filtered = simulations.filter(s => s.id !== simulationId);
        
        if (filtered.length === simulations.length) {
            throw new Error('Simulation không tìm thấy');
        }
        
        localStorage.setItem(STORAGE_KEYS.SAVED_SIMULATIONS, JSON.stringify(filtered));
    }

    static getRecentBoxes() {
        const data = localStorage.getItem(STORAGE_KEYS.RECENT_BOXES);
        return data ? JSON.parse(data) : [];
    }

    static addRecentBox(box) {
        let boxes = this.getRecentBoxes();
        
        // Remove if already exists
        boxes = boxes.filter(b => b.name !== box.name);
        
        // Add to beginning
        boxes.unshift(box);
        
        // Keep only last 10
        boxes = boxes.slice(0, 10);
        
        localStorage.setItem(STORAGE_KEYS.RECENT_BOXES, JSON.stringify(boxes));
        return boxes;
    }

    static clearAll() {
        Object.values(STORAGE_KEYS).forEach(key => {
            localStorage.removeItem(key);
        });
    }
}
