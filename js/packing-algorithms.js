import { COLORS } from './constants.js';

const EPS = 1e-6;

/**
 * Center a single 2D layer within [0, pW] x [0, pD].
 */
function centerLayer(layerBoxes, pW, pD) {
    if (layerBoxes.length === 0) return [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (const b of layerBoxes) {
        if (b.x < minX) minX = b.x;
        if (b.x + b.w > maxX) maxX = b.x + b.w;
        if (b.z < minZ) minZ = b.z;
        if (b.z + b.d > maxZ) maxZ = b.z + b.d;
    }

    const offsetX = (pW - (maxX - minX)) / 2 - minX;
    const offsetZ = (pD - (maxZ - minZ)) / 2 - minZ;

    return layerBoxes.map(b => ({
        ...b,
        x: b.x + offsetX,
        z: b.z + offsetZ
    }));
}

/**
 * Mirror a centered 2D layer by 180 degrees within [0, pW] x [0, pD].
 */
function mirrorLayer180(layerBoxes, pW, pD) {
    return layerBoxes.map(b => ({
        ...b,
        x: pW - b.x - b.w,
        z: pD - b.z - b.d
    }));
}

/**
 * Pack boxes inside an arbitrary sub-rectangle [ox, ox+rw] x [oz, oz+rd]
 * choosing the best orientation (0° or 90°).
 */
function buildGridInRect(ox, oz, rw, rd, bW, bD) {
    if (rw <= EPS || rd <= EPS) return [];

    const c0 = Math.floor((rw + EPS) / bW);
    const r0 = Math.floor((rd + EPS) / bD);
    const cnt0 = c0 * r0;

    const c90 = Math.floor((rw + EPS) / bD);
    const r90 = Math.floor((rd + EPS) / bW);
    const cnt90 = c90 * r90;

    const useRot = cnt90 > cnt0;
    const cols = useRot ? c90 : c0;
    const rows = useRot ? r90 : r0;
    if (cols === 0 || rows === 0) return [];

    const w = useRot ? bD : bW;
    const d = useRot ? bW : bD;
    const rotated = useRot && Math.abs(bW - bD) > EPS;

    const boxes = [];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            boxes.push({
                x: ox + c * w,
                z: oz + r * d,
                w,
                d,
                rotated
            });
        }
    }
    return boxes;
}

/**
 * Best uniform grid layer (auto-chooses 0° or 90°).
 */
function buildBestGridLayer(pW, pD, bW, bD) {
    return centerLayer(buildGridInRect(0, 0, pW, pD, bW, bD), pW, pD);
}

/**
 * Split pallet depth into normal rows (bW x bD) + rotated rows (bD x bW).
 */
function buildRowSplitBestLayer(pW, pD, bW, bD) {
    const maxNormalRows = Math.floor((pD + EPS) / bD);
    const cols0 = Math.floor((pW + EPS) / bW);
    const cols90 = Math.floor((pW + EPS) / bD);
    const rotDiff = Math.abs(bW - bD) > EPS;

    let bestCount = 0;
    let bestNormal = 0;
    let bestRot = 0;

    for (let nNormal = 0; nNormal <= maxNormalRows; nNormal++) {
        const remD = pD - nNormal * bD;
        const nRot = Math.floor((remD + EPS) / bW);
        const count = nNormal * cols0 + nRot * cols90;
        if (count > bestCount) {
            bestCount = count;
            bestNormal = nNormal;
            bestRot = nRot;
        }
    }

    if (bestCount === 0) return [];

    const boxes = [];
    for (let r = 0; r < bestNormal; r++) {
        for (let c = 0; c < cols0; c++) {
            boxes.push({ x: c * bW, z: r * bD, w: bW, d: bD, rotated: false });
        }
    }
    const startZ = bestNormal * bD;
    for (let r = 0; r < bestRot; r++) {
        for (let c = 0; c < cols90; c++) {
            boxes.push({ x: c * bD, z: startZ + r * bW, w: bD, d: bW, rotated: rotDiff });
        }
    }

    return centerLayer(boxes, pW, pD);
}

/**
 * Split pallet width into normal columns (bW x bD) + rotated columns (bD x bW).
 */
