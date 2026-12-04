// Import dependencies
import { PALLETS, STRATEGIES, SCALE_FACTOR } from './constants.js';
import {
    generateGridPacking,
    generatePinwheelCenter,
    generateBrickPacking,
    generateCrossStackPacking
} from './packing-algorithms.js';
import { calculateEfficiency } from './utils.js';
import { SceneManager } from './scene-manager.js';

// Global state
let sceneManager = null;
let currentPallet = PALLETS.eur1;
let currentStrategy = 'grid';

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initializing Pallet Simulation App...');
    
    // Initialize 3D scene
    initializeScene();
    
    // Update initial display
    updateBoxesPerLayerDisplay();
    
    // Make functions globally available
    window.onPalletChange = onPalletChange;
    window.onStrategyChange = onStrategyChange;
    window.onBoxDimensionChange = onBoxDimensionChange;
    window.onSimulate = onSimulate;
    window.onCompareAll = onCompareAll;
    window.onCalculatePallets = onCalculatePallets;
    window.updateBoxesPerLayerDisplay = updateBoxesPerLayerDisplay;
    
    console.log('✅ App initialized successfully!');
    console.log('✅ Functions available:', {
        onSimulate: typeof window.onSimulate,
        onCompareAll: typeof window.onCompareAll,
        onCalculatePallets: typeof window.onCalculatePallets
    });
});

// Initialize 3D scene
function initializeScene() {
    const container = document.getElementById('canvas-container');
    if (container) {
        sceneManager = new SceneManager(container);
        console.log('✅ 3D Scene initialized');
    }
}

// Event handlers
window.onPalletChange = function() {
    const select = document.getElementById('palletSelect');
    currentPallet = PALLETS[select.value];
    console.log('🔄 Pallet changed to:', currentPallet.name);
    onSimulate();
};

window.onStrategyChange = function(strategy) {
    currentStrategy = strategy;
    
    // Update button states
    document.querySelectorAll('.btn-strategy').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    console.log('🔄 Strategy changed to:', strategy);
    onSimulate();
};

window.onBoxDimensionChange = function() {
    updateBoxesPerLayerDisplay();
    onSimulate();
};

window.onSimulate = function() {
    if (!sceneManager) {
        console.error('❌ Scene manager not initialized');
        return;
    }
    
    // Get input values
    const boxLength = parseFloat(document.getElementById('boxLength').value) || 300;
    const boxWidth = parseFloat(document.getElementById('boxWidth').value) || 200;
    const boxHeight = parseFloat(document.getElementById('boxHeight').value) || 150;
    
    // Validate
    if (boxLength <= 0 || boxWidth <= 0 || boxHeight <= 0) {
        alert('Vui lòng nhập kích thước thùng hợp lệ!');
        return;
    }
    
    console.log('🎯 Starting simulation with:', { boxLength, boxWidth, boxHeight });
    
    // Get boxes per layer from display
    const boxesPerLayer = parseInt(document.getElementById('boxesPerLayerDisplay').textContent) || 4;
    
    // Generate packing based on strategy
    let boxes = [];
    const pW = currentPallet.length;
    const pD = currentPallet.width;
    
    switch (currentStrategy) {
        case 'grid':
            boxes = generateGridPacking(pW, pD, boxLength, boxWidth, boxHeight, boxesPerLayer);
            break;
        case 'pinwheel-center':
            boxes = generatePinwheelCenter(pW, pD, boxLength, boxWidth, boxHeight, boxesPerLayer);
            break;
        case 'brick':
            boxes = generateBrickPacking(pW, pD, boxLength, boxWidth, boxHeight, boxesPerLayer);
            break;
        case 'cross':
            boxes = generateCrossStackPacking(pW, pD, boxLength, boxWidth, boxHeight, boxesPerLayer);
            break;
    }
    
    // Clear and recreate scene
    sceneManager.clearScene();
    sceneManager.createPallet(currentPallet);
    
    // Add boxes to scene
    boxes.forEach(box => {
        sceneManager.createBox(
            { x: box.x, y: box.y, z: box.z },
            { w: box.w, h: box.h, d: box.d },
            box.color,
            currentPallet
        );
    });
    
    // Update metrics
    updateAppMetrics(boxes, pW, pD, boxHeight);
    
    console.log(`✅ Simulation complete: ${boxes.length} boxes generated`);
};

