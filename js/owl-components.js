// Import OWL - will be loaded as global from CDN
// Note: OWL CDN is an IIFE, not ES6 module, so we'll access it as a global

// Header Component
export class Header extends window.owl.Component {
    static template = window.owl.xml`
        <header class="header">
            <div class="header-content">
                <h1>📦 Mô phỏng Xếp Pallet 3D</h1>
                <p>Hệ thống tối ưu hóa sắp xếp thùng hàng trên pallet</p>
            </div>
        </header>
    `;
}

// Control Panel Component
export class ControlPanel extends window.owl.Component {
    static template = window.owl.xml`
        <div class="card">
            <div class="card-header">
                ⚙️ Bảng Điều Khiển
            </div>
            <div class="card-body">
                <!-- Pallet Selection -->
                <div class="form-group">
                    <label class="form-label">Chọn loại Pallet</label>
                    <select id="palletSelect" class="form-select" t-model="state.selectedPalletKey" t-on-change="onPalletChange">
                        <option value="eur1">EUR Pallet (EPAL 1) - 1200x800mm</option>
                        <option value="eur2">EUR Pallet 2 (EPAL 2) - 1200x1000mm</option>
                        <option value="eur3">EUR Pallet 3 (EPAL 3) - 1200x1200mm</option>
                        <option value="us">US Pallet 48x40 - 1219x1016mm</option>
                        <option value="asian">Asian Pallet - 1100x1100mm</option>
                    </select>
                </div>

                <!-- Box Dimensions -->
                <div class="form-group">
                    <label class="form-label">Kích thước Thùng (mm)</label>
                    <div class="input-grid">
                        <input type="number" class="form-control" placeholder="Dài" t-model="inputState.boxLength" t-on-input="onBoxDimensionChange"/>
                        <input type="number" class="form-control" placeholder="Rộng" t-model="inputState.boxWidth" t-on-input="onBoxDimensionChange"/>
                        <input type="number" class="form-control" placeholder="Cao" t-model="inputState.boxHeight" t-on-input="onBoxDimensionChange"/>
                        <input type="number" class="form-control" placeholder="Trọng lượng (kg)" t-model="inputState.boxWeight"/>
                    </div>
                    <div class="input-labels">
                        <span>Dài (mm)</span>
                        <span>Rộng (mm)</span>
                        <span>Cao (mm)</span>
                        <span>Trọng lượng (kg)</span>
                    </div>
                </div>

                <!-- Strategy Selection -->
                <div class="form-group">
                    <label class="form-label">Chiến lược Sắp xếp</label>
                    <div class="strategy-buttons">
                        <button 
                            class="btn-strategy"
                            t-att-class="state.strategy === 'grid' ? 'btn-strategy active' : 'btn-strategy'"
                            t-on-click="onStrategyGrid"
                        >
                            Lưới
                        </button>
                        <button 
                            class="btn-strategy"
                            t-att-class="state.strategy === 'pinwheel-center' ? 'btn-strategy active' : 'btn-strategy'"
                            t-on-click="onStrategyPinwheel"
                        >
                            Xoay (Giữa)
                        </button>
                        <button 
                            class="btn-strategy"
                            t-att-class="state.strategy === 'brick' ? 'btn-strategy active' : 'btn-strategy'"
                            t-on-click="onStrategyBrick"
                        >
                            Gạch
                        </button>
                        <button 
                            class="btn-strategy"
                            t-att-class="state.strategy === 'cross' ? 'btn-strategy active' : 'btn-strategy'"
                            t-on-click="onStrategyCross"
                        >
                            Đan xen
                        </button>
                        <button class="btn-compare" t-on-click="onCompareAll">📊 So Sánh Tất Cả</button>
                    </div>
                </div>

                <!-- Boxes Per Layer Display -->
                <div class="form-group">
                    <label class="form-label">Số thùng tối đa có thể xếp trên 1 lớp</label>
                    <div class="display-value" id="boxesPerLayerDisplay">
                        <t t-esc="inputState.boxesPerLayerDisplay"/>
                    </div>
                </div>

                <!-- Total Boxes -->
                <div class="form-group">
                    <label class="form-label">Tổng Số Thùng Cần Xếp</label>
                    <input type="number" id="totalBoxes" class="form-control" t-model="inputState.totalBoxes" min="1"/>
                </div>

                <!-- Pallet Limits -->
                <div class="form-group">
                    <label class="form-label">Giới Hạn Pallet</label>
                    <div class="input-grid">
                        <input type="number" class="form-control" placeholder="Chiều cao tối đa (mm)" t-model="inputState.maxHeight" min="100"/>
                        <input type="number" class="form-control" placeholder="Cân nặng tối đa (kg)" t-model="inputState.maxWeight" min="10"/>
                    </div>
                    <div class="input-labels">
                        <span>Chiều cao tối đa (mm)</span>
                        <span>Cân nặng tối đa (kg)</span>
                    </div>
                </div>

                <!-- Action Buttons -->
                <div class="form-group">
                    <button class="btn-simulate" t-on-click="onSimulate">🚀 Mô phỏng</button>
                    <button class="btn-calculate" t-on-click="onCalculatePallets">📦 Tính Pallet Cần</button>
                </div>
            </div>
        </div>
    `;

