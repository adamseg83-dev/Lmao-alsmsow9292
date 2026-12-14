import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { CrowdSilhouetteConfig, StageAdvancedConfig } from '../types';
import { parsePMXOrPMD } from './PMXParser';
import { createGlobalShaderUniforms } from './ShaderLibrary';
import type { ImportedStageAsset } from './AssetImporter';

const _tmpColorA = new THREE.Color();
const _tmpColorB = new THREE.Color();

interface MatteMetallicMaps {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  poolGlowMap: THREE.CanvasTexture;
}

function createMatteMetallicStageMaps(maxAnisotropy: number): MatteMetallicMaps {
  const size = 512;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const maxR = size * 0.5;
  const aniso = Math.max(1, Math.min(4, maxAnisotropy || 2));

  // 1. Albedo Map (SRGB): Deep satin slate center -> brushed radial rings -> metallic outer collar
  const albCanvas = document.createElement('canvas');
  albCanvas.width = size;
  albCanvas.height = size;
  const actx = albCanvas.getContext('2d')!;

  const baseGrad = actx.createRadialGradient(cx, cy, 8, cx, cy, maxR);
  baseGrad.addColorStop(0, '#c2c7d1');
  baseGrad.addColorStop(0.54, '#a7aebc');
  baseGrad.addColorStop(0.86, '#8b93a3');
  baseGrad.addColorStop(0.92, '#d8dde6');
  baseGrad.addColorStop(1, '#9ca3b3');
  actx.fillStyle = baseGrad;
  actx.fillRect(0, 0, size, size);

  // Fine matte micro-stipple & brushed radial lathe lines
  for (let r = 18; r < maxR; r += 3) {
    const isOuterBand = r > maxR * 0.89;
    actx.strokeStyle = isOuterBand
      ? r % 6 === 0
        ? 'rgba(255,255,255,0.14)'
        : 'rgba(15,18,24,0.08)'
      : r % 9 === 0
        ? 'rgba(255,255,255,0.045)'
        : 'rgba(0,0,0,0.04)';
    actx.lineWidth = isOuterBand ? 1.2 : 0.85;
    actx.beginPath();
    actx.arc(cx, cy, r, 0, Math.PI * 2);
    actx.stroke();
  }

  // Subtle architectural radial joints (8 segments in outer metallic zone)
  actx.strokeStyle = 'rgba(20, 24, 32, 0.28)';
  actx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    actx.beginPath();
    actx.moveTo(cx + Math.cos(ang) * maxR * 0.55, cy + Math.sin(ang) * maxR * 0.55);
    actx.lineTo(cx + Math.cos(ang) * maxR * 0.96, cy + Math.sin(ang) * maxR * 0.96);
    actx.stroke();
  }

  const albedoMap = new THREE.CanvasTexture(albCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = aniso;
  albedoMap.needsUpdate = true;

  // 2. Roughness Map (Linear): Matte dance disc interior vs sleek satin-metallic rings & collar
  const rghCanvas = document.createElement('canvas');
  rghCanvas.width = size;
  rghCanvas.height = size;
  const rctx = rghCanvas.getContext('2d')!;

  const rghGrad = rctx.createRadialGradient(cx, cy, 4, cx, cy, maxR);
  // High brightness = rougher (matte), darker = smoother satin metallic reflection
  rghGrad.addColorStop(0, '#c8c8c8'); // ~0.78 matte satin center
  rghGrad.addColorStop(0.52, '#bcbcbc'); // ~0.73 matte transition
  rghGrad.addColorStop(0.555, '#525252'); // ~0.32 satin metallic ring
  rghGrad.addColorStop(0.58, '#b4b4b4'); // ~0.70 matte floor
  rghGrad.addColorStop(0.88, '#a6a6a6'); // ~0.65 satin outer matte
  rghGrad.addColorStop(0.91, '#3e3e3e'); // ~0.24 polished brushed alloy collar
  rghGrad.addColorStop(1, '#585858');
  rctx.fillStyle = rghGrad;
  rctx.fillRect(0, 0, size, size);

  // Subtle matte grain variation so reflections look tactile and silky
  for (let i = 0; i < 1800; i++) {
    const rx = ((i * 733) % size);
    const ry = ((i * 499) % size);
    rctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
    rctx.fillRect(rx, ry, 2, 2);
  }

  const roughnessMap = new THREE.CanvasTexture(rghCanvas);
  roughnessMap.anisotropy = aniso;
  roughnessMap.needsUpdate = true;

  // 3. Metalness Map (Linear): Moderate satin sheen inside, rich metallic alloy on rings/trim
  const metCanvas = document.createElement('canvas');
  metCanvas.width = size;
  metCanvas.height = size;
  const mctx = metCanvas.getContext('2d')!;

  const metGrad = mctx.createRadialGradient(cx, cy, 4, cx, cy, maxR);
  metGrad.addColorStop(0, '#5a5a5a'); // ~0.35 subtle metallic sheen in matte floor
  metGrad.addColorStop(0.52, '#686868');
  metGrad.addColorStop(0.555, '#eaeaea'); // ~0.92 precision metallic inlay ring
  metGrad.addColorStop(0.58, '#727272');
  metGrad.addColorStop(0.88, '#808080');
  metGrad.addColorStop(0.91, '#f2f2f2'); // ~0.95 outer brushed alloy border
  metGrad.addColorStop(1, '#dcdcdc');
  mctx.fillStyle = metGrad;
  mctx.fillRect(0, 0, size, size);

  const metalnessMap = new THREE.CanvasTexture(metCanvas);
  metalnessMap.anisotropy = aniso;
  metalnessMap.needsUpdate = true;

  // 4. Bump Map (Linear): Subtle concentric lathe grooves for crisp light catch
  const bmpCanvas = document.createElement('canvas');
  bmpCanvas.width = size;
  bmpCanvas.height = size;
  const bctx = bmpCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  for (let r = 10; r < maxR; r += 4) {
    bctx.strokeStyle = r % 8 === 0 ? 'rgba(210,210,210,0.22)' : 'rgba(60,60,60,0.20)';
    bctx.lineWidth = 1;
    bctx.beginPath();
    bctx.arc(cx, cy, r, 0, Math.PI * 2);
    bctx.stroke();
  }
  const bumpMap = new THREE.CanvasTexture(bmpCanvas);
  bumpMap.anisotropy = aniso;
  bumpMap.needsUpdate = true;

  // 5. Center Floor Light Pool Halo (256x256 for low RAM)
  const pSize = 256;
  const poolCanvas = document.createElement('canvas');
  poolCanvas.width = pSize;
  poolCanvas.height = pSize;
  const pctx = poolCanvas.getContext('2d')!;
  const pGrad = pctx.createRadialGradient(pSize * 0.5, pSize * 0.5, 4, pSize * 0.5, pSize * 0.5, pSize * 0.5);
  pGrad.addColorStop(0, 'rgba(255,255,255,0.65)');
  pGrad.addColorStop(0.32, 'rgba(255,255,255,0.28)');
  pGrad.addColorStop(0.68, 'rgba(255,255,255,0.06)');
  pGrad.addColorStop(1, 'rgba(255,255,255,0)');
  pctx.fillStyle = pGrad;
  pctx.fillRect(0, 0, pSize, pSize);

  const poolGlowMap = new THREE.CanvasTexture(poolCanvas);
  poolGlowMap.colorSpace = THREE.SRGBColorSpace;
  poolGlowMap.needsUpdate = true;

  return { albedoMap, roughnessMap, metalnessMap, bumpMap, poolGlowMap };
}