window.onCompareAll = function() {
    // Get input values
    const boxLength = parseFloat(document.getElementById('boxLength').value) || 0;
    const boxWidth = parseFloat(document.getElementById('boxWidth').value) || 0;
    const boxHeight = parseFloat(document.getElementById('boxHeight').value) || 0;
    
    // Validate
    if (boxLength <= 0 || boxWidth <= 0 || boxHeight <= 0) {
        alert('Vui lòng nhập kích thước thùng hợp lệ!');
        return;
    }
    
    console.log('📊 Comparing all strategies...');
    
    // Get boxes per layer
    const boxesPerLayer = parseInt(document.getElementById('boxesPerLayerDisplay').textContent) || 4;
    const pW = currentPallet.length;
    const pD = currentPallet.width;
    
    // Test all strategies
    const results = [];
    
    STRATEGIES.forEach(strategy => {
        let boxes = [];
        switch (strategy.key) {
            case 'grid':
                boxes = generateGridPacking(pW, pD, boxLength, boxWidth, boxHeight, boxesPerLayer);
                break;
            case 'pinwheel-center':
                boxes = generatePinwheelCenter(pW, pD, boxLength, boxWidth, boxHeight, boxesPerLayer);
                break;
            case 'brick':
                boxes = generateBrickPacking(pW, pD, boxLength, boxWidth, boxHeight, boxesPerLayer);
                break;
            case 'cross':
                boxes = generateCrossStackPacking(pW, pD, boxLength, boxWidth, boxHeight, boxesPerLayer);
                break;
        }
        
        const efficiency = calculateEfficiency(boxes, pW, pD);
        const layers = boxes.length > 0 ? Math.max(...boxes.map(b => Math.floor(b.y / boxHeight))) + 1 : 0;
        const boxesPerLayerCount = layers > 0 ? Math.ceil(boxes.length / layers) : 0;
        
        results.push({
            strategy: strategy.name,
            boxes: boxes.length,
            layers: layers,
            efficiency: Math.round(efficiency.area),
            boxesPerLayer: boxesPerLayerCount,
            efficiencyValue: efficiency.area,
            isBest: false,
            efficiencyClass: '',
            optimalText: ''
        });
    });
    
    // Sort by efficiency (best first)
    results.sort((a, b) => b.efficiencyValue - a.efficiencyValue);
    
    // Add styling
    results.forEach((result, index) => {
        result.isBest = index === 0;
        result.efficiencyClass = result.efficiency >= 80 ? 'efficiency-high' : 
                               result.efficiency >= 60 ? 'efficiency-medium' : 'efficiency-low';
        result.optimalText = index === 0 ? '✅ TỐT NHẤT' : 
                           index === 1 ? '👍 TỐT' : 
                           index === 2 ? '⚠️ KHẢ DỤNG' : '❌ KÉM';
    });
    
    // Update results table
    updateResultsTable(results);
    
    console.log('✅ Comparison complete:', results);
};

