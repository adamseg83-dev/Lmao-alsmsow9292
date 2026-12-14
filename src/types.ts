import * as THREE from 'three';

export type ShaderId =
  | 'metallic'
  | 'toon'
  | 'simple_anime'
  | 'dlss5'
  | 'ue5_pbr'
  | 'bodycam'
  | 'wet_clearcoat'
  | 'rtx_studio';

export interface ShaderPresetInfo {
  id: ShaderId;
  name: string;
  badge: string;
  summary: string;
  swatch: string;
  realistic?: boolean;
}

export interface ShaderParams {
  saturation: number;
  contrast: number;
  lightAzimuth: number;
  lightElevation: number;     // 10 to 85 degrees light height
  keyLightTint: string;       // Hex tint for key studio light
  rimIntensity: number;
  glossiness: number;
  specularIntensity: number;
  // Metallic Shader settings
  metallic: number;
  // Toon Shader settings
  toonSteps: number;          // 2 to 5 cel bands
  toonSoftness: number;       // 0.01 to 0.25 band edge feather
  shadowDepth: number;        // shadow tint / darkness
  // Simple Anime Shader settings
  animeWarmth: number;        // 0.0 to 1.5 warm skin/fill lift
  animeHairSpec: number;      // 0.0 to 1.8 anime specular ribbon
  // DLSS5 Shader settings
  dlssSharpness: number;      // 0.0 to 1.5 micro-detail clarity
  dlssClarity: number;        // 0.0 to 1.5 local contrast & crispness
  dlssSkinGlow: number;       // 0.0 to 1.5 subtle SSS & polish
  // Realistic PBR / Ray / Skin / Bodycam Shader settings
  sssStrength: number;        // 0.0 to 1.8 subsurface scatter bleed
  clearcoat: number;          // 0.0 to 1.5 dual-layer clearcoat / wet sheen
  aoStrength: number;         // 0.0 to 1.5 micro-cavity ambient occlusion
  exposure: number;           // 0.55 to 1.65 linear HDR exposure
  bodycamBeam: number;        // 0.0 to 2.0 co-axial chest-mounted light beam
  bodycamGrit: number;        // 0.0 to 1.5 micro-surface grit & edge relief
  bodycamGrain: number;       // 0.0 to 1.5 shadow-weighted CMOS ISO sensor grain
}

export type ZZZPresetId =
  | 'zzz_signature'
  | 'soft_bouncy'
  | 'athletic_tight'
  | 'heavy_gelatin'
  | 'turnaround_max';

export type ZZZPartKey =
  | 'boobs'
  | 'ass'
  | 'thighs'
  | 'belly'
  | 'hair'
  | 'skirt'
  | 'arms'
  | 'head';

export interface ZZZPartOverride {
  enabled: boolean;
  intensity: number; // 0.20 to 2.00 per-zone multiplier
  locked?: boolean;
}

export type JigglePartToggles = Record<ZZZPartKey, ZZZPartOverride>;

export type TapJiggleZone =
  | 'chest_l'
  | 'chest_r'
  | 'chest'
  | 'ass_l'
  | 'ass_r'
  | 'hips'
  | 'thigh_l'
  | 'thigh_r'
  | 'belly'
  | 'arm_l'
  | 'arm_r'
  | 'head'
  | 'all';

