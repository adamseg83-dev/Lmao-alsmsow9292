import * as THREE from 'three';
import {
  BodyProportions,
  BulletCustomPreset,
  BulletMMDPhysicsConfig,
  BulletMMDPresetId,
  BulletTelemetry,
  JigglePartToggles,
  LoadedMMDModel,
  PMXJointData,
  PMXRigidBodyData,
  TapJiggleZone,
} from '../types';
import { JiggleShaderUniforms } from './ShaderLibrary';
import { clonePartOverrides } from './ZZZPhysicsEngine';
import { isBreastBone, isGluteBone } from './PMXParser';

const STORAGE_KEY_BULLET_PHYSICS = 'mmd_studio_bullet_physics_v1';
const STORAGE_KEY_BULLET_CUSTOM_PRESETS = 'mmd_studio_bullet_custom_presets_v1';

export type BulletBodyCategory =
  | 'body_collider'
  | 'hair'
  | 'skirt'
  | 'tail_ribbon'
  | 'accessory'
  | 'boob'
  | 'ass';

// Pre-allocated math scratch objects (zero per-frame heap allocations on 4GB phones)
const _m4A = new THREE.Matrix4();
const _m4B = new THREE.Matrix4();
const _m4ParentInv = new THREE.Matrix4();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _v5 = new THREE.Vector3();
const _v6 = new THREE.Vector3();
const _capA0 = new THREE.Vector3();
const _capA1 = new THREE.Vector3();
const _capB0 = new THREE.Vector3();
const _capB1 = new THREE.Vector3();
const _boxLocal = new THREE.Vector3();
const _boxClamped = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _qFrameA = new THREE.Quaternion();
const _qFrameB = new THREE.Quaternion();
const _qRel = new THREE.Quaternion();
const _qDelta = new THREE.Quaternion();
const _qInv = new THREE.Quaternion();
const _e1 = new THREE.Euler(0, 0, 0, 'XYZ');
const _scaleOne = new THREE.Vector3(1, 1, 1);
const _rootPos = new THREE.Vector3();
const _rootQuat = new THREE.Quaternion();
const _chestPos = new THREE.Vector3();
const _chestQuat = new THREE.Quaternion();
const _hipPos = new THREE.Vector3();
const _hipQuat = new THREE.Quaternion();
const _chestInvQ = new THREE.Quaternion();
const _hipInvQ = new THREE.Quaternion();
const _localAccel = new THREE.Vector3();
const _localAngVel = new THREE.Vector3();
// Scratch for Segment-Segment collision & Hand-Body Anti-Clipping (Zero GC)
const _segP = new THREE.Vector3();
const _segQ = new THREE.Vector3();
const _segD1 = new THREE.Vector3();
const _segD2 = new THREE.Vector3();
const _segR = new THREE.Vector3();
const _armP0 = new THREE.Vector3();
const _armP1 = new THREE.Vector3();
const _armP2 = new THREE.Vector3();
const _armTip = new THREE.Vector3();
const _armDirA = new THREE.Vector3();
const _armDirB = new THREE.Vector3();
const _pushBest = new THREE.Vector3();
const _colA = new THREE.Vector3();
const _colB = new THREE.Vector3();
const _colC = new THREE.Vector3();
const _colD = new THREE.Vector3();
const _thighL0 = new THREE.Vector3();
const _thighL1 = new THREE.Vector3();
const _thighR0 = new THREE.Vector3();
const _thighR1 = new THREE.Vector3();
const _boobL = new THREE.Vector3();
const _boobR = new THREE.Vector3();
const _headP = new THREE.Vector3();

export const BULLET_PRESETS: Record<
  BulletMMDPresetId,
  {
    label: string;
    summary: string;
    values: Omit<BulletMMDPhysicsConfig, 'enabled' | 'presetId' | 'parts'>;
  }
> = {
  pc_mmd_default: {
    label: 'PC MMD Authentic',
    summary: 'Exact PC MikuMikuDance Bullet physics: crisp hair/skirt chains, 6DOF joints & Blender boob/ass rig.',
    values: {
      gravity: -9.8,
      substeps: 3,
      solverIterations: 6,
      worldTimeScale: 1.0,
      linearDamping: 1.0,
      angularDamping: 1.0,
      restitution: 0.4,
      friction: 0.8,
      linearSpringScale: 1.0,
      angularSpringScale: 1.0,
      angularLimitScale: 1.0,
      additionalDamping: 0.65,
      hairPhysics: 1.0,
      skirtPhysics: 1.0,
      tailRibbonPhysics: 1.0,
      accessoryPhysics: 1.0,
      boobBulletJiggle: 1.35,
      assBulletJiggle: 1.3,
      collisionMargin: 1.0,
      windStrength: 0.2,
      handBodyAntiClip: 1.0,
      handBodyMargin: 1.0,
    },
  },
  anime_silk_skirt: {
    label: 'Anime Silk Cloth & Hair',
    summary: 'Light airy hair & pleated skirt swing with gentle wind ripple and silky joint springs.',
    values: {
      gravity: -8.4,
      substeps: 3,
      solverIterations: 6,
      worldTimeScale: 1.05,
      linearDamping: 0.72,
      angularDamping: 0.78,
      restitution: 0.35,
      friction: 0.65,
      linearSpringScale: 0.92,
      angularSpringScale: 0.85,
      angularLimitScale: 1.25,
      additionalDamping: 0.52,
      hairPhysics: 1.35,
      skirtPhysics: 1.35,
      tailRibbonPhysics: 1.4,
      accessoryPhysics: 1.25,
      boobBulletJiggle: 1.3,
      assBulletJiggle: 1.25,
      collisionMargin: 1.05,
      windStrength: 0.55,
      handBodyAntiClip: 1.0,
      handBodyMargin: 1.0,
    },
  },
  low_lag_mobile: {
    label: '4GB Phone Turbo (Zero Lag)',
    summary: 'Ultra-lightweight 2-substep 4-iteration Bullet solver calibrated for locked 60 FPS on 4GB phones.',
    values: {
      gravity: -9.8,
      substeps: 2,
      solverIterations: 4,
      worldTimeScale: 1.0,
      linearDamping: 1.15,
      angularDamping: 1.15,
      restitution: 0.3,
      friction: 0.85,
      linearSpringScale: 1.05,
      angularSpringScale: 1.08,
      angularLimitScale: 0.95,
      additionalDamping: 0.78,
      hairPhysics: 1.0,
      skirtPhysics: 1.0,
      tailRibbonPhysics: 1.0,
      accessoryPhysics: 0.95,
      boobBulletJiggle: 1.35,
      assBulletJiggle: 1.3,
      collisionMargin: 1.0,
      windStrength: 0.15,
      handBodyAntiClip: 0.9,
      handBodyMargin: 1.0,
    },
  },
  soft_boob_ass: {
    label: 'Blender Soft Boob & Ass',
    summary: 'Tuned Blender mmd_tools 6DOF springs for juicy soft chest/glute bounce alongside skirt & hair.',
    values: {
      gravity: -9.8,
      substeps: 3,
      solverIterations: 7,
      worldTimeScale: 1.0,
      linearDamping: 0.88,
      angularDamping: 0.84,
      restitution: 0.45,
      friction: 0.75,
      linearSpringScale: 0.8,
      angularSpringScale: 0.76,
      angularLimitScale: 1.18,
      additionalDamping: 0.55,
      hairPhysics: 1.1,
      skirtPhysics: 1.1,
      tailRibbonPhysics: 1.15,
      accessoryPhysics: 1.0,
      boobBulletJiggle: 1.9,
      assBulletJiggle: 1.85,
      collisionMargin: 1.05,
      windStrength: 0.25,
      handBodyAntiClip: 1.1,
      handBodyMargin: 1.08,
    },
  },
  zero_gravity_float: {
    label: 'Moon Float & Flowing Ribbons',
    summary: 'Slow low-gravity hair, tails, skirts, and ribbons drifting gracefully in slow motion.',
    values: {
      gravity: -2.4,
      substeps: 3,
      solverIterations: 6,
      worldTimeScale: 0.82,
      linearDamping: 0.62,
      angularDamping: 0.68,
      restitution: 0.4,
      friction: 0.6,
      linearSpringScale: 0.68,
      angularSpringScale: 0.64,
      angularLimitScale: 1.35,
      additionalDamping: 0.45,
      hairPhysics: 1.45,
      skirtPhysics: 1.4,
      tailRibbonPhysics: 1.5,
      accessoryPhysics: 1.35,
      boobBulletJiggle: 1.45,
      assBulletJiggle: 1.35,
      collisionMargin: 1.0,
      windStrength: 0.85,
      handBodyAntiClip: 1.0,
      handBodyMargin: 1.0,
    },
  },
};

export function createBulletPresetConfig(
  presetId: BulletMMDPresetId = 'pc_mmd_default',
  parts?: JigglePartToggles,
  enabled = true
): BulletMMDPhysicsConfig {
  const preset = BULLET_PRESETS[presetId] || BULLET_PRESETS.pc_mmd_default;
  return {
    enabled,
    presetId,
    ...preset.values,
    parts: clonePartOverrides(parts),
  };
}

export const DEFAULT_BULLET_CONFIG: BulletMMDPhysicsConfig = createBulletPresetConfig('pc_mmd_default');

export function sanitizeBulletPhysicsConfig(
  raw?: Partial<BulletMMDPhysicsConfig> | null,
  fallback: BulletMMDPhysicsConfig = DEFAULT_BULLET_CONFIG
): BulletMMDPhysicsConfig {
  const presetId: BulletMMDPresetId =
    raw?.presetId && raw.presetId in BULLET_PRESETS
      ? (raw.presetId as BulletMMDPresetId)
      : fallback.presetId;
  const num = (v: unknown, min: number, max: number, fb: number) =>
    typeof v === 'number' && Number.isFinite(v) ? THREE.MathUtils.clamp(v, min, max) : fb;
  return {
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : fallback.enabled,
    presetId,
    gravity: num(raw?.gravity, -18, 2, fallback.gravity),
    substeps: Math.round(num(raw?.substeps, 1, 6, fallback.substeps)),
    solverIterations: Math.round(num(raw?.solverIterations, 2, 16, fallback.solverIterations)),
    worldTimeScale: num(raw?.worldTimeScale, 0.25, 2.0, fallback.worldTimeScale),
    linearDamping: num(raw?.linearDamping, 0, 2.5, fallback.linearDamping),
    angularDamping: num(raw?.angularDamping, 0, 2.5, fallback.angularDamping),
    restitution: num(raw?.restitution, 0, 1.5, fallback.restitution),
    friction: num(raw?.friction, 0, 2.0, fallback.friction),
    linearSpringScale: num(raw?.linearSpringScale, 0.1, 2.5, fallback.linearSpringScale),
    angularSpringScale: num(raw?.angularSpringScale, 0.1, 2.5, fallback.angularSpringScale),
    angularLimitScale: num(raw?.angularLimitScale, 0.2, 2.0, fallback.angularLimitScale),
    additionalDamping: num(raw?.additionalDamping, 0, 1.0, fallback.additionalDamping),
    hairPhysics: num(raw?.hairPhysics, 0, 2.0, fallback.hairPhysics),
    skirtPhysics: num(raw?.skirtPhysics, 0, 2.0, fallback.skirtPhysics),
    tailRibbonPhysics: num(raw?.tailRibbonPhysics, 0, 2.0, fallback.tailRibbonPhysics),
    accessoryPhysics: num(raw?.accessoryPhysics, 0, 2.0, fallback.accessoryPhysics),
    boobBulletJiggle: num(raw?.boobBulletJiggle, 0, 2.5, fallback.boobBulletJiggle),
    assBulletJiggle: num(raw?.assBulletJiggle, 0, 2.5, fallback.assBulletJiggle),
    collisionMargin: num(raw?.collisionMargin, 0.3, 2.0, fallback.collisionMargin),
    windStrength: num(raw?.windStrength, 0, 2.5, fallback.windStrength),
    handBodyAntiClip: num(raw?.handBodyAntiClip, 0, 2.0, fallback.handBodyAntiClip ?? 1.0),
    handBodyMargin: num(raw?.handBodyMargin, 0.6, 1.8, fallback.handBodyMargin ?? 1.0),
    parts: clonePartOverrides(raw?.parts ?? fallback.parts),
  };
}

