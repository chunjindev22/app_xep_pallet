import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SCALE_FACTOR, DEFAULT_PALLET_HEIGHT } from './constants.js';

export class SceneManager {
    constructor(container) {
        this.container = container;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.animationFrameId = null;
        this.resizeObserver = null;
        this._boundOnResize = () => this.onResize();
        this.currentPallet = null;
        this.currentStackHeight = 0.5;
        this.cameraMode = 'iso';
        this.init();
    }

    init() {
        const width = Math.max(this.container.clientWidth || 600, 100);
        const height = Math.max(this.container.clientHeight || 420, 100);

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xf1f5f9);

        this.camera = new THREE.PerspectiveCamera(45, width / height, 0.05, 100);
        this.camera.position.set(2.0, 1.8, 2.0);

        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance'
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.renderer.setSize(width, height);
        this.renderer.shadowMap.enabled = false;
        this.container.appendChild(this.renderer.domElement);

        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.08;
        this.controls.enableRotate = true;
        this.controls.enableZoom = true;
        this.controls.enablePan = true;
        this.controls.maxPolarAngle = Math.PI / 2 - 0.02;
        this.controls.minDistance = 0.4;
        this.controls.maxDistance = 18;

        const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.9);
        this.scene.add(hemiLight);

        const mainLight = new THREE.DirectionalLight(0xffffff, 0.8);
        mainLight.position.set(4, 8, 5);
        this.scene.add(mainLight);

        const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.35);
        fillLight.position.set(-4, 5, -4);
        this.scene.add(fillLight);

        const gridHelper = new THREE.GridHelper(4, 20, 0xcbd5e1, 0xe2e8f0);
        this.scene.add(gridHelper);

        window.addEventListener('resize', this._boundOnResize);
        if (typeof ResizeObserver !== 'undefined') {
            this.resizeObserver = new ResizeObserver(() => this.onResize());
            this.resizeObserver.observe(this.container);
        }

        this.animate();
    }

    clearScene() {
        if (!this.scene) return;
        const objectsToRemove = this.scene.children.filter(child => child.userData && child.userData.removable);
        const disposedGeometries = new Set();
        const disposedMaterials = new Set();

        for (const obj of objectsToRemove) {
            this.scene.remove(obj);
            obj.traverse(node => {
                if (node.geometry && !disposedGeometries.has(node.geometry)) {
                    node.geometry.dispose();
                    disposedGeometries.add(node.geometry);
                }
                if (node.material) {
                    const materials = Array.isArray(node.material) ? node.material : [node.material];
                    for (const mat of materials) {
                        if (mat && !disposedMaterials.has(mat)) {
                            mat.dispose();
                            disposedMaterials.add(mat);
                        }
                    }
                }
            });
        }
    }

    createPallet(pallet) {
        const pL = pallet.length * SCALE_FACTOR;
        const pW = pallet.width * SCALE_FACTOR;
        const pH = (pallet.height || DEFAULT_PALLET_HEIGHT) * SCALE_FACTOR;

        const isPaper = /giấy|paper/i.test(pallet.name || '');
        const topColor = isPaper ? 0xd6b892 : 0xc6935e;
        const supportColor = isPaper ? 0xc4a278 : 0xa1703e;

        const group = new THREE.Group();
        group.userData.removable = true;

        const topMat = new THREE.MeshLambertMaterial({ color: topColor });
        const supportMat = new THREE.MeshLambertMaterial({ color: supportColor });
        const edgeMat = new THREE.LineBasicMaterial({ color: 0x6b4423, transparent: true, opacity: 0.45 });

        const deckH = pH * 0.18;
        const stringerH = pH * 0.64;

        // Top deck planks (6 planks along length)
        const topPlankCount = 6;
        const plankW = (pW / topPlankCount) * 0.82;
        const topPlankGeo = new THREE.BoxGeometry(pL, deckH, plankW);
        for (let i = 0; i < topPlankCount; i++) {
            const z = -pW / 2 + (pW / topPlankCount) * (i + 0.5);
            const plank = new THREE.Mesh(topPlankGeo, topMat);
            plank.position.set(0, pH - deckH / 2, z);
            group.add(plank);
        }

        // 3 longitudinal stringers
        const stringerW = Math.min(0.09, pW * 0.1);
        const stringerGeo = new THREE.BoxGeometry(pL, stringerH, stringerW);
        const stringerOffsets = [-pW / 2 + stringerW / 2, 0, pW / 2 - stringerW / 2];
        for (const z of stringerOffsets) {
            const stringer = new THREE.Mesh(stringerGeo, supportMat);
            stringer.position.set(0, pH * 0.5, z);
            group.add(stringer);
        }

        // Bottom deck planks (3 planks along length)
        const bottomPlankW = Math.min(0.11, pW * 0.14);
        const bottomPlankGeo = new THREE.BoxGeometry(pL, deckH, bottomPlankW);
        const bottomOffsets = [-pW / 2 + bottomPlankW / 2, 0, pW / 2 - bottomPlankW / 2];
        for (const z of bottomOffsets) {
            const plank = new THREE.Mesh(bottomPlankGeo, supportMat);
            plank.position.set(0, deckH / 2, z);
            group.add(plank);
        }

        // Outer pallet footprint outline
        const boundsGeo = new THREE.BoxGeometry(pL, pH, pW);
        const boundsEdges = new THREE.EdgesGeometry(boundsGeo);
        boundsGeo.dispose();
        const boundsWire = new THREE.LineSegments(boundsEdges, edgeMat);
        boundsWire.position.set(0, pH / 2, 0);
        group.add(boundsWire);

        this.scene.add(group);
    }

    createHeightLimitCage(pallet, maxHeightMm, includePalletHeight = true) {
        if (!maxHeightMm || maxHeightMm <= 0) return;
        const pH = pallet.height || DEFAULT_PALLET_HEIGHT;
        const cageHeightMm = includePalletHeight ? maxHeightMm : (maxHeightMm + pH);
        if (cageHeightMm <= pH) return;

        const pL = pallet.length * SCALE_FACTOR;
        const pW = pallet.width * SCALE_FACTOR;
        const cH = cageHeightMm * SCALE_FACTOR;

        const cageGeo = new THREE.BoxGeometry(pL, cH, pW);
        const cageEdges = new THREE.EdgesGeometry(cageGeo);
        cageGeo.dispose();

        const cageMat = new THREE.LineDashedMaterial({
            color: 0xef4444,
            dashSize: 0.06,
            gapSize: 0.04,
            transparent: true,
            opacity: 0.55
        });

        const cage = new THREE.LineSegments(cageEdges, cageMat);
        cage.computeLineDistances();
        cage.position.set(0, cH / 2, 0);
        cage.userData.removable = true;
        this.scene.add(cage);
    }

    renderPacking(pallet, boxes = [], options = {}) {
        if (!this.scene || !pallet) return;

        const {
            showHeightCage = false,
            maxHeight = 0,
            includePalletHeight = true,
            fitCamera = false
        } = options;

        this.clearScene();
        this.createPallet(pallet);

        if (showHeightCage && maxHeight > 0) {
            this.createHeightLimitCage(pallet, maxHeight, includePalletHeight);
        }

        const pH = pallet.height || DEFAULT_PALLET_HEIGHT;
        const boxMaterials = new Map();
        const edgeMat = new THREE.LineBasicMaterial({ color: 0x1e293b });
        const geoCache = new Map();

        let maxTopY = pH;

        for (const box of boxes) {
            const hex = box.color || 0x3b82f6;
            let mat = boxMaterials.get(hex);
            if (!mat) {
                mat = new THREE.MeshLambertMaterial({ color: hex });
                boxMaterials.set(hex, mat);
            }

            const geoKey = `${box.w}_${box.h}_${box.d}`;
            let pair = geoCache.get(geoKey);
            if (!pair) {
                const geometry = new THREE.BoxGeometry(
                    box.w * SCALE_FACTOR,
                    box.h * SCALE_FACTOR,
                    box.d * SCALE_FACTOR
                );
                const edges = new THREE.EdgesGeometry(geometry);
                pair = { geometry, edges };
                geoCache.set(geoKey, pair);
            }

            const mesh = new THREE.Mesh(pair.geometry, mat);
            const posX = (box.x + box.w / 2 - pallet.length / 2) * SCALE_FACTOR;
            const posY = (box.y + box.h / 2 + pH) * SCALE_FACTOR;
            const posZ = (box.z + box.d / 2 - pallet.width / 2) * SCALE_FACTOR;

            mesh.position.set(posX, posY, posZ);
            mesh.userData.removable = true;
            this.scene.add(mesh);

            const line = new THREE.LineSegments(pair.edges, edgeMat);
            line.position.copy(mesh.position);
            line.userData.removable = true;
            this.scene.add(line);

            const boxTop = box.y + box.h + pH;
            if (boxTop > maxTopY) maxTopY = boxTop;
        }

        const cageTotalMm = (showHeightCage && maxHeight > 0)
            ? (includePalletHeight ? maxHeight : maxHeight + pH)
            : 0;
        const framingHeightMm = Math.max(maxTopY, cageTotalMm * 0.75, 450);

        this.currentPallet = pallet;
        this.currentStackHeight = framingHeightMm * SCALE_FACTOR;

        if (fitCamera) {
            this.setCameraView(this.cameraMode);
        }
    }

    setCameraView(mode = 'iso') {
        this.cameraMode = mode;
        if (!this.camera || !this.controls) return;

        const pL = (this.currentPallet?.length || 1200) * SCALE_FACTOR;
        const pW = (this.currentPallet?.width || 1000) * SCALE_FACTOR;
        const stackH = Math.max(this.currentStackHeight || 0.8, 0.5);
        const centerY = stackH * 0.48;
        const dist = Math.max(pL, pW, stackH) * 1.55;

        this.controls.target.set(0, centerY, 0);

        switch (mode) {
            case 'top':
                this.controls.target.set(0, 0, 0);
                this.camera.position.set(0, Math.max(pL, pW, stackH) * 1.65, 0.001);
                break;
            case 'front':
                this.camera.position.set(0, centerY + 0.15, dist * 1.15);
                break;
            case 'side':
                this.camera.position.set(dist * 1.15, centerY + 0.15, 0);
                break;
            case 'iso':
            default:
                this.camera.position.set(dist * 0.88, centerY + dist * 0.65, dist * 0.92);
                break;
        }

        this.controls.update();
    }

    animate() {
        this.animationFrameId = requestAnimationFrame(() => this.animate());
        if (this.controls) this.controls.update();
        if (this.renderer && this.scene && this.camera) {
            this.renderer.render(this.scene, this.camera);
        }
    }

    onResize() {
        if (!this.container || !this.camera || !this.renderer) return;
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        if (width <= 0 || height <= 0) return;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    dispose() {
        if (this.animationFrameId !== null) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
        window.removeEventListener('resize', this._boundOnResize);
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
            this.resizeObserver = null;
        }
        this.clearScene();
        if (this.controls) {
            this.controls.dispose();
            this.controls = null;
        }
        if (this.renderer) {
            this.renderer.dispose();
            if (this.renderer.domElement && this.renderer.domElement.parentNode) {
                this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
            }
            this.renderer = null;
        }
    }
}
