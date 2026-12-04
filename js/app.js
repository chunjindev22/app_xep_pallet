// Import modules
import { PALLETS, STRATEGIES, SCALE_FACTOR } from './constants.js';
import {
    generateGridPacking,
    generatePinwheelCenter,
    generateBrickPacking,
    generateCrossStackPacking,
    calculateEfficiency
} from './packing-algorithms.js';
import { updateMetrics, updateBoxesPerLayerDisplay } from './utils.js';
import { SceneManager } from './scene-manager.js';
import { StorageManager } from './storage.js';

// Import components
import { Header, ControlPanel, Visualization3D, Metrics, ResultsTable, PalletCalculationTable } from './owl-components.js';

// Main App Component
export class PalletSimulationApp extends window.owl.Component {
    static template = window.owl.xml`
        <div class="container">
            <Header/>
            
            <div class="main-grid">
                <ControlPanel 
                    state="state"
                    onPalletChange="onPalletChange"
                    onStrategyChange="onStrategyChange"
                    onSimulate="onSimulate"
                    onCompareAll="onCompareAll"
                    onCalculatePallets="onCalculatePallets"
                    onBoxDimensionChange="onBoxDimensionChange"
                />
                
                <Visualization3D/>
            </div>

            <PalletCalculationTable 
                palletResults="this.palletResults"
                onBoxesPerLayerChange="onBoxesPerLayerChange"
            />

            <ResultsTable results="this.strategyResults"/>

            <Metrics metrics="this.metrics"/>
        </div>
    `;

    static components = {
        Header,
        ControlPanel,
        Visualization3D,
        Metrics,
        ResultsTable,
        PalletCalculationTable
    };

    setup() {
        // Initialize state
        this.state = window.owl.useState({
            selectedPallet: PALLETS.eur1,
            selectedPalletKey: 'eur1',
            strategy: 'grid',
            sceneManager: null
        });

        // Initialize with default data to prevent undefined errors
        this.strategies = STRATEGIES;
        this.palletResults = window.owl.useState([]);
        this.strategyResults = window.owl.useState([]);
        this.metrics = window.owl.useState({
            totalBoxes: '-',
            boxesPerLayer: '-',
            layers: '-',
            utilization: '-'
        });
    }

    onMounted() {
        // Initialize after DOM is ready and rendered
        setTimeout(() => {
            this.initializeScene();
            this.initializeEventListeners();
            this.updateBoxesPerLayerDisplay();
        }, 100);
    }

    initializeScene() {
        const container = document.getElementById('canvas-container');
        if (container) {
            this.state.sceneManager = new SceneManager(container);
        }
    }

    initializeEventListeners() {
        // Event delegation for boxes per layer inputs
        document.addEventListener('change', (e) => {
            if (e.target && e.target.classList.contains('boxes-per-layer-input')) {
                this.onBoxesPerLayerChange(e.target);
            }
        });

        document.addEventListener('keyup', (e) => {
            if (e.target && e.target.classList.contains('boxes-per-layer-input')) {
                this.onBoxesPerLayerChange(e.target);
            }
        });
    }

    onPalletChange() {
        this.state.selectedPallet = PALLETS[this.state.selectedPalletKey];
        this.onSimulate();
    }

    onStrategyChange(strategy) {
        this.state.strategy = strategy;
        this.onSimulate();
    }

    onBoxDimensionChange() {
        this.updateBoxesPerLayerDisplay();
        this.onSimulate();
    }

    updateBoxesPerLayerDisplay() {
        const boxLength = parseFloat(document.getElementById('boxLength')?.value) || 0;
        const boxWidth = parseFloat(document.getElementById('boxWidth')?.value) || 0;
        
        const displayElement = document.getElementById('boxesPerLayerDisplay');
        if (!displayElement) return;
        
        if (boxLength <= 0 || boxWidth <= 0) {
            displayElement.textContent = '-';
            return;
        }
        
        const pW = this.state.selectedPallet.length;
        const pD = this.state.selectedPallet.width;
        
        const cols = Math.floor(pW / boxLength);
        const rows = Math.floor(pD / boxWidth);
        const boxesPerLayer = cols * rows;
        
        displayElement.textContent = boxesPerLayer;
    }