export function loadSavedBulletPhysics(): BulletMMDPhysicsConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BULLET_PHYSICS);
    if (!raw) return createBulletPresetConfig('pc_mmd_default');
    return sanitizeBulletPhysicsConfig(JSON.parse(raw) as Partial<BulletMMDPhysicsConfig>);
  } catch {
    return createBulletPresetConfig('pc_mmd_default');
  }
}

export function saveBulletPhysics(cfg: BulletMMDPhysicsConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY_BULLET_PHYSICS, JSON.stringify(cfg));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedCustomBulletPresets(): BulletCustomPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BULLET_CUSTOM_PRESETS);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string' && x.config)
      .map((x) => ({
        id: String(x.id),
        name: String(x.name).slice(0, 48),
        basedOn:
          x.basedOn && x.basedOn in BULLET_PRESETS ? (x.basedOn as BulletMMDPresetId) : 'pc_mmd_default',
        config: sanitizeBulletPhysicsConfig(x.config),
        createdAt: typeof x.createdAt === 'number' ? x.createdAt : Date.now(),
      }));
  } catch {
    return [];
  }
}

export function saveCustomBulletPresets(list: BulletCustomPreset[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_BULLET_CUSTOM_PRESETS, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function exportBulletPresetCode(cfg: BulletMMDPhysicsConfig, name?: string): string {
  return JSON.stringify(
    {
      engine: 'mmd_bullet',
      name: name || BULLET_PRESETS[cfg.presetId]?.label || 'PC MMD Bullet Custom',
      config: cfg,
    },
    null,
    2
  );
}

export function parseBulletPresetCode(
  rawText: string,
  fallback: BulletMMDPhysicsConfig = DEFAULT_BULLET_CONFIG
): { config: BulletMMDPhysicsConfig; name?: string } {
  const parsed = JSON.parse(rawText) as {
    name?: string;
    config?: Partial<BulletMMDPhysicsConfig>;
  };
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid Bullet preset JSON.');
  }
  const src = parsed.config && typeof parsed.config === 'object' ? parsed.config : (parsed as Partial<BulletMMDPhysicsConfig>);
  return {
    config: sanitizeBulletPhysicsConfig(src, fallback),
    name: typeof parsed.name === 'string' ? parsed.name.trim().slice(0, 48) : undefined,
  };
}

function classifyBulletCategory(name: string, boneName: string): BulletBodyCategory {
  const s = `${name} ${boneName}`.toLowerCase();
  if (isBreastBone(name) || isBreastBone(boneName) || /おっぱい|oppai|bust|boob|breast/i.test(s)) {
    return 'boob';
  }
  if (isGluteBone(name) || isGluteBone(boneName) || /butt|glute|尻|臀|\bass\b/i.test(s)) {
    return 'ass';
  }
  if (/スカート|skirt|dress|フリル|frill|apron|エプロン|cloth|hem/i.test(s)) {
    return 'skirt';
  }
  if (/髪|hair|twin|ツイン|ponytail|ポニテ|ahoge|アホ毛|bang|前髪|もみあげ|おさげ|お団子/i.test(s)) {
    return 'hair';
  }
  if (/尻尾|しっぽ|tail|リボン|ribbon|マント|cape|cloak|scarf|マフラー|ear|耳|wing|羽/i.test(s)) {
    return 'tail_ribbon';
  }
  if (/袖|sleeve|ネクタイ|tie|belt|ベルト|chain|鎖|飾り|acc|ornament|charm|earring|bell|鈴/i.test(s)) {
    return 'accessory';
  }
  return 'body_collider';
}

interface RigidBodyRuntime {
  index: number;
  category: BulletBodyCategory;
  boneIndex: number;
  boneDepth: number;
  bone: THREE.Bone | null;
  type: 0 | 1 | 2;
  shapeType: 0 | 1 | 2;
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  groupIndex: number;
  groupTarget: number;
  mass: number;
  invMass: number;
  linearDamping: number;
  angularDamping: number;
  restitution: number;
  friction: number;
  // Offset from bone to body (BodyWorld = BoneWorld * boneToBody)
  boneToBodyPos: THREE.Vector3;
  boneToBodyQuat: THREE.Quaternion;
  // Inverse offset from body to bone (BoneWorld = BodyWorld * bodyToBone)
  bodyToBonePos: THREE.Vector3;
  bodyToBoneQuat: THREE.Quaternion;
  // Current dynamic world state
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  // Per-frame kinematic target
  kineBonePos: THREE.Vector3;
  kinePos: THREE.Vector3;
  kineQuat: THREE.Quaternion;
  prevKinePos: THREE.Vector3;
  kineVel: THREE.Vector3;
  // Temporary impulse
  impulseVel: THREE.Vector3;
  impulseAng: THREE.Vector3;
}

interface JointRuntime {
  bodyA: RigidBodyRuntime;
  bodyB: RigidBodyRuntime;
  category: BulletBodyCategory;
  // Anchor offset from BodyA to Joint
  offAPos: THREE.Vector3;
  offAQuat: THREE.Quaternion;
  // Anchor offset from BodyB to Joint
  offBPos: THREE.Vector3;
  offBQuat: THREE.Quaternion;
  tMinX: number;
  tMinY: number;
  tMinZ: number;
  tMaxX: number;
  tMaxY: number;
  tMaxZ: number;
  rMinX: number;
  rMinY: number;
  rMinZ: number;
  rMaxX: number;
  rMaxY: number;
  rMaxZ: number;
  spLinX: number;
  spLinY: number;
  spLinZ: number;
  spRotX: number;
  spRotY: number;
  spRotZ: number;
}

interface AntiClipBones {
  upperChest: THREE.Bone | null;
  chest: THREE.Bone | null;
  hip: THREE.Bone | null;
  head: THREE.Bone | null;
  breastL: THREE.Bone | null;
  breastR: THREE.Bone | null;
  thighL: THREE.Bone | null;
  kneeL: THREE.Bone | null;
  thighR: THREE.Bone | null;
  kneeR: THREE.Bone | null;
  armL: THREE.Bone | null;
  elbowL: THREE.Bone | null;
  wristL: THREE.Bone | null;
  armR: THREE.Bone | null;
  elbowR: THREE.Bone | null;
  wristR: THREE.Bone | null;
}

// Zero-GC closest points between two 3D line segments (Ericson, Real-Time Collision Detection)
function closestPtsSegmentSegment(
  p1: THREE.Vector3,
  q1: THREE.Vector3,
  p2: THREE.Vector3,
  q2: THREE.Vector3,
  out1: THREE.Vector3,
  out2: THREE.Vector3
): void {
  _segD1.subVectors(q1, p1);
  _segD2.subVectors(q2, p2);
  _segR.subVectors(p1, p2);
  const a = _segD1.dot(_segD1);
  const e = _segD2.dot(_segD2);
  const f = _segD2.dot(_segR);
  let s = 0;
  let t = 0;
  if (a <= 1e-8 && e <= 1e-8) {
    out1.copy(p1);
    out2.copy(p2);
    return;
  }
  if (a <= 1e-8) {
    t = THREE.MathUtils.clamp(f / e, 0, 1);
  } else {
    const c = _segD1.dot(_segR);
    if (e <= 1e-8) {
      s = THREE.MathUtils.clamp(-c / a, 0, 1);
    } else {
      const b = _segD1.dot(_segD2);
      const denom = a * e - b * b;
      s = denom > 1e-8 ? THREE.MathUtils.clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = THREE.MathUtils.clamp(-c / a, 0, 1);
      } else if (t > 1) {
        t = 1;
        s = THREE.MathUtils.clamp((b - c) / a, 0, 1);
      }
    }
  }
  out1.copy(p1).addScaledVector(_segD1, s);
  out2.copy(p2).addScaledVector(_segD2, t);
}

export class BulletMMDPhysicsEngine {
  private model: LoadedMMDModel | null = null;
  private bodies: RigidBodyRuntime[] = [];
  private dynBodiesSorted: RigidBodyRuntime[] = [];
  private joints: JointRuntime[] = [];
  private collisionPairs = new Int32Array(0);
  private collisionPairCount = 0;

  private pmxBodyCount = 0;
  private pmxJointCount = 0;
  private autoSynthCount = 0;
  private dynamicCount = 0;
  private hasPmxBoobRig = false;
  private hasPmxAssRig = false;

  // Anatomical Arm/Hand Anti-Body-Clipping Solver state (Zero GC)
  private clipBones: AntiClipBones = {
    upperChest: null,
    chest: null,
    hip: null,
    head: null,
    breastL: null,
    breastR: null,
    thighL: null,
    kneeL: null,
    thighR: null,
    kneeR: null,
    armL: null,
    elbowL: null,
    wristL: null,
    armR: null,
    elbowR: null,
    wristR: null,
  };
  private smoothHandPushL = new THREE.Vector3();
  private smoothHandPushR = new THREE.Vector3();

  // Virtual Blender 6DOF spring fallback oscillators when PMX model lacks chest/glute bones
  private hasBreastBones = false;
  private hasGluteBones = false;
  private chestBone: THREE.Bone | null = null;
  private hipBone: THREE.Bone | null = null;
  private prevChestPos = new THREE.Vector3();
  private prevHipPos = new THREE.Vector3();
  private prevChestVel = new THREE.Vector3();
  private prevHipVel = new THREE.Vector3();
  private prevChestQuat = new THREE.Quaternion();
  private prevHipQuat = new THREE.Quaternion();
  private vBoobPos = [new THREE.Vector3(), new THREE.Vector3()];
  private vBoobVel = [new THREE.Vector3(), new THREE.Vector3()];
  private vAssPos = [new THREE.Vector3(), new THREE.Vector3()];
  private vAssVel = [new THREE.Vector3(), new THREE.Vector3()];
  private vThighPos = [new THREE.Vector3(), new THREE.Vector3()];
  private vThighVel = [new THREE.Vector3(), new THREE.Vector3()];
  private vBelly = new THREE.Vector3();
  private vBellyVel = new THREE.Vector3();

  private hasPrevSamples = false;
  private elapsedTime = 0;
  private stepSkip = 0;

  // External touch / hold / camera-swipe drives
  private extHoldActive = false;
  private extHoldZone: TapJiggleZone = 'all';
  private extHoldAccel = new THREE.Vector3();
  private extHoldYaw = 0;

  get springBoneCount(): number {
    return this.dynamicCount;
  }

  getTelemetry(): BulletTelemetry {
    return {
      pmxRigidBodies: this.pmxBodyCount,
      pmxJoints: this.pmxJointCount,
      autoSynthBodies: this.autoSynthCount,
      activeDynamicBodies: this.dynamicCount,
      hasPmxBoobRig: this.hasPmxBoobRig,
      hasPmxAssRig: this.hasPmxAssRig,
    };
  }