window.onCalculatePallets = function() {
    // Get input values
    const boxLength = parseFloat(document.getElementById('boxLength').value) || 0;
    const boxWidth = parseFloat(document.getElementById('boxWidth').value) || 0;
    const boxHeight = parseFloat(document.getElementById('boxHeight').value) || 0;
    const boxWeight = parseFloat(document.getElementById('boxWeight').value) || 0;
    const totalBoxes = parseInt(document.getElementById('totalBoxes').value) || 100;
    const maxHeight = parseFloat(document.getElementById('maxHeight').value) || 1800;
    const maxWeight = parseFloat(document.getElementById('maxWeight').value) || 1000;
    
    // Validate
    if (boxLength <= 0 || boxWidth <= 0 || boxHeight <= 0) {
        alert('Vui lòng nhập kích thước thùng hợp lệ!');
        return;
    }
    
    console.log('📦 Calculating pallets needed...');
    
    // Get all pallet types with user-defined limits
    const pallets = [
        { key: 'eur1', name: 'EUR Pallet (EPAL 1)', length: 1200, width: 800, maxHeight: maxHeight, maxWeight: maxWeight },
        { key: 'eur2', name: 'EUR Pallet 2 (EPAL 2)', length: 1200, width: 1000, maxHeight: maxHeight, maxWeight: maxWeight },
        { key: 'eur3', name: 'EUR Pallet 3 (EPAL 3)', length: 1200, width: 1200, maxHeight: maxHeight, maxWeight: maxWeight },
        { key: 'us', name: 'US Pallet 48x40', length: 1219, width: 1016, maxHeight: maxHeight, maxWeight: maxWeight },
        { key: 'asian', name: 'Asian Pallet', length: 1100, width: 1100, maxHeight: maxHeight, maxWeight: maxWeight }
    ];
    
    const results = [];
    
    pallets.forEach(pallet => {
        // Calculate max boxes by pallet area
        const cols = Math.floor(pallet.length / boxLength);
        const rows = Math.floor(pallet.width / boxWidth);
        const actualBoxesPerLayer = cols * rows;
        
        // Calculate max layers by height
        const maxLayersByHeight = Math.floor(pallet.maxHeight / boxHeight);
        
        // Calculate max boxes by weight
        const maxBoxesByWeight = Math.floor(pallet.maxWeight / boxWeight);
        
        // Boxes per pallet based on max height
        let maxBoxesPerPallet = actualBoxesPerLayer * maxLayersByHeight;
        
        // Limit by weight
        maxBoxesPerPallet = Math.min(maxBoxesPerPallet, maxBoxesByWeight);
        
        // Calculate pallets needed
        const palletsNeeded = Math.ceil(totalBoxes / maxBoxesPerPallet);
        
        // Calculate boxes in last pallet
        const lastPalletBoxes = totalBoxes % maxBoxesPerPallet;
        const lastPalletCount = lastPalletBoxes === 0 ? maxBoxesPerPallet : lastPalletBoxes;
        
        // Create boxes array for efficiency calculation (1 layer only)
        const boxes = [];
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                boxes.push({ 
                    x: c * boxLength, 
                    y: 0, 
                    z: r * boxWidth, 
                    w: boxLength, 
                    d: boxWidth, 
                    h: boxHeight 
                });
            }
        }
        
        // Calculate area efficiency
        const efficiency = calculateEfficiency(boxes, pallet.length, pallet.width);
        const efficiencyPercent = Math.round(efficiency.area);
        
        // Determine active limit
        let limitingFactor = '';
        if (maxBoxesPerPallet >= maxBoxesByWeight && maxBoxesByWeight < (actualBoxesPerLayer * maxLayersByHeight)) {
            limitingFactor = '⚖️ Cân nặng';
        } else if (maxBoxesPerPallet === (actualBoxesPerLayer * maxLayersByHeight)) {
            limitingFactor = '📏 Chiều cao';
        } else {
            limitingFactor = '📐 Diện tích';
        }
        
        results.push({
            palletName: pallet.name,
            palletKey: pallet.key,
            dimensions: `${pallet.length}×${pallet.width}mm`,
            boxesPerLayer: actualBoxesPerLayer,
            boxesPerPallet: maxBoxesPerPallet,
            palletsNeeded: palletsNeeded,
            lastPalletBoxes: lastPalletCount,
            efficiency: efficiencyPercent,
            limitingFactor: limitingFactor,
            maxLayers: maxLayersByHeight,
            maxWeight: pallet.maxWeight,
            efficiencyValue: efficiency.area,
            isBest: false,
            efficiencyClass: '',
            costText: ''
        });
    });
    
    // Sort by pallets needed (best first - fewer pallets = lower cost)
    results.sort((a, b) => {
        if (a.palletsNeeded !== b.palletsNeeded) {
            return a.palletsNeeded - b.palletsNeeded;
        }
        return b.efficiencyValue - a.efficiencyValue;
    });
    
    // Add styling
    results.forEach((result, index) => {
        result.isBest = index === 0;
        result.efficiencyClass = result.efficiency >= 80 ? 'efficiency-high' : 
                               result.efficiency >= 60 ? 'efficiency-medium' : 'efficiency-low';
        result.costText = index === 0 ? '✅ TIẾT KIỆM NHẤT' : 
                         index === 1 ? '💰 TIẾT KIỆM' : 
                         index === 2 ? '⚠️ KHẢ DỤNG' : '❌ TỐN KÉM';
    });
    
    // Update pallet calculation table
    updatePalletCalculationTable(results);
    
    console.log('✅ Pallet calculation complete:', results);
};