function buildColSplitBestLayer(pW, pD, bW, bD) {
    const maxNormalCols = Math.floor((pW + EPS) / bW);
    const rows0 = Math.floor((pD + EPS) / bD);
    const rows90 = Math.floor((pD + EPS) / bW);
    const rotDiff = Math.abs(bW - bD) > EPS;

    let bestCount = 0;
    let bestNormal = 0;
    let bestRot = 0;

    for (let nNormal = 0; nNormal <= maxNormalCols; nNormal++) {
        const remW = pW - nNormal * bW;
        const nRot = Math.floor((remW + EPS) / bD);
        const count = nNormal * rows0 + nRot * rows90;
        if (count > bestCount) {
            bestCount = count;
            bestNormal = nNormal;
            bestRot = nRot;
        }
    }

    if (bestCount === 0) return [];

    const boxes = [];
    for (let c = 0; c < bestNormal; c++) {
        for (let r = 0; r < rows0; r++) {
            boxes.push({ x: c * bW, z: r * bD, w: bW, d: bD, rotated: false });
        }
    }
    const startX = bestNormal * bW;
    for (let c = 0; c < bestRot; c++) {
        for (let r = 0; r < rows90; r++) {
            boxes.push({ x: startX + c * bD, z: r * bW, w: bD, d: bW, rotated: rotDiff });
        }
    }

    return centerLayer(boxes, pW, pD);
}

function appendBlock(boxes, ox, oz, cols, rows, w, d, rotated) {
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            boxes.push({ x: ox + c * w, z: oz + r * d, w, d, rotated });
        }
    }
}

/**
 * 5-block palletizing pattern (4 corner pinwheel blocks + center fill).
 */
function buildFiveBlockBestLayer(pW, pD, bW, bD) {
    const minSide = Math.min(bW, bD);
    const maxGridDim = Math.max(Math.floor((pW + EPS) / minSide), Math.floor((pD + EPS) / minSide));
    if (maxGridDim > 12) return [];

    const rotDiff = Math.abs(bW - bD) > EPS;
    const orientations = rotDiff
        ? [
            { aW: bW, aD: bD, aRot: false, bRot: true },
            { aW: bD, aD: bW, aRot: true, bRot: false }
        ]
        : [{ aW: bW, aD: bD, aRot: false, bRot: false }];

    let bestCount = 0;
    let bestConfig = null;

    for (const ori of orientations) {
        const { aW, aD, aRot, bRot } = ori;
        const maxC1 = Math.floor((pW + EPS) / aW);
        const maxR1 = Math.floor((pD + EPS) / aD);

        for (let c1 = 1; c1 <= maxC1; c1++) {
            const x1 = c1 * aW;
            const c2 = Math.floor((pW - x1 + EPS) / aD);

            for (let r1 = 1; r1 <= maxR1; r1++) {
                const z1 = r1 * aD;
                const r3 = Math.floor((pD - z1 + EPS) / aW);

                // Case 1: clockwise pinwheel (x2 <= x1, z1 <= z2)
                const maxC3Case1 = Math.floor((x1 + EPS) / aD);
                const minR2Case1 = Math.ceil((z1 - EPS) / aW);
                const maxR2Case1 = Math.floor((pD + EPS) / aW);

                for (let c3 = 0; c3 <= maxC3Case1; c3++) {
                    const x2 = c3 * aD;
                    const c4 = Math.floor((pW - x2 + EPS) / aW);

                    for (let r2 = minR2Case1; r2 <= maxR2Case1; r2++) {
                        const z2 = r2 * aW;
                        const r4 = Math.floor((pD - z2 + EPS) / aD);

                        const center = (x1 - x2 > EPS && z2 - z1 > EPS)
                            ? buildGridInRect(x2, z1, x1 - x2, z2 - z1, bW, bD)
                            : [];

                        const total = c1 * r1 + c2 * r2 + c3 * r3 + c4 * r4 + center.length;
                        if (total > bestCount) {
                            bestCount = total;
                            bestConfig = { ori, c1, r1, c2, r2, c3, r3, c4, r4, x1, z1, x2, z2, center };
                        }
                    }
                }

                // Case 2: counter-clockwise pinwheel (x1 <= x2, z2 <= z1)
                const minC3Case2 = Math.ceil((x1 - EPS) / aD);
                const maxC3Case2 = Math.floor((pW + EPS) / aD);
                const maxR2Case2 = Math.floor((z1 + EPS) / aW);

                for (let c3 = minC3Case2; c3 <= maxC3Case2; c3++) {
                    const x2 = c3 * aD;
                    const c4 = Math.floor((pW - x2 + EPS) / aW);

                    for (let r2 = 0; r2 <= maxR2Case2; r2++) {
                        const z2 = r2 * aW;
                        const r4 = Math.floor((pD - z2 + EPS) / aD);

                        const center = (x2 - x1 > EPS && z1 - z2 > EPS)
                            ? buildGridInRect(x1, z2, x2 - x1, z1 - z2, bW, bD)
                            : [];

                        const total = c1 * r1 + c2 * r2 + c3 * r3 + c4 * r4 + center.length;
                        if (total > bestCount) {
                            bestCount = total;
                            bestConfig = { ori, c1, r1, c2, r2, c3, r3, c4, r4, x1, z1, x2, z2, center };
                        }
                    }
                }
            }
        }
    }

    if (!bestConfig) return [];

    const { ori, c1, r1, c2, r2, c3, r3, c4, r4, x1, z1, x2, z2, center } = bestConfig;
    const boxes = [];
    appendBlock(boxes, 0, 0, c1, r1, ori.aW, ori.aD, ori.aRot);
    appendBlock(boxes, x1, 0, c2, r2, ori.aD, ori.aW, ori.bRot);
    appendBlock(boxes, 0, z1, c3, r3, ori.aD, ori.aW, ori.bRot);
    appendBlock(boxes, x2, z2, c4, r4, ori.aW, ori.aD, ori.aRot);
    boxes.push(...center);

    return centerLayer(boxes, pW, pD);
}

