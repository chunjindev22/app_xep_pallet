import { PALLETS, STRATEGIES, DEFAULT_PALLET_HEIGHT } from './constants.js';
import {
    generateBoxesByStrategy,
    getStrategyLayerInfo
} from './packing-algorithms.js';
import {
    calculatePalletPlan,
    calculateAllPalletsPlan,
    recalculatePalletRowManual,
    compareStrategiesForPallet
} from './pallet-calculator.js';
import { SceneManager } from './scene-manager.js';

const { Component, useState, onMounted, onWillUnmount, xml } = window.owl;

const FALLBACK_RECENT_BOXES = [
    { name: 'Thùng carton nhỏ (300×200×150)', length: 300, width: 200, height: 150, weight: 2 },
    { name: 'Thùng carton vừa (400×300×200)', length: 400, width: 300, height: 200, weight: 5 },
    { name: 'Thùng carton lớn (500×400×300)', length: 500, width: 400, height: 300, weight: 10 },
    { name: 'Hộp điện tử (350×250×180)', length: 350, width: 250, height: 180, weight: 3 },
    { name: 'Thùng thực phẩm (450×350×250)', length: 450, width: 350, height: 250, weight: 8 }
];

// Visualization3D Component
class Visualization3D extends Component {
    static template = xml`
        <div class="card">
            <div class="card-header">
                <span>📦 Mô phỏng 3D Xếp Pallet</span>
                <div class="viewer-toolbar">
                    <div class="segmented-toggle" t-if="props.plan and props.plan.canFit and props.plan.hasPartialLastPallet">
                        <button
                            type="button"
                            t-att-class="props.state.viewPalletMode === 'full' ? 'active' : ''"
                            t-on-click="() => props.onViewPalletModeChange('full')">
                            Pallet đầy (<t t-esc="props.plan.primaryPalletBoxes"/>)
                        </button>
                        <button
                            type="button"
                            t-att-class="props.state.viewPalletMode === 'last' ? 'active' : ''"
                            t-on-click="() => props.onViewPalletModeChange('last')">
                            Pallet cuối (<t t-esc="props.plan.lastPalletBoxes"/>)
                        </button>
                    </div>
                    <button type="button" t-att-class="'btn-view ' + (props.state.cameraView === 'iso' ? 'active' : '')" t-on-click="() => props.onCameraView('iso')">3D</button>
                    <button type="button" t-att-class="'btn-view ' + (props.state.cameraView === 'top' ? 'active' : '')" t-on-click="() => props.onCameraView('top')">Trên</button>
                    <button type="button" t-att-class="'btn-view ' + (props.state.cameraView === 'front' ? 'active' : '')" t-on-click="() => props.onCameraView('front')">Trước</button>
                    <button type="button" t-att-class="'btn-view ' + (props.state.cameraView === 'side' ? 'active' : '')" t-on-click="() => props.onCameraView('side')">Bên</button>
                    <label class="btn-view" style="display: inline-flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" t-att-checked="props.state.showHeightCage" t-on-change="props.onToggleHeightCage"/>
                        <span>Khung cao</span>
                    </label>
                </div>
            </div>
            <div class="card-body">
                <div class="canvas-wrapper">
                    <div id="canvas-container"></div>
                    <div class="hud-overlay" t-if="props.plan and props.plan.canFit">
                        <div class="hud-title" t-esc="props.state.selectedPallet.name"/>
                        <div>
                            Chiến lược: <strong t-esc="props.strategyLabel"/> |
                            Hiển thị: <strong t-esc="props.state.displayedBoxesCount"/>/<t t-esc="props.viewedTargetCount"/> thùng
                        </div>
                        <div>
                            Chiều cao: <strong t-esc="props.viewedHeightMm"/> mm |
                            Tải trọng: <strong t-esc="props.viewedWeightKg"/> kg
                        </div>
                    </div>
                    <div class="canvas-blocked-overlay" t-if="props.plan and !props.plan.canFit">
                        <div class="canvas-blocked-box">
                            <div t-esc="props.plan.limitingFactor"/>
                            <div style="font-size: 0.85em; font-weight: 400; margin-top: 4px;">
                                Vui lòng chọn pallet lớn hơn hoặc điều chỉnh kích thước / giới hạn.
                            </div>
                        </div>
                    </div>
                </div>

                <div class="viewer-controls-footer">
                    <div class="layer-slider-group" t-if="props.state.maxVisibleLayers > 0">
                        <span>Lớp:</span>
                        <button type="button" class="btn-view" t-on-click="() => props.onStepLayer(-1)" t-att-disabled="props.state.visibleLayers &lt;= 1">-</button>
                        <input
                            type="range"
                            min="1"
                            t-att-max="props.state.maxVisibleLayers"
                            t-att-value="props.state.visibleLayers"
                            t-on-input="props.onLayerSliderChange"
                        />
                        <button type="button" class="btn-view" t-on-click="() => props.onStepLayer(1)" t-att-disabled="props.state.visibleLayers &gt;= props.state.maxVisibleLayers">+</button>
                        <strong><t t-esc="props.state.visibleLayers"/>/<t t-esc="props.state.maxVisibleLayers"/></strong>
                    </div>
                    <div class="legend-group">
                        <span class="legend-item"><span class="legend-swatch" style="background:#3b82f6;"></span>Hướng chuẩn</span>
                        <span class="legend-item"><span class="legend-swatch" style="background:#10b981;"></span>Xoay 90°</span>
                        <span class="legend-item"><span class="legend-swatch" style="background:#ef4444;"></span>Giới hạn cao</span>
                    </div>
                </div>
            </div>
        </div>
    `;

