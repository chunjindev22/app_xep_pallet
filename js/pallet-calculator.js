import { DEFAULT_PALLET_HEIGHT, STRATEGIES } from './constants.js';
import { getStrategyLayerInfo } from './packing-algorithms.js';

export function getEfficiencyClass(efficiency) {
    if (efficiency >= 80) return 'efficiency-high';
    if (efficiency >= 60) return 'efficiency-medium';
    return 'efficiency-low';
}

export function countBoxesForLayers(evenCount, oddCount, numLayers) {
    if (numLayers <= 0) return 0;
    const evenLayers = Math.ceil(numLayers / 2);
    const oddLayers = Math.floor(numLayers / 2);
    return evenLayers * evenCount + oddLayers * oddCount;
}

export function layersNeededForBoxes(evenCount, oddCount, boxCount) {
    if (boxCount <= 0 || (evenCount <= 0 && oddCount <= 0)) return 0;
    let remaining = boxCount;
    let layers = 0;
    while (remaining > 0) {
        const layerCap = layers % 2 === 0 ? evenCount : oddCount;
        if (layerCap <= 0) break;
        remaining -= layerCap;
        layers++;
    }
    return layers;
}

export function calculatePalletPlan(
    pallet,
    box,
    constraints,
    strategy = 'optimized',
    manualBoxesPerLayer = null
) {
    const palletLength = Number(pallet.length) || 0;
    const palletWidth = Number(pallet.width) || 0;
    const palletHeight = Number(pallet.height) || DEFAULT_PALLET_HEIGHT;
    const palletMaxWeight = Number(pallet.maxWeight ?? pallet.max_weight) || 0;

    const boxLength = Number(box.length) || 0;
    const boxWidth = Number(box.width) || 0;
    const boxHeight = Number(box.height) || 0;
    const boxWeight = Math.max(0, Number(box.weight) || 0);

    const totalBoxes = Math.max(1, Math.floor(Number(constraints.totalBoxes) || 1));
    const maxHeight = Number(constraints.maxHeight) || 0;
    const orderMaxWeight = Number(constraints.maxWeight) || 0;
    const includePalletHeight = constraints.includePalletHeight !== false;

    const baseHeight = includePalletHeight ? palletHeight : 0;
    const availableCargoHeight = Math.max(0, maxHeight - baseHeight);
    const maxLayersByHeight = (boxHeight > 0 && availableCargoHeight >= boxHeight)
        ? Math.floor(availableCargoHeight / boxHeight)
        : 0;

    const palletWeightCap = palletMaxWeight > 0 ? palletMaxWeight : Infinity;
    const orderWeightCap = orderMaxWeight > 0 ? orderMaxWeight : Infinity;
    const effectiveMaxWeight = Math.min(palletWeightCap, orderWeightCap);

    const maxBoxesByWeight = (boxWeight > 0 && Number.isFinite(effectiveMaxWeight))
        ? Math.floor(effectiveMaxWeight / boxWeight)
        : Infinity;

    const layerInfo = getStrategyLayerInfo(strategy, palletLength, palletWidth, boxLength, boxWidth);
    const isManual = manualBoxesPerLayer != null && Number(manualBoxesPerLayer) >= 1;
    const evenCount = isManual ? Math.floor(Number(manualBoxesPerLayer)) : layerInfo.evenCount;
    const oddCount = isManual ? Math.floor(Number(manualBoxesPerLayer)) : layerInfo.oddCount;

    const maxBoxesByHeight = countBoxesForLayers(evenCount, oddCount, maxLayersByHeight);
    const maxBoxesPerPallet = Math.min(maxBoxesByHeight, maxBoxesByWeight);
    const canFit = maxBoxesPerPallet > 0 && evenCount > 0;
    const palletFootprintArea = palletLength * palletWidth;

    const baseResult = {
        palletName: pallet.name,
        palletKey: pallet.key,
        dimensions: `${palletLength}×${palletWidth}mm`,
        palletLength,
        palletWidth,
        palletHeight,
        palletMaxWeight,
        effectiveMaxWeight: Number.isFinite(effectiveMaxWeight) ? effectiveMaxWeight : null,
        palletFootprintArea,
        strategy,
        autoBoxesPerLayer: layerInfo.evenCount,
        maxBoxesPerLayer: layerInfo.evenCount,
        evenCount,
        oddCount,
        boxesPerLayer: evenCount,
        maxLayers: maxLayersByHeight,
        totalBoxes,
        boxLength,
        boxWidth,
        boxHeight,
        boxWeight,
        isManual
    };

    if (!canFit) {
        let limitingFactor = '⛔ Không xếp được';
        if (evenCount === 0) {
            limitingFactor = '⛔ Thùng lớn hơn pallet';
        } else if (maxLayersByHeight === 0) {
            limitingFactor = '⛔ Vượt chiều cao tối đa';
        } else if (maxBoxesByWeight === 0) {
            limitingFactor = '⚖️ Vượt tải trọng tối đa';
        }

        return {
            ...baseResult,
            canFit: false,
            actualMaxLayers: 0,
            maxFullHeight: palletHeight,
            maxFullWeight: 0,
            boxesPerPallet: 0,
            palletsNeeded: null,
            fullPallets: 0,
            hasPartialLastPallet: false,
            lastPalletBoxes: 0,
            lastPalletLayers: 0,
            lastPalletTotalHeight: palletHeight,
            lastPalletWeight: 0,
            primaryPalletBoxes: 0,
            primaryLayers: 0,
            primaryCargoHeight: 0,
            primaryTotalHeight: palletHeight,
            primaryWeight: 0,
            totalOrderWeight: Math.round(totalBoxes * boxWeight * 100) / 100,
            efficiency: 0,
            efficiencyValue: 0,
            efficiencyClass: 'efficiency-low',
            volumeEfficiency: 0,
            isOverArea: false,
            limitingFactor,
            isBest: false,
            isEdited: false,
            costText: limitingFactor
        };
    }

    const palletsNeeded = Math.ceil(totalBoxes / maxBoxesPerPallet);
    const fullPallets = Math.floor(totalBoxes / maxBoxesPerPallet);
    const remainder = totalBoxes % maxBoxesPerPallet;
    const hasPartialLastPallet = remainder > 0;
    const lastPalletBoxes = remainder === 0 ? maxBoxesPerPallet : remainder;

    const primaryPalletBoxes = Math.min(totalBoxes, maxBoxesPerPallet);
    const primaryLayers = layersNeededForBoxes(evenCount, oddCount, primaryPalletBoxes);
    const primaryCargoHeight = primaryLayers * boxHeight;
    const primaryTotalHeight = primaryCargoHeight + palletHeight;
    const primaryWeight = Math.round(primaryPalletBoxes * boxWeight * 100) / 100;

    const actualMaxLayers = layersNeededForBoxes(evenCount, oddCount, maxBoxesPerPallet);
    const maxFullHeight = actualMaxLayers * boxHeight + palletHeight;
    const maxFullWeight = Math.round(maxBoxesPerPallet * boxWeight * 100) / 100;

    const lastPalletLayers = layersNeededForBoxes(evenCount, oddCount, lastPalletBoxes);
    const lastPalletTotalHeight = lastPalletLayers * boxHeight + palletHeight;
    const lastPalletWeight = Math.round(lastPalletBoxes * boxWeight * 100) / 100;
    const totalOrderWeight = Math.round(totalBoxes * boxWeight * 100) / 100;

    const areaEfficiencyRaw = palletFootprintArea > 0
        ? ((evenCount * boxLength * boxWidth) / palletFootprintArea) * 100
        : 0;
    const areaEfficiency = Math.round(areaEfficiencyRaw);
    const isOverArea = areaEfficiencyRaw > 100.01;

    const volumeEfficiency = (palletFootprintArea > 0 && availableCargoHeight > 0)
        ? Math.round(((primaryPalletBoxes * boxLength * boxWidth * boxHeight) / (palletFootprintArea * availableCargoHeight)) * 100)
        : 0;

    let limitingFactor = '📏 Chiều cao';
    if (maxBoxesByWeight < maxBoxesByHeight) {
        if (Number.isFinite(palletWeightCap) && palletWeightCap <= orderWeightCap) {
            limitingFactor = `⚖️ Tải pallet (${palletWeightCap}kg)`;
        } else {
            limitingFactor = `⚖️ Tải đơn (${orderWeightCap}kg)`;
        }
    }

    return {
        ...baseResult,
        canFit: true,
        actualMaxLayers,
        maxFullHeight,
        maxFullWeight,
        boxesPerPallet: maxBoxesPerPallet,
        palletsNeeded,
        fullPallets,
        hasPartialLastPallet,
        lastPalletBoxes,
        lastPalletLayers,
        lastPalletTotalHeight,
        lastPalletWeight,
        primaryPalletBoxes,
        primaryLayers,
        primaryCargoHeight,
        primaryTotalHeight,
        primaryWeight,
        totalOrderWeight,
        efficiency: areaEfficiency,
        efficiencyValue: areaEfficiencyRaw,
        efficiencyClass: getEfficiencyClass(areaEfficiency),
        volumeEfficiency,
        isOverArea,
        limitingFactor,
        isBest: false,
        isEdited: false,
        costText: ''
    };
}

