// Pallet and strategy definitions

export const DEFAULT_PALLET_HEIGHT = 144; // mm

export const PALLETS = {
    eur1: { name: 'EUR Pallet (EPAL 1)', length: 1200, width: 800, height: DEFAULT_PALLET_HEIGHT, maxWeight: 1000 },
    eur2: { name: 'EUR Pallet 2 (EPAL 2)', length: 1200, width: 1000, height: DEFAULT_PALLET_HEIGHT, maxWeight: 1500 },
    eur3: { name: 'EUR Pallet 3 (EPAL 3)', length: 1200, width: 1200, height: DEFAULT_PALLET_HEIGHT, maxWeight: 1500 },
    us: { name: 'US Pallet 48x40', length: 1219, width: 1016, height: DEFAULT_PALLET_HEIGHT, maxWeight: 2000 },
    asian: { name: 'Asian Pallet', length: 1100, width: 1100, height: DEFAULT_PALLET_HEIGHT, maxWeight: 1500 }
};

export const SCALE_FACTOR = 0.001; // Convert mm to meters

export const STRATEGIES = [
    { name: 'Tối ưu (Hỗn hợp)', shortName: 'Tối ưu', key: 'optimized' },
    { name: 'Lưới (Tự xoay)', shortName: 'Lưới', key: 'grid' },
    { name: 'Xoay (Pinwheel)', shortName: 'Xoay', key: 'pinwheel-center' },
    { name: 'Gạch (Chống trượt)', shortName: 'Gạch', key: 'brick' },
    { name: 'Đan xen (Xoay 90°)', shortName: 'Đan xen', key: 'cross' }
];

export const COLORS = {
    normal: 0x3b82f6,
    rotated: 0x10b981,
    normalAlt: 0x2563eb,
    rotatedAlt: 0x059669
};