    static props = ['state', 'onPalletChange', 'onStrategyChange', 'onSimulate', 'onCompareAll', 'onCalculatePallets', 'onBoxDimensionChange'];

    setup() {
        this.state = window.owl.useState(this.props.state);
        
        // Use plain reactive state instead of nested objects
        this.inputState = window.owl.useState({
            boxLength: 300,
            boxWidth: 200,
            boxHeight: 150,
            boxWeight: 2,
            totalBoxes: 100,
            maxHeight: 1800,
            maxWeight: 1000,
            boxesPerLayerDisplay: '-'
        });
    }

    onPalletChange() {
        this.props.onPalletChange();
    }

    onSimulate() {
        this.props.onSimulate();
    }

    onCalculatePallets() {
        this.props.onCalculatePallets();
    }

    onStrategyGrid() {
        this.props.onStrategyChange('grid');
    }

    onStrategyPinwheel() {
        this.props.onStrategyChange('pinwheel-center');
    }

    onStrategyBrick() {
        this.props.onStrategyChange('brick');
    }

    onStrategyCross() {
        this.props.onStrategyChange('cross');
    }

    onCompareAll() {
        this.props.onCompareAll();
    }

    onBoxDimensionChange() {
        this.props.onBoxDimensionChange();
        this.updateBoxesPerLayerDisplay();
    }

    updateBoxesPerLayerDisplay() {
        const boxLength = parseFloat(this.inputState.boxLength) || 0;
        const boxWidth = parseFloat(this.inputState.boxWidth) || 0;
        
        if (boxLength <= 0 || boxWidth <= 0) {
            this.inputState.boxesPerLayerDisplay = '-';
            return;
        }
        
        const pW = this.state.selectedPallet.length;
        const pD = this.state.selectedPallet.width;
        
        const cols = Math.floor(pW / boxLength);
        const rows = Math.floor(pD / boxWidth);
        const boxesPerLayer = cols * rows;
        
        this.inputState.boxesPerLayerDisplay = boxesPerLayer;
    }
}

// 3D Visualization Component
export class Visualization3D extends window.owl.Component {
    static template = window.owl.xml`
        <div class="card">
            <div class="card-header">
                📦 Hiển thị 3D
            </div>
            <div class="card-body">
                <div id="canvas-container" style="width: 100%; height: 400px; border: 1px solid #ddd; border-radius: 4px;"></div>
            </div>
        </div>
    `;
}

// Metrics Component
export class Metrics extends window.owl.Component {
    static template = window.owl.xml`
        <div class="card">
            <div class="card-header">
                📊 Thông số Hiệu suất
            </div>
            <div class="card-body">
                <div class="metrics-grid">
                    <div class="metric-card">
                        <div class="metric-value" id="metricTotalBoxes">
                            <t t-esc="metrics.totalBoxes"/>
                        </div>
                        <div class="metric-label">Tổng số thùng</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value" id="metricBoxesPerLayer">
                            <t t-esc="metrics.boxesPerLayer"/>
                        </div>
                        <div class="metric-label">Thùng/lớp</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value" id="metricLayers">
                            <t t-esc="metrics.layers"/>
                        </div>
                        <div class="metric-label">Số lớp</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value" id="metricUtilization">
                            <t t-esc="metrics.utilization"/>
                        </div>
                        <div class="metric-label">Hiệu suất</div>
                    </div>
                </div>
            </div>
        </div>
    `;

    static props = ['results', 'metrics'];