/**
 * Evaluate Grid, RowSplit, ColSplit, and 5-Block and pick max box count.
 */
function buildOptimizedLayer(pW, pD, bW, bD) {
    const candidates = [
        buildBestGridLayer(pW, pD, bW, bD),
        buildRowSplitBestLayer(pW, pD, bW, bD),
        buildColSplitBestLayer(pW, pD, bW, bD),
        buildFiveBlockBestLayer(pW, pD, bW, bD)
    ];

    let best = [];
    for (const candidate of candidates) {
        if (candidate.length > best.length) {
            best = candidate;
        }
    }
    return best;
}

/**
 * Tiled Pinwheel layer with remaining strip filling.
 */
function buildPinwheelLayer(pW, pD, bW, bD, isOdd) {
    const unit = bW + bD;
    if (unit > pW + EPS || unit > pD + EPS) {
        const fallback = buildBestGridLayer(pW, pD, bW, bD);
        return isOdd ? mirrorLayer180(fallback, pW, pD) : fallback;
    }

    const uCols = Math.floor((pW + EPS) / unit);
    const uRows = Math.floor((pD + EPS) / unit);
    const rotDiff = Math.abs(bW - bD) > EPS;
    const boxes = [];

    const holeMin = Math.min(bW, bD);
    const holeSize = Math.abs(bW - bD);

    for (let ur = 0; ur < uRows; ur++) {
        for (let uc = 0; uc < uCols; uc++) {
            const ux = uc * unit;
            const uz = ur * unit;
            const unitBoxes = [
                { x: 0, z: 0, w: bW, d: bD, rotated: false },
                { x: bW, z: 0, w: bD, d: bW, rotated: rotDiff },
                { x: 0, z: bD, w: bD, d: bW, rotated: rotDiff },
                { x: bD, z: bW, w: bW, d: bD, rotated: false }
            ];

            if (holeSize > EPS) {
                const centerFill = buildGridInRect(holeMin, holeMin, holeSize, holeSize, bW, bD);
                unitBoxes.push(...centerFill);
            }

            for (const ub of unitBoxes) {
                const localX = isOdd ? (unit - ub.x - ub.w) : ub.x;
                boxes.push({
                    x: ux + localX,
                    z: uz + ub.z,
                    w: ub.w,
                    d: ub.d,
                    rotated: ub.rotated
                });
            }
        }
    }

    const usedW = uCols * unit;
    const usedD = uRows * unit;
    const remW = pW - usedW;
    const remD = pD - usedD;

    // Compare two ways of partitioning the remaining L-shaped margin
    const optA = [
        ...buildGridInRect(usedW, 0, remW, usedD, bW, bD),
        ...buildGridInRect(0, usedD, pW, remD, bW, bD)
    ];
    const optB = [
        ...buildGridInRect(usedW, 0, remW, pD, bW, bD),
        ...buildGridInRect(0, usedD, usedW, remD, bW, bD)
    ];
    boxes.push(...(optA.length >= optB.length ? optA : optB));

    return centerLayer(boxes, pW, pD);
}

/**
 * Staggered Brick layer (anti-slip) using best orientation.
 */