export interface ZZZPhysicsConfig {
  enabled: boolean;
  presetId: ZZZPresetId;
  // Group 1: Core ZZZ Solver & Motion Rails (5 properties)
  stiffness: number;       // 01: 1.0 - 8.0 spring tension / Hz rate
  damping: number;         // 02: 0.04 - 0.85 Rayleigh energy dissipation
  inertia: number;         // 03: 0.0 - 2.5 skeleton momentum transfer
  impactSnap: number;      // 04: 0.0 - 2.5 asymmetric ZZZ directional recoil punch
  railClamp: number;       // 05: 0.2 - 1.5 combat rail limiter against over-stretch/clipping
  // Group 2: Volume & Squash-Stretch Deformation (4 properties)
  squashStretch: number;   // 06: 0.0 - 2.0 axial elongation/compression
  volumePreserve: number;  // 07: 0.0 - 1.5 Poisson Jacobian bulge (1 / sqrt(S))
  gravitySag: number;      // 08: 0.0 - 1.6 downward gravity droop & teardrop weight
  softnessWave: number;    // 09: 0.0 - 2.5 secondary apex ripple phase lag
  // Group 3: Body Zone Bounce & Recoil (6 properties)
  chestBounce: number;     // 10: 0.0 - 2.5 bilateral chest bounce & cleavage compression
  chestRecoil: number;     // 11: 0.5 - 2.0 chest snapback speed multiplier
  gluteBounce: number;     // 12: 0.0 - 2.5 bilateral glute inertia & hip sway
  gluteRecoil: number;     // 13: 0.5 - 2.0 glute crisp return multiplier
  thighWave: number;       // 14: 0.0 - 2.4 step-impact thigh soft-flesh wave
  bellySquish: number;     // 15: 0.0 - 2.2 torso breathing & landing compression
  // Group 4: Hair, Cloth, Colliders & Stage Forces (5 properties)
  hairFlow: number;        // 16: 0.0 - 2.4 Kawaii-style hair & twin-tail chain swing
  skirtFlare: number;      // 17: 0.0 - 2.4 skirt, ribbon & cloth drape swing
  centrifugalWhip: number; // 18: 0.0 - 2.5 spin angular whip outward throw
  colliderMargin: number;  // 19: 0.0 - 1.5 ribcage/pelvis self-collider pushout margin
  windGust: number;        // 20: 0.0 - 2.5 stage wind gust turbulence
  // Per-Part Enable + Intensity Overrides
  parts: JigglePartToggles;
}

export interface ZZZCustomPreset {
  id: string;
  name: string;
  basedOn: ZZZPresetId;
  config: ZZZPhysicsConfig;
  createdAt: number;
}

export type PhysicsEngineMode = 'mmd_bullet' | 'zzz_120fps' | 'softbody_50';

export type BulletMMDPresetId =
  | 'pc_mmd_default'
  | 'anime_silk_skirt'
  | 'low_lag_mobile'
  | 'soft_boob_ass'
  | 'zero_gravity_float';

export interface BulletMMDPhysicsConfig {
  enabled: boolean;
  presetId: BulletMMDPresetId;
  // 20 Adjustable PC MMD Bullet Physics + Blender-Guide Soft-Body Properties
  // Group 1: Bullet World & Solver (4)
  gravity: number;            // 01: -18.0 to 2.0 m/s² (default -9.8)
  substeps: number;           // 02: 1 to 6 physics substeps per frame
  solverIterations: number;   // 03: 2 to 16 6DOF constraint iterations
  worldTimeScale: number;     // 04: 0.25 to 2.0 simulation speed
  // Group 2: Bullet Rigid Body Material (4)
  linearDamping: number;      // 05: 0.0 to 2.5 linear air drag multiplier
  angularDamping: number;     // 06: 0.0 to 2.5 angular rotational drag multiplier
  restitution: number;        // 07: 0.0 to 1.5 collision bounce factor
  friction: number;           // 08: 0.0 to 2.0 rigid body contact friction
  // Group 3: btGeneric6DofSpringConstraint Springs (4)
  linearSpringScale: number;  // 09: 0.1 to 2.5 6DOF linear spring stiffness
  angularSpringScale: number; // 10: 0.1 to 2.5 6DOF angular spring stiffness
  angularLimitScale: number;  // 11: 0.2 to 2.0 6DOF joint angle limit range
  additionalDamping: number;  // 12: 0.0 to 1.0 Bullet m_additionalDamping stabilizer
  // Group 4: Clothes, Accessories, Hair, Tail & Skirt Chains (4)
  hairPhysics: number;        // 13: 0.0 to 2.0 hair / twin-tail / bangs response
  skirtPhysics: number;       // 14: 0.0 to 2.0 skirt / dress / frill response
  tailRibbonPhysics: number;  // 15: 0.0 to 2.0 tail / ribbon / cape / ear response
  accessoryPhysics: number;   // 16: 0.0 to 2.0 sleeve / belt / necklace / ornament response
  // Group 5: Blender-Guide Boob/Ass 6DOF Jiggle, Collisions & Hand Anti-Clip (6)
  boobBulletJiggle: number;   // 17: 0.0 to 2.5 boob 6DOF spring rig + shader fallback
  assBulletJiggle: number;    // 18: 0.0 to 2.5 ass/glute 6DOF spring rig + shader fallback
  collisionMargin: number;    // 19: 0.3 to 2.0 collider push-out thickness
  windStrength: number;       // 20: 0.0 to 2.5 ambient stage wind on cloth & hair
  handBodyAntiClip: number;   // 21: 0.0 to 2.0 anti-clipping pushout for dancing arms/hands vs body
  handBodyMargin: number;     // 22: 0.6 to 1.8 anatomical chest/hip/thigh collider margin
  // Per-part enable + intensity overrides
  parts: JigglePartToggles;
}