    static props = [
        'state',
        'plan',
        'strategyLabel',
        'viewedTargetCount',
        'viewedHeightMm',
        'viewedWeightKg',
        'onCameraView',
        'onToggleHeightCage',
        'onViewPalletModeChange',
        'onLayerSliderChange',
        'onStepLayer'
    ];
}

// Metrics Component (5 KPI Cards)
class Metrics extends Component {
    static template = xml`
        <div class="card metrics-section" t-if="props.plan">
            <div class="card-header">
                <span>📊 Tổng quan Phương án Pallet Đang Chọn</span>
                <span class="results-hint" t-if="props.plan.canFit">
                    Giới hạn bởi: <strong t-esc="props.plan.limitingFactor"/> ·
                    Tổng khối lượng đơn: <strong t-esc="props.plan.totalOrderWeight"/> kg
                </span>
            </div>
            <div class="card-body">
                <div class="metrics-grid">
                    <div class="metric-card">
                        <div class="metric-value" t-esc="props.plan.canFit ? props.plan.palletsNeeded : '0'"/>
                        <div class="metric-label">Số Pallet Cần</div>
                        <div class="metric-sub" t-if="props.plan.canFit">
                            <t t-if="props.plan.hasPartialLastPallet">
                                <t t-esc="props.plan.fullPallets"/> đầy + 1 lẻ (<t t-esc="props.plan.lastPalletBoxes"/>)
                            </t>
                            <t t-else="">
                                Đủ <t t-esc="props.plan.palletsNeeded"/> pallet đầy
                            </t>
                        </div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value" t-esc="props.plan.canFit ? props.plan.boxesPerPallet : '-'"/>
                        <div class="metric-label">Tối đa / Pallet</div>
                        <div class="metric-sub" t-if="props.plan.canFit">
                            Đầy: <t t-esc="props.plan.maxFullWeight"/> kg
                        </div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value" t-esc="props.plan.canFit ? (props.plan.evenCount === props.plan.oddCount ? props.plan.evenCount : props.plan.evenCount + '/' + props.plan.oddCount) : '-'"/>
                        <div class="metric-label">Thùng / Lớp</div>
                        <div class="metric-sub">
                            <t t-esc="props.plan.isManual ? 'Chế độ thủ công' : 'Tự động tối ưu'"/>
                        </div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value" t-esc="props.plan.canFit ? props.plan.primaryLayers : '-'"/>
                        <div class="metric-label">Số Lớp (Pallet 1)</div>
                        <div class="metric-sub" t-if="props.plan.canFit">
                            Cao: <t t-esc="props.plan.primaryTotalHeight"/> / <t t-esc="props.inputState.maxHeight"/> mm
                        </div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value" t-esc="props.plan.canFit ? props.plan.efficiency + '%' : '0%'"/>
                        <div class="metric-label">Hiệu suất Diện tích</div>
                        <div class="metric-sub" t-if="props.plan.canFit">
                            Thể tích: <t t-esc="props.plan.volumeEfficiency"/>%
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    static props = ['plan', 'inputState'];
}

// ResultsTable Component (Strategy Comparison)
class ResultsTable extends Component {
    static template = xml`
        <div class="results-section" t-if="props.results.length > 0">
            <div class="results-header">
                <h3>📈 So Sánh Chiến Lược Xếp (Trên Pallet Đang Chọn)</h3>
                <span class="results-hint">Nhấn "Áp dụng" để chuyển nhanh chiến lược trên mô hình 3D</span>
            </div>
            <div class="results-table">
                <table>
                    <thead>
                        <tr>
                            <th>Chiến lược</th>
                            <th>Thùng/lớp</th>
                            <th>Thùng/Pallet</th>
                            <th>Số lớp</th>
                            <th>Số Pallet Cần</th>
                            <th>Hiệu suất DT</th>
                            <th>Đánh giá</th>
                            <th>Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr t-foreach="props.results" t-as="result" t-key="result.strategyKey"
                            t-att-class="(result.isBest ? 'best-strategy ' : '') + (result.strategyKey === props.selectedStrategy ? 'selected-row ' : '') + (!result.canFit ? 'row-disabled' : '')">
                            <td><strong t-esc="result.strategy"/></td>
                            <td t-esc="result.boxesPerLayer"/>
                            <td t-esc="result.canFit ? result.boxesPerPallet : '-'"/>
                            <td t-esc="result.canFit ? result.layers : '-'"/>
                            <td><strong t-esc="result.canFit ? result.palletsNeeded : '-'"/></td>
                            <td t-att-class="result.efficiencyClass" t-esc="result.efficiency + '%'"/>
                            <td t-esc="result.optimalText"/>
                            <td>
                                <button
                                    type="button"
                                    t-att-class="'btn-mini ' + (result.strategyKey === props.selectedStrategy ? 'active' : '')"
                                    t-att-disabled="!result.canFit"
                                    t-on-click="() => props.onSelectStrategy(result.strategyKey)">
                                    <t t-esc="result.strategyKey === props.selectedStrategy ? '✓ Đang chọn' : 'Áp dụng'"/>
                                </button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    static props = ['results', 'selectedStrategy', 'onSelectStrategy'];
}