function buildBrickLayer(pW, pD, bW, bD, isOdd) {
    const c0 = Math.floor((pW + EPS) / bW);
    const r0 = Math.floor((pD + EPS) / bD);
    const c90 = Math.floor((pW + EPS) / bD);
    const r90 = Math.floor((pD + EPS) / bW);

    const useRot = (c90 * r90) > (c0 * r0);
    const cols = useRot ? c90 : c0;
    const rows = useRot ? r90 : r0;
    if (cols === 0 || rows === 0) return [];

    const curW = useRot ? bD : bW;
    const curD = useRot ? bW : bD;
    const rotated = useRot && Math.abs(bW - bD) > EPS;
    const halfW = curW / 2;
    const canKeepFullStaggerRow = cols * curW + halfW <= pW + EPS;

    const boxes = [];
    for (let r = 0; r < rows; r++) {
        const stagger = (r % 2 === 1) !== isOdd;
        if (!stagger) {
            for (let c = 0; c < cols; c++) {
                boxes.push({ x: c * curW, z: r * curD, w: curW, d: curD, rotated });
            }
        } else if (canKeepFullStaggerRow) {
            for (let c = 0; c < cols; c++) {
                boxes.push({ x: c * curW + halfW, z: r * curD, w: curW, d: curD, rotated });
            }
        } else if (cols > 1) {
            for (let c = 0; c < cols - 1; c++) {
                boxes.push({ x: c * curW + halfW, z: r * curD, w: curW, d: curD, rotated });
            }
        } else {
            boxes.push({ x: (pW - curW) / 2, z: r * curD, w: curW, d: curD, rotated });
        }
    }

    return centerLayer(boxes, pW, pD);
}

/**
 * Cross-stack layer (alternates 0° and 90° between layers, centered).
 */
function buildCrossLayer(pW, pD, bW, bD, isOdd) {
    const c0 = Math.floor((pW + EPS) / bW);
    const r0 = Math.floor((pD + EPS) / bD);
    const c90 = Math.floor((pW + EPS) / bD);
    const r90 = Math.floor((pD + EPS) / bW);

    const cnt0 = c0 * r0;
    const cnt90 = c90 * r90;
    if (cnt0 === 0 && cnt90 === 0) return [];

    const evenPrefersRot = cnt90 > cnt0;
    let useRot = isOdd ? !evenPrefersRot : evenPrefersRot;

    // Fallback to fitting orientation if rotated layer doesn't fit
    if (useRot && cnt90 === 0) useRot = false;
    if (!useRot && cnt0 === 0) useRot = true;

    const cols = useRot ? c90 : c0;
    const rows = useRot ? r90 : r0;
    const curW = useRot ? bD : bW;
    const curD = useRot ? bW : bD;
    const rotated = useRot && Math.abs(bW - bD) > EPS;

    const boxes = [];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            boxes.push({ x: c * curW, z: r * curD, w: curW, d: curD, rotated });
        }
    }
    return centerLayer(boxes, pW, pD);
}

/**
 * Get pre-computed even & odd 2D layouts for a strategy.
 */
export function getStrategyLayerInfo(strategy, pW, pD, bW, bD) {
    if (pW <= 0 || pD <= 0 || bW <= 0 || bD <= 0) {
        return { evenCount: 0, oddCount: 0, evenLayout: [], oddLayout: [], strategyUsed: strategy };
    }

    let evenLayout = [];
    let oddLayout = [];

    switch (strategy) {
        case 'optimized': {
            evenLayout = buildOptimizedLayer(pW, pD, bW, bD);
            oddLayout = mirrorLayer180(evenLayout, pW, pD);
            break;
        }
        case 'pinwheel-center': {
            evenLayout = buildPinwheelLayer(pW, pD, bW, bD, false);
            oddLayout = buildPinwheelLayer(pW, pD, bW, bD, true);
            break;
        }
        case 'brick': {
            evenLayout = buildBrickLayer(pW, pD, bW, bD, false);
            oddLayout = buildBrickLayer(pW, pD, bW, bD, true);
            break;
        }
        case 'cross': {
            evenLayout = buildCrossLayer(pW, pD, bW, bD, false);
            oddLayout = buildCrossLayer(pW, pD, bW, bD, true);
            break;
        }
        case 'grid':
        default: {
            evenLayout = buildBestGridLayer(pW, pD, bW, bD);
            oddLayout = evenLayout;
            break;
        }
    }

    return {
        evenCount: evenLayout.length,
        oddCount: oddLayout.length,
        evenLayout,
        oddLayout,
        strategyUsed: strategy
    };
}