  attachModel(model: LoadedMMDModel, uniforms?: JiggleShaderUniforms): void {
    this.model = model;
    this.bodies = [];
    this.dynBodiesSorted = [];
    this.joints = [];
    this.collisionPairCount = 0;
    this.hasPrevSamples = false;
    this.smoothHandPushL.set(0, 0, 0);
    this.smoothHandPushR.set(0, 0, 0);

    const bones = model.bones;
    model.root.updateMatrixWorld(true);

    // Find anatomical anchor bones
    const findBoneIdx = (pattern: RegExp): number => {
      for (let i = 0; i < bones.length; i++) {
        if (pattern.test(bones[i].name.trim())) return i;
      }
      return -1;
    };
    const pickBone = (...patterns: RegExp[]): THREE.Bone | null => {
      for (let p = 0; p < patterns.length; p++) {
        const idx = findBoneIdx(patterns[p]);
        if (idx >= 0) return bones[idx];
      }
      return null;
    };

    const chestUpperIdx = findBoneIdx(/^(上半身2|upper_?body_?2|upper_?chest|spine2)$/i);
    const chestBaseIdx = findBoneIdx(/^(上半身|upper_?body|spine)$/i);
    const chestIdx = chestUpperIdx >= 0 ? chestUpperIdx : chestBaseIdx;
    const hipIdx =
      findBoneIdx(/^(下半身|lower_?body)$/i) >= 0
        ? findBoneIdx(/^(下半身|lower_?body)$/i)
        : findBoneIdx(/^(腰|pelvis|hips?)$/i);

    this.chestBone = chestIdx >= 0 ? bones[chestIdx] : bones[0] ?? null;
    this.hipBone = hipIdx >= 0 ? bones[hipIdx] : bones[0] ?? null;

    const breastIdxL = findBoneIdx(/^(左胸|breast_?l|boob_?l|l_?breast|oppai_?l)$/i);
    const breastIdxR = findBoneIdx(/^(右胸|breast_?r|boob_?r|r_?breast|oppai_?r)$/i);
    const altBreastL = breastIdxL >= 0 ? breastIdxL : bones.findIndex((b) => isBreastBone(b.name) && /(左|_l\b|\.l\b|left)/i.test(b.name));
    const altBreastR = breastIdxR >= 0 ? breastIdxR : bones.findIndex((b) => isBreastBone(b.name) && /(右|_r\b|\.r\b|right)/i.test(b.name));
    this.hasBreastBones = altBreastL >= 0 || altBreastR >= 0;

    const gluteIdxL = findBoneIdx(/^(左尻|ass_?l|glute_?l|butt_?l|l_?ass|l_?glute)$/i);
    const gluteIdxR = findBoneIdx(/^(右尻|ass_?r|glute_?r|butt_?r|r_?ass|r_?glute)$/i);
    const altGluteL = gluteIdxL >= 0 ? gluteIdxL : bones.findIndex((b) => isGluteBone(b.name) && /(左|_l\b|\.l\b|left)/i.test(b.name));
    const altGluteR = gluteIdxR >= 0 ? gluteIdxR : bones.findIndex((b) => isGluteBone(b.name) && /(右|_r\b|\.r\b|right)/i.test(b.name));
    this.hasGluteBones = altGluteL >= 0 || altGluteR >= 0;

    // Cache bones for Zero-GC Arm/Hand Anti-Body-Clipping Solver
    this.clipBones = {
      upperChest: chestUpperIdx >= 0 ? bones[chestUpperIdx] : this.chestBone,
      chest: chestBaseIdx >= 0 ? bones[chestBaseIdx] : this.chestBone,
      hip: this.hipBone,
      head: pickBone(/^(頭|head)$/i),
      breastL: altBreastL >= 0 ? bones[altBreastL] : null,
      breastR: altBreastR >= 0 ? bones[altBreastR] : null,
      thighL: pickBone(/^(左足|left_?leg|left_?thigh|l_?leg|l_?thigh|thigh_?l)$/i),
      kneeL: pickBone(/^(左ひざ|左膝|left_?knee|l_?knee|knee_?l)$/i),
      thighR: pickBone(/^(右足|right_?leg|right_?thigh|r_?leg|r_?thigh|thigh_?r)$/i),
      kneeR: pickBone(/^(右ひざ|右膝|right_?knee|r_?knee|knee_?r)$/i),
      armL: pickBone(/^(左腕|left_?arm|upperarm_?l|l_?arm)$/i),
      elbowL: pickBone(/^(左ひじ|左肘|left_?elbow|forearm_?l|l_?elbow)$/i),
      wristL: pickBone(/^(左手首|left_?wrist|hand_?l|l_?hand|wrist_?l)$/i),
      armR: pickBone(/^(右腕|right_?arm|upperarm_?r|r_?arm)$/i),
      elbowR: pickBone(/^(右ひじ|右肘|right_?elbow|forearm_?r|r_?elbow)$/i),
      wristR: pickBone(/^(右手首|right_?wrist|hand_?r|r_?hand|wrist_?r)$/i),
    };

    // 1. Copy parsed PMX/PMD rigid bodies & joints
    const rawBodies: PMXRigidBodyData[] = model.rigidBodies ? [...model.rigidBodies] : [];
    const rawJoints: PMXJointData[] = model.joints ? [...model.joints] : [];
    this.pmxBodyCount = rawBodies.length;
    this.pmxJointCount = rawJoints.length;

    let modelHasBoobBody = false;
    let modelHasAssBody = false;
    let modelHasClothOrHair = false;

    for (let i = 0; i < rawBodies.length; i++) {
      const rb = rawBodies[i];
      const bn = rb.boneIndex >= 0 && rb.boneIndex < bones.length ? bones[rb.boneIndex].name : '';
      const cat = classifyBulletCategory(rb.name, bn);
      if (cat === 'boob' && rb.type !== 0) modelHasBoobBody = true;
      if (cat === 'ass' && rb.type !== 0) modelHasAssBody = true;
      if ((cat === 'hair' || cat === 'skirt' || cat === 'tail_ribbon' || cat === 'accessory') && rb.type !== 0) {
        modelHasClothOrHair = true;
      }
    }
    this.hasPmxBoobRig = modelHasBoobBody;
    this.hasPmxAssRig = modelHasAssBody;

    // Compute world-space rest positions of bones (in unscaled root-local = world at identity root)
    const rootPosWorld = new THREE.Vector3();
    const boneRestPos = (idx: number): THREE.Vector3 => {
      const out = new THREE.Vector3();
      if (idx >= 0 && idx < bones.length) {
        bones[idx].getWorldPosition(out);
        out.sub(model.root.position).divideScalar(Math.max(0.01, model.root.scale.x));
      }
      return out;
    };

    const addSynthBody = (spec: PMXRigidBodyData): number => {
      rawBodies.push(spec);
      this.autoSynthCount++;
      return rawBodies.length - 1;
    };
    const addSynthJoint = (spec: PMXJointData) => {
      rawJoints.push(spec);
    };

    this.autoSynthCount = 0;

    // 2. Blender `mmd_tools` / PC Source Code Boob Rig Synthesis if PMX lacks boob rigid bodies
    if (!modelHasBoobBody && chestIdx >= 0 && (altBreastL >= 0 || altBreastR >= 0)) {
      const chestAnchor = boneRestPos(chestIdx);
      const ribColliderIdx = addSynthBody({
        name: 'Synth_Ribcage_Collider',
        nameEn: 'Ribcage Collider',
        boneIndex: chestIdx,
        groupIndex: 0,
        groupTarget: 0xffff ^ (1 << 0),
        shapeType: 0,
        size: [0.085, 0.085, 0.085],
        position: [chestAnchor.x, chestAnchor.y + 0.05, chestAnchor.z],
        rotation: [0, 0, 0],
        mass: 0,
        linearDamping: 0,
        angularDamping: 0,
        restitution: 0.2,
        friction: 0.5,
        type: 0,
      });

      const synthBreastSide = (bIdx: number, sideLabel: string) => {
        if (bIdx < 0) return;
        const bp = boneRestPos(bIdx);
        const bodyIdx = addSynthBody({
          name: `Synth_${sideLabel}胸_Blender6DOF`,
          nameEn: `${sideLabel} Breast 6DOF`,
          boneIndex: bIdx,
          groupIndex: 4,
          groupTarget: 1 << 0,
          shapeType: 0,
          size: [0.056, 0.056, 0.056],
          position: [bp.x, bp.y, bp.z],
          rotation: [0, 0, 0],
          mass: 0.35,
          linearDamping: 0.45,
          angularDamping: 0.62,
          restitution: 0.25,
          friction: 0.4,
          type: 2,
        });
        addSynthJoint({
          name: `Synth_${sideLabel}胸_Joint`,
          nameEn: `${sideLabel} Breast Joint`,
          type: 0,
          rigidBodyIndex1: ribColliderIdx,
          rigidBodyIndex2: bodyIdx,
          position: [bp.x, bp.y, bp.z],
          rotation: [0, 0, 0],
          translationMin: [-0.015, -0.024, -0.014],
          translationMax: [0.015, 0.024, 0.022],
          rotationMin: [-0.42, -0.28, -0.25],
          rotationMax: [0.42, 0.28, 0.25],
          springPosition: [44, 34, 48],
          springRotation: [20, 22, 22],
        });
      };
      synthBreastSide(altBreastL, '左');
      synthBreastSide(altBreastR, '右');
    }

    // 3. Blender `mmd_tools` Ass / Glute Rig Synthesis if PMX lacks glute rigid bodies
    if (!modelHasAssBody && hipIdx >= 0 && (altGluteL >= 0 || altGluteR >= 0)) {
      const pelvisAnchor = boneRestPos(hipIdx);
      const pelvisColliderIdx = addSynthBody({
        name: 'Synth_Pelvis_Collider',
        nameEn: 'Pelvis Collider',
        boneIndex: hipIdx,
        groupIndex: 0,
        groupTarget: 0xffff ^ (1 << 0),
        shapeType: 0,
        size: [0.09, 0.09, 0.09],
        position: [pelvisAnchor.x, pelvisAnchor.y - 0.02, pelvisAnchor.z + 0.02],
        rotation: [0, 0, 0],
        mass: 0,
        linearDamping: 0,
        angularDamping: 0,
        restitution: 0.2,
        friction: 0.5,
        type: 0,
      });

      const synthGluteSide = (gIdx: number, sideLabel: string) => {
        if (gIdx < 0) return;
        const gp = boneRestPos(gIdx);
        const bodyIdx = addSynthBody({
          name: `Synth_${sideLabel}尻_Blender6DOF`,
          nameEn: `${sideLabel} Glute 6DOF`,
          boneIndex: gIdx,
          groupIndex: 4,
          groupTarget: 1 << 0,
          shapeType: 0,
          size: [0.068, 0.068, 0.068],
          position: [gp.x, gp.y, gp.z],
          rotation: [0, 0, 0],
          mass: 0.52,
          linearDamping: 0.5,
          angularDamping: 0.68,
          restitution: 0.22,
          friction: 0.45,
          type: 2,
        });
        addSynthJoint({
          name: `Synth_${sideLabel}尻_Joint`,
          nameEn: `${sideLabel} Glute Joint`,
          type: 0,
          rigidBodyIndex1: pelvisColliderIdx,
          rigidBodyIndex2: bodyIdx,
          position: [gp.x, gp.y, gp.z],
          rotation: [0, 0, 0],
          translationMin: [-0.014, -0.018, -0.018],
          translationMax: [0.014, 0.018, 0.014],
          rotationMin: [-0.32, -0.26, -0.24],
          rotationMax: [0.32, 0.26, 0.24],
          springPosition: [48, 42, 46],
          springRotation: [26, 26, 24],
        });
      };
      synthGluteSide(altGluteL, '左');
      synthGluteSide(altGluteR, '右');
    }

    // 4. Auto-chain fallback for Hair / Skirt / Tail bones if model has ZERO dynamic cloth/hair bodies
    if (!modelHasClothOrHair) {
      const parentMap = new Map<THREE.Bone, number>();
      bones.forEach((b, i) => parentMap.set(b, i));
      const boneToBodyIdx = new Map<number, number>();
      let synthChains = 0;

      for (let i = 0; i < bones.length && synthChains < 48; i++) {
        const b = bones[i];
        const cat = classifyBulletCategory(b.name, b.name);
        if (cat !== 'hair' && cat !== 'skirt' && cat !== 'tail_ribbon' && cat !== 'accessory') continue;

        const pIdx = b.parent instanceof THREE.Bone ? (parentMap.get(b.parent) ?? -1) : -1;
        if (pIdx < 0) continue;

        if (!boneToBodyIdx.has(pIdx)) {
          const pp = boneRestPos(pIdx);
          const pCat = classifyBulletCategory(bones[pIdx].name, bones[pIdx].name);
          const isRootAnchor = pCat === 'body_collider';
          const anchorIdx = addSynthBody({
            name: `SynthAnchor_${bones[pIdx].name}`,
            nameEn: bones[pIdx].name,
            boneIndex: pIdx,
            groupIndex: isRootAnchor ? 0 : 2,
            groupTarget: isRootAnchor ? 0 : 1 << 0,
            shapeType: 0,
            size: [0.045, 0.045, 0.045],
            position: [pp.x, pp.y, pp.z],
            rotation: [0, 0, 0],
            mass: isRootAnchor ? 0 : 0.4,
            linearDamping: 0.45,
            angularDamping: 0.55,
            restitution: 0.2,
            friction: 0.5,
            type: isRootAnchor ? 0 : 2,
          });
          boneToBodyIdx.set(pIdx, anchorIdx);
          synthChains++;
        }

        const bp = boneRestPos(i);
        const bodyIdx = addSynthBody({
          name: `SynthChain_${b.name}`,
          nameEn: b.name,
          boneIndex: i,
          groupIndex: cat === 'skirt' ? 3 : 2,
          groupTarget: 1 << 0,
          shapeType: 0,
          size: [0.04, 0.04, 0.04],
          position: [bp.x, bp.y, bp.z],
          rotation: [0, 0, 0],
          mass: 0.45,
          linearDamping: 0.42,
          angularDamping: 0.52,
          restitution: 0.2,
          friction: 0.5,
          type: 2,
        });
        boneToBodyIdx.set(i, bodyIdx);
        synthChains++;

        const parentBodyIdx = boneToBodyIdx.get(pIdx)!;
        addSynthJoint({
          name: `SynthJoint_${b.name}`,
          nameEn: b.name,
          type: 0,
          rigidBodyIndex1: parentBodyIdx,
          rigidBodyIndex2: bodyIdx,
          position: [bp.x, bp.y, bp.z],
          rotation: [0, 0, 0],
          translationMin: [0, 0, 0],
          translationMax: [0, 0, 0],
          rotationMin: [-0.55, -0.4, -0.55],
          rotationMax: [0.55, 0.4, 0.55],
          springPosition: [0, 0, 0],
          springRotation: [16, 12, 16],
        });
      }
    }

    // 5. Build runtime rigid body structs with precomputed bone<->body offsets
    const bodyRestMatrices: THREE.Matrix4[] = [];
    this.dynamicCount = 0;

    for (let i = 0; i < rawBodies.length; i++) {
      const rb = rawBodies[i];
      const bone = rb.boneIndex >= 0 && rb.boneIndex < bones.length ? bones[rb.boneIndex] : null;
      const bn = bone?.name ?? '';
      const cat = classifyBulletCategory(rb.name, bn);

      // Compute rest transforms in unscaled model-space
      _v1.set(rb.position[0], rb.position[1], rb.position[2]);
      _e1.set(rb.rotation[0], rb.rotation[1], rb.rotation[2], 'XYZ');
      _q1.setFromEuler(_e1);
      const bodyRestM = new THREE.Matrix4().compose(_v1, _q1, _scaleOne);
      bodyRestMatrices.push(bodyRestM);

      const boneToBodyPos = new THREE.Vector3();
      const boneToBodyQuat = new THREE.Quaternion();
      const bodyToBonePos = new THREE.Vector3();
      const bodyToBoneQuat = new THREE.Quaternion();

      if (bone) {
        bone.getWorldPosition(_v2);
        bone.getWorldQuaternion(_q2);
        model.root.getWorldPosition(rootPosWorld);
        const invScale = 1 / Math.max(0.01, model.root.scale.x);
        _v2.sub(rootPosWorld).multiplyScalar(invScale);
        _m4A.compose(_v2, _q2, _scaleOne);
        _m4B.copy(_m4A).invert().multiply(bodyRestM);
        _m4B.decompose(boneToBodyPos, boneToBodyQuat, _v3);

        _m4B.copy(bodyRestM).invert().multiply(_m4A);
        _m4B.decompose(bodyToBonePos, bodyToBoneQuat, _v3);
      }

      const isDyn = rb.type !== 0;
      const effMass = isDyn ? Math.max(0.08, rb.mass || 0.5) : 0;
      if (isDyn) this.dynamicCount++;

      const initPos = _v1.clone().applyMatrix4(model.root.matrixWorld);
      const initQuat = model.root.getWorldQuaternion(new THREE.Quaternion()).multiply(_q1);

      let depth = 0;
      let pNode = bone?.parent ?? null;
      while (pNode && pNode !== model.root && depth < 64) {
        depth++;
        pNode = pNode.parent;
      }

      const bodyRuntime: RigidBodyRuntime = {
        index: i,
        category: cat,
        boneIndex: rb.boneIndex,
        boneDepth: depth,
        bone,
        type: rb.type,
        shapeType: rb.shapeType,
        sizeX: Math.max(0.012, rb.size[0]),
        sizeY: Math.max(0.012, rb.size[1]),
        sizeZ: Math.max(0.012, rb.size[2]),
        groupIndex: rb.groupIndex,
        groupTarget: rb.groupTarget,
        mass: effMass,
        invMass: isDyn ? 1 / effMass : 0,
        linearDamping: THREE.MathUtils.clamp(rb.linearDamping, 0, 0.99),
        angularDamping: THREE.MathUtils.clamp(rb.angularDamping, 0, 0.99),
        restitution: THREE.MathUtils.clamp(rb.restitution, 0, 1.0),
        friction: THREE.MathUtils.clamp(rb.friction, 0, 1.5),
        boneToBodyPos,
        boneToBodyQuat,
        bodyToBonePos,
        bodyToBoneQuat,
        pos: initPos.clone(),
        quat: initQuat.clone(),
        vel: new THREE.Vector3(),
        angVel: new THREE.Vector3(),
        kineBonePos: initPos.clone(),
        kinePos: initPos.clone(),
        kineQuat: initQuat.clone(),
        prevKinePos: initPos.clone(),
        kineVel: new THREE.Vector3(),
        impulseVel: new THREE.Vector3(),
        impulseAng: new THREE.Vector3(),
      };
      this.bodies.push(bodyRuntime);
      if (isDyn && bone) this.dynBodiesSorted.push(bodyRuntime);
    }
    this.dynBodiesSorted.sort((a, b) => a.boneDepth - b.boneDepth);

    // 6. Build runtime 6DOF spring constraints & track linked pairs
    const linkedPairKeys = new Set<number>();
    const pairKey = (a: number, b: number) => (a < b ? a * 65536 + b : b * 65536 + a);

    for (let i = 0; i < rawJoints.length; i++) {
      const j = rawJoints[i];
      if (
        j.rigidBodyIndex1 < 0 ||
        j.rigidBodyIndex1 >= this.bodies.length ||
        j.rigidBodyIndex2 < 0 ||
        j.rigidBodyIndex2 >= this.bodies.length ||
        j.rigidBodyIndex1 === j.rigidBodyIndex2
      ) {
        continue;
      }
      const bodyA = this.bodies[j.rigidBodyIndex1];
      const bodyB = this.bodies[j.rigidBodyIndex2];
      if (bodyA.invMass === 0 && bodyB.invMass === 0) continue;

      linkedPairKeys.add(pairKey(bodyA.index, bodyB.index));

      _v1.set(j.position[0], j.position[1], j.position[2]);
      _e1.set(j.rotation[0], j.rotation[1], j.rotation[2], 'XYZ');
      _q1.setFromEuler(_e1);
      const jointM = new THREE.Matrix4().compose(_v1, _q1, _scaleOne);

      const offAPos = new THREE.Vector3();
      const offAQuat = new THREE.Quaternion();
      _m4A.copy(bodyRestMatrices[bodyA.index]).invert().multiply(jointM);
      _m4A.decompose(offAPos, offAQuat, _v2);

      const offBPos = new THREE.Vector3();
      const offBQuat = new THREE.Quaternion();
      _m4A.copy(bodyRestMatrices[bodyB.index]).invert().multiply(jointM);
      _m4A.decompose(offBPos, offBQuat, _v2);

      const cat: BulletBodyCategory = bodyB.category !== 'body_collider' ? bodyB.category : bodyA.category;

      this.joints.push({
        bodyA,
        bodyB,
        category: cat,
        offAPos,
        offAQuat,
        offBPos,
        offBQuat,
        tMinX: j.translationMin[0],
        tMinY: j.translationMin[1],
        tMinZ: j.translationMin[2],
        tMaxX: j.translationMax[0],
        tMaxY: j.translationMax[1],
        tMaxZ: j.translationMax[2],
        rMinX: j.rotationMin[0],
        rMinY: j.rotationMin[1],
        rMinZ: j.rotationMin[2],
        rMaxX: j.rotationMax[0],
        rMaxY: j.rotationMax[1],
        rMaxZ: j.rotationMax[2],
        spLinX: j.springPosition[0],
        spLinY: j.springPosition[1],
        spLinZ: j.springPosition[2],
        spRotX: j.springRotation[0],
        spRotY: j.springRotation[1],
        spRotZ: j.springRotation[2],
      });
    }

    // 7. Precompute non-linked group-mask collision pairs (Kinematic colliders vs Dynamic bodies FIRST!)
    const maxKineDynPairs = 580;
    const maxTotalPairs = 740;
    const pairsList: number[] = [];
    // Pass 1: Kinematic (invMass === 0) vs Dynamic (invMass > 0) — NEVER drop body colliders!
    for (let i = 0; i < this.bodies.length && pairsList.length / 2 < maxKineDynPairs; i++) {
      const a = this.bodies[i];
      for (let k = i + 1; k < this.bodies.length && pairsList.length / 2 < maxKineDynPairs; k++) {
        const b = this.bodies[k];
        if ((a.invMass === 0) === (b.invMass === 0)) continue;
        if (linkedPairKeys.has(pairKey(i, k))) continue;
        const collides =
          (a.groupTarget & (1 << b.groupIndex)) !== 0 &&
          (b.groupTarget & (1 << a.groupIndex)) !== 0;
        if (!collides) continue;
        pairsList.push(i, k);
      }
    }
    // Pass 2: Dynamic vs Dynamic (same-layer skirt/hair self-collision within remaining budget)
    for (let i = 0; i < this.bodies.length && pairsList.length / 2 < maxTotalPairs; i++) {
      const a = this.bodies[i];
      if (a.invMass === 0) continue;
      for (let k = i + 1; k < this.bodies.length && pairsList.length / 2 < maxTotalPairs; k++) {
        const b = this.bodies[k];
        if (b.invMass === 0) continue;
        if (linkedPairKeys.has(pairKey(i, k))) continue;
        const collides =
          (a.groupTarget & (1 << b.groupIndex)) !== 0 &&
          (b.groupTarget & (1 << a.groupIndex)) !== 0;
        if (!collides) continue;
        pairsList.push(i, k);
      }
    }
    this.collisionPairs = new Int32Array(pairsList);
    this.collisionPairCount = pairsList.length / 2;

    if (uniforms) {
      this.clearShaderUniforms(uniforms);
    }
  }