export interface BulletCustomPreset {
  id: string;
  name: string;
  basedOn: BulletMMDPresetId;
  config: BulletMMDPhysicsConfig;
  createdAt: number;
}

export interface BulletTelemetry {
  pmxRigidBodies: number;
  pmxJoints: number;
  autoSynthBodies: number;
  activeDynamicBodies: number;
  hasPmxBoobRig: boolean;
  hasPmxAssRig: boolean;
}

export type SecondJigglePresetId =
  | 'silk_smooth'
  | 'ultra_jelly'
  | 'anime_bounce'
  | 'heavy_realism'
  | 'dancer_tight';

export interface SecondJiggleConfig {
  enabled: boolean;
  presetId: SecondJigglePresetId;
  // Group 1: Core Spring & Solver Dynamics (8 properties)
  masterStrength: number;
  baseFrequency: number;
  dampingRatio: number;
  linearSensitivity: number;
  angularSensitivity: number;
  transientPunch: number;
  substepPrecision: number;
  maxDisplacement: number;
  // Group 2: Anisotropy & Tissue Mechanics (7 properties)
  verticalStiffnessRatio: number;
  horizontalStiffnessRatio: number;
  depthStiffnessRatio: number;
  squashStretchGain: number;
  poissonVolumeBulge: number;
  gravityWeight: number;
  reboundAsymmetry: number;
  // Group 3: Chest / Bust Multi-Axis & Phase (8 properties)
  chestBounce: number;
  chestDamping: number;
  chestSwayLateral: number;
  chestCleavagePinch: number;
  chestUpwardLiftBias: number;
  chestPhaseOffset: number;
  chestRippleAmp: number;
  chestRippleFreq: number;
  // Group 4: Glutes / Hips / Pelvis Coupling (8 properties)
  gluteBounce: number;
  gluteDamping: number;
  gluteSpreadX: number;
  gluteStepImpact: number;
  gluteRippleAmp: number;
  pelvisCounterSway: number;
  waistTwistInertia: number;
  gluteGravityPull: number;
  // Group 5: Thighs & Belly Breathing / Core (6 properties)
  thighSoftness: number;
  thighStepShock: number;
  thighVolumeBulge: number;
  bellyJiggle: number;
  bellyBreathDepth: number;
  bellyBreathRate: number;
  // Group 6: Hair, Skirt, Sleeves & Head Follow-Through (7 properties)
  hairFlow: number;
  hairChainLag: number;
  hairAirDrag: number;
  skirtFlare: number;
  skirtCentrifugal: number;
  armFollowThrough: number;
  headFollowThrough: number;
  // Group 7: Colliders, Environment & Touch Forces (6 properties)
  chestColliderCushion: number;
  hipColliderCushion: number;
  skirtLegCollision: number;
  windTurbulence: number;
  touchPokePower: number;
  cameraSwipeInertia: number;
  // Per-Part Enable + Intensity Overrides
  parts: JigglePartToggles;
}

export interface SecondJiggleCustomPreset {
  id: string;
  name: string;
  basedOn: SecondJigglePresetId;
  config: SecondJiggleConfig;
  createdAt: number;
}

export interface UserPhysicsVault {
  version: number;
  updatedAt: number;
  physicsEngineMode: PhysicsEngineMode;
  bulletPhysics?: BulletMMDPhysicsConfig;
  zzzPhysics: ZZZPhysicsConfig;
  secondPhysics: SecondJiggleConfig;
  bulletCustomPresets?: BulletCustomPreset[];
  zzzCustomPresets: ZZZCustomPreset[];
  secondCustomPresets: SecondJiggleCustomPreset[];
}