    setup() {
        this.results = window.owl.useState(this.props.results || []);
        this.metrics = window.owl.useState(this.props.metrics || {});
    }
}

// Results Table Component
export class ResultsTable extends window.owl.Component {
    static template = window.owl.xml`
        <div class="results-section">
            <h3>Bảng So Sánh Hiệu Suất</h3>
            <div class="results-table">
                <table>
                    <thead>
                        <tr>
                            <th>Chiến lược</th>
                            <th>Số thùng</th>
                            <th>Số lớp</th>
                            <th>Hiệu suất</th>
                            <th>Thùng/lớp</th>
                            <th>Tối ưu</th>
                        </tr>
                    </thead>
                    <tbody id="resultsTableBody">
                        <tr t-if="!results || results.length === 0">
                            <td colspan="6" style="text-align: center; color: #666;">Chưa có kết quả</td>
                        </tr>
                        <tr t-foreach="results" t-as="result" t-key="result.strategy" t-att-class="result.isBest ? 'best-strategy' : ''" t-if="results &amp;&amp; results.length &gt; 0">
                            <td><strong t-esc="result.strategy"/></td>
                            <td t-esc="result.boxes"/>
                            <td t-esc="result.layers"/>
                            <td t-att-class="result.efficiencyClass" t-esc="result.efficiency + '%'"/>
                            <td t-esc="result.boxesPerLayer"/>
                            <td t-esc="result.optimalText"/>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    static props = ['results', 'metrics'];

    setup() {
        this.results = window.owl.useState(this.props.results || []);
        this.metrics = window.owl.useState(this.props.metrics || {});
    }
}

// Pallet Calculation Table Component
export class PalletCalculationTable extends window.owl.Component {
    static template = window.owl.xml`
        <div class="results-section">
            <h3>📦 Bảng Tính Toán Pallet (Tối Thiểu Hóa Chi Phí)</h3>
            <div class="limits-info">
                <p><strong>Ưu tiên giảm chi phí:</strong></p>
                <ul>
                    <li>💰 Số pallet ít nhất = Chi phí thấp nhất</li>
                    <li>📏 Chiều cao tối đa: Tùy chỉnh (mặc định 1800mm)</li>
                    <li>⚖️ Cân nặng tối đa: Tùy chỉnh (mặc định 1000kg)</li>
                    <li>📐 Giới hạn bởi: Diện tích | Chiều cao | Cân nặng</li>
                </ul>
            </div>
            <div class="results-table">
                <table>
                    <thead>
                        <tr>
                            <th>Loại Pallet</th>
                            <th>Kích thước</th>
                            <th>Thùng/lớp</th>
                            <th>Thùng/Pallet</th>
                            <th><strong>Số Pallet Cần</strong></th>
                            <th>Thùng pallet cuối</th>
                            <th>Hiệu suất</th>
                            <th>Chi phí</th>
                        </tr>
                    </thead>
                    <tbody id="palletCalculationBody">
                        <tr t-if="!palletResults || palletResults.length === 0">
                            <td colspan="8" style="text-align: center; color: #666;">Chưa có kết quả</td>
                        </tr>
                        <tr t-foreach="palletResults" t-as="result" t-key="result.palletKey" t-att-class="result.isBest ? 'best-strategy' : ''" t-if="palletResults &amp;&amp; palletResults.length &gt; 0">
                            <td><strong t-esc="result.palletName"/></td>
                            <td t-esc="result.dimensions"/>
                            <td>
                                <input type="number" class="boxes-per-layer-input" 
                                    t-att-data-pallet="result.palletKey"
                                    t-att-value="result.boxesPerLayer"
                                    min="1" 
                                    t-att-max="result.boxesPerLayer"
                                    t-on-input="(e) => this.onBoxesPerLayerChange(e)"/>
                            </td>
                            <td class="boxes-per-pallet" t-esc="result.boxesPerPallet"/>
                            <td class="efficiency-high"><strong t-esc="result.palletsNeeded"/></td>
                            <td class="efficiency-high" t-esc="result.lastPalletBoxes"/>
                            <td t-att-class="result.efficiencyClass" t-esc="result.efficiency + '%'"/>
                            <td t-esc="result.costText"/>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    static props = ['palletResults', 'onBoxesPerLayerChange'];

    setup() {
        this.palletResults = window.owl.useState(this.props.palletResults || []);
    }
}