  private clearShaderUniforms(uniforms: JiggleShaderUniforms) {
    uniforms.uChestOffsetL.value.set(0, 0, 0);
    uniforms.uChestOffsetR.value.set(0, 0, 0);
    uniforms.uHipOffsetL.value.set(0, 0, 0);
    uniforms.uHipOffsetR.value.set(0, 0, 0);
    uniforms.uChestWaveL.value.set(0, 0, 0);
    uniforms.uChestWaveR.value.set(0, 0, 0);
    uniforms.uHipWaveL.value.set(0, 0, 0);
    uniforms.uHipWaveR.value.set(0, 0, 0);
    uniforms.uThighOffsetL.value.set(0, 0, 0);
    uniforms.uThighOffsetR.value.set(0, 0, 0);
    uniforms.uBellyOffset.value.set(0, 0, 0);
    uniforms.uUseVertexChest.value = 0.0;
    uniforms.uUseVertexHip.value = 0.0;
    uniforms.uUseVertexThigh.value = 0.0;
    uniforms.uUseVertexBelly.value = 0.0;
    uniforms.uZZZSquashVolume.value.set(1.0, 1.0, 0.0, 0.8);
  }

  notifyTimeDiscontinuity(): void {
    this.hasPrevSamples = false;
    this.resetOscillators();
  }