export type VideoExportQuality =
  | 'mobile_720p_60'
  | 'native_60'
  | 'lite_30'
  | 'hd_1080p_60'
  | 'hd_1080p_30'
  | 'hd_720p_30'
  | 'native_30';

export interface StudioAppSettings {
  version: number;
  updatedAt: number;
  shaderId: ShaderId;
  shaderSettings: Record<ShaderId, ShaderParams>;
  backdrop: StageBackdrop;
  showGrid: boolean;
  showAxes: boolean;
  shadowsEnabled: boolean;
  fogEnabled: boolean;
  physicsFrozen: boolean;
  cameraMode: CameraViewMode;
  cameraFov: number;
  followActiveChar: boolean;
  autoCenterMode: AutoCenterMode;
  autoOrbit360: boolean;
  portraitCameraAdapt: boolean;
  portraitAdaptStrength: number;
  cameraPresets: Record<CameraPreset, CameraPresetConfig>;
  camKeyframes: CustomCameraKeyframe[];
  perfMode: PerformanceMode;
  audioVolume: number;
  audioMuted: boolean;
  audioOffset: number;
  lipSync: boolean;
  studioBeatEnabled: boolean;
  eyeTracking: boolean;
  autoBlink: boolean;
  exportQuality: VideoExportQuality;
  transparentSnapshot: boolean;
  showFreeViewHud: boolean;
  showFloatingPause: boolean;
  activeTab?: DockTab;
  dockCollapsed?: boolean;
  playbackSpeed?: number;
  loopPlayback?: boolean;
  uiSettings: UiHudSettings;
  stageConfig?: StageAdvancedConfig;
  crowdConfig?: CrowdSilhouetteConfig;
  experimentalSettings?: ExperimentalSettings;
  resolutionPreset?: ResolutionPreset;
}

export interface FullStudioSettingsBackup extends UserPhysicsVault {
  studioSettings: StudioAppSettings;
}

export interface BonePoseOffset {
  rx: number;
  ry: number;
  rz: number;
}

export interface PMXIKLink {
  index: number;
  enabled?: boolean;
  limitation?: THREE.Vector3;
  rotationMin?: THREE.Vector3;
  rotationMax?: THREE.Vector3;
}

export interface PMXIKData {
  target: number;
  effector: number;
  iteration: number;
  maxAngle: number;
  links: PMXIKLink[];
}

export interface PMXGrantData {
  boneIndex: number;
  parentIndex: number;
  ratio: number;
  grantRotation: boolean;
  grantTranslation: boolean;
  localGrant?: boolean;
  layer?: number;
}

export interface PMXRigidBodyData {
  name: string;
  nameEn: string;
  boneIndex: number;
  groupIndex: number;
  /** 16-bit collision-enabled mask (inverted from PMX non-collision bits) */
  groupTarget: number;
  /** 0 = Sphere, 1 = Box, 2 = Capsule */
  shapeType: 0 | 1 | 2;
  /** Scaled size in Three.js meters (for Sphere: [radius, 0, 0], Box: [halfW, halfH, halfD], Capsule: [radius, height, 0]) */
  size: [number, number, number];
  /** Rest model-space position in Three.js meters (Z flipped) */
  position: [number, number, number];
  /** Rest model-space Euler XYZ rotation in radians (Z-flip adjusted: [-rx, -ry, rz]) */
  rotation: [number, number, number];
  mass: number;
  linearDamping: number;
  angularDamping: number;
  restitution: number;
  friction: number;
  /** 0 = BoneFollow (Kinematic), 1 = Dynamic Physics, 2 = Dynamic + BonePosition Alignment */
  type: 0 | 1 | 2;
}

export interface PMXJointData {
  name: string;
  nameEn: string;
  type: number;
  rigidBodyIndex1: number;
  rigidBodyIndex2: number;
  /** Model-space rest anchor position in Three.js meters */
  position: [number, number, number];
  /** Model-space rest Euler XYZ rotation in radians ([-rx, -ry, rz]) */
  rotation: [number, number, number];
  translationMin: [number, number, number];
  translationMax: [number, number, number];
  rotationMin: [number, number, number];
  rotationMax: [number, number, number];
  springPosition: [number, number, number];
  springRotation: [number, number, number];
}