export class StageBuilder {
  stageGroup = new THREE.Group();
  floorGroup = new THREE.Group();
  importedStageGroup = new THREE.Group();

  floorMesh: THREE.Mesh;
  private plinthMesh: THREE.Mesh;
  private bezelRingMesh: THREE.Mesh;
  private inlayRingMesh: THREE.Mesh;
  private rimGlowMesh: THREE.Mesh;
  private floorPoolMesh: THREE.Mesh;
  private neonStripMesh: THREE.Mesh;
  private reflectorFloor: Reflector | null = null;

  private maps: MatteMetallicMaps;
  private currentRadius = 4.4;
  private currentPlinthHeight = 0.16;
  private currentReflective = 0.36;

  private isSoftwareGl: boolean;
  private isMobileDevice: boolean;
  private stageShaderApplier = false;
  private baseFloorOpacity = 0.8;
  private baseFloorTransparent = true;
  private basePoolOpacity = 0.52;
  private lastUndersideFade = 1.0;

  constructor(isSoftwareGl: boolean, isMobileDevice = false, maxAnisotropy = 4) {
    this.isSoftwareGl = isSoftwareGl;
    this.isMobileDevice = isMobileDevice;
    this.stageGroup.name = 'PentasCircularStage';

    this.maps = createMatteMetallicStageMaps(maxAnisotropy);

    // 1. Main circular dance floor (top surface sits right at y = 0.002 so model feet meet floor cleanly)
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x191c24,
      map: this.maps.albedoMap,
      roughnessMap: this.maps.roughnessMap,
      metalnessMap: this.maps.metalnessMap,
      bumpMap: this.maps.bumpMap,
      bumpScale: 0.003,
      roughness: 0.6,
      metalness: 0.64,
      envMapIntensity: 1.15,
      transparent: true,
      opacity: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.floorMesh = new THREE.Mesh(new THREE.CircleGeometry(4.4, 64), floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.y = 0.002;
    this.floorMesh.receiveShadow = false;
    this.floorGroup.add(this.floorMesh);

    // 2. Architectural circular stepped plinth underneath y = 0
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x12141a,
      roughness: 0.44,
      metalness: 0.78,
      envMapIntensity: 1.0,
    });
    this.plinthMesh = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.58, 0.16, 64, 1, false), plinthMat);
    this.plinthMesh.position.y = -0.003 - 0.16 * 0.5;
    this.floorGroup.add(this.plinthMesh);

    // 3. Brushed metallic outer collar ring
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0xd4d8e0,
      roughness: 0.24,
      metalness: 0.92,
      envMapIntensity: 1.35,
    });
    this.bezelRingMesh = new THREE.Mesh(new THREE.RingGeometry(4.4 * 0.956, 4.4 * 1.004, 64), bezelMat);
    this.bezelRingMesh.rotation.x = -Math.PI / 2;
    this.bezelRingMesh.position.y = 0.0035;
    this.floorGroup.add(this.bezelRingMesh);

    // 4. Inner precision metallic inlay ring framing the center dance zone
    const inlayMat = new THREE.MeshStandardMaterial({
      color: 0xd4d8e0,
      roughness: 0.26,
      metalness: 0.9,
      envMapIntensity: 1.25,
    });
    this.inlayRingMesh = new THREE.Mesh(new THREE.RingGeometry(4.4 * 0.54, 4.4 * 0.551, 64), inlayMat);
    this.inlayRingMesh.rotation.x = -Math.PI / 2;
    this.inlayRingMesh.position.y = 0.0032;
    this.floorGroup.add(this.inlayRingMesh);

    // 5. Recessed subtle rim glow accent ring
    const rimGlowMat = new THREE.MeshStandardMaterial({
      color: 0xe5e7eb,
      emissive: new THREE.Color(0xe5e7eb),
      emissiveIntensity: 0.72,
      roughness: 0.3,
      metalness: 0.4,
    });
    this.rimGlowMesh = new THREE.Mesh(new THREE.RingGeometry(4.4 * 0.946, 4.4 * 0.955, 64), rimGlowMat);
    this.rimGlowMesh.rotation.x = -Math.PI / 2;
    this.rimGlowMesh.position.y = 0.004;
    this.floorGroup.add(this.rimGlowMesh);

    // 6. Soft center spotlight halo pool right underneath dancer at (0, 0, 0)
    const poolMat = new THREE.MeshBasicMaterial({
      color: 0xfffbf5,
      map: this.maps.poolGlowMap,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.floorPoolMesh = new THREE.Mesh(new THREE.CircleGeometry(4.4 * 0.72, 48), poolMat);
    this.floorPoolMesh.rotation.x = -Math.PI / 2;
    this.floorPoolMesh.position.y = 0.0028;
    this.floorGroup.add(this.floorPoolMesh);

    // 7. Animated glowing neon stage rim strip
    const neonMat = new THREE.MeshStandardMaterial({
      color: 0x00f2fe,
      emissive: new THREE.Color(0x00f2fe),
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: 0.9,
    });
    this.neonStripMesh = new THREE.Mesh(new THREE.RingGeometry(4.4 * 1.008, 4.4 * 1.025, 64), neonMat);
    this.neonStripMesh.rotation.x = -Math.PI / 2;
    this.neonStripMesh.position.y = 0.0045;
    this.floorGroup.add(this.neonStripMesh);

    this.stageGroup.add(this.floorGroup);
    this.stageGroup.add(this.importedStageGroup);

    this.rebuildStageMeshes(4.4, 0.16, 0.36);
  }

  private rebuildStageMeshes(radius: number, plinthHeight: number, reflection: number) {
    this.currentRadius = radius;
    this.currentPlinthHeight = plinthHeight;
    this.currentReflective = reflection;

    // Update circular floor disc
    this.floorMesh.geometry.dispose();
    this.floorMesh.geometry = new THREE.CircleGeometry(radius, 64);

    // Update circular stepped plinth
    this.plinthMesh.geometry.dispose();
    this.plinthMesh.geometry = new THREE.CylinderGeometry(
      radius,
      radius * 1.045,
      plinthHeight,
      64,
      1,
      false
    );
    this.plinthMesh.position.y = -0.003 - plinthHeight * 0.5;

    // Update metallic rings & center pool
    this.bezelRingMesh.geometry.dispose();
    this.bezelRingMesh.geometry = new THREE.RingGeometry(radius * 0.956, radius * 1.004, 64);

    this.inlayRingMesh.geometry.dispose();
    this.inlayRingMesh.geometry = new THREE.RingGeometry(radius * 0.54, radius * 0.551, 64);

    this.rimGlowMesh.geometry.dispose();
    this.rimGlowMesh.geometry = new THREE.RingGeometry(radius * 0.946, radius * 0.955, 64);

    this.floorPoolMesh.geometry.dispose();
    this.floorPoolMesh.geometry = new THREE.CircleGeometry(radius * 0.72, 48);

    this.neonStripMesh.geometry.dispose();
    this.neonStripMesh.geometry = new THREE.RingGeometry(radius * 1.008, radius * 1.025, 64);

    // Planar matte-blended Reflector (4GB RAM / mobile safe: 256px on phones, 512px desktop, disabled on software WebGL)
    if (this.reflectorFloor) {
      this.floorGroup.remove(this.reflectorFloor);
      this.reflectorFloor.geometry.dispose();
      this.reflectorFloor.dispose();
      this.reflectorFloor = null;
    }

    const floorMat = this.floorMesh.material as THREE.MeshStandardMaterial;
    const effectiveReflection = this.isSoftwareGl ? 0 : THREE.MathUtils.clamp(reflection, 0, 0.85);

    if (effectiveReflection > 0.02) {
      const texRes = this.isMobileDevice ? 256 : 512;
      this.reflectorFloor = new Reflector(new THREE.CircleGeometry(radius * 0.955, 48), {
        clipBias: 0.003,
        textureWidth: texRes,
        textureHeight: texRes,
        color: 0x626b7a,
      });
      this.reflectorFloor.rotation.x = -Math.PI / 2;
      this.reflectorFloor.position.y = -0.0015;
      this.floorGroup.add(this.reflectorFloor);
      this.floorMesh.position.y = 0.002;
      // Blend translucent matte-metallic disc over reflector so reflection looks softly diffused & satin-stylish
      this.baseFloorTransparent = true;
      this.baseFloorOpacity = THREE.MathUtils.clamp(1.0 - effectiveReflection * 0.58, 0.42, 0.98);
      floorMat.transparent = true;
      floorMat.opacity = this.baseFloorOpacity;
    } else {
      this.floorMesh.position.y = 0.001;
      this.baseFloorTransparent = false;
      this.baseFloorOpacity = 1.0;
      floorMat.transparent = false;
      floorMat.opacity = 1.0;
    }
    floorMat.needsUpdate = true;
  }

  applyConfig(cfg: StageAdvancedConfig, _crowd: CrowdSilhouetteConfig, stageShaderApplier: boolean) {
    this.stageShaderApplier = stageShaderApplier;

    const targetRadius = THREE.MathUtils.clamp(cfg.floorSize, 2.2, 10.0);
    const targetPlinth = THREE.MathUtils.clamp(cfg.plinthHeight, 0.05, 0.65);

    if (
      Math.abs(this.currentRadius - targetRadius) > 0.03 ||
      Math.abs(this.currentPlinthHeight - targetPlinth) > 0.01 ||
      Math.abs(this.currentReflective - cfg.reflectiveReflection) > 0.02
    ) {
      this.rebuildStageMeshes(targetRadius, targetPlinth, cfg.reflectiveReflection);
    }

    this.floorGroup.visible = cfg.floorEnabled;

    const floorMat = this.floorMesh.material as THREE.MeshStandardMaterial;
    _tmpColorA.set(cfg.floorColor);
    floorMat.color.copy(_tmpColorA);
    floorMat.roughness = THREE.MathUtils.clamp(cfg.matteRoughness, 0.15, 0.98);
    floorMat.metalness = THREE.MathUtils.clamp(
      this.stageShaderApplier ? Math.max(cfg.metallicStrength, 0.72) : cfg.metallicStrength,
      0.0,
      1.0
    );
    floorMat.envMapIntensity = THREE.MathUtils.clamp(cfg.envReflectionIntensity, 0.1, 2.5);
    if (this.stageShaderApplier) {
      floorMat.emissive.copy(_tmpColorA).multiplyScalar(0.16);
    } else {
      floorMat.emissive.setHex(0x000000);
    }

    const plinthMat = this.plinthMesh.material as THREE.MeshStandardMaterial;
    plinthMat.color.copy(_tmpColorA).multiplyScalar(0.75);
    plinthMat.metalness = THREE.MathUtils.clamp(0.45 + cfg.metallicStrength * 0.45, 0.2, 0.95);
    plinthMat.roughness = THREE.MathUtils.clamp(0.28 + cfg.matteRoughness * 0.3, 0.2, 0.85);
    plinthMat.envMapIntensity = THREE.MathUtils.clamp(cfg.envReflectionIntensity * 0.9, 0.1, 2.2);

    _tmpColorB.set(cfg.metallicTrimColor);
    const bezelMat = this.bezelRingMesh.material as THREE.MeshStandardMaterial;
    bezelMat.color.copy(_tmpColorB);
    bezelMat.metalness = THREE.MathUtils.clamp(0.65 + cfg.metallicStrength * 0.33, 0.4, 0.98);
    bezelMat.roughness = THREE.MathUtils.clamp(0.14 + cfg.matteRoughness * 0.22, 0.1, 0.55);
    bezelMat.envMapIntensity = THREE.MathUtils.clamp(cfg.envReflectionIntensity * 1.2, 0.2, 2.5);

    const inlayMat = this.inlayRingMesh.material as THREE.MeshStandardMaterial;
    inlayMat.color.copy(_tmpColorB);
    inlayMat.metalness = bezelMat.metalness;
    inlayMat.roughness = bezelMat.roughness;
    inlayMat.envMapIntensity = bezelMat.envMapIntensity;

    // Rim Glow Ring
    this.rimGlowMesh.visible = cfg.floorEnabled && cfg.rimGlowEnabled && cfg.rimGlowIntensity > 0.01;
    const rimMat = this.rimGlowMesh.material as THREE.MeshStandardMaterial;
    rimMat.color.set(cfg.rimGlowColor);
    rimMat.emissive.set(cfg.rimGlowColor);
    rimMat.emissiveIntensity = THREE.MathUtils.clamp(cfg.rimGlowIntensity, 0, 2.5);

    // Center Floor Spotlight Pool Halo
    this.floorPoolMesh.visible = cfg.floorEnabled && cfg.floorPoolGlow > 0.01;
    const poolMat = this.floorPoolMesh.material as THREE.MeshBasicMaterial;
    poolMat.color.set(cfg.spotLightColor);
    this.basePoolOpacity = THREE.MathUtils.clamp(cfg.floorPoolGlow * 0.52, 0, 0.85);
    poolMat.opacity = this.basePoolOpacity;

    // Animated Neon Stage Rim Strip
    this.neonStripMesh.visible = cfg.floorEnabled && cfg.neonLightsEnabled && cfg.neonGlowIntensity > 0.01;
    const neonMat = this.neonStripMesh.material as THREE.MeshStandardMaterial;
    neonMat.color.set(cfg.neonColor);
    neonMat.emissive.set(cfg.neonColor);
    this.lastUndersideFade = -1; // Force sync on next updateCameraView
  }

  updateCameraView(cameraY: number, cfg: StageAdvancedConfig) {
    if (!cfg.floorEnabled) {
      this.floorGroup.visible = false;
      return;
    }

    let fade = 1.0;
    if (cfg.undersideTransparent) {
      const fadeH = THREE.MathUtils.clamp(cfg.undersideFadeHeight ?? 0.18, 0.02, 0.6);
      const t = THREE.MathUtils.clamp((cameraY + 0.02) / (fadeH + 0.02), 0, 1);
      fade = t * t * (3 - 2 * t);
    }

    if (Math.abs(fade - this.lastUndersideFade) < 0.008) return;
    this.lastUndersideFade = fade;

    if (fade <= 0.02) {
      // Completely hide floor + plinth + planar reflector so 360° under-views are crisp & zero GPU waste
      this.floorGroup.visible = false;
      if (this.reflectorFloor) this.reflectorFloor.visible = false;
      return;
    }

    this.floorGroup.visible = true;
    const isFading = fade < 0.99;

    if (this.reflectorFloor) {
      // Planar reflection only renders above stage floor surface (cameraY > 0.05)
      this.reflectorFloor.visible = cameraY > 0.05;
    }

    const floorMat = this.floorMesh.material as THREE.MeshStandardMaterial;
    const plinthMat = this.plinthMesh.material as THREE.MeshStandardMaterial;
    const bezelMat = this.bezelRingMesh.material as THREE.MeshStandardMaterial;
    const inlayMat = this.inlayRingMesh.material as THREE.MeshStandardMaterial;
    const rimMat = this.rimGlowMesh.material as THREE.MeshStandardMaterial;
    const poolMat = this.floorPoolMesh.material as THREE.MeshBasicMaterial;

    const targetFloorTrans = this.baseFloorTransparent || isFading;
    if (floorMat.transparent !== targetFloorTrans) {
      floorMat.transparent = targetFloorTrans;
      floorMat.needsUpdate = true;
    }
    floorMat.depthWrite = !isFading;
    floorMat.opacity = this.baseFloorOpacity * fade;

    if (plinthMat.transparent !== isFading) {
      plinthMat.transparent = isFading;
      plinthMat.needsUpdate = true;
    }
    plinthMat.depthWrite = !isFading;
    plinthMat.opacity = fade;

    if (bezelMat.transparent !== isFading) {
      bezelMat.transparent = isFading;
      bezelMat.needsUpdate = true;
    }
    bezelMat.depthWrite = !isFading;
    bezelMat.opacity = fade;

    if (inlayMat.transparent !== isFading) {
      inlayMat.transparent = isFading;
      inlayMat.needsUpdate = true;
    }
    inlayMat.depthWrite = !isFading;
    inlayMat.opacity = fade;

    if (rimMat.transparent !== isFading) {
      rimMat.transparent = isFading;
      rimMat.needsUpdate = true;
    }
    rimMat.depthWrite = !isFading;
    rimMat.opacity = fade;

    const neonMat = this.neonStripMesh.material as THREE.MeshStandardMaterial;
    if (neonMat.transparent !== isFading) {
      neonMat.transparent = isFading;
      neonMat.needsUpdate = true;
    }
    neonMat.depthWrite = !isFading;
    neonMat.opacity = 0.95 * fade;

    poolMat.opacity = this.basePoolOpacity * fade;
  }

  updateFrame(
    _dt: number,
    nowSec: number,
    cfg: StageAdvancedConfig,
    _crowd: CrowdSilhouetteConfig,
    audioEnergy: { bass: number; mid: number },
    isPlaying: boolean
  ) {
    if (cfg.floorEnabled && cfg.neonLightsEnabled && this.neonStripMesh.visible) {
      const neonMat = this.neonStripMesh.material as THREE.MeshStandardMaterial;
      const pulse = Math.sin(nowSec * (cfg.neonPulseSpeed || 1.2) * Math.PI * 2) * 0.4 + 0.6;
      const audioBoost = isPlaying ? audioEnergy.bass * 0.55 + audioEnergy.mid * 0.25 : 0;
      const intensity = (cfg.neonGlowIntensity || 1.5) * (pulse + audioBoost);
      neonMat.emissiveIntensity = THREE.MathUtils.clamp(intensity, 0, 10.0);
    }
  }

  async loadImportedStage(asset: ImportedStageAsset): Promise<string> {
    this.clearImportedStage();

    let loadedObj: THREE.Object3D | null = null;
    if (asset.kind === 'glb') {
      const loader = new GLTFLoader();
      const gltf = await loader.parseAsync(asset.buffer, '');
      loadedObj = gltf.scene;
    } else if (asset.kind === 'obj') {
      const text = new TextDecoder('utf-8').decode(asset.buffer);
      const loader = new OBJLoader();
      loadedObj = loader.parse(text);
    } else {
      const u = createGlobalShaderUniforms();
      const m = parsePMXOrPMD(asset.buffer, asset.name, asset.textures, u);
      loadedObj = m.root;
    }

    if (!loadedObj) {
      throw new Error('Stage file contained no renderable geometry.');
    }

    const box = new THREE.Box3().setFromObject(loadedObj);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxHoriz = Math.max(size.x, size.z, 1);
    if (maxHoriz > 28) {
      const scale = 20 / maxHoriz;
      loadedObj.scale.multiplyScalar(scale);
      box.setFromObject(loadedObj);
      box.getCenter(center);
    }
    loadedObj.position.x -= center.x;
    loadedObj.position.z -= center.z;
    loadedObj.position.y -= box.min.y;

    this.importedStageGroup.add(loadedObj);
    return `Imported 3D stage "${asset.name}"`;
  }

  clearImportedStage() {
    while (this.importedStageGroup.children.length > 0) {
      const obj = this.importedStageGroup.children[0];
      this.importedStageGroup.remove(obj);
      obj.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        }
      });
    }
  }

  private savedOverlayVis = {
    pool: false,
    reflector: false,
  };

  setDepthMaskOverlayHidden(hidden: boolean) {
    if (hidden) {
      this.savedOverlayVis.pool = this.floorPoolMesh.visible;
      this.savedOverlayVis.reflector = this.reflectorFloor ? this.reflectorFloor.visible : false;
      this.floorPoolMesh.visible = false;
      if (this.reflectorFloor) this.reflectorFloor.visible = false;
    } else {
      this.floorPoolMesh.visible = this.savedOverlayVis.pool;
      if (this.reflectorFloor) this.reflectorFloor.visible = this.savedOverlayVis.reflector;
    }
  }

  dispose() {
    this.clearImportedStage();
    if (this.reflectorFloor) {
      this.reflectorFloor.geometry.dispose();
      this.reflectorFloor.dispose();
      this.reflectorFloor = null;
    }
    this.floorMesh.geometry.dispose();
    (this.floorMesh.material as THREE.Material).dispose();
    this.plinthMesh.geometry.dispose();
    (this.plinthMesh.material as THREE.Material).dispose();
    this.bezelRingMesh.geometry.dispose();
    (this.bezelRingMesh.material as THREE.Material).dispose();
    this.inlayRingMesh.geometry.dispose();
    (this.inlayRingMesh.material as THREE.Material).dispose();
    this.rimGlowMesh.geometry.dispose();
    (this.rimGlowMesh.material as THREE.Material).dispose();
    this.floorPoolMesh.geometry.dispose();
    (this.floorPoolMesh.material as THREE.Material).dispose();
    this.neonStripMesh.geometry.dispose();
    (this.neonStripMesh.material as THREE.Material).dispose();

    this.maps.albedoMap.dispose();
    this.maps.roughnessMap.dispose();
    this.maps.metalnessMap.dispose();
    this.maps.bumpMap.dispose();
    this.maps.poolGlowMap.dispose();
  }
}
