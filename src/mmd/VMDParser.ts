import * as THREE from 'three';
import { BuiltinMotionPreset, ParsedVMD, VMDBoneKeyframe, VMDCameraKeyframe, VMDMorphKeyframe } from '../types';

const shiftJisDecoder = new TextDecoder('shift-jis', { fatal: false });

function readShiftJis(view: DataView, offset: number, length: number): string {
  const bytes = new Uint8Array(view.buffer, view.byteOffset + offset, length);
  let end = bytes.indexOf(0);
  if (end === -1) end = length;
  return shiftJisDecoder.decode(bytes.subarray(0, end)).trim();
}

export function parseVMD(buffer: ArrayBuffer, fileName: string): ParsedVMD {
  const view = new DataView(buffer);
  let offset = 0;

  const header = readShiftJis(view, 0, 30);
  if (!header.startsWith('Vocaloid Motion Data')) {
    throw new Error(`Invalid VMD file header: ${fileName}`);
  }
  offset = 30;

  const modelName = readShiftJis(view, offset, 20);
  offset += 20;

  const boneFrames = new Map<string, VMDBoneKeyframe[]>();
  const morphFrames = new Map<string, VMDMorphKeyframe[]>();
  const cameraFrames: VMDCameraKeyframe[] = [];

  let maxFrame = 0;

  // 1. Bone keyframes (111 bytes each)
  if (offset + 4 <= view.byteLength) {
    const boneCount = view.getUint32(offset, true);
    offset += 4;

    for (let i = 0; i < boneCount && offset + 111 <= view.byteLength; i++) {
      const boneName = readShiftJis(view, offset, 15);
      offset += 15;
      const frame = view.getUint32(offset, true);
      offset += 4;

      // VMD -> Three.js right-handed space: invert Z position and X/Y quaternion
      const rpx = view.getFloat32(offset, true) * 0.08; // MMD unit (~8cm) -> meters
      const rpy = view.getFloat32(offset + 4, true) * 0.08;
      const rpz = -view.getFloat32(offset + 8, true) * 0.08;
      const px = Number.isFinite(rpx) ? rpx : 0;
      const py = Number.isFinite(rpy) ? rpy : 0;
      const pz = Number.isFinite(rpz) ? rpz : 0;
      offset += 12;

      let qx = -view.getFloat32(offset, true);
      let qy = -view.getFloat32(offset + 4, true);
      let qz = view.getFloat32(offset + 8, true);
      let qw = view.getFloat32(offset + 12, true);
      offset += 16;

      // Sanitize zero / denormalized quaternions so bones never collapse to singular matrices
      const qLenSq = qx * qx + qy * qy + qz * qz + qw * qw;
      if (!Number.isFinite(qLenSq) || qLenSq < 1e-8) {
        qx = 0;
        qy = 0;
        qz = 0;
        qw = 1;
      } else if (Math.abs(qLenSq - 1.0) > 1e-4) {
        const invLen = 1 / Math.sqrt(qLenSq);
        qx *= invLen;
        qy *= invLen;
        qz *= invLen;
        qw *= invLen;
      }

      // Skip 64-byte Bezier interpolation table (we interpolate smoothly via slerp/lerp)
      offset += 64;

      if (frame > maxFrame) maxFrame = frame;

      let list = boneFrames.get(boneName);
      if (!list) {
        list = [];
        boneFrames.set(boneName, list);
      }
      list.push({
        boneName,
        frame,
        position: [px, py, pz],
        quaternion: [qx, qy, qz, qw],
      });
    }
  }

  // Sort bone keyframes by frame
  boneFrames.forEach((list) => list.sort((a, b) => a.frame - b.frame));

  // 2. Morph keyframes (23 bytes each)
  if (offset + 4 <= view.byteLength) {
    const morphCount = view.getUint32(offset, true);
    offset += 4;

    for (let i = 0; i < morphCount && offset + 23 <= view.byteLength; i++) {
      const morphName = readShiftJis(view, offset, 15);
      offset += 15;
      const frame = view.getUint32(offset, true);
      offset += 4;
      const weight = view.getFloat32(offset, true);
      offset += 4;

      if (frame > maxFrame) maxFrame = frame;

      let list = morphFrames.get(morphName);
      if (!list) {
        list = [];
        morphFrames.set(morphName, list);
      }
      list.push({ morphName, frame, weight });
    }
  }
  morphFrames.forEach((list) => list.sort((a, b) => a.frame - b.frame));

  // 3. Camera keyframes (61 bytes each)
  if (offset + 4 <= view.byteLength) {
    const cameraCount = view.getUint32(offset, true);
    offset += 4;

    for (let i = 0; i < cameraCount && offset + 61 <= view.byteLength; i++) {
      const frame = view.getUint32(offset, true);
      offset += 4;
      const rawDist = view.getFloat32(offset, true) * 0.08;
      const distance = Number.isFinite(rawDist) ? rawDist : -3.2;
      offset += 4;

      const rawTx = view.getFloat32(offset, true) * 0.08;
      const rawTy = view.getFloat32(offset + 4, true) * 0.08;
      const rawTz = -view.getFloat32(offset + 8, true) * 0.08;
      const tx = Number.isFinite(rawTx) ? rawTx : 0;
      const ty = Number.isFinite(rawTy) ? rawTy : 0.9;
      const tz = Number.isFinite(rawTz) ? rawTz : 0;
      offset += 12;

      const rawRx = view.getFloat32(offset, true);
      const rawRy = view.getFloat32(offset + 4, true);
      const rawRz = view.getFloat32(offset + 8, true);
      const rx = Number.isFinite(rawRx) ? rawRx : 0;
      const ry = Number.isFinite(rawRy) ? rawRy : 0;
      const rz = Number.isFinite(rawRz) ? rawRz : 0;
      offset += 12;

      // 24 bytes Cubic Bezier interpolation: X, Y, Z, Rot, Dist, FOV (each 4 bytes: x1, x2, y1, y2 in 0..127)
      const interpolation = new Array<number>(24);
      for (let b = 0; b < 24; b++) {
        interpolation[b] = view.getUint8(offset + b);
      }
      offset += 24;

      const fov = view.getUint32(offset, true);
      offset += 4;
      const perspective = view.getUint8(offset) === 0;
      offset += 1;

      if (frame > maxFrame) maxFrame = frame;

      cameraFrames.push({
        frame,
        distance,
        position: [tx, ty, tz],
        rotation: [rx, ry, rz],
        interpolation,
        fov: Math.max(10, Math.min(115, fov || 30)),
        perspective,
      });
    }
  }
  cameraFrames.sort((a, b) => a.frame - b.frame);

  // 4. Light keyframes (skip safely, 28 bytes each)
  if (offset + 4 <= view.byteLength) {
    const lightCount = view.getUint32(offset, true);
    offset += 4;
    const bytes = lightCount * 28;
    if (lightCount <= 100000 && offset + bytes <= view.byteLength) {
      offset += bytes;
    } else {
      offset = view.byteLength;
    }
  }

  // 5. Self-shadow keyframes (skip safely, 9 bytes each)
  if (offset + 4 <= view.byteLength) {
    const shadowCount = view.getUint32(offset, true);
    offset += 4;
    const bytes = shadowCount * 9;
    if (shadowCount <= 100000 && offset + bytes <= view.byteLength) {
      offset += bytes;
    } else {
      offset = view.byteLength;
    }
  }

  // 6. Model Show & IK Enable/Disable keyframes (critical when dances turn Foot IK off for jumps/kicks)
  const ikEnableFrames = new Map<string, { frame: number; enabled: boolean }[]>();
  if (offset + 4 <= view.byteLength) {
    const showIkCount = view.getUint32(offset, true);
    offset += 4;
    for (let i = 0; i < showIkCount && offset + 9 <= view.byteLength; i++) {
      const frame = view.getUint32(offset, true);
      offset += 4;
      offset += 1; // model show flag
      const ikCount = view.getUint32(offset, true);
      offset += 4;
      if (ikCount > 256 || offset + ikCount * 21 > view.byteLength) break;
      for (let j = 0; j < ikCount; j++) {
        const ikName = readShiftJis(view, offset, 20);
        offset += 20;
        const enabled = view.getUint8(offset) !== 0;
        offset += 1;
        if (ikName) {
          let list = ikEnableFrames.get(ikName);
          if (!list) {
            list = [];
            ikEnableFrames.set(ikName, list);
          }
          list.push({ frame, enabled });
        }
      }
    }
  }
  ikEnableFrames.forEach((list) => list.sort((a, b) => a.frame - b.frame));

  let hasFootIKMotion = false;
  let hasNonZeroFootIK = false;
  let hasFootIKFrames = false;
  boneFrames.forEach((list, name) => {
    if (/^(左足ＩＫ|左足ik|右足ＩＫ|右足ik|左つま先ＩＫ|左つま先ik|右つま先ＩＫ|右つま先ik)$/i.test(name)) {
      if (list.length > 0) hasFootIKFrames = true;
      for (let i = 0; i < list.length; i++) {
        const k = list[i];
        const posMag = Math.abs(k.position[0]) + Math.abs(k.position[1]) + Math.abs(k.position[2]);
        const rotMag = Math.abs(k.quaternion[0]) + Math.abs(k.quaternion[1]) + Math.abs(k.quaternion[2]);
        if (posMag > 1e-4 || rotMag > 1e-4) {
          hasNonZeroFootIK = true;
          break;
        }
      }
    }
  });

  if (hasNonZeroFootIK) {
    hasFootIKMotion = true;
  } else if (hasFootIKFrames) {
    // Enable planted-foot IK only if root/center moves vertically and legs don't have independent FK animation
    let hasCenterVerticalMove = false;
    let hasLegFK = false;
    boneFrames.forEach((list, name) => {
      if (/^(センター|グルーブ|腰|center|groove)$/i.test(name)) {
        for (let i = 0; i < list.length; i++) {
          if (Math.abs(list[i].position[1]) > 0.015) {
            hasCenterVerticalMove = true;
            break;
          }
        }
      } else if (/^(左足|右足|左ひざ|右ひざ|左膝|右膝)$/i.test(name) && list.length > 2) {
        hasLegFK = true;
      }
    });
    hasFootIKMotion = hasCenterVerticalMove && !hasLegFK;
  }

  return {
    id: `vmd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: fileName.replace(/\.vmd$/i, ''),
    modelName,
    duration: Math.max(4.0, maxFrame / 30),
    boneFrames,
    morphFrames,
    cameraFrames,
    ikEnableFrames: ikEnableFrames.size > 0 ? ikEnableFrames : undefined,
    hasCamera: cameraFrames.length > 0,
    hasFootIKMotion,
  };
}

// Evaluate parsed VMD or procedural choreography onto bones & camera
const _qA = new THREE.Quaternion();
const _qB = new THREE.Quaternion();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _eulerCam = new THREE.Euler(0, 0, 0, 'YXZ');
const _qCamA = new THREE.Quaternion();
const _qCamB = new THREE.Quaternion();
const _qCamRes = new THREE.Quaternion();
const _camOffset = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _toSubject = new THREE.Vector3();
const DEG2RAD = Math.PI / 180;

// Deterministic zero-allocation Cubic Bezier evaluator matching PC MMD VMD curve bytes (0..127)
function evalVmdBezier(t: number, x1b: number, x2b: number, y1b: number, y2b: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (x1b === y1b && x2b === y2b) return t;
  const x1 = THREE.MathUtils.clamp(x1b, 0, 127) / 127;
  const x2 = THREE.MathUtils.clamp(x2b, 0, 127) / 127;
  const y1 = THREE.MathUtils.clamp(y1b, 0, 127) / 127;
  const y2 = THREE.MathUtils.clamp(y2b, 0, 127) / 127;

  let lo = 0;
  let hi = 1;
  let u = t;
  for (let i = 0; i < 10; i++) {
    u = 0.5 * (lo + hi);
    const inv = 1 - u;
    const bx = 3 * inv * inv * u * x1 + 3 * inv * u * u * x2 + u * u * u;
    if (bx < t) lo = u;
    else hi = u;
  }
  u = 0.5 * (lo + hi);
  const inv = 1 - u;
  return THREE.MathUtils.clamp(3 * inv * inv * u * y1 + 3 * inv * u * u * y2 + u * u * u, 0, 1);
}

export interface PortraitCameraAdaptOptions {
  enabled: boolean;
  strength: number;
  subjectCenter?: THREE.Vector3 | null;
  subjectHeight?: number;
}

// Map Japanese MMD bone aliases -> normalized lookup keys (including full/half-width IK & kanji)
const BONE_ALIAS_GROUPS: string[][] = [
  ['全ての親', 'mother', 'master', 'all_parent'],
  ['センター', 'center', 'root', 'hips_center'],
  ['グルーブ', 'groove'],
  ['腰', 'hips', 'pelvis', 'waist'],
  ['下半身', 'lower_body', 'lowerbody', 'lower body'],
  ['上半身', 'upper_body', 'spine', 'torso', 'upper body'],
  ['上半身2', 'upper_body2', 'upper_body_2', 'upper chest', 'chest', 'spine2'],
  ['首', 'neck'],
  ['頭', 'head'],
  ['左肩', 'shoulder_l', 'l_shoulder', 'left shoulder'],
  ['左腕', 'arm_l', 'upperarm_l', 'l_arm', 'left arm', 'left upper arm'],
  ['左腕捩', 'arm_twist_l', 'l_arm_twist'],
  ['左ひじ', '左肘', 'elbow_l', 'forearm_l', 'l_elbow', 'left elbow'],
  ['左手捩', 'wrist_twist_l', 'l_wrist_twist'],
  ['左手首', 'wrist_l', 'hand_l', 'l_hand', 'left wrist'],
  ['右肩', 'shoulder_r', 'r_shoulder', 'right shoulder'],
  ['右腕', 'arm_r', 'upperarm_r', 'r_arm', 'right arm', 'right upper arm'],
  ['右腕捩', 'arm_twist_r', 'r_arm_twist'],
  ['右ひじ', '右肘', 'elbow_r', 'forearm_r', 'r_elbow', 'right elbow'],
  ['右手捩', 'wrist_twist_r', 'r_wrist_twist'],
  ['右手首', 'wrist_r', 'hand_r', 'r_hand', 'right wrist'],
  ['左足', 'leg_l', 'thigh_l', 'l_leg', 'l_thigh', 'left leg', 'left thigh'],
  ['左ひざ', '左膝', 'knee_l', 'calf_l', 'l_knee', 'left knee'],
  ['左足首', 'ankle_l', 'foot_l', 'l_foot', 'left ankle', 'left foot'],
  ['右足', 'leg_r', 'thigh_r', 'r_leg', 'r_thigh', 'right leg', 'right thigh'],
  ['右ひざ', '右膝', 'knee_r', 'calf_r', 'r_knee', 'right knee'],
  ['右足首', 'ankle_r', 'foot_r', 'r_foot', 'right ankle', 'right foot'],
  ['左足ＩＫ', '左足ik', 'foot_ik_l', 'leg_ik_l', 'l_foot_ik', 'left foot ik'],
  ['右足ＩＫ', '右足ik', 'foot_ik_r', 'leg_ik_r', 'r_foot_ik', 'right foot ik'],
  ['左つま先ＩＫ', '左つま先ik', 'toe_ik_l', 'l_toe_ik', 'left toe ik'],
  ['右つま先ＩＫ', '右つま先ik', 'toe_ik_r', 'r_toe_ik', 'right toe ik'],
];

function isDefaultMovableBoneName(name: string): boolean {
  return /全ての親|センター|グルーブ|腰|ik|ｉｋ|center|groove|root|hips|pelvis/i.test(name);
}

// Standard FK joint bones must NEVER translate out of their sockets even if a converted PMX left 0x0004 set
function isFixedSocketLimbJoint(name: string): boolean {
  return /^(左|右)?(肩|腕|腕捩\d*|ひじ|肘|手捩\d*|手首|足|足d|ひざ|膝|ひざd|膝d|足首|足首d|つま先|上半身\d*|下半身|首|頭|(親|人差|中|薬|小)指\d*)$/i.test(
    name.trim()
  );
}

const resolvedBoneCache = new WeakMap<Map<string, THREE.Bone>, Map<string, THREE.Bone | null>>();

export function resolveBoneByVMDName(bonesByName: Map<string, THREE.Bone>, vmdName: string): THREE.Bone | undefined {
  let cache = resolvedBoneCache.get(bonesByName);
  if (!cache) {
    cache = new Map();
    resolvedBoneCache.set(bonesByName, cache);
  }
  const cached = cache.get(vmdName);
  if (cached !== undefined) return cached ?? undefined;

  let resolved = bonesByName.get(vmdName);
  if (!resolved) {
    const lower = vmdName.toLowerCase();
    for (const group of BONE_ALIAS_GROUPS) {
      if (group.some((alias) => alias.toLowerCase() === lower)) {
        for (const alias of group) {
          const match = bonesByName.get(alias) || bonesByName.get(alias.toLowerCase());
          if (match) {
            resolved = match;
            break;
          }
        }
        if (resolved) break;
      }
    }
  }
  cache.set(vmdName, resolved ?? null);
  return resolved;
}

export interface CompiledVMDBoneTrack {
  bone: THREE.Bone;
  keyframes: VMDBoneKeyframe[];
  canTranslate: boolean;
  restPos?: THREE.Vector3;
  restQuat?: THREE.Quaternion;
  lastIdx: number;
}

export interface CompiledVMDMorphTrack {
  keyframes: VMDMorphKeyframe[];
  targets: { influences: number[]; index: number }[];
  lastIdx: number;
}

export interface CompiledVMDBindings {
  vmdId: string;
  duration: number;
  boneTracks: CompiledVMDBoneTrack[];
  morphTracks: CompiledVMDMorphTrack[];
}

export function compileVMDForCharacter(
  vmd: ParsedVMD,
  bonesByName: Map<string, THREE.Bone>,
  restPositions: Map<THREE.Bone, THREE.Vector3>,
  restQuaternions: Map<THREE.Bone, THREE.Quaternion>,
  skinnedMeshes: THREE.SkinnedMesh[],
  movableBones?: Set<THREE.Bone>,
  ikLinkBones?: Set<THREE.Bone>
): CompiledVMDBindings {
  const boneTracks: CompiledVMDBoneTrack[] = [];
  const morphTracks: CompiledVMDMorphTrack[] = [];

  vmd.boneFrames.forEach((keyframes, boneName) => {
    if (keyframes.length === 0) return;
    const bone = resolveBoneByVMDName(bonesByName, boneName);
    if (!bone) return;

    // Preserve FK keyframes on thigh/knee bones even when Foot IK is active:
    // MMD applies FK rotations first to define thigh twist & knee-pole direction, then CCDIKSolver refines the chain.
    const canTranslate =
      !isFixedSocketLimbJoint(bone.name) &&
      (movableBones ? movableBones.has(bone) : isDefaultMovableBoneName(bone.name));
    boneTracks.push({
      bone,
      keyframes,
      canTranslate,
      restPos: restPositions.get(bone),
      restQuat: restQuaternions.get(bone),
      lastIdx: 0,
    });
  });

  vmd.morphFrames.forEach((keyframes, morphName) => {
    if (keyframes.length === 0) return;
    const targets: { influences: number[]; index: number }[] = [];
    for (const mesh of skinnedMeshes) {
      if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
        const idx = mesh.morphTargetDictionary[morphName];
        if (idx !== undefined) {
          targets.push({ influences: mesh.morphTargetInfluences, index: idx });
        }
      }
    }
    if (targets.length > 0) {
      morphTracks.push({ keyframes, targets, lastIdx: 0 });
    }
  });

  return {
    vmdId: vmd.id,
    duration: vmd.duration,
    boneTracks,
    morphTracks,
  };
}

export function evaluateCompiledVMDAtTime(
  compiled: CompiledVMDBindings,
  timeSeconds: number
) {
  const frame = (timeSeconds % Math.max(0.1, compiled.duration)) * 30;
  const boneTracks = compiled.boneTracks;

  for (let i = 0, len = boneTracks.length; i < len; i++) {
    const track = boneTracks[i];
    const keyframes = track.keyframes;
    const kfLen = keyframes.length;
    const hiMax = kfLen - 1;
    const bone = track.bone;
    const canTranslate = track.canTranslate;
    const restPos = track.restPos;
    const restQuat = track.restQuat;

    if (frame <= keyframes[0].frame) {
      track.lastIdx = 0;
      const kf = keyframes[0];
      if (canTranslate && restPos) {
        bone.position.set(restPos.x + kf.position[0], restPos.y + kf.position[1], restPos.z + kf.position[2]);
      }
      _qA.set(kf.quaternion[0], kf.quaternion[1], kf.quaternion[2], kf.quaternion[3]);
      if (restQuat) bone.quaternion.copy(restQuat).multiply(_qA);
      else bone.quaternion.copy(_qA);
      continue;
    }

    if (frame >= keyframes[hiMax].frame) {
      track.lastIdx = Math.max(0, hiMax - 1);
      const kf = keyframes[hiMax];
      if (canTranslate && restPos) {
        bone.position.set(restPos.x + kf.position[0], restPos.y + kf.position[1], restPos.z + kf.position[2]);
      }
      _qA.set(kf.quaternion[0], kf.quaternion[1], kf.quaternion[2], kf.quaternion[3]);
      if (restQuat) bone.quaternion.copy(restQuat).multiply(_qA);
      else bone.quaternion.copy(_qA);
      continue;
    }

    let lo = track.lastIdx;
    if (lo >= hiMax) lo = hiMax - 1;
    if (lo < 0) lo = 0;

    // Fast O(1) sequential frame advance check
    if (frame < keyframes[lo].frame) {
      // Looped or scrubbed backward: binary search
      lo = 0;
      let hi = hiMax;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (keyframes[mid].frame <= frame) lo = mid;
        else hi = mid;
      }
    } else if (frame > keyframes[lo + 1].frame) {
      // Step forward up to 4 keys linearly, otherwise binary search
      if (lo + 5 < hiMax && frame <= keyframes[lo + 5].frame) {
        while (lo + 1 < hiMax && keyframes[lo + 1].frame <= frame) lo++;
      } else {
        let hi = hiMax;
        while (lo + 1 < hi) {
          const mid = (lo + hi) >> 1;
          if (keyframes[mid].frame <= frame) lo = mid;
          else hi = mid;
        }
      }
    }

    track.lastIdx = lo;
    const k0 = keyframes[lo];
    const k1 = keyframes[lo + 1];
    const span = k1.frame - k0.frame;
    const t = span > 1e-5 ? THREE.MathUtils.clamp((frame - k0.frame) / span, 0, 1) : 0;

    if (canTranslate && restPos) {
      _vA.set(
        k0.position[0] + (k1.position[0] - k0.position[0]) * t,
        k0.position[1] + (k1.position[1] - k0.position[1]) * t,
        k0.position[2] + (k1.position[2] - k0.position[2]) * t
      );
      bone.position.copy(restPos).add(_vA);
    }

    _qA.set(k0.quaternion[0], k0.quaternion[1], k0.quaternion[2], k0.quaternion[3]);
    _qB.set(k1.quaternion[0], k1.quaternion[1], k1.quaternion[2], k1.quaternion[3]);
    _qA.slerp(_qB, t);
    if (restQuat) bone.quaternion.copy(restQuat).multiply(_qA);
    else bone.quaternion.copy(_qA);
  }

  const morphTracks = compiled.morphTracks;
  for (let i = 0, len = morphTracks.length; i < len; i++) {
    const track = morphTracks[i];
    const keyframes = track.keyframes;
    const hiMax = keyframes.length - 1;
    let weight = keyframes[0].weight;

    if (frame <= keyframes[0].frame) {
      track.lastIdx = 0;
    } else if (frame >= keyframes[hiMax].frame) {
      track.lastIdx = Math.max(0, hiMax - 1);
      weight = keyframes[hiMax].weight;
    } else {
      let lo = track.lastIdx;
      if (lo >= hiMax) lo = hiMax - 1;
      if (lo < 0) lo = 0;

      if (frame < keyframes[lo].frame) {
        lo = 0;
        let hi = hiMax;
        while (lo + 1 < hi) {
          const mid = (lo + hi) >> 1;
          if (keyframes[mid].frame <= frame) lo = mid;
          else hi = mid;
        }
      } else if (frame > keyframes[lo + 1].frame) {
        let hi = hiMax;
        while (lo + 1 < hi) {
          const mid = (lo + hi) >> 1;
          if (keyframes[mid].frame <= frame) lo = mid;
          else hi = mid;
        }
      }
      track.lastIdx = lo;
      const k0 = keyframes[lo];
      const k1 = keyframes[lo + 1];
      const span = k1.frame - k0.frame;
      const t = span > 1e-5 ? (frame - k0.frame) / span : 0;
      weight = k0.weight + (k1.weight - k0.weight) * t;
    }

    const targets = track.targets;
    for (let j = 0, tLen = targets.length; j < tLen; j++) {
      const tgt = targets[j];
      tgt.influences[tgt.index] = weight;
    }
  }
}

export function evaluateVMDAtTime(
  vmd: ParsedVMD,
  timeSeconds: number,
  bonesByName: Map<string, THREE.Bone>,
  restPositions: Map<THREE.Bone, THREE.Vector3>,
  restQuaternions: Map<THREE.Bone, THREE.Quaternion>,
  skinnedMeshes: THREE.SkinnedMesh[],
  movableBones?: Set<THREE.Bone>,
  ikLinkBones?: Set<THREE.Bone>
) {
  const frame = (timeSeconds % vmd.duration) * 30;

  vmd.boneFrames.forEach((keyframes, boneName) => {
    const bone = resolveBoneByVMDName(bonesByName, boneName);
    if (!bone || keyframes.length === 0) return;

    const canTranslate =
      !isFixedSocketLimbJoint(bone.name) &&
      (movableBones ? movableBones.has(bone) : isDefaultMovableBoneName(bone.name));
    const restPos = restPositions.get(bone);
    const restQuat = restQuaternions.get(bone);

    // Binary search surrounding keyframes
    let lo = 0;
    let hi = keyframes.length - 1;
    if (frame <= keyframes[0].frame) {
      const kf = keyframes[0];
      if (canTranslate && restPos) {
        bone.position.set(restPos.x + kf.position[0], restPos.y + kf.position[1], restPos.z + kf.position[2]);
      }
      _qA.set(kf.quaternion[0], kf.quaternion[1], kf.quaternion[2], kf.quaternion[3]);
      if (restQuat) bone.quaternion.copy(restQuat).multiply(_qA);
      else bone.quaternion.copy(_qA);
      return;
    }
    if (frame >= keyframes[hi].frame) {
      const kf = keyframes[hi];
      if (canTranslate && restPos) {
        bone.position.set(restPos.x + kf.position[0], restPos.y + kf.position[1], restPos.z + kf.position[2]);
      }
      _qA.set(kf.quaternion[0], kf.quaternion[1], kf.quaternion[2], kf.quaternion[3]);
      if (restQuat) bone.quaternion.copy(restQuat).multiply(_qA);
      else bone.quaternion.copy(_qA);
      return;
    }

    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (keyframes[mid].frame <= frame) lo = mid;
      else hi = mid;
    }

    const k0 = keyframes[lo];
    const k1 = keyframes[hi];
    const span = Math.max(1e-5, k1.frame - k0.frame);
    const t = THREE.MathUtils.clamp((frame - k0.frame) / span, 0, 1);

    if (canTranslate && restPos) {
      _vA.set(k0.position[0], k0.position[1], k0.position[2]);
      _vB.set(k1.position[0], k1.position[1], k1.position[2]);
      _vA.lerp(_vB, t);
      bone.position.copy(restPos).add(_vA);
    }

    _qA.set(k0.quaternion[0], k0.quaternion[1], k0.quaternion[2], k0.quaternion[3]);
    _qB.set(k1.quaternion[0], k1.quaternion[1], k1.quaternion[2], k1.quaternion[3]);
    _qA.slerp(_qB, t);
    if (restQuat) bone.quaternion.copy(restQuat).multiply(_qA);
    else bone.quaternion.copy(_qA);
  });

  // Morph targets
  vmd.morphFrames.forEach((keyframes, morphName) => {
    if (keyframes.length === 0) return;
    let lo = 0;
    let hi = keyframes.length - 1;
    let weight = keyframes[0].weight;

    if (frame >= keyframes[hi].frame) {
      weight = keyframes[hi].weight;
    } else if (frame > keyframes[0].frame) {
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (keyframes[mid].frame <= frame) lo = mid;
        else hi = mid;
      }
      const k0 = keyframes[lo];
      const k1 = keyframes[hi];
      const t = (frame - k0.frame) / Math.max(1e-5, k1.frame - k0.frame);
      weight = THREE.MathUtils.lerp(k0.weight, k1.weight, t);
    }

    for (const mesh of skinnedMeshes) {
      if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
        const idx = mesh.morphTargetDictionary[morphName];
        if (idx !== undefined) {
          mesh.morphTargetInfluences[idx] = weight;
        }
      }
    }
  });
}

export function evaluateVMDCameraAtTime(
  vmd: ParsedVMD,
  timeSeconds: number,
  camera: THREE.PerspectiveCamera,
  targetOut: THREE.Vector3,
  portraitAdapt?: PortraitCameraAdaptOptions
) {
  const frames = vmd.cameraFrames;
  if (frames.length === 0) return;

  const camDur = Math.max(0.1, frames[frames.length - 1].frame / 30, vmd.duration);
  const frame = (timeSeconds % camDur) * 30;
  let lo = 0;
  let hi = frames.length - 1;

  let dist = frames[0].distance;
  let fov = frames[0].fov;
  let perspective = frames[0].perspective;

  if (frame <= frames[0].frame || frames.length === 1) {
    const k = frames[0];
    targetOut.set(k.position[0], k.position[1], k.position[2]);
    _eulerCam.set(-k.rotation[0], -k.rotation[1], -k.rotation[2], 'YXZ');
    _qCamRes.setFromEuler(_eulerCam);
  } else if (frame >= frames[hi].frame) {
    const k = frames[hi];
    dist = k.distance;
    fov = k.fov;
    perspective = k.perspective;
    targetOut.set(k.position[0], k.position[1], k.position[2]);
    _eulerCam.set(-k.rotation[0], -k.rotation[1], -k.rotation[2], 'YXZ');
    _qCamRes.setFromEuler(_eulerCam);
  } else {
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (frames[mid].frame <= frame) lo = mid;
      else hi = mid;
    }
    const k0 = frames[lo];
    const k1 = frames[hi];
    const span = k1.frame - k0.frame;

    if (span <= 1.001) {
      // Camera cut (adjacent keyframes 1 frame apart in PC MMD)
      const k = frame - k0.frame < 0.5 ? k0 : k1;
      targetOut.set(k.position[0], k.position[1], k.position[2]);
      dist = k.distance;
      fov = k.fov;
      perspective = k.perspective;
      _eulerCam.set(-k.rotation[0], -k.rotation[1], -k.rotation[2], 'YXZ');
      _qCamRes.setFromEuler(_eulerCam);
    } else {
      const t = THREE.MathUtils.clamp((frame - k0.frame) / span, 0, 1);
      const interp = k1.interpolation;
      const tx = interp ? evalVmdBezier(t, interp[0], interp[1], interp[2], interp[3]) : t;
      const ty = interp ? evalVmdBezier(t, interp[4], interp[5], interp[6], interp[7]) : t;
      const tz = interp ? evalVmdBezier(t, interp[8], interp[9], interp[10], interp[11]) : t;
      const tr = interp ? evalVmdBezier(t, interp[12], interp[13], interp[14], interp[15]) : t;
      const td = interp ? evalVmdBezier(t, interp[16], interp[17], interp[18], interp[19]) : t;
      const tf = interp ? evalVmdBezier(t, interp[20], interp[21], interp[22], interp[23]) : t;

      targetOut.set(
        THREE.MathUtils.lerp(k0.position[0], k1.position[0], tx),
        THREE.MathUtils.lerp(k0.position[1], k1.position[1], ty),
        THREE.MathUtils.lerp(k0.position[2], k1.position[2], tz)
      );
      dist = THREE.MathUtils.lerp(k0.distance, k1.distance, td);
      fov = THREE.MathUtils.lerp(k0.fov, k1.fov, tf);
      perspective = k0.perspective;

      _eulerCam.set(-k0.rotation[0], -k0.rotation[1], -k0.rotation[2], 'YXZ');
      _qCamA.setFromEuler(_eulerCam);
      _eulerCam.set(-k1.rotation[0], -k1.rotation[1], -k1.rotation[2], 'YXZ');
      _qCamB.setFromEuler(_eulerCam);
      _qCamRes.copy(_qCamA).slerp(_qCamB, tr);
    }
  }

  let effFov = perspective ? fov : Math.max(10, Math.min(20, fov * 0.45));
  _camOffset.set(0, 0, -dist).applyQuaternion(_qCamRes);

  // Zero-lag Smart Portrait Screen Auto-Adapt (keeps vertical mobile aspect cleanly framed without killing roll/curves)
  if (portraitAdapt?.enabled && camera.aspect > 0.1 && camera.aspect < 0.98) {
    const strength = THREE.MathUtils.clamp(portraitAdapt.strength, 0, 1.5);
    if (strength > 0.01) {
      const narrow = THREE.MathUtils.clamp((0.98 - camera.aspect) / 0.52, 0, 1) * strength;
      effFov = THREE.MathUtils.clamp(effFov + narrow * 15, 14, 86);
      _camOffset.multiplyScalar(1 + narrow * 0.26);
    }
  }

  camera.rotation.order = 'YXZ';
  camera.quaternion.copy(_qCamRes);
  camera.position.copy(targetOut).add(_camOffset);

  if (portraitAdapt?.enabled && portraitAdapt.subjectCenter && camera.aspect > 0.1 && camera.aspect < 0.98) {
    const strength = THREE.MathUtils.clamp(portraitAdapt.strength, 0, 1.5);
    if (strength > 0.01) {
      _camRight.set(1, 0, 0).applyQuaternion(_qCamRes);
      _camUp.set(0, 1, 0).applyQuaternion(_qCamRes);
      _camLook.set(0, 0, -1).applyQuaternion(_qCamRes);
      _toSubject.subVectors(portraitAdapt.subjectCenter, camera.position);
      const depth = _toSubject.dot(_camLook);
      if (depth > 0.28) {
        const halfH = depth * Math.tan(effFov * 0.5 * DEG2RAD);
        const halfW = halfH * camera.aspect;
        const sideOffset = _toSubject.dot(_camRight);
        const safeHalfW = Math.max(0.08, halfW * 0.54);
        if (Math.abs(sideOffset) > safeHalfW) {
          const excessX = sideOffset - Math.sign(sideOffset) * safeHalfW;
          const shift = excessX * Math.min(1.0, strength);
          camera.position.addScaledVector(_camRight, shift);
          targetOut.addScaledVector(_camRight, shift);
        }
        const upOffset = _toSubject.dot(_camUp);
        const safeHalfH = Math.max(0.12, halfH * 0.68);
        if (Math.abs(upOffset) > safeHalfH) {
          const excessY = upOffset - Math.sign(upOffset) * safeHalfH;
          const shiftY = excessY * Math.min(1.0, strength * 0.85);
          camera.position.addScaledVector(_camUp, shiftY);
          targetOut.addScaledVector(_camUp, shiftY);
        }
        // Subtle zoom-out safety if horizontal frustum is narrower than character shoulders (~0.46m)
        const minModelWidthHalf = (portraitAdapt.subjectHeight ?? 1.65) * 0.22;
        if (halfW < minModelWidthHalf) {
          const extraPull = Math.min(0.75, (minModelWidthHalf - halfW) / Math.max(0.12, camera.aspect * Math.tan(effFov * 0.5 * DEG2RAD))) * Math.min(1, strength);
          camera.position.addScaledVector(_camLook, -extraPull);
        }
      }
    }
  }

  const clampedFov = THREE.MathUtils.clamp(effFov, 12, 100);
  if (Math.abs(camera.fov - clampedFov) > 0.2) {
    camera.fov = clampedFov;
    camera.updateProjectionMatrix();
  }
}

// Generate Built-In Studio VMD Motions (with Camera Motion)
export function createBuiltinDanceVMD(
  preset: BuiltinMotionPreset
): ParsedVMD {
  const fps = 30;
  const duration = 8.0;
  const totalFrames = fps * duration;

  const boneFrames = new Map<string, VMDBoneKeyframe[]>();
  const cameraFrames: VMDCameraKeyframe[] = [];

  const pushBone = (
    name: string,
    frame: number,
    pos: [number, number, number],
    rx: number,
    ry: number,
    rz: number
  ) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));
    let arr = boneFrames.get(name);
    if (!arr) {
      arr = [];
      boneFrames.set(name, arr);
    }
    arr.push({ boneName: name, frame, position: pos, quaternion: [q.x, q.y, q.z, q.w] });
  };

  for (let f = 0; f <= totalFrames; f += 2) {
    const t = f / fps;
    const beat = t * Math.PI * 2.0; // Seamless 120 BPM 8-second loop

    // 01. Seductive Runway Model Walk — clean thigh clearance + wide arms swaying front & back
    const stride = Math.sin(beat);
    const liftPhase = Math.cos(beat);
    const hipDropY = -0.032 + Math.abs(liftPhase) * 0.026;
    const hipSwayX = -liftPhase * 0.024;
    const hipRoll = -liftPhase * 0.14;
    const hipYaw = -stride * 0.18;

    pushBone('センター', f, [hipSwayX, hipDropY, 0], 0, 0, 0);
    pushBone('腰', f, [0, 0, 0], 0.045 + Math.sin(beat * 2) * 0.025, hipYaw, hipRoll);
    pushBone('下半身', f, [0, 0, 0], 0, hipYaw * 0.35, hipRoll * 0.18);
    pushBone('上半身', f, [0, 0, 0], -0.04, -hipYaw * 0.88, -hipRoll * 0.85);
    pushBone('上半身2', f, [0, 0, 0], -0.03 + Math.sin(beat * 2) * 0.025, hipYaw * 0.22, -hipRoll * 0.22);
    pushBone('頭', f, [0, 0, 0], 0.04, -hipYaw * 0.36, -hipRoll * 0.15);

    const armSwingY = stride * 0.46;
    pushBone('左肩', f, [0, 0, 0], 0, armSwingY * 0.18, -0.06);
    pushBone('右肩', f, [0, 0, 0], 0, armSwingY * 0.18, 0.06);
    pushBone('左腕', f, [0, 0, 0], 0.06, armSwingY, -0.28 + Math.cos(beat * 2) * 0.05);
    pushBone('右腕', f, [0, 0, 0], 0.06, armSwingY, 0.28 - Math.cos(beat * 2) * 0.05);
    pushBone('左ひじ', f, [0, 0, 0], 0, -0.18 - Math.max(0, -stride) * 0.14, -0.10);
    pushBone('右ひじ', f, [0, 0, 0], 0, 0.18 + Math.max(0, stride) * 0.14, 0.10);
    pushBone('左手首', f, [0, 0, 0], 0, 0.10 * liftPhase, -0.12);
    pushBone('右手首', f, [0, 0, 0], 0, -0.10 * liftPhase, 0.12);

    const stepL = Math.max(0, liftPhase);
    const stepR = Math.max(0, -liftPhase);
    const passOffsetL = stepL * 0.018;
    const passOffsetR = -stepR * 0.018;
    pushBone('左足ＩＫ', f, [passOffsetL, stepL * 0.085, stride * 0.19], 0, 0, 0);
    pushBone('右足ＩＫ', f, [passOffsetR, stepR * 0.085, -stride * 0.19], 0, 0, 0);

    cameraFrames.push({
      frame: f,
      distance: -(2.6 + Math.sin(beat * 0.25) * 0.26),
      position: [hipSwayX * 0.35, 0.94 + hipDropY * 0.35, 0],
      rotation: [0.06 + Math.sin(beat * 0.25) * 0.05, -Math.sin(beat * 0.25) * 0.44, 0],
      fov: 38,
      perspective: true,
    });
  }

  const labelMap: Record<BuiltinMotionPreset, string> = {
    model_walk: '01. Seductive Model Walk',
  };

  return {
    id: `builtin_${preset}`,
    name: labelMap[preset],
    modelName: 'Studio Character',
    builtinPreset: preset,
    duration,
    boneFrames,
    morphFrames: new Map(),
    cameraFrames,
    hasCamera: true,
    hasFootIKMotion: true,
  };
}

export type MotionTrackFilter =
  | 'all'
  | 'upper_body'
  | 'lower_body'
  | 'arms'
  | 'legs'
  | 'head_morphs';

function matchesMotionTrackFilter(boneName: string, filter: MotionTrackFilter): boolean {
  if (filter === 'all') return true;
  const n = boneName.trim();
  if (filter === 'upper_body') {
    return /上半身|胸|乳|肩|腕|ひじ|手|指|首|頭|upper|chest|spine|neck|head|arm|shoulder|elbow|hand|wrist|bust/i.test(n);
  }
  if (filter === 'lower_body') {
    return /センター|グルーブ|腰|下半身|尻|臀|足|ひざ|膝|つま先|center|groove|pelvis|hip|lower|glute|leg|thigh|knee|foot|toe/i.test(n);
  }
  if (filter === 'arms') {
    return /肩|腕|ひじ|手首|指|shoulder|arm|elbow|wrist|hand|thumb|index|middle|ring|pinky/i.test(n);
  }
  if (filter === 'legs') {
    return /足|ひざ|膝|つま先|thigh|leg|knee|foot|ankle|toe/i.test(n);
  }
  if (filter === 'head_morphs') {
    return /首|頭|目|眉|mouth|head|neck|eye/i.test(n);
  }
  return true;
}

export function sliceVMDRange(
  vmd: ParsedVMD,
  startSec: number,
  endSec: number,
  filter: MotionTrackFilter = 'all'
): ParsedVMD {
  const sSec = Math.max(0, Math.min(startSec, endSec));
  const eSec = Math.max(sSec + 0.1, endSec);
  const startFrame = Math.round(sSec * 30);
  const endFrame = Math.round(eSec * 30);

  const boneFrames = new Map<string, VMDBoneKeyframe[]>();
  vmd.boneFrames.forEach((list, boneName) => {
    if (!matchesMotionTrackFilter(boneName, filter)) return;
    const sliced = list
      .filter((kf) => kf.frame >= startFrame && kf.frame <= endFrame)
      .map((kf) => ({
        boneName: kf.boneName,
        frame: Math.max(0, kf.frame - startFrame),
        position: [...kf.position] as [number, number, number],
        quaternion: [...kf.quaternion] as [number, number, number, number],
      }));
    if (sliced.length > 0) boneFrames.set(boneName, sliced);
  });

  const morphFrames = new Map<string, VMDMorphKeyframe[]>();
  if (filter === 'all' || filter === 'head_morphs') {
    vmd.morphFrames.forEach((list, morphName) => {
      const sliced = list
        .filter((kf) => kf.frame >= startFrame && kf.frame <= endFrame)
        .map((kf) => ({
          morphName: kf.morphName,
          frame: Math.max(0, kf.frame - startFrame),
          weight: kf.weight,
        }));
      if (sliced.length > 0) morphFrames.set(morphName, sliced);
    });
  }

  const cameraFrames =
    filter === 'all'
      ? vmd.cameraFrames
          .filter((cf) => cf.frame >= startFrame && cf.frame <= endFrame)
          .map((cf) => ({
            ...cf,
            frame: Math.max(0, cf.frame - startFrame),
            position: [...cf.position] as [number, number, number],
            rotation: [...cf.rotation] as [number, number, number],
          }))
      : [];

  const maxF = Math.max(3, endFrame - startFrame);
  return {
    id: `vmd_slice_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: `${vmd.name} [${sSec.toFixed(1)}-${eSec.toFixed(1)}s]`,
    modelName: vmd.modelName,
    duration: Math.max(0.25, maxF / 30),
    boneFrames,
    morphFrames,
    cameraFrames,
    hasCamera: cameraFrames.length > 0,
    hasFootIKMotion: vmd.hasFootIKMotion && (filter === 'all' || filter === 'lower_body' || filter === 'legs'),
  };
}