    onSimulate() {
        if (!this.state.sceneManager) return;

        const controlPanel = this.__owl__.children.find(child => child.component && child.component.constructor.name === 'ControlPanel');
        if (!controlPanel || !controlPanel.component) {
            console.error('ControlPanel component not found');
            return;
        }

        const boxLength = parseFloat(controlPanel.component.inputState.boxLength) || 300;
        const boxWidth = parseFloat(controlPanel.component.inputState.boxWidth) || 200;
        const boxHeight = parseFloat(controlPanel.component.inputState.boxHeight) || 150;
        
        if (boxLength <= 0 || boxWidth <= 0 || boxHeight <= 0) {
            return;
        }
        
        const boxesPerLayer = parseInt(document.getElementById('boxesPerLayerDisplay')?.textContent) || 4;
        
        const pW = this.state.selectedPallet.length;
        const pD = this.state.selectedPallet.width;
        
        let boxes = [];
        if (this.state.strategy === 'grid') {
            boxes = generateGridPacking(pW, pD, boxLength, boxWidth, boxHeight, boxesPerLayer);
        } else if (this.state.strategy === 'pinwheel-center') {
            boxes = generatePinwheelCenter(pW, pD, boxLength, boxWidth, boxHeight, boxesPerLayer);
        } else if (this.state.strategy === 'brick') {
            boxes = generateBrickPacking(pW, pD, boxLength, boxWidth, boxHeight, boxesPerLayer);
        } else if (this.state.strategy === 'cross') {
            boxes = generateCrossStackPacking(pW, pD, boxLength, boxWidth, boxHeight, boxesPerLayer);
        }
        
        this.state.sceneManager.clearScene();
        this.state.sceneManager.createPallet(this.state.selectedPallet);
        
        boxes.forEach(box => {
            this.state.sceneManager.createBox(
                { x: box.x, y: box.y, z: box.z },
                { w: box.w, h: box.h, d: box.d },
                box.color,
                this.state.selectedPallet
            );
        });
        
        this.updateMetrics(boxes, pW, pD, boxHeight);
    }

    updateMetrics(boxes, pW, pD, boxHeight) {
        const efficiency = calculateEfficiency(boxes, pW, pD);
        const layers = boxes.length > 0 ? Math.max(...boxes.map(b => Math.floor(b.y / boxHeight))) + 1 : 0;
        
        let boxesPerLayer = 0;
        if (boxes.length > 0) {
            const layer0Boxes = boxes.filter(b => Math.floor(b.y / boxHeight) === 0);
            boxesPerLayer = layer0Boxes.length;
        }
        
        this.metrics.totalBoxes = boxes.length;
        this.metrics.boxesPerLayer = boxesPerLayer || '-';
        this.metrics.layers = layers;
        this.metrics.utilization = Math.round(efficiency.area) + '%';
    }