// PalletCalculationTable Component (Order Pallet Optimization)
class PalletCalculationTable extends Component {
    static template = xml`
        <div class="results-section" t-if="props.palletResults.length > 0">
            <div class="results-header">
                <h3>📦 Bảng Tính Toán Số Pallet Cho Đơn Hàng</h3>
                <span class="results-hint">Có thể sửa trực tiếp cột "Thùng/lớp" để tính lại theo thực tế kho</span>
            </div>
            <div class="results-table">
                <table>
                    <thead>
                        <tr>
                            <th>Loại Pallet</th>
                            <th>Kích thước</th>
                            <th>Thùng/lớp</th>
                            <th>Thùng/Pallet</th>
                            <th>Số Pallet Cần</th>
                            <th>Pallet cuối</th>
                            <th>Hiệu suất</th>
                            <th>Đánh giá / Giới hạn</th>
                            <th>Mô phỏng</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr t-foreach="props.palletResults" t-as="result" t-key="result.palletKey"
                            t-att-class="(result.isBest ? 'best-strategy ' : '') + (result.palletKey === props.selectedPalletKey ? 'selected-row ' : '') + (result.isEdited ? 'row-edited ' : '') + (!result.canFit ? 'row-disabled' : '')">
                            <td>
                                <strong t-esc="result.palletName"/>
                                <span class="sub-detail">
                                    Cao đế: <t t-esc="result.palletHeight"/>mm · Tải max: <t t-esc="result.palletMaxWeight"/>kg
                                </span>
                            </td>
                            <td t-esc="result.dimensions"/>
                            <td>
                                <input
                                    type="number"
                                    class="boxes-per-layer-input"
                                    t-att-value="result.boxesPerLayer"
                                    t-att-data-pallet="result.palletKey"
                                    min="1"
                                    t-on-change="(ev) => props.onBoxesPerLayerChange(result.palletKey, ev.target.value)"
                                />
                                <span class="sub-detail" t-if="result.isManual">
                                    Tự động: <t t-esc="result.autoBoxesPerLayer"/>
                                </span>
                            </td>
                            <td>
                                <strong t-esc="result.canFit ? result.boxesPerPallet : '-'"/>
                                <span class="sub-detail" t-if="result.canFit">
                                    <t t-esc="result.actualMaxLayers"/> lớp · <t t-esc="result.maxFullWeight"/>kg
                                </span>
                            </td>
                            <td>
                                <strong class="efficiency-high" t-if="result.canFit" t-esc="result.palletsNeeded"/>
                                <strong class="efficiency-low" t-else="">-</strong>
                                <span class="sub-detail" t-if="result.canFit">
                                    <t t-if="result.hasPartialLastPallet">
                                        <t t-esc="result.fullPallets"/> đầy + 1 lẻ
                                    </t>
                                    <t t-else="">
                                        Đủ pallet đầy
                                    </t>
                                </span>
                            </td>
                            <td>
                                <t t-if="result.canFit">
                                    <strong t-esc="result.lastPalletBoxes"/> thùng
                                    <span class="sub-detail"><t t-esc="result.lastPalletWeight"/>kg · <t t-esc="result.lastPalletTotalHeight"/>mm</span>
                                </t>
                                <t t-else="">-</t>
                            </td>
                            <td>
                                <span t-att-class="result.efficiencyClass" t-esc="result.efficiency + '%'"/>
                                <span class="badge-warn" t-if="result.isOverArea">&gt;100%</span>
                            </td>
                            <td>
                                <div t-esc="result.costText"/>
                                <span class="sub-detail" t-if="result.canFit" t-esc="result.limitingFactor"/>
                            </td>
                            <td>
                                <button
                                    type="button"
                                    t-att-class="'btn-mini ' + (result.palletKey === props.selectedPalletKey ? 'active' : '')"
                                    t-on-click="() => props.onSelectPallet(result.palletKey)">
                                    <t t-esc="result.palletKey === props.selectedPalletKey ? '✓ Đang xem' : '👁️ Xem 3D'"/>
                                </button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    static props = ['palletResults', 'selectedPalletKey', 'onBoxesPerLayerChange', 'onSelectPallet'];
}

// Control Panel Component
class ControlPanel extends Component {
    static template = xml`
        <div class="card compact-panel">
            <div class="card-header">
                <span>⚙️ Thông Số Đơn Hàng &amp; Thùng</span>
                <select class="form-select" style="width: auto; max-width: 210px; font-size: 0.8rem; padding: 4px 8px;" t-on-change="props.onPresetBoxChange">
                    <option value="">📦 Chọn mẫu thùng nhanh...</option>
                    <option t-foreach="props.state.recentBoxes" t-as="box" t-key="box_index" t-att-value="box_index" t-esc="box.name"/>
                </select>
            </div>
            <div class="card-body">
                <div class="form-row">
                    <div class="form-col">
                        <label class="form-label">Loại Pallet</label>
                        <select class="form-select" t-model="props.state.selectedPalletKey" t-on-change="props.onPalletChange">
                            <option t-foreach="props.state.palletOptions" t-as="pallet" t-key="pallet.key"
                                    t-att-value="pallet.key"
                                    t-esc="pallet.name + ' (' + pallet.length + '×' + pallet.width + ')'"/>
                        </select>
                    </div>
                    <div class="form-col">
                        <label class="form-label">Tổng số thùng đơn hàng</label>
                        <input type="number" class="form-control" t-model="props.inputState.totalBoxes" min="1" t-on-change="props.onParamChange"/>
                    </div>
                </div>