  resetOscillators(): void {
    this.vBoobPos[0].set(0, 0, 0);
    this.vBoobPos[1].set(0, 0, 0);
    this.vBoobVel[0].set(0, 0, 0);
    this.vBoobVel[1].set(0, 0, 0);
    this.vAssPos[0].set(0, 0, 0);
    this.vAssPos[1].set(0, 0, 0);
    this.vAssVel[0].set(0, 0, 0);
    this.vAssVel[1].set(0, 0, 0);
    this.vThighPos[0].set(0, 0, 0);
    this.vThighPos[1].set(0, 0, 0);
    this.vThighVel[0].set(0, 0, 0);
    this.vThighVel[1].set(0, 0, 0);
    this.vBelly.set(0, 0, 0);
    this.vBellyVel.set(0, 0, 0);

    if (!this.model) return;
    this.model.root.updateMatrixWorld(true);
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      if (b.bone) {
        b.bone.getWorldPosition(_v1);
        b.bone.getWorldQuaternion(_q1);
        b.kineBonePos.copy(_v1);
        b.kinePos.copy(b.boneToBodyPos).applyQuaternion(_q1).multiplyScalar(this.model.root.scale.x).add(_v1);
        b.kineQuat.copy(_q1).multiply(b.boneToBodyQuat);
        b.pos.copy(b.kinePos);
        b.quat.copy(b.kineQuat);
        b.prevKinePos.copy(b.kinePos);
      }
      b.vel.set(0, 0, 0);
      b.angVel.set(0, 0, 0);
      b.kineVel.set(0, 0, 0);
      b.impulseVel.set(0, 0, 0);
      b.impulseAng.set(0, 0, 0);
    }
    this.smoothHandPushL.set(0, 0, 0);
    this.smoothHandPushR.set(0, 0, 0);
  }

  setExternalHoldDrive(
    active: boolean,
    zone: TapJiggleZone,
    ax: number,
    ay: number,
    az: number,
    yaw = 0
  ): void {
    this.extHoldActive = active;
    this.extHoldZone = zone;
    this.extHoldAccel.set(ax, ay, az);
    this.extHoldYaw = yaw;
  }

  injectImpulse(target: TapJiggleZone, strength = 1.35): void {
    const mult = THREE.MathUtils.clamp(strength, 0.2, 3.0);
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      if (b.invMass === 0) continue;
      const match =
        target === 'all' ||
        (b.category === 'boob' && (target === 'chest' || target === 'chest_l' || target === 'chest_r')) ||
        (b.category === 'ass' && (target === 'hips' || target === 'ass_l' || target === 'ass_r')) ||
        ((b.category === 'hair' || b.category === 'tail_ribbon') && target === 'head') ||
        (b.category === 'skirt' && target === 'hips') ||
        (b.category === 'accessory' && (target === 'arm_l' || target === 'arm_r'));
      if (!match) continue;
      b.impulseVel.x += (Math.random() - 0.5) * 0.55 * mult;
      b.impulseVel.y += 0.72 * mult;
      b.impulseVel.z += (b.category === 'boob' ? 0.55 : -0.45) * mult;
      b.impulseAng.x += (Math.random() - 0.5) * 3.2 * mult;
      b.impulseAng.z += (Math.random() - 0.5) * 2.8 * mult;
    }

    // Virtual shader tissue fallback impulse
    if (target === 'all' || target === 'chest' || target === 'chest_l') {
      this.vBoobVel[0].y += 0.28 * mult;
      this.vBoobVel[0].z += 0.18 * mult;
    }
    if (target === 'all' || target === 'chest' || target === 'chest_r') {
      this.vBoobVel[1].y += 0.28 * mult;
      this.vBoobVel[1].z += 0.18 * mult;
    }
    if (target === 'all' || target === 'hips' || target === 'ass_l') {
      this.vAssVel[0].y += 0.24 * mult;
      this.vAssVel[0].z -= 0.18 * mult;
    }
    if (target === 'all' || target === 'hips' || target === 'ass_r') {
      this.vAssVel[1].y += 0.24 * mult;
      this.vAssVel[1].z -= 0.18 * mult;
    }
    if (target === 'all' || target === 'thigh_l') this.vThighVel[0].x += 0.16 * mult;
    if (target === 'all' || target === 'thigh_r') this.vThighVel[1].x -= 0.16 * mult;
    if (target === 'all' || target === 'belly') this.vBellyVel.z += 0.15 * mult;
  }

  private getCategoryGain(cat: BulletBodyCategory, cfg: BulletMMDPhysicsConfig): number {
    if (cat === 'hair') {
      const ov = cfg.parts.hair;
      return ov?.enabled === false ? 0 : cfg.hairPhysics * (ov?.intensity ?? 1);
    }
    if (cat === 'skirt') {
      const ov = cfg.parts.skirt;
      return ov?.enabled === false ? 0 : cfg.skirtPhysics * (ov?.intensity ?? 1);
    }
    if (cat === 'tail_ribbon') {
      const ov = cfg.parts.hair;
      return ov?.enabled === false ? 0 : cfg.tailRibbonPhysics * (ov?.intensity ?? 1);
    }
    if (cat === 'accessory') {
      const ov = cfg.parts.arms;
      return ov?.enabled === false ? 0 : cfg.accessoryPhysics * (ov?.intensity ?? 1);
    }
    if (cat === 'boob') {
      const ov = cfg.parts.boobs;
      return ov?.enabled === false ? 0 : cfg.boobBulletJiggle * (ov?.intensity ?? 1);
    }
    if (cat === 'ass') {
      const ov = cfg.parts.ass;
      return ov?.enabled === false ? 0 : cfg.assBulletJiggle * (ov?.intensity ?? 1);
    }
    return 1;
  }

  update(
    rawDt: number,
    cfg: BulletMMDPhysicsConfig,
    uniforms: JiggleShaderUniforms,
    modelHeight = 1.65
  ): void {
    if (!this.model) return;
    if (!cfg.enabled) {
      this.clearShaderUniforms(uniforms);
      return;
    }

    const dt = Math.min(Math.max(rawDt, 0.001), 0.045);
    this.elapsedTime += dt;
    const rootScale = Math.max(0.05, this.model.root.scale.x);
    this.model.root.getWorldPosition(_rootPos);
    this.model.root.getWorldQuaternion(_rootQuat);

    // 1. Sample kinematic / bone-follow targets from current animated skeleton
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      b.prevKinePos.copy(b.kinePos);
      if (b.bone) {
        b.bone.getWorldPosition(_v1);
        b.bone.getWorldQuaternion(_q1);
        b.kineBonePos.copy(_v1);
        b.kinePos
          .copy(b.boneToBodyPos)
          .applyQuaternion(_q1)
          .multiplyScalar(rootScale)
          .add(_v1);
        b.kineQuat.copy(_q1).multiply(b.boneToBodyQuat);
        b.kineVel.subVectors(b.kinePos, b.prevKinePos).divideScalar(dt);
        if (b.kineVel.lengthSq() > 64) b.kineVel.set(0, 0, 0);
      } else {
        b.kineBonePos.copy(_rootPos);
        b.kinePos.copy(_rootPos);
        b.kineQuat.copy(_rootQuat);
        b.kineVel.set(0, 0, 0);
      }
      if (b.type === 0) {
        b.pos.copy(b.kinePos);
        b.quat.copy(b.kineQuat);
        b.vel.copy(b.kineVel);
        b.angVel.set(0, 0, 0);
      } else {
        // Apply pending one-shot impulses
        b.vel.add(b.impulseVel);
        b.angVel.add(b.impulseAng);
        b.impulseVel.set(0, 0, 0);
        b.impulseAng.set(0, 0, 0);

        // Snap far-teleported rigid bodies safely (model moved / timeline jumped)
        if (b.pos.distanceToSquared(b.kinePos) > modelHeight * modelHeight * 0.85) {
          b.pos.copy(b.kinePos);
          b.quat.copy(b.kineQuat);
          b.vel.set(0, 0, 0);
          b.angVel.set(0, 0, 0);
        }
      }
    }

    // 2. Real Bullet Sub-Stepped 6DOF Spring Simulation (Mobile-Capped substeps for zero lag)
    const steps = Math.max(1, Math.min(6, Math.round(cfg.substeps)));
    const iters = Math.max(2, Math.min(16, Math.round(cfg.solverIterations)));
    const subDt = (dt * cfg.worldTimeScale) / steps;
    const windX = Math.sin(this.elapsedTime * 1.45) * 0.65 + Math.sin(this.elapsedTime * 2.9) * 0.35;
    const windZ = Math.cos(this.elapsedTime * 1.15) * 0.5 + 0.35;

    for (let s = 0; s < steps; s++) {

      // Step A: Integrate forces (Gravity + Stage Wind + External Drive + Damping)
      for (let i = 0; i < this.bodies.length; i++) {
        const b = this.bodies[i];
        if (b.invMass === 0) continue;

        const gain = this.getCategoryGain(b.category, cfg);
        if (gain <= 0.005) {
          b.pos.copy(b.kinePos);
          b.quat.copy(b.kineQuat);
          b.vel.set(0, 0, 0);
          b.angVel.set(0, 0, 0);
          continue;
        }

        // Gravity (scaled by category reactivity)
        b.vel.y += cfg.gravity * Math.min(1.35, gain) * subDt;

        // Ambient stage wind for cloth/hair/tails
        if (cfg.windStrength > 0.001 && (b.category === 'hair' || b.category === 'skirt' || b.category === 'tail_ribbon' || b.category === 'accessory')) {
          const wAmp = cfg.windStrength * gain * 1.8;
          b.vel.x += windX * wAmp * subDt;
          b.vel.z += windZ * wAmp * subDt;
        }

        // External swipe / touch hold inertia
        if (this.extHoldActive) {
          b.vel.x += this.extHoldAccel.x * 0.08 * gain * subDt;
          b.vel.y += this.extHoldAccel.y * 0.08 * gain * subDt;
          b.vel.z += this.extHoldAccel.z * 0.08 * gain * subDt;
        }

        // Bullet exponential linear & angular damping
        const linDamp = Math.pow(Math.max(0.01, 1 - THREE.MathUtils.clamp(b.linearDamping * cfg.linearDamping, 0, 0.96)), subDt * 60);
        const angDamp = Math.pow(Math.max(0.01, 1 - THREE.MathUtils.clamp(b.angularDamping * cfg.angularDamping, 0, 0.96)), subDt * 60);
        b.vel.multiplyScalar(linDamp);
        b.angVel.multiplyScalar(angDamp);

        // Clamp max speed so constraints never explode on fast VMD spins
        if (b.vel.lengthSq() > 64) b.vel.setLength(8);
        if (b.angVel.lengthSq() > 400) b.angVel.setLength(20);

        b.pos.addScaledVector(b.vel, subDt);

        // Quaternion exponential integration
        const ax = b.angVel.x * 0.5 * subDt;
        const ay = b.angVel.y * 0.5 * subDt;
        const az = b.angVel.z * 0.5 * subDt;
        const qx = b.quat.x;
        const qy = b.quat.y;
        const qz = b.quat.z;
        const qw = b.quat.w;
        b.quat.set(
          qx + (ax * qw + ay * qz - az * qy),
          qy + (ay * qw - ax * qz + az * qx),
          qz + (az * qw + ax * qy - ay * qx),
          qw - (ax * qx + ay * qy + az * qz)
        ).normalize();
      }

      // Step B: Solve btGeneric6DofSpringConstraint joints (iterative XPBD)
      const iterRelax = 1 / Math.max(1, iters * 0.65);
      for (let it = 0; it < iters; it++) {
        for (let ji = 0; ji < this.joints.length; ji++) {
          const j = this.joints[ji];
          const a = j.bodyA;
          const b = j.bodyB;
          const wSum = a.invMass + b.invMass;
          if (wSum <= 0) continue;

          const gain = Math.max(0.05, this.getCategoryGain(j.category, cfg));
          const invGain = 1 / Math.max(0.25, gain);

          // Joint world anchor in A & B
          _v1.copy(j.offAPos).multiplyScalar(rootScale).applyQuaternion(a.quat).add(a.pos);
          _qFrameA.copy(a.quat).multiply(j.offAQuat);

          _v2.copy(j.offBPos).multiplyScalar(rootScale).applyQuaternion(b.quat).add(b.pos);
          _qFrameB.copy(b.quat).multiply(j.offBQuat);

          // Relative displacement in Frame A local space
          _qInv.copy(_qFrameA).invert();
          _v3.subVectors(_v2, _v1).applyQuaternion(_qInv);

          // 1. 6DOF Linear Springs + Hard Translation Limits
          const linSp = cfg.linearSpringScale * invGain;
          const kLinX = j.spLinX > 0 ? Math.min(0.45, j.spLinX * linSp * subDt * subDt * 6.0) : 0;
          const kLinY = j.spLinY > 0 ? Math.min(0.45, j.spLinY * linSp * subDt * subDt * 6.0) : 0;
          const kLinZ = j.spLinZ > 0 ? Math.min(0.45, j.spLinZ * linSp * subDt * subDt * 6.0) : 0;

          const tMinX = j.tMinX * rootScale;
          const tMaxX = j.tMaxX * rootScale;
          const tMinY = j.tMinY * rootScale;
          const tMaxY = j.tMaxY * rootScale;
          const tMinZ = j.tMinZ * rootScale;
          const tMaxZ = j.tMaxZ * rootScale;

          let corrX = 0;
          let corrY = 0;
          let corrZ = 0;
          if (_v3.x < tMinX) corrX = _v3.x - tMinX;
          else if (_v3.x > tMaxX) corrX = _v3.x - tMaxX;
          else corrX = _v3.x * kLinX;

          if (_v3.y < tMinY) corrY = _v3.y - tMinY;
          else if (_v3.y > tMaxY) corrY = _v3.y - tMaxY;
          else corrY = _v3.y * kLinY;

          if (_v3.z < tMinZ) corrZ = _v3.z - tMinZ;
          else if (_v3.z > tMaxZ) corrZ = _v3.z - tMaxZ;
          else corrZ = _v3.z * kLinZ;

          _v4.set(corrX, corrY, corrZ).applyQuaternion(_qFrameA);
          const posAlpha = Math.min(0.95, 0.72 * iterRelax + 0.28);
          if (a.invMass > 0) {
            const fA = (a.invMass / wSum) * posAlpha;
            a.pos.addScaledVector(_v4, fA);
            a.vel.addScaledVector(_v4, fA / Math.max(1e-4, subDt) * (1 - cfg.additionalDamping * 0.45));
          }
          if (b.invMass > 0) {
            const fB = (b.invMass / wSum) * posAlpha;
            b.pos.addScaledVector(_v4, -fB);
            b.vel.addScaledVector(_v4, -fB / Math.max(1e-4, subDt) * (1 - cfg.additionalDamping * 0.45));
          }

          // 2. 6DOF Angular Springs + Hard Angular Limits
          _qRel.copy(_qInv).multiply(_qFrameB);
          _e1.setFromQuaternion(_qRel, 'XYZ');

          const limScale = THREE.MathUtils.clamp(cfg.angularLimitScale * Math.min(1.5, Math.max(0.55, gain)), 0.1, 2.2);
          const rotSp = cfg.angularSpringScale * invGain;
          const angStiffBase = subDt * subDt * 8.5;

          const solveAxisAng = (ang: number, minA: number, maxA: number, springK: number): number => {
            const lo = minA * limScale;
            const hi = maxA * limScale;
            if (lo > hi) return 0;
            let err = 0;
            if (ang < lo) {
              err = ang - lo;
            } else if (ang > hi) {
              err = ang - hi;
            } else if (springK > 0) {
              err = ang * Math.min(0.42, springK * rotSp * angStiffBase);
            }
            return THREE.MathUtils.clamp(err, -0.5, 0.5);
          };

          const axErr = solveAxisAng(_e1.x, j.rMinX, j.rMaxX, j.spRotX);
          const ayErr = solveAxisAng(_e1.y, j.rMinY, j.rMaxY, j.spRotY);
          const azErr = solveAxisAng(_e1.z, j.rMinZ, j.rMaxZ, j.spRotZ);

          if (Math.abs(axErr) > 1e-5 || Math.abs(ayErr) > 1e-5 || Math.abs(azErr) > 1e-5) {
            _v5.set(axErr, ayErr, azErr).applyQuaternion(_qFrameA);
            const hasLimitHit =
              _e1.x < j.rMinX * limScale ||
              _e1.x > j.rMaxX * limScale ||
              _e1.y < j.rMinY * limScale ||
              _e1.y > j.rMaxY * limScale ||
              _e1.z < j.rMinZ * limScale ||
              _e1.z > j.rMaxZ * limScale;
            const angAlpha = hasLimitHit ? Math.min(0.92, 0.88 * iterRelax + 0.22) : 0.65 * iterRelax;
            if (b.invMass > 0) {
              const fB = b.invMass / wSum;
              _v6.copy(_v5).multiplyScalar(-fB * angAlpha);
              _e1.set(_v6.x, _v6.y, _v6.z, 'XYZ');
              _qDelta.setFromEuler(_e1);
              b.quat.premultiply(_qDelta).normalize();
              b.angVel.addScaledVector(_v5, -fB * angAlpha * (1 - cfg.additionalDamping * 0.55) / Math.max(1e-4, subDt) * 0.18);
            }
            if (a.invMass > 0) {
              const fA = a.invMass / wSum;
              _v6.copy(_v5).multiplyScalar(fA * angAlpha);
              _e1.set(_v6.x, _v6.y, _v6.z, 'XYZ');
              _qDelta.setFromEuler(_e1);
              a.quat.premultiply(_qDelta).normalize();
              a.angVel.addScaledVector(_v5, fA * angAlpha * (1 - cfg.additionalDamping * 0.55) / Math.max(1e-4, subDt) * 0.18);
            }
          }
        }
      }

      // Step C: Group-Filtered Symmetrical Rigid Body Collisions (Sphere / OBB Box / Segment-Segment Capsule)
      const marginBoost = cfg.collisionMargin;
      for (let pi = 0; pi < this.collisionPairCount; pi++) {
        const a = this.bodies[this.collisionPairs[pi * 2]];
        const b = this.bodies[this.collisionPairs[pi * 2 + 1]];
        const wSum = a.invMass + b.invMass;
        if (wSum <= 0) continue;

        _v1.copy(a.pos);
        _v2.copy(b.pos);

        let rA = a.sizeX * rootScale * marginBoost;
        let rB = b.sizeX * rootScale * marginBoost;

        if (a.shapeType === 2 && b.shapeType === 2 && a.sizeY > 0.004 && b.sizeY > 0.004) {
          // Exact closest points between two Capsule 3D line segments (A and B)
          const hhA = a.sizeY * 0.5 * rootScale;
          _segD1.set(0, hhA, 0).applyQuaternion(a.quat);
          _capA0.subVectors(a.pos, _segD1);
          _capA1.addVectors(a.pos, _segD1);

          const hhB = b.sizeY * 0.5 * rootScale;
          _segD2.set(0, hhB, 0).applyQuaternion(b.quat);
          _capB0.subVectors(b.pos, _segD2);
          _capB1.addVectors(b.pos, _segD2);

          closestPtsSegmentSegment(_capA0, _capA1, _capB0, _capB1, _v1, _v2);
        } else {
          if (a.shapeType === 2 && a.sizeY > 0.004) {
            const hhA = a.sizeY * 0.5 * rootScale;
            _v3.set(0, hhA, 0).applyQuaternion(a.quat);
            _capA0.subVectors(a.pos, _v3);
            _capA1.addVectors(a.pos, _v3);
            _v4.subVectors(_capA1, _capA0);
            const lenSq = Math.max(1e-8, _v4.lengthSq());
            const t = THREE.MathUtils.clamp(_v5.subVectors(_v2, _capA0).dot(_v4) / lenSq, 0, 1);
            _v1.copy(_capA0).addScaledVector(_v4, t);
          } else if (b.shapeType === 2 && b.sizeY > 0.004) {
            const hhB = b.sizeY * 0.5 * rootScale;
            _v3.set(0, hhB, 0).applyQuaternion(b.quat);
            _capB0.subVectors(b.pos, _v3);
            _capB1.addVectors(b.pos, _v3);
            _v4.subVectors(_capB1, _capB0);
            const lenSq = Math.max(1e-8, _v4.lengthSq());
            const t = THREE.MathUtils.clamp(_v5.subVectors(_v1, _capB0).dot(_v4) / lenSq, 0, 1);
            _v2.copy(_capB0).addScaledVector(_v4, t);
          }

          if (a.shapeType === 1) {
            // OBB Box A -> closest point to _v2 (Capsule point or Sphere B)
            _qInv.copy(a.quat).invert();
            _boxLocal.subVectors(_v2, a.pos).applyQuaternion(_qInv);
            const hx = a.sizeX * rootScale * marginBoost;
            const hy = a.sizeY * rootScale * marginBoost;
            const hz = a.sizeZ * rootScale * marginBoost;
            _boxClamped.set(
              THREE.MathUtils.clamp(_boxLocal.x, -hx, hx),
              THREE.MathUtils.clamp(_boxLocal.y, -hy, hy),
              THREE.MathUtils.clamp(_boxLocal.z, -hz, hz)
            );
            _v1.copy(_boxClamped).applyQuaternion(a.quat).add(a.pos);
            rA = 0.002;
          }
          if (b.shapeType === 1) {
            // OBB Box B -> closest point to _v1 (Capsule point or Sphere A)
            _qInv.copy(b.quat).invert();
            _boxLocal.subVectors(_v1, b.pos).applyQuaternion(_qInv);
            const hx = b.sizeX * rootScale * marginBoost;
            const hy = b.sizeY * rootScale * marginBoost;
            const hz = b.sizeZ * rootScale * marginBoost;
            _boxClamped.set(
              THREE.MathUtils.clamp(_boxLocal.x, -hx, hx),
              THREE.MathUtils.clamp(_boxLocal.y, -hy, hy),
              THREE.MathUtils.clamp(_boxLocal.z, -hz, hz)
            );
            _v2.copy(_boxClamped).applyQuaternion(b.quat).add(b.pos);
            rB = 0.002;
          }
        }

        _v3.subVectors(_v2, _v1);
        const distSq = _v3.lengthSq();
        const effMinDist = rA + rB;
        if (distSq >= effMinDist * effMinDist || distSq < 1e-10) continue;

        const dist = Math.sqrt(distSq);
        const pen = effMinDist - dist;
        _v3.divideScalar(dist); // normal A -> B

        const corr = pen * 0.78;
        if (a.invMass > 0) a.pos.addScaledVector(_v3, -corr * (a.invMass / wSum));
        if (b.invMass > 0) b.pos.addScaledVector(_v3, corr * (b.invMass / wSum));

        // Relative velocity restitution + friction
        _v4.subVectors(b.vel, a.vel);
        const vn = _v4.dot(_v3);
        if (vn < 0) {
          const rest = THREE.MathUtils.clamp(Math.min(a.restitution, b.restitution) * cfg.restitution, 0, 0.85);
          const jn = -(1 + rest) * vn;
          if (a.invMass > 0) a.vel.addScaledVector(_v3, -jn * (a.invMass / wSum));
          if (b.invMass > 0) b.vel.addScaledVector(_v3, jn * (b.invMass / wSum));

          const fric = THREE.MathUtils.clamp(Math.sqrt(a.friction * b.friction) * cfg.friction * 0.25, 0, 0.5);
          _v5.copy(_v4).addScaledVector(_v3, -vn);
          if (a.invMass > 0) a.vel.addScaledVector(_v5, fric * (a.invMass / wSum));
          if (b.invMass > 0) b.vel.addScaledVector(_v5, -fric * (b.invMass / wSum));
        }
      }

      // Step D: Exact PC MMD Type 2 Pivot Alignment (keeps bone origin attached while letting b.quat swing outward!)
      for (let i = 0; i < this.bodies.length; i++) {
        const b = this.bodies[i];
        if (b.type === 2 && b.bone) {
          _v2.copy(b.bodyToBonePos).multiplyScalar(rootScale).applyQuaternion(b.quat);
          _v1.subVectors(b.kineBonePos, _v2);
          b.pos.lerp(_v1, 0.86);
        }
      }
    }

    // 3. Write solved dynamic Rigid Body transforms back to Skeleton Bones (sorted parent-before-child)
    for (let i = 0; i < this.dynBodiesSorted.length; i++) {
      const b = this.dynBodiesSorted[i];
      const bone = b.bone;
      if (!bone) continue;
      if (this.getCategoryGain(b.category, cfg) <= 0.005) continue;

      // Solved bone world transform = BodyWorld * bodyToBone
      _v1.copy(b.bodyToBonePos).multiplyScalar(rootScale).applyQuaternion(b.quat).add(b.pos);
      _q1.copy(b.quat).multiply(b.bodyToBoneQuat);

      if (bone.parent) {
        bone.parent.updateMatrixWorld(false);
        _m4ParentInv.copy(bone.parent.matrixWorld).invert();
        _m4A.compose(_v1, _q1, _scaleOne);
        _m4B.multiplyMatrices(_m4ParentInv, _m4A);
        _m4B.decompose(_v2, _q2, _v3);
        bone.quaternion.copy(_q2);
        if (b.type === 1) {
          bone.position.copy(_v2);
        }
      } else {
        bone.quaternion.copy(_q1);
        if (b.type === 1) bone.position.copy(_v1);
      }
      bone.updateMatrixWorld(true);
    }

    // 4. Virtual Blender-Guide Boob & Ass Soft-Tissue Uniform Fallback when model lacks chest/glute bones
    this.updateVirtualBoobAssUniforms(dt, cfg, uniforms, modelHeight);
  }

  /**
   * PC MMD Bullet Anti-Body-Clipping Solver for dancing Arms / Elbows / Wrists / Hands:
   * Prevents hands & forearms from passing through chest, breasts, waist, pelvis & thighs.
   * Zero per-frame heap allocations; scales colliders live with BodyProportions.
   */
  solveHandBodyAntiClipping(
    rawDt: number,
    cfg: BulletMMDPhysicsConfig,
    proportions?: BodyProportions
  ): void {
    if (!this.model || !cfg.enabled) return;
    const strength = cfg.handBodyAntiClip ?? 1.0;
    if (strength <= 0.01 || !cfg.parts.arms.enabled) return;

    const dt = Math.min(Math.max(rawDt, 0.001), 0.045);
    const rootScale = Math.max(0.05, this.model.root.scale.x);
    const modelH = (this.model.modelHeight || 1.65) * rootScale;
    const margin = THREE.MathUtils.clamp(cfg.handBodyMargin ?? 1.0, 0.5, 2.0);
    const armScale = THREE.MathUtils.clamp(strength * (cfg.parts.arms.intensity ?? 1.0), 0, 2.0);
    if (armScale <= 0.01) return;

    const cb = this.clipBones;
    if (!cb.hip && !cb.chest && !cb.upperChest) return;

    // 1. Sample anatomical torso / pelvis / chest / boob / thigh colliders
    if (cb.hip) cb.hip.getWorldPosition(_colA);
    else this.model.root.getWorldPosition(_colA);

    if (cb.chest) cb.chest.getWorldPosition(_colB);
    else _colB.copy(_colA).add({ x: 0, y: modelH * 0.15, z: 0 });

    if (cb.upperChest) {
      cb.upperChest.getWorldPosition(_colC);
      cb.upperChest.getWorldQuaternion(_q1);
    } else if (cb.chest) {
      _colC.copy(_colB);
      cb.chest.getWorldQuaternion(_q1);
    } else {
      _colC.copy(_colA).add({ x: 0, y: modelH * 0.25, z: 0 } as THREE.Vector3);
      this.model.root.getWorldQuaternion(_q1);
    }

    const boobSize = proportions?.boobSize ?? 1.0;
    const boobProj = proportions?.boobProjection ?? 1.0;
    const waistSize = proportions?.waistSize ?? 1.0;
    const hipWidth = proportions?.hipWidth ?? 1.0;
    const assSize = proportions?.assSize ?? 1.0;
    const thighSize = proportions?.thighSize ?? 1.0;

    // Spine capsule endpoints: pelvis -> upper chest
    const torsoRadius = modelH * 0.072 * (0.55 + waistSize * 0.45) * margin;
    const pelvisRadius = modelH * 0.082 * (0.55 + Math.max(hipWidth, assSize * 0.9) * 0.45) * margin;

    // Head sphere
    const hasHead = Boolean(cb.head);
    if (cb.head) cb.head.getWorldPosition(_headP);
    const headRadius = modelH * 0.068 * margin;

    // Breast spheres (use breast bones if rigged, else chest front projection offset)
    const boobRadius = modelH * 0.052 * (0.65 + boobSize * 0.38) * margin;
    const chestFwdZ = modelH * 0.056 * (0.7 + boobProj * 0.35);
    const chestSideX = modelH * 0.048 * (proportions?.boobSpacing ?? 1.0);
    if (cb.breastL) {
      cb.breastL.getWorldPosition(_boobL);
    } else {
      _boobL.set(chestSideX, 0.01 * modelH, chestFwdZ).applyQuaternion(_q1).add(_colC);
    }
    if (cb.breastR) {
      cb.breastR.getWorldPosition(_boobR);
    } else {
      _boobR.set(-chestSideX, 0.01 * modelH, chestFwdZ).applyQuaternion(_q1).add(_colC);
    }

    // Thigh capsules
    const hasThighL = Boolean(cb.thighL && cb.kneeL);
    const hasThighR = Boolean(cb.thighR && cb.kneeR);
    const thighRadius = modelH * 0.048 * (0.55 + thighSize * 0.45) * margin;
    if (hasThighL) {
      cb.thighL!.getWorldPosition(_thighL0);
      cb.kneeL!.getWorldPosition(_thighL1);
    }
    if (hasThighR) {
      cb.thighR!.getWorldPosition(_thighR0);
      cb.kneeR!.getWorldPosition(_thighR1);
    }

    const pushSphere = (pt: THREE.Vector3, center: THREE.Vector3, rad: number, outPush: THREE.Vector3) => {
      _v4.subVectors(pt, center);
      const dSq = _v4.lengthSq();
      if (dSq < rad * rad && dSq > 1e-9) {
        const d = Math.sqrt(dSq);
        const pen = rad - d;
        _v4.multiplyScalar(pen / d);
        if (_v4.lengthSq() > outPush.lengthSq()) outPush.copy(_v4);
      }
    };

    const pushCapsule = (
      pt: THREE.Vector3,
      segA: THREE.Vector3,
      segB: THREE.Vector3,
      rad: number,
      outPush: THREE.Vector3
    ) => {
      _v5.subVectors(segB, segA);
      const lenSq = Math.max(1e-8, _v5.lengthSq());
      const t = THREE.MathUtils.clamp(_v6.subVectors(pt, segA).dot(_v5) / lenSq, 0, 1);
      _colD.copy(segA).addScaledVector(_v5, t);
      pushSphere(pt, _colD, rad, outPush);
    };

    const handTipLen = modelH * 0.055;
    const smoothAlpha = 1 - Math.exp(-26 * dt);

    const solveArmSide = (
      armBone: THREE.Bone | null,
      elbowBone: THREE.Bone | null,
      wristBone: THREE.Bone | null,
      smoothPush: THREE.Vector3
    ) => {
      if (!armBone || !elbowBone || !wristBone) return;

      armBone.getWorldPosition(_armP0);
      elbowBone.getWorldPosition(_armP1);
      wristBone.getWorldPosition(_armP2);

      // Estimate palm/fingertip ahead of wrist along forearm vector
      _armDirA.subVectors(_armP2, _armP1);
      const forearmLen = _armDirA.length();
      if (forearmLen < 0.02) return;
      _armDirA.divideScalar(forearmLen);
      _armTip.copy(_armP2).addScaledVector(_armDirA, handTipLen);

      // Find worst penetration across forearm midpoint, wrist & fingertip
      _pushBest.set(0, 0, 0);
      for (let sample = 0; sample < 3; sample++) {
        if (sample === 0) _v1.copy(_armP2); // wrist
        else if (sample === 1) _v1.copy(_armTip); // palm / fingers
        else _v1.lerpVectors(_armP1, _armP2, 0.55); // forearm mid

        const handPad = sample === 2 ? 0.018 * modelH : 0.024 * modelH;
        // Spine lower->chest & chest->upperChest capsules
        pushCapsule(_v1, _colA, _colC, torsoRadius + handPad, _pushBest);
        pushSphere(_v1, _colA, pelvisRadius + handPad, _pushBest);
        pushSphere(_v1, _boobL, boobRadius + handPad, _pushBest);
        pushSphere(_v1, _boobR, boobRadius + handPad, _pushBest);
        if (hasHead) pushSphere(_v1, _headP, headRadius + handPad * 0.7, _pushBest);
        if (hasThighL) pushCapsule(_v1, _thighL0, _thighL1, thighRadius + handPad, _pushBest);
        if (hasThighR) pushCapsule(_v1, _thighR0, _thighR1, thighRadius + handPad, _pushBest);
      }

      // Exponential smoothing prevents jitter when hands brush near chest/thigh boundary
      smoothPush.lerp(_pushBest, smoothAlpha);
      if (smoothPush.lengthSq() < 1e-7) return;

      // Apply smooth corrective swing to UpperArm (35%) and Forearm/Elbow (65%) toward pushed target
      _v2.copy(_armP2).addScaledVector(smoothPush, Math.min(1.4, armScale));

      // 1. Rotate UpperArm slightly outward/away
      _armDirA.subVectors(_armP2, _armP0).normalize();
      _armDirB.subVectors(_v2, _armP0).normalize();
      _qDelta.setFromUnitVectors(_armDirA, _armDirB);
      // Scale correction angle to 38% for UpperArm
      _q1.identity().slerp(_qDelta, 0.38);
      if (armBone.parent) {
        armBone.parent.getWorldQuaternion(_qInv).invert();
        armBone.getWorldQuaternion(_q2);
        // localNew = parentInv * q1 * worldOld
        _qFrameA.copy(_qInv).multiply(_q1).multiply(_q2);
        armBone.quaternion.copy(_qFrameA).normalize();
      } else {
        armBone.quaternion.premultiply(_q1).normalize();
      }
      armBone.updateMatrixWorld(true);

      // 2. Re-sample elbow/wrist and rotate Forearm for remaining clearance
      elbowBone.getWorldPosition(_armP1);
      wristBone.getWorldPosition(_armP2);
      _armDirA.subVectors(_armP2, _armP1);
      if (_armDirA.lengthSq() > 1e-6) {
        _armDirA.normalize();
        _armDirB.subVectors(_v2, _armP1);
        if (_armDirB.lengthSq() > 1e-6) {
          _armDirB.normalize();
          _qDelta.setFromUnitVectors(_armDirA, _armDirB);
          _q1.identity().slerp(_qDelta, 0.78);
          if (elbowBone.parent) {
            elbowBone.parent.getWorldQuaternion(_qInv).invert();
            elbowBone.getWorldQuaternion(_q2);
            _qFrameA.copy(_qInv).multiply(_q1).multiply(_q2);
            elbowBone.quaternion.copy(_qFrameA).normalize();
          } else {
            elbowBone.quaternion.premultiply(_q1).normalize();
          }
          elbowBone.updateMatrixWorld(true);
        }
      }
    };

    solveArmSide(cb.armL, cb.elbowL, cb.wristL, this.smoothHandPushL);
    solveArmSide(cb.armR, cb.elbowR, cb.wristR, this.smoothHandPushR);
  }

  private updateVirtualBoobAssUniforms(
    dt: number,
    cfg: BulletMMDPhysicsConfig,
    uniforms: JiggleShaderUniforms,
    modelHeight: number
  ): void {
    const useVirtualBoobs = !this.hasBreastBones && cfg.parts.boobs.enabled && cfg.boobBulletJiggle > 0.01;
    const useVirtualAss = !this.hasGluteBones && cfg.parts.ass.enabled && cfg.assBulletJiggle > 0.01;
    const useVirtualThighs = cfg.parts.thighs.enabled && cfg.assBulletJiggle > 0.01;
    const useVirtualBelly = cfg.parts.belly.enabled && cfg.boobBulletJiggle > 0.01;

    if (!useVirtualBoobs && !useVirtualAss && !useVirtualThighs && !useVirtualBelly) {
      this.clearShaderUniforms(uniforms);
      return;
    }

    if (this.chestBone) {
      this.chestBone.getWorldPosition(_chestPos);
      this.chestBone.getWorldQuaternion(_chestQuat);
    } else {
      _chestPos.copy(_rootPos);
      _chestQuat.copy(_rootQuat);
    }
    if (this.hipBone) {
      this.hipBone.getWorldPosition(_hipPos);
      this.hipBone.getWorldQuaternion(_hipQuat);
    } else {
      _hipPos.copy(_rootPos);
      _hipQuat.copy(_rootQuat);
    }

    if (!this.hasPrevSamples) {
      this.prevChestPos.copy(_chestPos);
      this.prevHipPos.copy(_hipPos);
      this.prevChestVel.set(0, 0, 0);
      this.prevHipVel.set(0, 0, 0);
      this.prevChestQuat.copy(_chestQuat);
      this.prevHipQuat.copy(_hipQuat);
      this.hasPrevSamples = true;
      return;
    }

    const chestVel = _v1.subVectors(_chestPos, this.prevChestPos).divideScalar(dt);
    const hipVel = _v2.subVectors(_hipPos, this.prevHipPos).divideScalar(dt);
    const chestAccelW = _v3.subVectors(chestVel, this.prevChestVel).divideScalar(dt).clampLength(0, 32);
    const hipAccelW = _v4.subVectors(hipVel, this.prevHipVel).divideScalar(dt).clampLength(0, 32);

    this.prevChestPos.copy(_chestPos);
    this.prevHipPos.copy(_hipPos);
    this.prevChestVel.copy(chestVel);
    this.prevHipVel.copy(hipVel);

    _chestInvQ.copy(_chestQuat).invert();
    _hipInvQ.copy(_hipQuat).invert();

    // Angular velocity impulse from chest yaw spin
    _qDelta.copy(this.prevChestQuat).invert().multiply(_chestQuat);
    this.prevChestQuat.copy(_chestQuat);
    _localAngVel.set(_qDelta.x, _qDelta.y, _qDelta.z).multiplyScalar(2 / dt).clampLength(0, 14);

    // Sub-step virtual Bullet 6DOF springs for L/R chest, L/R ass, thighs & belly
    const subDt = dt * 0.5;
    const omegaBoob = Math.sqrt(42 * cfg.linearSpringScale);
    const zetaBoob = THREE.MathUtils.clamp(0.14 * cfg.linearDamping, 0.05, 0.55);
    const omegaAss = Math.sqrt(46 * cfg.linearSpringScale);
    const zetaAss = THREE.MathUtils.clamp(0.16 * cfg.linearDamping, 0.05, 0.58);

    const stepSpring = (
      pos: THREE.Vector3,
      vel: THREE.Vector3,
      forceX: number,
      forceY: number,
      forceZ: number,
      omega: number,
      zeta: number,
      limitM: number
    ) => {
      const k = omega * omega;
      const c = 2 * zeta * omega;
      for (let s = 0; s < 2; s++) {
        vel.x += (forceX - k * pos.x - c * vel.x) * subDt;
        vel.y += (forceY - k * pos.y - c * vel.y) * subDt;
        vel.z += (forceZ - k * pos.z - c * vel.z) * subDt;
        pos.addScaledVector(vel, subDt);
      }
      if (pos.lengthSq() > limitM * limitM) pos.setLength(limitM);
    };

    const boobMult = cfg.boobBulletJiggle * cfg.parts.boobs.intensity;
    const assMult = cfg.assBulletJiggle * cfg.parts.ass.intensity;

    if (useVirtualBoobs) {
      _localAccel.copy(chestAccelW).applyQuaternion(_chestInvQ);
      const extX = this.extHoldActive ? this.extHoldAccel.x * 0.25 : 0;
      const extY = this.extHoldActive ? this.extHoldAccel.y * 0.25 : 0;
      const extZ = this.extHoldActive ? this.extHoldAccel.z * 0.25 : 0;
      const fx = (-_localAccel.x * 0.032 + _localAngVel.y * 0.05 + extX) * boobMult;
      const fy = (-_localAccel.y * 0.042 + cfg.gravity * 0.008 + extY) * boobMult;
      const fz = (-_localAccel.z * 0.034 + extZ) * boobMult;
      stepSpring(this.vBoobPos[0], this.vBoobVel[0], fx, fy, fz, omegaBoob, zetaBoob, 0.024 * modelHeight);
      stepSpring(this.vBoobPos[1], this.vBoobVel[1], fx * 0.96, fy * 0.98, fz * 1.04, omegaBoob * 1.03, zetaBoob, 0.024 * modelHeight);
      uniforms.uChestOffsetL.value.copy(this.vBoobPos[0]);
      uniforms.uChestOffsetR.value.copy(this.vBoobPos[1]);
      uniforms.uChestWaveL.value.set(this.vBoobVel[0].x * 0.014, this.vBoobVel[0].y * 0.016, this.vBoobVel[0].z * 0.014);
      uniforms.uChestWaveR.value.set(this.vBoobVel[1].x * 0.014, this.vBoobVel[1].y * 0.016, this.vBoobVel[1].z * 0.014);
    } else {
      uniforms.uChestOffsetL.value.set(0, 0, 0);
      uniforms.uChestOffsetR.value.set(0, 0, 0);
      uniforms.uChestWaveL.value.set(0, 0, 0);
      uniforms.uChestWaveR.value.set(0, 0, 0);
    }

    if (useVirtualAss) {
      _localAccel.copy(hipAccelW).applyQuaternion(_hipInvQ);
      const fx = (-_localAccel.x * 0.032) * assMult;
      const fy = (-_localAccel.y * 0.038 + cfg.gravity * 0.006) * assMult;
      const fz = (-_localAccel.z * 0.030) * assMult;
      stepSpring(this.vAssPos[0], this.vAssVel[0], fx, fy, fz, omegaAss, zetaAss, 0.020 * modelHeight);
      stepSpring(this.vAssPos[1], this.vAssVel[1], fx * 0.95, fy * 1.02, fz * 0.97, omegaAss * 0.98, zetaAss, 0.020 * modelHeight);
      uniforms.uHipOffsetL.value.copy(this.vAssPos[0]);
      uniforms.uHipOffsetR.value.copy(this.vAssPos[1]);
      uniforms.uHipWaveL.value.set(this.vAssVel[0].x * 0.012, this.vAssVel[0].y * 0.014, this.vAssVel[0].z * 0.012);
      uniforms.uHipWaveR.value.set(this.vAssVel[1].x * 0.012, this.vAssVel[1].y * 0.014, this.vAssVel[1].z * 0.012);
    } else {
      uniforms.uHipOffsetL.value.set(0, 0, 0);
      uniforms.uHipOffsetR.value.set(0, 0, 0);
      uniforms.uHipWaveL.value.set(0, 0, 0);
      uniforms.uHipWaveR.value.set(0, 0, 0);
    }

    if (useVirtualThighs) {
      _localAccel.copy(hipAccelW).applyQuaternion(_hipInvQ);
      const tMult = cfg.parts.thighs.intensity * Math.min(1.6, assMult);
      stepSpring(this.vThighPos[0], this.vThighVel[0], -_localAccel.x * 0.018 * tMult, -_localAccel.y * 0.020 * tMult, -_localAccel.z * 0.018 * tMult, 7.2, 0.19, 0.012 * modelHeight);
      stepSpring(this.vThighPos[1], this.vThighVel[1], -_localAccel.x * 0.018 * tMult, -_localAccel.y * 0.020 * tMult, -_localAccel.z * 0.018 * tMult, 7.2, 0.19, 0.012 * modelHeight);
      uniforms.uThighOffsetL.value.copy(this.vThighPos[0]);
      uniforms.uThighOffsetR.value.copy(this.vThighPos[1]);
    } else {
      uniforms.uThighOffsetL.value.set(0, 0, 0);
      uniforms.uThighOffsetR.value.set(0, 0, 0);
    }

    if (useVirtualBelly) {
      _localAccel.copy(hipAccelW).applyQuaternion(_hipInvQ);
      const breath = Math.sin(this.elapsedTime * 1.65) * 0.0025 * cfg.parts.belly.intensity;
      stepSpring(this.vBelly, this.vBellyVel, -_localAccel.x * 0.012, -_localAccel.y * 0.016, -_localAccel.z * 0.018, 6.4, 0.22, 0.010 * modelHeight);
      uniforms.uBellyOffset.value.set(this.vBelly.x, this.vBelly.y, this.vBelly.z + breath);
    } else {
      uniforms.uBellyOffset.value.set(0, 0, 0);
    }

    uniforms.uUseVertexChest.value = useVirtualBoobs ? 1.0 : 0.0;
    uniforms.uUseVertexHip.value = useVirtualAss ? 1.0 : 0.0;
    uniforms.uUseVertexThigh.value = useVirtualThighs ? 1.0 : 0.0;
    uniforms.uUseVertexBelly.value = useVirtualBelly ? 1.0 : 0.0;
    uniforms.uZZZSquashVolume.value.set(0.35, 0.65, 0.2, 0.15);
    this.stepSkip = (this.stepSkip + 1) & 1;
  }
}