// Update boxes per layer display
function updateBoxesPerLayerDisplay() {
    const boxLength = parseFloat(document.getElementById('boxLength').value) || 0;
    const boxWidth = parseFloat(document.getElementById('boxWidth').value) || 0;
    
    const displayElement = document.getElementById('boxesPerLayerDisplay');
    if (!displayElement) return;
    
    if (boxLength <= 0 || boxWidth <= 0) {
        displayElement.textContent = '-';
        return;
    }
    
    const pW = currentPallet.length;
    const pD = currentPallet.width;
    
    const cols = Math.floor(pW / boxLength);
    const rows = Math.floor(pD / boxWidth);
    const boxesPerLayer = cols * rows;
    
    displayElement.textContent = boxesPerLayer;
}

// Update metrics display
function updateAppMetrics(boxes, pW, pD, boxHeight) {
    const efficiency = calculateEfficiency(boxes, pW, pD);
    const layers = boxes.length > 0 ? Math.max(...boxes.map(b => Math.floor(b.y / boxHeight))) + 1 : 0;
    
    let boxesPerLayer = 0;
    if (boxes.length > 0) {
        const layer0Boxes = boxes.filter(b => Math.floor(b.y / boxHeight) === 0);
        boxesPerLayer = layer0Boxes.length;
    }
    
    // Update DOM
    document.getElementById('metricTotalBoxes').textContent = boxes.length;
    document.getElementById('metricBoxesPerLayer').textContent = boxesPerLayer || '-';
    document.getElementById('metricLayers').textContent = layers;
    document.getElementById('metricUtilization').textContent = Math.round(efficiency.area) + '%';
}

// Update results table
function updateResultsTable(results) {
    const tbody = document.getElementById('resultsTableBody');
    tbody.innerHTML = '';
    
    if (results.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #666;">Chưa có kết quả</td></tr>';
        return;
    }
    
    results.forEach(result => {
        const row = document.createElement('tr');
        if (result.isBest) {
            row.className = 'best-strategy';
        }
        
        row.innerHTML = `
            <td><strong>${result.strategy}</strong></td>
            <td>${result.boxes}</td>
            <td>${result.layers}</td>
            <td class="${result.efficiencyClass}">${result.efficiency}%</td>
            <td>${result.boxesPerLayer}</td>
            <td>${result.optimalText}</td>
        `;
        
        tbody.appendChild(row);
    });
}

// Update pallet calculation table
function updatePalletCalculationTable(results) {
    const tbody = document.getElementById('palletCalculationBody');
    tbody.innerHTML = '';
    
    if (results.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: #666;">Chưa có kết quả</td></tr>';
        return;
    }
    
    results.forEach(result => {
        const row = document.createElement('tr');
        if (result.isBest) {
            row.className = 'best-strategy';
        }
        
        row.innerHTML = `
            <td><strong>${result.palletName}</strong></td>
            <td>${result.dimensions}</td>
            <td>${result.boxesPerLayer}</td>
            <td>${result.boxesPerPallet}</td>
            <td class="efficiency-high"><strong>${result.palletsNeeded}</strong></td>
            <td class="efficiency-high">${result.lastPalletBoxes}</td>
            <td class="${result.efficiencyClass}">${result.efficiency}%</td>
            <td>${result.costText}</td>
        `;
        
        tbody.appendChild(row);
    });
}

// Initialize boxes per layer display on load
document.addEventListener('DOMContentLoaded', function() {
    updateBoxesPerLayerDisplay();
});