                <div class="form-group compact">
                    <label class="form-label">Kích thước thùng (Dài × Rộng × Cao mm) &amp; Nặng (kg)</label>
                    <div class="input-grid compact">
                        <div class="input-col">
                            <span class="input-label">Dài (L)</span>
                            <input type="number" class="form-control" placeholder="Dài" min="1" t-model="props.inputState.boxLength" t-on-change="props.onBoxDimensionChange"/>
                        </div>
                        <div class="input-col">
                            <span class="input-label">Rộng (W)</span>
                            <input type="number" class="form-control" placeholder="Rộng" min="1" t-model="props.inputState.boxWidth" t-on-change="props.onBoxDimensionChange"/>
                        </div>
                        <div class="input-col">
                            <span class="input-label">Cao (H)</span>
                            <input type="number" class="form-control" placeholder="Cao" min="1" t-model="props.inputState.boxHeight" t-on-change="props.onBoxDimensionChange"/>
                        </div>
                        <div class="input-col">
                            <span class="input-label">Nặng (kg)</span>
                            <input type="number" class="form-control" placeholder="kg" min="0" step="0.1" t-model="props.inputState.boxWeight" t-on-change="props.onParamChange"/>
                        </div>
                    </div>
                </div>

                <div class="form-group compact">
                    <div class="input-grid-with-labels">
                        <div class="input-col">
                            <label class="input-label">Cao tối đa (mm)</label>
                            <input type="number" class="form-control" t-model="props.inputState.maxHeight" min="100" t-on-change="props.onParamChange"/>
                        </div>
                        <div class="input-col">
                            <label class="input-label">Giới hạn tải đơn (kg)</label>
                            <input type="number" class="form-control" t-model="props.inputState.maxWeight" min="0" t-on-change="props.onParamChange"/>
                        </div>
                        <div class="input-col">
                            <label class="input-label">Thùng/lớp</label>
                            <div class="manual-input-wrap">
                                <input type="number" class="form-control" min="1"
                                    t-att-value="props.inputState.boxesPerLayerDisplay"
                                    t-on-change="props.onBoxesPerLayerInput"
                                    style="text-align: center;"/>
                                <button type="button" class="btn-reset-auto" t-if="props.inputState.boxesPerLayerManual !== null" t-on-click="props.onResetManualBoxes" title="Khôi phục tự động">
                                    Auto
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <label class="checkbox-row">
                    <input type="checkbox" t-att-checked="props.inputState.includePalletHeight" t-on-change="props.onIncludePalletHeightChange"/>
                    <span>Tính cả chiều cao đế pallet (<t t-esc="props.state.selectedPallet.height || 144"/>mm) vào giới hạn cao tối đa</span>
                </label>

                <div class="form-group compact">
                    <label class="form-label">Chiến lược xếp thùng</label>
                    <div class="strategy-buttons">
                        <button
                            t-foreach="props.strategies"
                            t-as="strat"
                            t-key="strat.key"
                            type="button"
                            t-att-class="'btn-strategy ' + (props.state.strategy === strat.key ? 'active' : '')"
                            t-att-title="strat.name"
                            t-on-click="() => props.onStrategyChange(strat.key)"
                            t-esc="strat.shortName"/>
                    </div>
                </div>

                <div class="action-buttons">
                    <button type="button" class="btn-simulate" t-on-click="props.onSimulate">🚀 Mô phỏng 3D</button>
                    <button type="button" class="btn-compare" t-on-click="props.onCompareAll">📊 So sánh</button>
                    <button type="button" class="btn-calculate" t-on-click="props.onCalculatePallets">📦 Tính Pallet</button>
                </div>

                <div class="order-callout" t-if="props.plan">
                    <t t-if="props.plan.canFit">
                        <div>
                            <strong>Tóm tắt đơn hàng:</strong>
                            <t t-esc="props.plan.totalBoxes"/> thùng (<t t-esc="props.plan.totalOrderWeight"/> kg) →
                            <strong><t t-esc="props.plan.palletsNeeded"/> pallet</strong>
                            (<t t-esc="props.plan.palletName"/>)
                        </div>
                        <div style="color: #475569;">
                            Tải tối đa pallet này: <t t-esc="props.plan.palletMaxWeight"/> kg ·
                            Tối đa <t t-esc="props.plan.boxesPerPallet"/> thùng/pallet (<t t-esc="props.plan.actualMaxLayers"/> lớp)
                        </div>
                    </t>
                    <t t-else="">
                        <div style="color: #b91c1c; font-weight: 600;" t-esc="props.plan.limitingFactor"/>
                    </t>
                </div>
            </div>
        </div>
    `;

    static props = [
        'state',
        'inputState',
        'strategies',
        'plan',
        'onPalletChange',
        'onPresetBoxChange',
        'onStrategyChange',
        'onBoxDimensionChange',
        'onParamChange',
        'onBoxesPerLayerInput',
        'onResetManualBoxes',
        'onIncludePalletHeightChange',
        'onSimulate',
        'onCompareAll',
        'onCalculatePallets'
    ];
}

// Main App Component
class PalletSimulationApp extends Component {
    static template = xml`
        <div class="container">
            <header class="header">
                <div class="header-bar">
                    <div>
                        <h5>📦 Tính toán &amp; Mô phỏng Xếp Pallet 3D cho Đơn hàng</h5>
                        <div class="header-subtitle">Tự động xoay 90° · Xếp hỗn hợp đa khối · Tính đúng chiều cao đế pallet &amp; tải trọng thực tế</div>
                    </div>
                    <div class="header-actions">
                        <a href="/pallet-manager.html" class="header-link">⚙️ Quản lý Pallet</a>
                        <button type="button" class="header-btn" onclick="location.reload()">🔄 Tải lại</button>
                    </div>
                </div>
            </header>

            <div class="alert-banner error" t-if="state.errorMessage">
                <span t-esc="state.errorMessage"/>
            </div>