export interface ModelPartInfo {
  id: string;
  materialIndex: number;
  meshIndex: number;
  rawName: string;
  name: string;
  category: 'clothing' | 'hair' | 'accessory' | 'body' | 'face';
  visible: boolean;
}

export interface ModelAnatomyBounds {
  minY: number;
  chestCenterY: number;
  chestMaxY: number;
  chestCenterZ: number;
  chestHalfX: number;
  waistY: number;
  hipCenterY: number;
  hipCenterZ: number;
  hipHalfX: number;
  thighTopY: number;
  kneeY: number;
  thighHalfX: number;
  thighCenterZ: number;
}

export interface BodyProportions {
  boobSize: number;         // 0.50 to 2.20, default 1.0
  boobProjection?: number;  // 0.60 to 1.80, default 1.0 (forward breast depth only)
  boobSpacing?: number;     // 0.70 to 1.40, default 1.0 (inner/outer gap)
  boobDrop?: number;        // -0.05 to 0.06, default 0.0 (downward gravity settle)
  chestUpperCutoff?: number; // 0.55 to 1.15, default 0.85 (protects upper chest/neck/chin)
  assSize: number;          // 0.50 to 2.20, default 1.0
  assLift?: number;         // -0.05 to 0.06, default 0.0
  waistSize?: number;       // 0.72 to 1.25, default 1.0
  hipWidth?: number;        // 0.75 to 1.45, default 1.0
  thighSize: number;        // 0.50 to 2.00, default 1.0
  outfitClearance?: number; // 0.50 to 2.50, default 1.0 (Air cushion clearance)
  hideInnerBody?: boolean;  // Method 2: Mask skin under clothes (true = invisible inner body)
}

export interface SavedModelState {
  key: string; // cacheId or builtin:<variant> or name:<name>
  modelName: string;
  proportions: BodyProportions;
  partVisibility: Record<string, boolean>;
  poseOverrides: Record<string, BonePoseOffset>;
  morphOverrides: Record<string, number>;
  posX: number;
  posY?: number;
  posZ: number;
  rotationY: number;
  scale?: number;
  visible?: boolean;
  shaderId?: ShaderId;
  shaderParams?: ShaderParams;
  backdrop?: StageBackdrop;
  zzzPhysics?: ZZZPhysicsConfig;
  secondJigglePhysics?: SecondJiggleConfig;
  bulletPhysics?: BulletMMDPhysicsConfig;
  physicsEngineMode?: PhysicsEngineMode;
  savedAt: number;
}

export interface SceneCharacterSummary {
  id: string;
  name: string;
  source: 'builtin' | 'pmx' | 'pmd';
  saveKey: string;
  posX: number;
  posY: number;
  posZ: number;
  rotationY: number;
  scale: number;
  visible: boolean;
  vertexCount: number;
  triangleCount: number;
  boneCount: number;
  proportions: BodyProportions;
}

export type StageInteractionMode = 'jiggle' | 'move_xz' | 'rotate_y';

export type CastFormation = 'solo' | 'duo' | 'trio_v' | 'lineup' | 'circle';

export type ExtendedPosePreset = 'idle' | 'model_pose' | 'hip_sway' | 'sit' | 'jump' | 't_pose';

export type MorphQuickPreset = 'smile' | 'wink' | 'surprised' | 'shy' | 'neutral';

export type LightPresetTint = 'warm' | 'daylight' | 'cyan' | 'magenta' | 'sunset';

export type BuiltinMotionPreset = 'model_walk';

