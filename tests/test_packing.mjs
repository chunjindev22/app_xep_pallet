import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { STRATEGIES, DEFAULT_PALLET_HEIGHT } from '../js/constants.js';
import {
    generateOptimizedPacking,
    generateGridPacking,
    generatePinwheelCenter,
    generateBrickPacking,
    generateCrossStackPacking,
    generateBoxesByStrategy,
    getStrategyLayerInfo,
    calculateEfficiency
} from '../js/packing-algorithms.js';
import {
    calculatePalletPlan,
    calculateAllPalletsPlan,
    recalculatePalletRowManual,
    compareStrategiesForPallet
} from '../js/pallet-calculator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const palletDataPath = path.resolve(__dirname, '../data/pallet.json');
const palletData = JSON.parse(fs.readFileSync(palletDataPath, 'utf-8'));

const EPS = 1e-6;

function assertValidPacking(boxes, pW, pD, maxQty) {
    assert.ok(boxes.length <= maxQty, `Expected <= ${maxQty} boxes, got ${boxes.length}`);

    const byLayer = new Map();
    for (const b of boxes) {
        assert.ok(b.x >= -EPS, `Box x < 0: ${b.x}`);
        assert.ok(b.z >= -EPS, `Box z < 0: ${b.z}`);
        assert.ok(b.x + b.w <= pW + EPS, `Box exceeds pW=${pW}: ${b.x + b.w}`);
        assert.ok(b.z + b.d <= pD + EPS, `Box exceeds pD=${pD}: ${b.z + b.d}`);
        assert.ok(b.w > 0 && b.d > 0 && b.h > 0, 'Box dimensions must be > 0');

        if (!byLayer.has(b.layer)) byLayer.set(b.layer, []);
        byLayer.get(b.layer).push(b);
    }

    for (const [layerIdx, layerBoxes] of byLayer.entries()) {
        for (let i = 0; i < layerBoxes.length; i++) {
            const a = layerBoxes[i];
            for (let j = i + 1; j < layerBoxes.length; j++) {
                const c = layerBoxes[j];
                const overlapX = (a.x + a.w > c.x + EPS) && (c.x + c.w > a.x + EPS);
                const overlapZ = (a.z + a.d > c.z + EPS) && (c.z + c.d > a.z + EPS);
                assert.ok(!(overlapX && overlapZ), `Overlap in layer ${layerIdx}: ${JSON.stringify(a)} vs ${JSON.stringify(c)}`);
            }
        }
    }
}

test('generateGridPacking auto-rotates 90 degrees when it yields more boxes', () => {
    // 1200x800 with 250x400: 0 deg = 4*2 = 8, 90 deg = 3*3 = 9
    const boxes = generateGridPacking(1200, 800, 250, 400, 150, 9);
    assert.equal(boxes.length, 9);
    assertValidPacking(boxes, 1200, 800, 9);
});

test('generateOptimizedPacking achieves 10 boxes (100%) for 1200x1000 with 400x300', () => {
    const info = getStrategyLayerInfo('optimized', 1200, 1000, 400, 300);
    assert.equal(info.evenCount, 10);
    const boxes = generateOptimizedPacking(1200, 1000, 400, 300, 150, 10);
    assert.equal(boxes.length, 10);
    const eff = calculateEfficiency(boxes, 1200, 1000);
    assert.equal(Math.round(eff.area), 100);
    assertValidPacking(boxes, 1200, 1000, 10);
});

test('generateOptimizedPacking 5-block finds 8 boxes on 1000x1000 with 380x260', () => {
    // Grid: 2*3 = 6; Row/Col split: 7; 5-block pinwheel: 8
    const info = getStrategyLayerInfo('optimized', 1000, 1000, 380, 260);
    assert.equal(info.evenCount, 8);
    const boxes = generateOptimizedPacking(1000, 1000, 380, 260, 150, 16);
    assert.equal(boxes.length, 16);
    assertValidPacking(boxes, 1000, 1000, 16);
});

test('generatePinwheelCenter tiles across larger pallets instead of hardcoding 4 boxes', () => {
    // 1200x1200 with 300x200: unit=500 -> 2x2 units = 16 boxes + strip fill >= 16
    const info = getStrategyLayerInfo('pinwheel-center', 1200, 1200, 300, 200);
    assert.ok(info.evenCount >= 16, `Expected >= 16 boxes/layer, got ${info.evenCount}`);
    const boxes = generatePinwheelCenter(1200, 1200, 300, 200, 150, info.evenCount * 2);
    assert.equal(boxes.length, info.evenCount * 2);
    assertValidPacking(boxes, 1200, 1200, info.evenCount * 2);
});

test('All strategies support > 20 layers without artificial cap', () => {
    const strategies = ['optimized', 'grid', 'pinwheel-center', 'brick', 'cross'];
    for (const s of strategies) {
        const info = getStrategyLayerInfo(s, 1200, 1000, 300, 200);
        const target = info.evenCount * 25;
        const boxes = generateBoxesByStrategy(s, 1200, 1000, 300, 200, 50, target, 30);
        const maxLayer = Math.max(...boxes.map(b => b.layer));
        assert.ok(maxLayer >= 24, `Strategy ${s} capped below 25 layers (maxLayer=${maxLayer})`);
        assertValidPacking(boxes, 1200, 1000, target);
    }
});