function assignCostRanks(results) {
    const fitting = results.filter(r => r.canFit);
    if (fitting.length === 0) {
        results.forEach(r => {
            r.isBest = false;
            r.costText = r.limitingFactor;
        });
        return results;
    }

    const minPallets = Math.min(...fitting.map(r => r.palletsNeeded));
    let bestKey = null;

    // Best is minimum pallets, breaking ties by highest efficiency, then smallest pallet footprint
    const sortedFitting = [...fitting].sort((a, b) => {
        if (a.palletsNeeded !== b.palletsNeeded) return a.palletsNeeded - b.palletsNeeded;
        if (Math.abs(b.efficiencyValue - a.efficiencyValue) > 1e-6) return b.efficiencyValue - a.efficiencyValue;
        return a.palletFootprintArea - b.palletFootprintArea;
    });
    bestKey = sortedFitting[0].palletKey;

    results.forEach(r => {
        if (!r.canFit) {
            r.isBest = false;
            r.costText = r.limitingFactor;
            return;
        }
        r.isBest = r.palletKey === bestKey;
        const diff = r.palletsNeeded - minPallets;
        if (r.isBest) {
            r.costText = '✅ TỐI ƯU NHẤT';
        } else if (diff === 0) {
            r.costText = '💰 TIẾT KIỆM';
        } else if (diff === 1) {
            r.costText = '⚠️ KHẢ DỤNG';
        } else {
            r.costText = '❌ TỐN KÉM';
        }
    });

    return results;
}