export function combineVMDClips(
  base: ParsedVMD,
  overlay: ParsedVMD,
  mode: 'append' | 'layer' | 'insert_at',
  insertAtSec = 0
): ParsedVMD {
  const frameOffset =
    mode === 'append'
      ? Math.round(base.duration * 30)
      : mode === 'insert_at'
        ? Math.max(0, Math.round(insertAtSec * 30))
        : 0;

  const boneFrames = new Map<string, VMDBoneKeyframe[]>();
  base.boneFrames.forEach((list, name) => {
    boneFrames.set(
      name,
      list.map((k) => ({
        boneName: k.boneName,
        frame: k.frame,
        position: [...k.position] as [number, number, number],
        quaternion: [...k.quaternion] as [number, number, number, number],
      }))
    );
  });

  overlay.boneFrames.forEach((list, name) => {
    const dest = boneFrames.get(name) ?? [];
    const mapped = list.map((k) => ({
      boneName: k.boneName,
      frame: k.frame + frameOffset,
      position: [...k.position] as [number, number, number],
      quaternion: [...k.quaternion] as [number, number, number, number],
    }));
    const frameSet = new Set(mapped.map((m) => m.frame));
    const merged = [...dest.filter((d) => !frameSet.has(d.frame)), ...mapped].sort(
      (a, b) => a.frame - b.frame
    );
    boneFrames.set(name, merged);
  });

  const morphFrames = new Map<string, VMDMorphKeyframe[]>();
  base.morphFrames.forEach((list, name) => {
    morphFrames.set(
      name,
      list.map((k) => ({ morphName: k.morphName, frame: k.frame, weight: k.weight }))
    );
  });
  overlay.morphFrames.forEach((list, name) => {
    const dest = morphFrames.get(name) ?? [];
    const mapped = list.map((k) => ({
      morphName: k.morphName,
      frame: k.frame + frameOffset,
      weight: k.weight,
    }));
    const frameSet = new Set(mapped.map((m) => m.frame));
    const merged = [...dest.filter((d) => !frameSet.has(d.frame)), ...mapped].sort(
      (a, b) => a.frame - b.frame
    );
    morphFrames.set(name, merged);
  });

  const camMap = new Map<number, VMDCameraKeyframe>();
  base.cameraFrames.forEach((c) => camMap.set(c.frame, { ...c }));
  overlay.cameraFrames.forEach((c) => camMap.set(c.frame + frameOffset, { ...c, frame: c.frame + frameOffset }));
  const cameraFrames = Array.from(camMap.values()).sort((a, b) => a.frame - b.frame);

  let maxFrame = 0;
  boneFrames.forEach((l) => l.forEach((k) => { if (k.frame > maxFrame) maxFrame = k.frame; }));
  morphFrames.forEach((l) => l.forEach((k) => { if (k.frame > maxFrame) maxFrame = k.frame; }));
  cameraFrames.forEach((k) => { if (k.frame > maxFrame) maxFrame = k.frame; });

  return {
    id: `vmd_mix_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: `${base.name} + ${overlay.name}`,
    modelName: base.modelName || overlay.modelName,
    duration: Math.max(0.5, maxFrame / 30),
    boneFrames,
    morphFrames,
    cameraFrames,
    hasCamera: cameraFrames.length > 0,
    hasFootIKMotion: base.hasFootIKMotion || overlay.hasFootIKMotion,
  };
}

// Lookup Unicode -> Shift-JIS byte sequence by building reverse table once from browser TextDecoder('shift-jis')
let unicodeToSjisMap: Map<string, number[]> | null = null;
function getUnicodeToSjisMap(): Map<string, number[]> {
  if (unicodeToSjisMap) return unicodeToSjisMap;
  const map = new Map<string, number[]>();
  const dec = new TextDecoder('shift-jis', { fatal: true });
  for (let b = 0x20; b <= 0x7e; b++) map.set(String.fromCharCode(b), [b]);
  for (let b = 0xa1; b <= 0xdf; b++) {
    try {
      const ch = dec.decode(new Uint8Array([b]));
      if (ch && !map.has(ch)) map.set(ch, [b]);
    } catch { /* ignore */ }
  }
  const leadRanges: [number, number][] = [[0x81, 0x9f], [0xe0, 0xef]];
  for (const [start, end] of leadRanges) {
    for (let hi = start; hi <= end; hi++) {
      for (let lo = 0x40; lo <= 0xfc; lo++) {
        if (lo === 0x7f) continue;
        try {
          const ch = dec.decode(new Uint8Array([hi, lo]));
          if (ch && !map.has(ch)) map.set(ch, [hi, lo]);
        } catch { /* invalid codepoint */ }
      }
    }
  }
  unicodeToSjisMap = map;
  return map;
}

function writeFixedShiftJis(out: Uint8Array, offset: number, length: number, str: string) {
  out.fill(0, offset, offset + length);
  const sjis = getUnicodeToSjisMap();
  let cursor = 0;
  for (let i = 0; i < str.length && cursor < length; i++) {
    const ch = str[i];
    const seq = sjis.get(ch) ?? [0x3f];
    if (cursor + seq.length > length) break;
    for (let k = 0; k < seq.length; k++) {
      out[offset + cursor++] = seq[k];
    }
  }
}

export function serializeVMDToBinary(vmd: ParsedVMD): ArrayBuffer {
  const flatBones: VMDBoneKeyframe[] = [];
  vmd.boneFrames.forEach((list) => list.forEach((k) => flatBones.push(k)));
  const flatMorphs: VMDMorphKeyframe[] = [];
  vmd.morphFrames.forEach((list) => list.forEach((k) => flatMorphs.push(k)));
  const cams = vmd.cameraFrames;

  const headerSize = 50;
  const totalBytes =
    headerSize +
    4 + flatBones.length * 111 +
    4 + flatMorphs.length * 23 +
    4 + cams.length * 61 +
    12; // 0 lights + 0 shadows + 0 ik

  const buf = new ArrayBuffer(totalBytes);
  const bytes = new Uint8Array(buf);
  const view = new DataView(buf);

  writeFixedShiftJis(bytes, 0, 30, 'Vocaloid Motion Data 0002');
  writeFixedShiftJis(bytes, 30, 20, vmd.modelName || 'Studio Character');
  let offset = 50;

  view.setUint32(offset, flatBones.length, true);
  offset += 4;

  // Linear Bezier default table
  for (let i = 0; i < flatBones.length; i++) {
    const kf = flatBones[i];
    writeFixedShiftJis(bytes, offset, 15, kf.boneName);
    offset += 15;
    view.setUint32(offset, Math.max(0, Math.round(kf.frame)), true);
    offset += 4;
    view.setFloat32(offset, kf.position[0] / 0.08, true);
    view.setFloat32(offset + 4, kf.position[1] / 0.08, true);
    view.setFloat32(offset + 8, -kf.position[2] / 0.08, true);
    offset += 12;
    view.setFloat32(offset, -kf.quaternion[0], true);
    view.setFloat32(offset + 4, -kf.quaternion[1], true);
    view.setFloat32(offset + 8, kf.quaternion[2], true);
    view.setFloat32(offset + 12, kf.quaternion[3], true);
    offset += 16;
    // Standard linear 64-byte interpolation curve (20,20,107,107 x 4)
    for (let k = 0; k < 64; k++) bytes[offset + k] = k % 4 < 2 ? 20 : 107;
    offset += 64;
  }

  view.setUint32(offset, flatMorphs.length, true);
  offset += 4;
  for (let i = 0; i < flatMorphs.length; i++) {
    const mf = flatMorphs[i];
    writeFixedShiftJis(bytes, offset, 15, mf.morphName);
    offset += 15;
    view.setUint32(offset, Math.max(0, Math.round(mf.frame)), true);
    offset += 4;
    view.setFloat32(offset, mf.weight, true);
    offset += 4;
  }

  view.setUint32(offset, cams.length, true);
  offset += 4;
  for (let i = 0; i < cams.length; i++) {
    const cf = cams[i];
    view.setUint32(offset, Math.max(0, Math.round(cf.frame)), true);
    offset += 4;
    view.setFloat32(offset, cf.distance / 0.08, true);
    offset += 4;
    view.setFloat32(offset, cf.position[0] / 0.08, true);
    view.setFloat32(offset + 4, cf.position[1] / 0.08, true);
    view.setFloat32(offset + 8, -cf.position[2] / 0.08, true);
    offset += 12;
    view.setFloat32(offset, cf.rotation[0], true);
    view.setFloat32(offset + 4, cf.rotation[1], true);
    view.setFloat32(offset + 8, cf.rotation[2], true);
    offset += 12;
    for (let k = 0; k < 24; k++) {
      bytes[offset + k] = cf.interpolation && cf.interpolation.length === 24
        ? cf.interpolation[k]
        : (k % 4 === 0 || k % 4 === 2 ? 20 : 107);
    }
    offset += 24;
    view.setUint32(offset, Math.round(cf.fov || 30), true);
    offset += 4;
    view.setUint8(offset, cf.perspective ? 0 : 1);
    offset += 1;
  }

  view.setUint32(offset, 0, true); // lights
  view.setUint32(offset + 4, 0, true); // shadows
  view.setUint32(offset + 8, 0, true); // iks

  return buf;
}