            <div class="alert-banner info" t-if="state.manualNotice">
                <span t-esc="state.manualNotice"/>
            </div>

            <div class="main-grid">
                <ControlPanel
                    state="state"
                    inputState="inputState"
                    strategies="strategies"
                    plan="state.currentPlan"
                    onPalletChange.bind="onPalletChange"
                    onPresetBoxChange.bind="onPresetBoxChange"
                    onStrategyChange.bind="onStrategyChange"
                    onBoxDimensionChange.bind="onBoxDimensionChange"
                    onParamChange.bind="onParamChange"
                    onBoxesPerLayerInput.bind="onBoxesPerLayerInput"
                    onResetManualBoxes.bind="onResetManualBoxes"
                    onIncludePalletHeightChange.bind="onIncludePalletHeightChange"
                    onSimulate.bind="onSimulate"
                    onCompareAll.bind="onCompareAll"
                    onCalculatePallets.bind="onCalculatePallets"
                />

                <Visualization3D
                    state="state"
                    plan="state.currentPlan"
                    strategyLabel="currentStrategyLabel"
                    viewedTargetCount="viewedTargetCount"
                    viewedHeightMm="viewedHeightMm"
                    viewedWeightKg="viewedWeightKg"
                    onCameraView.bind="onCameraView"
                    onToggleHeightCage.bind="onToggleHeightCage"
                    onViewPalletModeChange.bind="onViewPalletModeChange"
                    onLayerSliderChange.bind="onLayerSliderChange"
                    onStepLayer.bind="onStepLayer"
                />
            </div>

            <Metrics plan="state.currentPlan" inputState="inputState"/>

            <PalletCalculationTable
                palletResults="state.palletResults"
                selectedPalletKey="state.selectedPalletKey"
                onBoxesPerLayerChange.bind="onBoxesPerLayerChange"
                onSelectPallet.bind="onSelectPalletFromTable"
            />

            <ResultsTable
                results="state.strategyResults"
                selectedStrategy="state.strategy"
                onSelectStrategy.bind="onSelectStrategyFromTable"
            />
        </div>
    `;

    static components = { ControlPanel, Visualization3D, Metrics, ResultsTable, PalletCalculationTable };

    setup() {
        this.strategies = STRATEGIES;
        this.sceneManager = null;
        this.currentFullBoxes = [];
        this._editHighlightTimer = null;

        this.state = useState({
            selectedPallet: PALLETS.eur1,
            selectedPalletKey: 'eur1',
            strategy: 'optimized',
            palletResults: [],
            strategyResults: [],
            availablePallets: {},
            palletOptions: [],
            recentBoxes: FALLBACK_RECENT_BOXES,
            currentPlan: null,
            viewPalletMode: 'full',
            visibleLayers: 1,
            maxVisibleLayers: 0,
            displayedBoxesCount: 0,
            showHeightCage: true,
            cameraView: 'iso',
            errorMessage: null,
            manualNotice: null
        });

        this.inputState = useState({
            boxLength: 300,
            boxWidth: 200,
            boxHeight: 150,
            boxWeight: 2,
            totalBoxes: 100,
            maxHeight: 1800,
            maxWeight: 1500,
            includePalletHeight: true,
            boxesPerLayerDisplay: 0,
            boxesPerLayerManual: null
        });

        onMounted(async () => {
            const [, defaults] = await Promise.all([
                this.loadPallets(),
                this.loadConfig(),
                this.loadRecentBoxes()
            ]);
            if (defaults) {
                this.applyConfigDefaults(defaults);
            }
            this.initializeScene();
            this.recalculateAll({ resetCamera: true, resetLayerSlider: true });
        });

        onWillUnmount(() => {
            if (this._editHighlightTimer) clearTimeout(this._editHighlightTimer);
            if (this.sceneManager) {
                this.sceneManager.dispose();
                this.sceneManager = null;
            }
        });
    }

    get currentStrategyLabel() {
        const found = STRATEGIES.find(s => s.key === this.state.strategy);
        return found ? found.name : this.state.strategy;
    }

    get viewedTargetCount() {
        const plan = this.state.currentPlan;
        if (!plan || !plan.canFit) return 0;
        if (this.state.viewPalletMode === 'last' && plan.hasPartialLastPallet) {
            return plan.lastPalletBoxes;
        }
        return plan.primaryPalletBoxes;
    }

    get viewedHeightMm() {
        const plan = this.state.currentPlan;
        if (!plan || !plan.canFit) return 0;
        const pH = plan.palletHeight || DEFAULT_PALLET_HEIGHT;
        if (this.state.visibleLayers <= 0) return pH;
        return pH + this.state.visibleLayers * plan.boxHeight;
    }

    get viewedWeightKg() {
        const plan = this.state.currentPlan;
        if (!plan) return 0;
        return Math.round(this.state.displayedBoxesCount * plan.boxWeight * 100) / 100;
    }

    async loadPallets() {
        try {
            const timestamp = Date.now();
            const response = await fetch(`/data/pallet.json?t=${timestamp}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();

            const allPallets = {};
            const palletOptions = [];

            (data.standard_pallets || []).forEach((pallet, index) => {
                const key = this.generatePalletKey(pallet.name, index);
                allPallets[key] = {
                    key,
                    name: pallet.name,
                    length: Number(pallet.length),
                    width: Number(pallet.width),
                    height: Number(pallet.height) || DEFAULT_PALLET_HEIGHT,
                    maxWeight: Number(pallet.max_weight) || 1000
                };
                palletOptions.push(allPallets[key]);
            });