export function calculateAllPalletsPlan(pallets, box, constraints, strategy = 'optimized') {
    const results = pallets.map(pallet =>
        calculatePalletPlan(pallet, box, constraints, strategy, null)
    );

    results.sort((a, b) => {
        if (a.canFit !== b.canFit) return a.canFit ? -1 : 1;
        if (!a.canFit) return 0;
        if (a.palletsNeeded !== b.palletsNeeded) return a.palletsNeeded - b.palletsNeeded;
        if (Math.abs(b.efficiencyValue - a.efficiencyValue) > 1e-6) return b.efficiencyValue - a.efficiencyValue;
        return a.palletFootprintArea - b.palletFootprintArea;
    });

    return assignCostRanks(results);
}

export function recalculatePalletRowManual(allResults, palletKey, newBoxesPerLayer, box, constraints) {
    const parsed = parseInt(newBoxesPerLayer, 10);
    if (isNaN(parsed) || parsed < 1) {
        return allResults;
    }

    const updated = allResults.map(row => {
        if (row.palletKey !== palletKey) {
            return { ...row, isEdited: false };
        }
        const pallet = {
            key: row.palletKey,
            name: row.palletName,
            length: row.palletLength,
            width: row.palletWidth,
            height: row.palletHeight,
            maxWeight: row.palletMaxWeight
        };
        const recalculated = calculatePalletPlan(
            pallet,
            box,
            constraints,
            row.strategy || 'optimized',
            parsed
        );
        return {
            ...recalculated,
            isEdited: true
        };
    });

    return assignCostRanks(updated);
}

export function compareStrategiesForPallet(pallet, box, constraints, strategies = STRATEGIES) {
    const results = strategies.map(strat => {
        const plan = calculatePalletPlan(pallet, box, constraints, strat.key, null);
        return {
            strategyKey: strat.key,
            strategy: strat.name,
            shortName: strat.shortName || strat.name,
            canFit: plan.canFit,
            boxesPerLayer: plan.evenCount === plan.oddCount || plan.oddCount === 0
                ? `${plan.evenCount}`
                : `${plan.evenCount}/${plan.oddCount}`,
            evenCount: plan.evenCount,
            oddCount: plan.oddCount,
            boxesPerPallet: plan.boxesPerPallet,
            layers: plan.actualMaxLayers,
            palletsNeeded: plan.palletsNeeded,
            efficiency: plan.efficiency,
            efficiencyValue: plan.efficiencyValue,
            efficiencyClass: plan.efficiencyClass,
            limitingFactor: plan.limitingFactor
        };
    });

    results.sort((a, b) => {
        if (a.canFit !== b.canFit) return a.canFit ? -1 : 1;
        if (b.boxesPerPallet !== a.boxesPerPallet) return b.boxesPerPallet - a.boxesPerPallet;
        if (Math.abs(b.efficiencyValue - a.efficiencyValue) > 1e-6) return b.efficiencyValue - a.efficiencyValue;
        return (a.palletsNeeded || Infinity) - (b.palletsNeeded || Infinity);
    });

    const optimalTexts = ['✅ TỐT NHẤT', '👍 TỐT', '⚠️ KHẢ DỤNG', '❌ KÉM'];
    results.forEach((res, idx) => {
        res.isBest = res.canFit && idx === 0;
        res.optimalText = res.canFit
            ? optimalTexts[Math.min(idx, optimalTexts.length - 1)]
            : res.limitingFactor;
    });

    return results;
}