function stackLayers(layerInfo, bH, maxQty, maxLayers = Infinity) {
    if (bH <= 0 || maxQty <= 0 || maxLayers <= 0) return [];
    const { evenLayout, oddLayout } = layerInfo;
    if (evenLayout.length === 0 && oddLayout.length === 0) return [];

    const boxes = [];
    for (let l = 0; l < maxLayers && boxes.length < maxQty; l++) {
        const isOdd = l % 2 === 1;
        const layout = isOdd ? oddLayout : evenLayout;
        if (layout.length === 0) break;

        for (let i = 0; i < layout.length && boxes.length < maxQty; i++) {
            const b = layout[i];
            let color;
            if (isOdd) {
                color = b.rotated ? COLORS.rotatedAlt : COLORS.normalAlt;
            } else {
                color = b.rotated ? COLORS.rotated : COLORS.normal;
            }
            boxes.push({
                x: b.x,
                y: l * bH,
                z: b.z,
                w: b.w,
                d: b.d,
                h: bH,
                layer: l,
                rotated: b.rotated,
                color
            });
        }
    }
    return boxes;
}

export function generateOptimizedPacking(pW, pD, bW, bD, bH, maxQty, maxLayers = Infinity) {
    if (pW <= 0 || pD <= 0 || bW <= 0 || bD <= 0 || bH <= 0 || maxQty <= 0 || maxLayers <= 0) return [];
    return stackLayers(getStrategyLayerInfo('optimized', pW, pD, bW, bD), bH, maxQty, maxLayers);
}

export function generateGridPacking(pW, pD, bW, bD, bH, maxQty, maxLayers = Infinity) {
    if (pW <= 0 || pD <= 0 || bW <= 0 || bD <= 0 || bH <= 0 || maxQty <= 0 || maxLayers <= 0) return [];
    return stackLayers(getStrategyLayerInfo('grid', pW, pD, bW, bD), bH, maxQty, maxLayers);
}

export function generatePinwheelCenter(pW, pD, bW, bD, bH, maxQty, maxLayers = Infinity) {
    if (pW <= 0 || pD <= 0 || bW <= 0 || bD <= 0 || bH <= 0 || maxQty <= 0 || maxLayers <= 0) return [];
    return stackLayers(getStrategyLayerInfo('pinwheel-center', pW, pD, bW, bD), bH, maxQty, maxLayers);
}

export function generateBrickPacking(pW, pD, bW, bD, bH, maxQty, maxLayers = Infinity) {
    if (pW <= 0 || pD <= 0 || bW <= 0 || bD <= 0 || bH <= 0 || maxQty <= 0 || maxLayers <= 0) return [];
    return stackLayers(getStrategyLayerInfo('brick', pW, pD, bW, bD), bH, maxQty, maxLayers);
}

export function generateCrossStackPacking(pW, pD, bW, bD, bH, maxQty, maxLayers = Infinity) {
    if (pW <= 0 || pD <= 0 || bW <= 0 || bD <= 0 || bH <= 0 || maxQty <= 0 || maxLayers <= 0) return [];
    return stackLayers(getStrategyLayerInfo('cross', pW, pD, bW, bD), bH, maxQty, maxLayers);
}

export function generateBoxesByStrategy(strategy, pW, pD, bW, bD, bH, maxQty, maxLayers = Infinity) {
    if (pW <= 0 || pD <= 0 || bW <= 0 || bD <= 0 || bH <= 0 || maxQty <= 0 || maxLayers <= 0) return [];
    return stackLayers(getStrategyLayerInfo(strategy, pW, pD, bW, bD), bH, maxQty, maxLayers);
}

export function calculateEfficiency(boxes, pW, pD, maxCargoHeight = null) {
    if (!boxes || boxes.length === 0 || pW <= 0 || pD <= 0) {
        return { area: 0, volume: 0, envelopeVolume: 0 };
    }

    const layer0Boxes = boxes.filter(b => b.layer === 0 || b.y === 0);
    const layer0Area = layer0Boxes.reduce((acc, b) => acc + (b.w * b.d), 0);
    const areaEff = (layer0Area / (pW * pD)) * 100;

    const totalBoxVol = boxes.reduce((acc, b) => acc + (b.w * b.d * b.h), 0);
    const maxY = Math.max(...boxes.map(b => b.y + b.h));
    const volumeEff = maxY > 0 ? (totalBoxVol / (pW * pD * maxY)) * 100 : 0;
    const envelopeVolume = maxCargoHeight && maxCargoHeight > 0
        ? (totalBoxVol / (pW * pD * maxCargoHeight)) * 100
        : volumeEff;

    return {
        area: areaEff,
        volume: volumeEff,
        envelopeVolume
    };
}