    onCompareAll() {
        const boxLength = parseFloat(document.getElementById('boxLength')?.value) || 0;
        const boxWidth = parseFloat(document.getElementById('boxWidth')?.value) || 0;
        const boxHeight = parseFloat(document.getElementById('boxHeight')?.value) || 0;
        
        if (boxLength <= 0 || boxWidth <= 0 || boxHeight <= 0) {
            return;
        }
        
        const boxesPerLayer = parseInt(document.getElementById('boxesPerLayerDisplay')?.textContent) || 4;
        const pW = this.state.selectedPallet.length;
        const pD = this.state.selectedPallet.width;
        
        const results = [];
        
        this.strategies.forEach(strategy => {
            let boxes = [];
            switch(strategy.key) {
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
        
        results.sort((a, b) => b.efficiencyValue - a.efficiencyValue);
        
        results.forEach((result, index) => {
            result.isBest = index === 0;
            result.efficiencyClass = result.efficiency >= 80 ? 'efficiency-high' : 
                                   result.efficiency >= 60 ? 'efficiency-medium' : 'efficiency-low';
            result.optimalText = index === 0 ? '✅ TỐT NHẤT' : 
                               index === 1 ? '👍 TỐT' : 
                               index === 2 ? '⚠️ KHẢ DỤNG' : '❌ KÉM';
        });
        
        this.strategyResults = results;
    }

    onCalculatePallets() {
        const boxLength = parseFloat(document.querySelector('input[placeholder="Dài"]')?.value) || 0;
        const boxWidth = parseFloat(document.querySelector('input[placeholder="Rộng"]')?.value) || 0;
        const boxHeight = parseFloat(document.querySelector('input[placeholder="Cao"]')?.value) || 0;
        const boxWeight = parseFloat(document.querySelector('input[placeholder="Trọng lượng (kg)"]')?.value) || 0;
        const totalBoxes = parseInt(document.getElementById('totalBoxes')?.value) || 100;
        const maxHeight = parseFloat(document.querySelector('input[placeholder="Chiều cao tối đa (mm)"]')?.value) || 1800;
        const maxWeight = parseFloat(document.querySelector('input[placeholder="Cân nặng tối đa (kg)"]')?.value) || 1000;
        
        if (boxLength <= 0 || boxWidth <= 0 || boxHeight <= 0) {
            alert('Vui lòng nhập kích thước thùng hợp lệ!');
            return;
        }
        
        const pallets = [
            { key: 'eur1', name: 'EUR Pallet (EPAL 1)', length: 1200, width: 800, maxHeight: maxHeight, maxWeight: maxWeight },
            { key: 'eur2', name: 'EUR Pallet 2 (EPAL 2)', length: 1200, width: 1000, maxHeight: maxHeight, maxWeight: maxWeight },
            { key: 'eur3', name: 'EUR Pallet 3 (EPAL 3)', length: 1200, width: 1200, maxHeight: maxHeight, maxWeight: maxWeight },
            { key: 'us', name: 'US Pallet 48x40', length: 1219, width: 1016, maxHeight: maxHeight, maxWeight: maxWeight },
            { key: 'asian', name: 'Asian Pallet', length: 1100, width: 1100, maxHeight: maxHeight, maxWeight: maxWeight }
        ];
        
        const results = [];
        
        pallets.forEach(pallet => {
            const cols = Math.floor(pallet.length / boxLength);
            const rows = Math.floor(pallet.width / boxWidth);
            const actualBoxesPerLayer = cols * rows;
            
            const maxLayersByHeight = Math.floor(pallet.maxHeight / boxHeight);
            const maxBoxesByWeight = Math.floor(pallet.maxWeight / boxWeight);
            
            let maxBoxesPerPallet = actualBoxesPerLayer * maxLayersByHeight;
            maxBoxesPerPallet = Math.min(maxBoxesPerPallet, maxBoxesByWeight);
            
            const palletsNeeded = Math.ceil(totalBoxes / maxBoxesPerPallet);
            const lastPalletBoxes = totalBoxes % maxBoxesPerPallet;
            const lastPalletCount = lastPalletBoxes === 0 ? maxBoxesPerPallet : lastPalletBoxes;
            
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
            
            const efficiency = calculateEfficiency(boxes, pallet.length, pallet.width);
            const efficiencyPercent = Math.round(efficiency.area);
            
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
        
        results.sort((a, b) => {
            if (a.palletsNeeded !== b.palletsNeeded) {
                return a.palletsNeeded - b.palletsNeeded;
            }
            return b.efficiencyValue - a.efficiencyValue;
        });
        
        results.forEach((result, index) => {
            result.isBest = index === 0;
            result.efficiencyClass = result.efficiency >= 80 ? 'efficiency-high' : 
                                   result.efficiency >= 60 ? 'efficiency-medium' : 'efficiency-low';
            result.costText = index === 0 ? '✅ TIẾT KIỆM NHẤT' : 
                             index === 1 ? '💰 TIẾT KIỆM' : 
                             index === 2 ? '⚠️ KHẢ DỤNG' : '❌ TỐN KÉM';
        });
        
        this.palletResults = results;
    }

    onBoxesPerLayerChange(input) {
        console.log('Boxes per layer changed:', input.value);
    }
}

// Mount the app
console.log('🚀 Starting app initialization...');

// Check if OWL is loaded
if (!window.owl) {
    console.error('❌ OWL framework not loaded!');
    document.getElementById('app').innerHTML = '<div style="color: red; padding: 50px; text-align: center;"><h2>❌ Lỗi: OWL framework không tải được</h2><p>Vui lòng kiểm tra kết nối internet và refresh lại trang.</p></div>';
} else {
    console.log('✅ OWL framework loaded');
    
    try {
        const { mount } = window.owl;
        console.log('📦 Mounting PalletSimulationApp...');
        mount(PalletSimulationApp, document.getElementById('app'));
        console.log('✅ App mounted successfully!');
    } catch (error) {
        console.error('❌ Error mounting app:', error);
        document.getElementById('app').innerHTML = `
            <div style="color: red; padding: 50px; text-align: center;">
                <h2>❌ Lỗi khởi động ứng dụng</h2>
                <p>${error.message}</p>
                <pre style="text-align: left; background: #f5f5f5; padding: 10px;">${error.stack}</pre>
            </div>
        `;
    }
}