export interface LoadedMMDModel {
  id: string;
  name: string;
  source: 'builtin' | 'pmx' | 'pmd';
  builtinVariant?: 'aria_idol' | 'luna_cyber';
  cacheId?: string;
  root: THREE.Group;
  skinnedMeshes: THREE.SkinnedMesh[];
  bones: THREE.Bone[];
  boneNames: string[];
  morphNames: string[];
  parts: ModelPartInfo[];
  iks: PMXIKData[];
  grants: PMXGrantData[];
  rigidBodies: PMXRigidBodyData[];
  joints: PMXJointData[];
  movableBones: Set<THREE.Bone>;
  vertexCount: number;
  triangleCount: number;
  materialCount: number;
  chestCenterY: number;
  hipCenterY: number;
  modelHeight: number;
  baseY: number;
  anatomy: ModelAnatomyBounds;
  originalMaterials: Map<THREE.Material, {
    color: THREE.Color;
    map: THREE.Texture | null;
    emissive: THREE.Color;
    transparent: boolean;
    opacity: number;
    alphaTest: number;
    side: THREE.Side;
    roughness: number;
    metalness: number;
  }>;
}

export interface VMDBoneKeyframe {
  boneName: string;
  frame: number;
  position: [number, number, number];
  quaternion: [number, number, number, number];
}

export interface VMDMorphKeyframe {
  morphName: string;
  frame: number;
  weight: number;
}

export interface VMDCameraKeyframe {
  frame: number;
  distance: number;
  position: [number, number, number];
  rotation: [number, number, number];
  /** 24-byte VMD camera cubic Bezier curves: X, Y, Z, Rot, Dist, FOV (each 4 bytes: x1, x2, y1, y2 in 0..127) */
  interpolation?: number[];
  fov: number;
  perspective: boolean;
}

export interface ParsedVMD {
  id: string;
  name: string;
  modelName: string;
  cacheId?: string;
  builtinPreset?: BuiltinMotionPreset;
  duration: number;
  boneFrames: Map<string, VMDBoneKeyframe[]>;
  morphFrames: Map<string, VMDMorphKeyframe[]>;
  cameraFrames: VMDCameraKeyframe[];
  ikEnableFrames?: Map<string, { frame: number; enabled: boolean }[]>;
  hasCamera: boolean;
  hasFootIKMotion: boolean;
}

export interface ImportedAudioTrack {
  id: string;
  name: string;
  url: string;
  duration: number;
  isProcedural?: boolean;
}

export interface CachedAssetEntry {
  id: string;
  name: string;
  kind: 'model' | 'motion' | 'audio';
  sizeBytes: number;
  createdAt: number;
}

export type DockTab =
  | 'import'
  | 'model_editor'
  | 'editor'
  | 'stages'
  | 'physics'
  | 'jiggle'
  | 'motion'
  | 'shaders'
  | 'rendering'
  | 'export'
  | 'experimental'
  | 'ui';

export type UiThemePresetId = 'bw_elegant';

export type UiLayoutOrientation = 'vertical' | 'horizontal';

export interface UiHudSettings {
  presetId: UiThemePresetId;
  uiScale: number;
  uiLayout: UiLayoutOrientation;
  panelBgOpacity: number;
  // Legacy-compatible CSS vars fixed to Black & White Elegant monochrome
  textColor: string;
  accentColor: string;
  secondaryColor: string;
  textGlow: number;
  textShadowDepth: number;
  neonStrength: number;
  panelBgColor: string;
  panelBlur: number;
  borderOpacity: number;
  panelRadius: number;
  hudScale: number;
  floatingPauseOpacity: number;
  neonPulseEnabled: boolean;
  neonPulseSpeed: number;
  showTopStats: boolean;
}

export type StageBackdrop =
  | 'obsidian'
  | 'midnight_cyclorama'
  | 'transparent_dark';

export type StageParticleMode = 'none';

export interface StageEnvironmentSettings {
  backdrop: StageBackdrop;
  particles: StageParticleMode;
  audioReactiveLights: boolean;
  floorMirror: boolean;
  windStrength: number;
  windDirection: number;
  autoDirectorCamera: boolean;
}

export interface GazeAndExpressionSettings {
  eyeTracking: boolean;
  autoBlink: boolean;
  spontaneousSmile: boolean;
  manualSmileWeight: number;
  manualWink: boolean;
  manualBlush: number;
}

export type CameraViewMode = 'free360' | 'vmd';

export type CameraPreset =
  | 'front'
  | 'back'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'ass'
  | 'boob'
  | 'under';

export interface CameraPresetConfig {
  id: CameraPreset;
  label: string;
  yawDeg: number;
  pitchDeg: number;
  distance: number;
  targetYFrac: number;
  targetOffsetX: number;
  fov: number;
}

