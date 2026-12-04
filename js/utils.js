export function updatePalletCalculation(input, state) {
    const newBoxesPerLayer = parseInt(input.value) || 1;
    const palletKey = input.dataset.pallet;
    const row = input.closest('tr');
    
    // Get current data
    const totalBoxes = parseInt(document.getElementById('totalBoxes').value) || 100;
    const maxHeight = parseFloat(document.getElementById('maxHeight').value) || 1800;
    const maxWeight = parseFloat(document.getElementById('maxWeight').value) || 1000;
    const boxHeight = parseFloat(document.getElementById('boxHeight').value) || 150;
    const boxWeight = parseFloat(document.getElementById('boxWeight').value) || 2;
    
    // Find pallet data
    const pallets = [
        { key: 'eur1', name: 'EUR Pallet (EPAL 1)', length: 1200, width: 800 },
        { key: 'eur2', name: 'EUR Pallet 2 (EPAL 2)', length: 1200, width: 1000 },
        { key: 'eur3', name: 'EUR Pallet 3 (EPAL 3)', length: 1200, width: 1200 },
        { key: 'us', name: 'US Pallet 48x40', length: 1219, width: 1016 },
        { key: 'asian', name: 'Asian Pallet', length: 1100, width: 1100 }
    ];
    
    const pallet = pallets.find(p => p.key === palletKey);
    if (!pallet) return;
    
    // Calculate new values
    const maxLayersByHeight = Math.floor(maxHeight / boxHeight);
    const maxBoxesByWeight = Math.floor(maxWeight / boxWeight);
    let maxBoxesPerPallet = newBoxesPerLayer * maxLayersByHeight;
    maxBoxesPerPallet = Math.min(maxBoxesPerPallet, maxBoxesByWeight);
    
    const palletsNeeded = Math.ceil(totalBoxes / maxBoxesPerPallet);
    const lastPalletBoxes = totalBoxes % maxBoxesPerPallet;
    const lastPalletCount = lastPalletBoxes === 0 ? maxBoxesPerPallet : lastPalletBoxes;
    
    // Update row cells
    row.querySelector('.boxes-per-pallet').textContent = maxBoxesPerPallet;
    row.cells[4].innerHTML = `<strong>${palletsNeeded}</strong>`;
    row.cells[5].textContent = lastPalletCount;
    
    // Update efficiency (simplified calculation)
    const boxLength = parseFloat(document.getElementById('boxLength').value) || 300;
    const boxWidth = parseFloat(document.getElementById('boxWidth').value) || 200;
    const efficiency = Math.round((newBoxesPerLayer * boxLength * boxWidth) / (pallet.length * pallet.width) * 100);
    const efficiencyClass = efficiency >= 80 ? 'efficiency-high' : 
                           efficiency >= 60 ? 'efficiency-medium' : 'efficiency-low';
    
    row.cells[6].className = efficiencyClass;
    row.cells[6].textContent = efficiency + '%';
    
    // Re-sort table by pallets needed
    const tbody = document.getElementById('palletCalculationBody');
    const allRows = Array.from(tbody.rows);
    allRows.sort((a, b) => {
        const aPallets = parseInt(a.cells[4].textContent);
        const bPallets = parseInt(b.cells[4].textContent);
        return aPallets - bPallets;
    });
    
    // Re-append rows in new order and update cost evaluation
    allRows.forEach((row, index) => {
        row.className = index === 0 ? 'best-strategy' : '';
        const optimalText = index === 0 ? '✅ TIẾT KIỆM NHẤT' : 
                           index === 1 ? '💰 TIẾT KIỆM' : 
                           index === 2 ? '⚠️ KHẢ DỤNG' : '❌ TỐN KÉM';
        
        // Update limiting factor based on new values
        let limitingFactor = '📐 Diện tích'; // Simplified for manual adjustment
        row.cells[7].innerHTML = `${optimalText}<br><small>${limitingFactor}</small>`;
        tbody.appendChild(row);
    });
}

export function updateMetrics(boxes, pW, pD, boxHeight) {
    const efficiency = calculateEfficiency(boxes, pW, pD);
    const layers = boxes.length > 0 ? Math.max(...boxes.map(b => Math.floor(b.y / boxHeight))) + 1 : 0;
    
    // Tính số thùng mỗi lớp dựa trên chiến lược
    let boxesPerLayer = 0;
    if (boxes.length > 0) {
        // Lấy số thùng ở lớp đầu tiên làm chuẩn
        const layer0Boxes = boxes.filter(b => Math.floor(b.y / boxHeight) === 0);
        boxesPerLayer = layer0Boxes.length;
    }
    
    // Chỉ cập nhật 4 metrics còn tồn tại
    document.getElementById('metricTotalBoxes').textContent = boxes.length;
    document.getElementById('metricBoxesPerLayer').textContent = boxesPerLayer || '-';
    document.getElementById('metricLayers').textContent = layers;
    document.getElementById('metricUtilization').textContent = Math.round(efficiency.area) + '%';
}

export function updateBoxesPerLayerDisplay(state) {
    const boxLength = parseFloat(document.getElementById('boxLength').value) || 0;
    const boxWidth = parseFloat(document.getElementById('boxWidth').value) || 0;
    
    if (boxLength <= 0 || boxWidth <= 0) {
        document.getElementById('boxesPerLayerDisplay').textContent = '-';
        return;
    }
    
    const pW = state.selectedPallet.length;
    const pD = state.selectedPallet.width;
    
    const cols = Math.floor(pW / boxLength);
    const rows = Math.floor(pD / boxWidth);
    const boxesPerLayer = cols * rows;
    
    document.getElementById('boxesPerLayerDisplay').textContent = boxesPerLayer;
}

// Re-export calculateEfficiency for use in utils
import { calculateEfficiency as _calculateEfficiency } from './packing-algorithms.js';
export const calculateEfficiency = _calculateEfficiency;