            (data.custom_pallets || []).forEach((pallet, index) => {
                const key = this.generatePalletKey(pallet.name, index, 'custom');
                allPallets[key] = {
                    key,
                    name: pallet.name,
                    length: Number(pallet.length),
                    width: Number(pallet.width),
                    height: Number(pallet.height) || DEFAULT_PALLET_HEIGHT,
                    maxWeight: Number(pallet.max_weight) || 1000
                };
                palletOptions.push(allPallets[key]);
            });

            if (palletOptions.length === 0) throw new Error('Empty pallet list');

            this.state.availablePallets = allPallets;
            this.state.palletOptions = palletOptions;
            this.state.selectedPalletKey = palletOptions[0].key;
            this.state.selectedPallet = palletOptions[0];
        } catch (error) {
            console.warn('Fallback to default PALLETS:', error);
            const fallbackOptions = Object.keys(PALLETS).map(key => ({ key, ...PALLETS[key] }));
            this.state.availablePallets = Object.fromEntries(fallbackOptions.map(p => [p.key, p]));
            this.state.palletOptions = fallbackOptions;
            this.state.selectedPalletKey = fallbackOptions[0].key;
            this.state.selectedPallet = fallbackOptions[0];
        }
    }

    async loadConfig() {
        try {
            const response = await fetch(`/api/config?t=${Date.now()}`);
            if (!response.ok) return null;
            const data = await response.json();
            return data?.defaults || null;
        } catch {
            return null;
        }
    }

    applyConfigDefaults(defaults) {
        if (!defaults || typeof defaults !== 'object') return;

        const numPositive = (val) => typeof val === 'number' && Number.isFinite(val) && val > 0;
        const numNonNeg = (val) => typeof val === 'number' && Number.isFinite(val) && val >= 0;

        if (numPositive(defaults.boxLength)) this.inputState.boxLength = defaults.boxLength;
        if (numPositive(defaults.boxWidth)) this.inputState.boxWidth = defaults.boxWidth;
        if (numPositive(defaults.boxHeight)) this.inputState.boxHeight = defaults.boxHeight;
        if (numNonNeg(defaults.boxWeight)) this.inputState.boxWeight = defaults.boxWeight;
        if (numPositive(defaults.totalBoxes)) this.inputState.totalBoxes = Math.floor(defaults.totalBoxes);
        if (numPositive(defaults.maxHeight)) this.inputState.maxHeight = defaults.maxHeight;
        if (numNonNeg(defaults.maxWeight)) this.inputState.maxWeight = defaults.maxWeight;
        if (typeof defaults.includePalletHeight === 'boolean') {
            this.inputState.includePalletHeight = defaults.includePalletHeight;
        }
        if (typeof defaults.showHeightCage === 'boolean') {
            this.state.showHeightCage = defaults.showHeightCage;
        }
        if (typeof defaults.strategy === 'string' && STRATEGIES.some(s => s.key === defaults.strategy)) {
            this.state.strategy = defaults.strategy;
        }
        if (typeof defaults.defaultPallet === 'string' && defaults.defaultPallet.trim() !== '') {
            const needle = defaults.defaultPallet.trim().toLowerCase();
            const match = this.state.palletOptions.find(p => p.name.toLowerCase() === needle)
                || this.state.palletOptions.find(p => p.name.toLowerCase().includes(needle));
            if (match) {
                this.state.selectedPalletKey = match.key;
                this.state.selectedPallet = match;
            }
        }
    }

    async loadRecentBoxes() {
        try {
            const response = await fetch('/api/simulations');
            if (!response.ok) return;
            const data = await response.json();
            if (Array.isArray(data.recent_boxes) && data.recent_boxes.length > 0) {
                this.state.recentBoxes = data.recent_boxes.map(b => ({
                    name: `${b.name} (${b.length}×${b.width}×${b.height})`,
                    length: Number(b.length),
                    width: Number(b.width),
                    height: Number(b.height),
                    weight: Number(b.weight)
                }));
            }
        } catch {
            // Keep FALLBACK_RECENT_BOXES silently
        }
    }

    generatePalletKey(name, index, prefix = '') {
        const safeName = (name || 'pallet')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '')
            .substring(0, 20) || 'pallet';
        return prefix ? `${prefix}_${safeName}_${index}` : `${safeName}_${index}`;
    }

    initializeScene() {
        const container = document.getElementById('canvas-container');
        if (container) {
            this.sceneManager = new SceneManager(container);
        }
    }

    getParsedInputs() {
        const boxLength = parseFloat(this.inputState.boxLength);
        const boxWidth = parseFloat(this.inputState.boxWidth);
        const boxHeight = parseFloat(this.inputState.boxHeight);
        const rawWeight = parseFloat(this.inputState.boxWeight);
        const boxWeight = isNaN(rawWeight) ? 0 : rawWeight;
        const totalBoxes = parseInt(this.inputState.totalBoxes, 10);
        const maxHeight = parseFloat(this.inputState.maxHeight);
        const rawMaxWeight = parseFloat(this.inputState.maxWeight);
        const maxWeight = isNaN(rawMaxWeight) ? 0 : rawMaxWeight;

        if (!(boxLength > 0) || !(boxWidth > 0) || !(boxHeight > 0)) {
            return { error: 'Vui lòng nhập kích thước thùng (Dài, Rộng, Cao) lớn hơn 0 mm.' };
        }
        if (boxWeight < 0) {
            return { error: 'Trọng lượng thùng không được âm.' };
        }
        if (!(totalBoxes >= 1)) {
            return { error: 'Tổng số thùng đơn hàng phải từ 1 trở lên.' };
        }
        if (!(maxHeight > 0)) {
            return { error: 'Chiều cao tối đa phải lớn hơn 0 mm.' };
        }
        if (maxWeight < 0) {
            return { error: 'Giới hạn tải trọng không được âm.' };
        }

        return {
            error: null,
            box: { length: boxLength, width: boxWidth, height: boxHeight, weight: boxWeight },
            constraints: {
                totalBoxes,
                maxHeight,
                maxWeight,
                includePalletHeight: this.inputState.includePalletHeight
            }
        };
    }

    buildBoxesFor3D(pallet, box, strategy, targetQty, maxLayers, manualBoxesPerLayer) {
        if (manualBoxesPerLayer == null) {
            return generateBoxesByStrategy(
                strategy,
                pallet.length,
                pallet.width,
                box.length,
                box.width,
                box.height,
                targetQty,
                maxLayers
            );
        }

        const layerInfo = getStrategyLayerInfo(strategy, pallet.length, pallet.width, box.length, box.width);
        const allAvailable = generateBoxesByStrategy(
            strategy,
            pallet.length,
            pallet.width,
            box.length,
            box.width,
            box.height,
            maxLayers * Math.max(layerInfo.evenCount, layerInfo.oddCount, 1),
            maxLayers
        );

        const capPerLayer = Math.max(1, Math.floor(manualBoxesPerLayer));
        const filtered = [];
        const countsByLayer = new Map();

        for (const b of allAvailable) {
            const currentCount = countsByLayer.get(b.layer) || 0;
            if (currentCount < capPerLayer) {
                filtered.push(b);
                countsByLayer.set(b.layer, currentCount + 1);
                if (filtered.length >= targetQty) break;
            }
        }
        return filtered;
    }

    renderCurrent3D({ fitCamera = false } = {}) {
        if (!this.sceneManager || !this.state.selectedPallet) return;

        const maxLayers = this.currentFullBoxes.length > 0
            ? Math.max(...this.currentFullBoxes.map(b => b.layer)) + 1
            : 0;

        this.state.maxVisibleLayers = maxLayers;
        if (this.state.visibleLayers > maxLayers) {
            this.state.visibleLayers = Math.max(1, maxLayers);
        }

        const visibleBoxes = maxLayers > 0
            ? this.currentFullBoxes.filter(b => b.layer < this.state.visibleLayers)
            : [];

        this.state.displayedBoxesCount = visibleBoxes.length;

        this.sceneManager.renderPacking(this.state.selectedPallet, visibleBoxes, {
            showHeightCage: this.state.showHeightCage,
            maxHeight: parseFloat(this.inputState.maxHeight) || 0,
            includePalletHeight: this.inputState.includePalletHeight,
            fitCamera
        });
    }

    recalculateAll({ resetCamera = false, resetLayerSlider = true, updateTables = true } = {}) {
        const parsed = this.getParsedInputs();
        if (parsed.error) {
            this.state.errorMessage = parsed.error;
            return;
        }
        this.state.errorMessage = null;

        const { box, constraints } = parsed;
        const pallet = this.state.selectedPallet;
        const manual = this.inputState.boxesPerLayerManual;

        const plan = calculatePalletPlan(pallet, box, constraints, this.state.strategy, manual);
        this.state.currentPlan = plan;

        if (manual == null) {
            this.inputState.boxesPerLayerDisplay = plan.autoBoxesPerLayer;
            this.state.manualNotice = null;
        } else if (manual > plan.autoBoxesPerLayer) {
            this.state.manualNotice = `Chế độ thủ công: đang tính toán ${manual} thùng/lớp (mô hình 3D chỉ vẽ tối đa ${plan.autoBoxesPerLayer} thùng/lớp vừa kích thước pallet).`;
        } else {
            this.state.manualNotice = null;
        }

        if (!plan.hasPartialLastPallet && this.state.viewPalletMode === 'last') {
            this.state.viewPalletMode = 'full';
        }

        if (updateTables) {
            this.state.palletResults = calculateAllPalletsPlan(
                this.state.palletOptions,
                box,
                constraints,
                this.state.strategy
            );
            this.state.strategyResults = compareStrategiesForPallet(
                pallet,
                box,
                constraints,
                STRATEGIES
            );
        }

        if (!plan.canFit) {
            this.currentFullBoxes = [];
            this.state.maxVisibleLayers = 0;
            this.state.visibleLayers = 0;
            this.state.displayedBoxesCount = 0;
            this.renderCurrent3D({ fitCamera: resetCamera });
            return;
        }

        const targetQty = (this.state.viewPalletMode === 'last' && plan.hasPartialLastPallet)
            ? plan.lastPalletBoxes
            : plan.primaryPalletBoxes;

        this.currentFullBoxes = this.buildBoxesFor3D(
            pallet,
            box,
            this.state.strategy,
            targetQty,
            plan.maxLayers,
            manual
        );

        const maxLayers = this.currentFullBoxes.length > 0
            ? Math.max(...this.currentFullBoxes.map(b => b.layer)) + 1
            : 0;
        if (resetLayerSlider) {
            this.state.visibleLayers = Math.max(1, maxLayers);
        }

        this.renderCurrent3D({ fitCamera: resetCamera });
    }

    onPalletChange(ev) {
        const key = ev.target.value;
        if (!this.state.availablePallets[key]) return;
        this.state.selectedPalletKey = key;
        this.state.selectedPallet = this.state.availablePallets[key];
        this.inputState.boxesPerLayerManual = null;
        this.recalculateAll({ resetCamera: true, resetLayerSlider: true, updateTables: true });
    }

    onPresetBoxChange(ev) {
        const idx = parseInt(ev.target.value, 10);
        if (isNaN(idx) || !this.state.recentBoxes[idx]) return;
        const preset = this.state.recentBoxes[idx];
        this.inputState.boxLength = preset.length;
        this.inputState.boxWidth = preset.width;
        this.inputState.boxHeight = preset.height;
        this.inputState.boxWeight = preset.weight;
        this.inputState.boxesPerLayerManual = null;
        this.recalculateAll({ resetCamera: true, resetLayerSlider: true, updateTables: true });
    }

    onStrategyChange(strategy) {
        this.state.strategy = strategy;
        this.inputState.boxesPerLayerManual = null;
        this.recalculateAll({ resetCamera: false, resetLayerSlider: true, updateTables: true });
    }

    onBoxDimensionChange() {
        this.inputState.boxesPerLayerManual = null;
        this.recalculateAll({ resetCamera: false, resetLayerSlider: true, updateTables: true });
    }

    onParamChange() {
        this.recalculateAll({ resetCamera: false, resetLayerSlider: true, updateTables: true });
    }

    onIncludePalletHeightChange(ev) {
        this.inputState.includePalletHeight = Boolean(ev.target.checked);
        this.recalculateAll({ resetCamera: false, resetLayerSlider: true, updateTables: true });
    }

    onBoxesPerLayerInput(ev) {
        const value = parseInt(ev.target.value, 10);
        if (!isNaN(value) && value >= 1) {
            this.inputState.boxesPerLayerManual = value;
            this.inputState.boxesPerLayerDisplay = value;
        } else {
            this.inputState.boxesPerLayerManual = null;
        }
        this.recalculateAll({ resetCamera: false, resetLayerSlider: true, updateTables: false });
    }

    onResetManualBoxes() {
        this.inputState.boxesPerLayerManual = null;
        this.recalculateAll({ resetCamera: false, resetLayerSlider: true, updateTables: false });
    }

    onSimulate() {
        this.recalculateAll({ resetCamera: true, resetLayerSlider: true, updateTables: false });
    }

    onCompareAll() {
        const parsed = this.getParsedInputs();
        if (parsed.error) {
            this.state.errorMessage = parsed.error;
            return;
        }
        this.state.errorMessage = null;
        this.state.strategyResults = compareStrategiesForPallet(
            this.state.selectedPallet,
            parsed.box,
            parsed.constraints,
            STRATEGIES
        );
    }

    onCalculatePallets() {
        this.recalculateAll({ resetCamera: false, resetLayerSlider: true, updateTables: true });
    }

    onBoxesPerLayerChange(palletKey, newBoxesPerLayer) {
        const parsed = this.getParsedInputs();
        if (parsed.error) return;

        this.state.palletResults = recalculatePalletRowManual(
            this.state.palletResults,
            palletKey,
            newBoxesPerLayer,
            parsed.box,
            parsed.constraints
        );

        if (this._editHighlightTimer) clearTimeout(this._editHighlightTimer);
        this._editHighlightTimer = setTimeout(() => {
            this.state.palletResults = this.state.palletResults.map(r => ({ ...r, isEdited: false }));
        }, 2000);
    }

    onSelectPalletFromTable(palletKey) {
        if (!this.state.availablePallets[palletKey]) return;
        this.state.selectedPalletKey = palletKey;
        this.state.selectedPallet = this.state.availablePallets[palletKey];
        this.inputState.boxesPerLayerManual = null;
        this.recalculateAll({ resetCamera: true, resetLayerSlider: true, updateTables: true });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    onSelectStrategyFromTable(strategyKey) {
        this.onStrategyChange(strategyKey);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    onCameraView(mode) {
        this.state.cameraView = mode;
        if (this.sceneManager) {
            this.sceneManager.setCameraView(mode);
        }
    }

    onToggleHeightCage(ev) {
        this.state.showHeightCage = Boolean(ev.target.checked);
        this.renderCurrent3D({ fitCamera: false });
    }

    onViewPalletModeChange(mode) {
        if (this.state.viewPalletMode === mode) return;
        this.state.viewPalletMode = mode;
        this.recalculateAll({ resetCamera: false, resetLayerSlider: true, updateTables: false });
    }

    onLayerSliderChange(ev) {
        const val = parseInt(ev.target.value, 10);
        if (isNaN(val)) return;
        this.state.visibleLayers = Math.max(1, Math.min(val, this.state.maxVisibleLayers));
        this.renderCurrent3D({ fitCamera: false });
    }

    onStepLayer(delta) {
        const next = Math.max(1, Math.min(this.state.visibleLayers + delta, this.state.maxVisibleLayers));
        if (next === this.state.visibleLayers) return;
        this.state.visibleLayers = next;
        this.renderCurrent3D({ fitCamera: false });
    }
}

if (!window.owl) {
    document.getElementById('app').innerHTML = '<div style="color: red; padding: 50px; text-align: center;"><h2>❌ Lỗi: OWL framework không tải được</h2></div>';
} else {
    const { mount } = window.owl;
    mount(PalletSimulationApp, document.getElementById('app')).catch(error => {
        console.error('Error mounting app:', error);
        document.getElementById('app').innerHTML = `
            <div style="color: red; padding: 50px; text-align: center;">
                <h2>❌ Lỗi khởi động ứng dụng</h2>
                <p>${error.message}</p>
            </div>
        `;
    });
}