test('Property test: zero overlaps and strictly inside bounds across all pallets, boxes, and strategies', () => {
    const allPallets = [...palletData.standard_pallets, ...palletData.custom_pallets];
    const boxSizes = [
        [300, 200, 150],
        [400, 300, 200],
        [380, 260, 150],
        [250, 400, 180],
        [500, 400, 300],
        [350, 350, 200],
        [600, 300, 250],
        [180, 120, 100]
    ];

    for (const pallet of allPallets) {
        for (const [bW, bD, bH] of boxSizes) {
            for (const strat of STRATEGIES) {
                const boxes = generateBoxesByStrategy(strat.key, pallet.length, pallet.width, bW, bD, bH, 60, 4);
                assertValidPacking(boxes, pallet.length, pallet.width, 60);
            }
        }
    }
});

test('Pallet calculator deducts pallet base height when includePalletHeight is true', () => {
    const pallet = { key: 'p1', name: 'Test Wood', length: 1200, width: 1000, height: 144, maxWeight: 1500 };
    const box = { length: 300, width: 200, height: 200, weight: 2 };

    // 1800 - 144 = 1656 -> floor(1656 / 200) = 8 layers
    const withBase = calculatePalletPlan(pallet, box, {
        totalBoxes: 500,
        maxHeight: 1800,
        maxWeight: 1500,
        includePalletHeight: true
    }, 'grid');
    assert.equal(withBase.maxLayers, 8);
    assert.equal(withBase.maxFullHeight, 8 * 200 + 144);

    // Without base: floor(1800 / 200) = 9 layers
    const withoutBase = calculatePalletPlan(pallet, box, {
        totalBoxes: 500,
        maxHeight: 1800,
        maxWeight: 1500,
        includePalletHeight: false
    }, 'grid');
    assert.equal(withoutBase.maxLayers, 9);
});

test('Pallet calculator enforces per-pallet max_weight and order maxWeight', () => {
    const paperPallet = { key: 'paper', name: 'Paper', length: 1200, width: 1000, height: 144, maxWeight: 1000 };
    const woodPallet = { key: 'wood', name: 'Wood', length: 1200, width: 1000, height: 144, maxWeight: 1500 };
    const box = { length: 400, width: 300, height: 150, weight: 20 };

    const paperPlan = calculatePalletPlan(paperPallet, box, {
        totalBoxes: 100, maxHeight: 2000, maxWeight: 1500, includePalletHeight: true
    }, 'optimized');
    const woodPlan = calculatePalletPlan(woodPallet, box, {
        totalBoxes: 100, maxHeight: 2000, maxWeight: 1500, includePalletHeight: true
    }, 'optimized');

    assert.equal(paperPlan.boxesPerPallet, 50); // 1000 / 20
    assert.equal(paperPlan.palletsNeeded, 2);
    assert.equal(woodPlan.boxesPerPallet, 75); // 1500 / 20
    assert.equal(woodPlan.palletsNeeded, 2);

    // Lower order weight cap to 600 kg
    const cappedWoodPlan = calculatePalletPlan(woodPallet, box, {
        totalBoxes: 100, maxHeight: 2000, maxWeight: 600, includePalletHeight: true
    }, 'optimized');
    assert.equal(cappedWoodPlan.boxesPerPallet, 30);
    assert.equal(cappedWoodPlan.palletsNeeded, 4);
});

test('Pallet calculator handles zero box weight and oversized boxes safely (no NaN/Infinity)', () => {
    const pallet = { key: 'p1', name: 'EUR', length: 1200, width: 800, height: 144, maxWeight: 1000 };

    const zeroWeightPlan = calculatePalletPlan(pallet, { length: 300, width: 200, height: 150, weight: 0 }, {
        totalBoxes: 100, maxHeight: 1800, maxWeight: 1000, includePalletHeight: true
    }, 'grid');
    assert.equal(zeroWeightPlan.canFit, true);
    assert.ok(Number.isFinite(zeroWeightPlan.palletsNeeded));
    assert.ok(Number.isFinite(zeroWeightPlan.boxesPerPallet));
    assert.equal(zeroWeightPlan.totalOrderWeight, 0);

    const oversizedPlan = calculatePalletPlan(pallet, { length: 1500, width: 1500, height: 150, weight: 5 }, {
        totalBoxes: 10, maxHeight: 1800, maxWeight: 1000, includePalletHeight: true
    }, 'optimized');
    assert.equal(oversizedPlan.canFit, false);
    assert.equal(oversizedPlan.palletsNeeded, null);
    assert.equal(oversizedPlan.boxesPerPallet, 0);
});

test('Manual boxesPerLayer recalculation computes real area efficiency and updates best rank', () => {
    const pallets = [
        { key: 'p1', name: 'Pallet A', length: 1200, width: 1000, height: 144, maxWeight: 1500 },
        { key: 'p2', name: 'Pallet B', length: 1000, width: 1000, height: 144, maxWeight: 1500 }
    ];
    const box = { length: 400, width: 300, height: 200, weight: 0 };
    const constraints = { totalBoxes: 160, maxHeight: 1800, maxWeight: 1500, includePalletHeight: true };

    const initial = calculateAllPalletsPlan(pallets, box, constraints, 'optimized');
    // Force Pallet B to 20 boxes/layer (over area) -> 8 layers * 20 = 160 -> 1 pallet
    const updated = recalculatePalletRowManual(initial, 'p2', 20, box, constraints);
    const p2Row = updated.find(r => r.palletKey === 'p2');
    assert.equal(p2Row.boxesPerLayer, 20);
    assert.equal(p2Row.palletsNeeded, 1);
    assert.equal(p2Row.isOverArea, true);
    assert.equal(p2Row.isBest, true);
});