export type CameraCreatorMode = 'simple' | 'advanced';

export type CameraKeyframeCurve = 'smooth' | 'linear' | 'ease_in_out' | 'snap';

export interface CustomCameraKeyframe {
  id: string;
  frame: number;
  yawDeg: number;
  pitchDeg: number;
  rollDeg: number;
  distance: number;
  targetYFrac: number;
  targetOffsetX: number;
  fov: number;
  curve: CameraKeyframeCurve;
  presetTag?: CameraPreset;
}

export type AutoCenterMode = 'off' | 'active' | 'all';

export type PerformanceMode = 'helio_60fps' | 'native_max';

export interface StageRenderStats {
  fps: number;
  activeModelName: string;
  activeVertices: number;
  activeTriangles: number;
  sceneVertices: number;
  sceneTriangles: number;
  renderedTriangles: number;
  drawCalls: number;
  visibleModelCount: number;
  totalModelCount: number;
  activeBones: number;
  totalCastBones: number;
  springBones: number;
  ikChains: number;
  ikIterations: number;
  grantBones: number;
  movableBones: number;
  materialCount: number;
  morphCount: number;
  pixelRatio: number;
  isSoftwareGl: boolean;
  shadowsEnabled: boolean;
  showSkeleton: boolean;
  physicsFrozen: boolean;
  physicsEngineMode: PhysicsEngineMode;
  shaderId: ShaderId;
  perfMode: PerformanceMode;
}

export type StageParticleType = 'love' | 'sakura' | 'ice' | 'fire' | 'star' | 'ember' | 'bubble';

export type StageFloorShape = 'circle';

export type StageFloorType = 'matte_metallic';

export interface StageAdvancedConfig {
  floorEnabled: boolean;
  floorShape: StageFloorShape;
  floorType: StageFloorType;
  floorSize: number;
  plinthHeight: number;
  matteRoughness: number;
  metallicStrength: number;
  reflectiveReflection: number;
  envReflectionIntensity: number;
  floorColor: string;
  metallicTrimColor: string;
  rimGlowEnabled: boolean;
  rimGlowIntensity: number;
  rimGlowColor: string;
  // 360 underside visibility
  undersideTransparent: boolean;
  undersideFadeHeight: number;
  // Center dancer stage lighting rig (every property adjustable)
  keyLightIntensity: number;
  keyLightColor: string;
  spotLightIntensity: number;
  spotLightAngle: number;
  spotLightColor: string;
  rimLightIntensity: number;
  rimLightColor: string;
  fillLightIntensity: number;
  floorPoolGlow: number;
  // Animated neon stage lights & glowing rings
  neonLightsEnabled: boolean;
  neonColor: string;
  neonGlowIntensity: number;
  neonPulseSpeed: number;
  neonCount: number;
}

export interface CrowdSilhouetteConfig {
  enabled: boolean;
  outlineNeonOnly: boolean;
  backgroundOpacity: number;
  count: number;
  cheerSpeed: number;
}

export type EffectTargetScope = 'scene' | 'model' | 'body_part' | 'stage_floor';

export type ExperimentalBodyPart = 'all' | 'chest' | 'ass' | 'thighs' | 'head';

export interface ExperimentalSettings {
  autoOptimizeHighPoly: boolean;
  bloomEnabled: boolean;
  bloomIntensity: number;
  bloomRadius: number;
  bloomThreshold: number;
  bloomSoftKnee: number;
  bloomClamp: number;
  bloomSaturation: number;
  bloomScatterMix: number;
  bloomFloorReaction: number;
  bloomModelPreserve: number;
  bloomTintMix: number;
  bloomTint: string;
  bloomTarget: EffectTargetScope;
  bloomBodyPart?: ExperimentalBodyPart;
  motionBlurEnabled: boolean;
  motionBlurStrength: number;
  motionBlurTarget: EffectTargetScope;
  motionBlurBodyPart?: ExperimentalBodyPart;
  stageShaderApplier: boolean;
}

export type ResolutionPreset = '1080p_60' | '1080p_30' | '720p_60' | '720p_30' | 'native_60' | 'native_30';

