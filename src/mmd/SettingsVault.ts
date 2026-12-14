import {
  AutoCenterMode,
  BulletCustomPreset,
  BulletMMDPhysicsConfig,
  CameraPreset,
  CameraPresetConfig,
  CameraViewMode,
  CrowdSilhouetteConfig,
  CustomCameraKeyframe,
  DockTab,
  EffectTargetScope,
  ExperimentalBodyPart,
  ExperimentalSettings,
  FullStudioSettingsBackup,
  PerformanceMode,
  PhysicsEngineMode,
  ResolutionPreset,
  SecondJiggleConfig,
  SecondJiggleCustomPreset,
  ShaderId,
  ShaderParams,
  StageAdvancedConfig,
  StageBackdrop,
  StudioAppSettings,
  UserPhysicsVault,
  VideoExportQuality,
  ZZZCustomPreset,
  ZZZPhysicsConfig,
} from '../types';
import {
  DEFAULT_CROWD_CONFIG,
  DEFAULT_EXPERIMENTAL_SETTINGS,
  DEFAULT_STAGE_ADVANCED_CONFIG,
} from './StageThemes';
import { loadUserVaultRecord, saveUserVaultRecord } from './AssetCache';
import {
  CAMERA_PRESET_ORDER,
  DEFAULT_CAMERA_PRESETS,
  loadSavedCameraPresets,
  saveCameraPresets,
} from './CameraPresets';
import {
  createDefaultShaderSettingsMap,
  DEFAULT_PER_SHADER_PARAMS,
  SHADER_PRESETS,
} from './ShaderLibrary';
import {
  DEFAULT_ZZZ_CONFIG,
  loadSavedCustomZZZPresets,
  loadSavedZZZPhysics,
  sanitizeZZZPhysicsConfig,
  saveCustomZZZPresets,
  saveZZZPhysics,
} from './ZZZPhysicsEngine';
import {
  DEFAULT_SECOND_CONFIG,
  loadSavedCustomSecondPresets,
  loadSavedSecondPhysics,
  sanitizeSecondPhysicsConfig,
  saveCustomSecondPresets,
  saveSecondPhysics,
} from './SecondJigglePhysicsEngine';
import {
  DEFAULT_BULLET_CONFIG,
  loadSavedBulletPhysics,
  loadSavedCustomBulletPresets,
  sanitizeBulletPhysicsConfig,
  saveBulletPhysics,
  saveCustomBulletPresets,
} from './BulletMMDPhysicsEngine';
import { DEFAULT_UI_HUD_SETTINGS, sanitizeUiHudSettings } from './UiTheme';

const VAULT_LOCAL_KEY = 'mmd_studio_user_vault_v1';
const VAULT_IDB_RECORD_ID = 'physics_vault_v1';
const ENGINE_MODE_LOCAL_KEY = 'mmd_studio_physics_engine_mode_v1';
const APP_SETTINGS_LOCAL_KEY = 'mmd_studio_app_settings_v1';
const APP_SETTINGS_IDB_RECORD_ID = 'studio_app_settings_v1';

let hadLocalVaultOnBoot: boolean | null = null;
let hadLocalStudioOnBoot: boolean | null = null;

export function loadInitialUserVault(): UserPhysicsVault {
  // Always read existing local keys so legacy setups never vanish on upgrade
  const legacyZzz = loadSavedZZZPhysics();
  const legacySecond = loadSavedSecondPhysics();
  const legacyBullet = loadSavedBulletPhysics();
  const legacyBulletPresets = loadSavedCustomBulletPresets();
  const legacyZzzPresets = loadSavedCustomZZZPresets();
  const legacySecondPresets = loadSavedCustomSecondPresets();
  let mode: PhysicsEngineMode = 'zzz_120fps';
  try {
    const rawMode = localStorage.getItem(ENGINE_MODE_LOCAL_KEY);
    if (rawMode === 'mmd_bullet' || rawMode === 'softbody_50' || rawMode === 'zzz_120fps') {
      mode = rawMode;
    }
  } catch {
    // ignore
  }

  try {
    const raw = localStorage.getItem(VAULT_LOCAL_KEY);
    if (hadLocalVaultOnBoot === null) {
      hadLocalVaultOnBoot = Boolean(raw);
    }
    if (!raw) {
      return {
        version: 1,
        updatedAt: Date.now(),
        physicsEngineMode: mode,
        zzzPhysics: legacyZzz,
        secondPhysics: legacySecond,
        bulletPhysics: legacyBullet,
        bulletCustomPresets: legacyBulletPresets,
        zzzCustomPresets: legacyZzzPresets,
        secondCustomPresets: legacySecondPresets,
      };
    }
    const parsed = JSON.parse(raw) as Partial<UserPhysicsVault>;
    return normalizeVault(parsed, {
      version: 1,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      physicsEngineMode: mode,
      zzzPhysics: legacyZzz,
      secondPhysics: legacySecond,
      bulletPhysics: legacyBullet,
      bulletCustomPresets: legacyBulletPresets,
      zzzCustomPresets: legacyZzzPresets,
      secondCustomPresets: legacySecondPresets,
    });
  } catch {
    if (hadLocalVaultOnBoot === null) hadLocalVaultOnBoot = false;
    return {
      version: 1,
      updatedAt: Date.now(),
      physicsEngineMode: mode,
      zzzPhysics: legacyZzz,
      secondPhysics: legacySecond,
      bulletPhysics: legacyBullet,
      bulletCustomPresets: legacyBulletPresets,
      zzzCustomPresets: legacyZzzPresets,
      secondCustomPresets: legacySecondPresets,
    };
  }
}

export function normalizeVault(
  raw: Partial<UserPhysicsVault>,
  fallback: UserPhysicsVault
): UserPhysicsVault {
  const mode: PhysicsEngineMode =
    raw.physicsEngineMode === 'mmd_bullet' ||
    raw.physicsEngineMode === 'softbody_50' ||
    raw.physicsEngineMode === 'zzz_120fps'
      ? raw.physicsEngineMode
      : fallback.physicsEngineMode;

  const zzzPhysics = raw.zzzPhysics
    ? sanitizeZZZPhysicsConfig(raw.zzzPhysics, DEFAULT_ZZZ_CONFIG)
    : fallback.zzzPhysics;

  const secondPhysics = raw.secondPhysics
    ? sanitizeSecondPhysicsConfig(raw.secondPhysics, DEFAULT_SECOND_CONFIG)
    : fallback.secondPhysics;

  const bulletPhysics: BulletMMDPhysicsConfig = raw.bulletPhysics
    ? sanitizeBulletPhysicsConfig(raw.bulletPhysics, DEFAULT_BULLET_CONFIG)
    : (fallback.bulletPhysics ?? sanitizeBulletPhysicsConfig(DEFAULT_BULLET_CONFIG));

  const zzzCustomPresets: ZZZCustomPreset[] = Array.isArray(raw.zzzCustomPresets)
    ? raw.zzzCustomPresets
        .filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string' && x.config)
        .map((x) => ({
          ...x,
          config: sanitizeZZZPhysicsConfig(x.config),
        }))
    : fallback.zzzCustomPresets;

  const secondCustomPresets: SecondJiggleCustomPreset[] = Array.isArray(raw.secondCustomPresets)
    ? raw.secondCustomPresets
        .filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string' && x.config)
        .map((x) => ({
          ...x,
          config: sanitizeSecondPhysicsConfig(x.config),
        }))
    : fallback.secondCustomPresets;

  const bulletCustomPresets: BulletCustomPreset[] = Array.isArray(raw.bulletCustomPresets)
    ? raw.bulletCustomPresets
        .filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string' && x.config)
        .map((x) => ({
          ...x,
          config: sanitizeBulletPhysicsConfig(x.config),
        }))
    : (fallback.bulletCustomPresets ?? []);

  return {
    version: 1,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    physicsEngineMode: mode,
    zzzPhysics,
    secondPhysics,
    bulletPhysics,
    bulletCustomPresets,
    zzzCustomPresets,
    secondCustomPresets,
  };
}

let pendingVaultLocalTimer: number | null = null;
let pendingVaultIdbTimer: number | null = null;
let latestPendingVault: UserPhysicsVault | null = null;
let latestVaultForIdb: UserPhysicsVault | null = null;

function flushVaultLocal(vault: UserPhysicsVault): void {
  try {
    localStorage.setItem(VAULT_LOCAL_KEY, JSON.stringify(vault));
    localStorage.setItem(ENGINE_MODE_LOCAL_KEY, vault.physicsEngineMode);
    saveZZZPhysics(vault.zzzPhysics);
    saveSecondPhysics(vault.secondPhysics);
    if (vault.bulletPhysics) {
      saveBulletPhysics(vault.bulletPhysics);
    }
    if (vault.bulletCustomPresets) {
      saveCustomBulletPresets(vault.bulletCustomPresets);
    }
    saveCustomZZZPresets(vault.zzzCustomPresets);
    saveCustomSecondPresets(vault.secondCustomPresets);
  } catch {
    // Ignore localStorage quota issues
  }
}

export function persistUserVault(vault: UserPhysicsVault, immediateIdb = false): void {
  ensureFlushListeners();
  const stamped: UserPhysicsVault = {
    ...vault,
    version: 1,
    updatedAt: vault.updatedAt || Date.now(),
  };

  latestPendingVault = stamped;
  latestVaultForIdb = stamped;

  if (pendingVaultLocalTimer !== null) {
    window.clearTimeout(pendingVaultLocalTimer);
    pendingVaultLocalTimer = null;
  }
  if (pendingVaultIdbTimer !== null) {
    window.clearTimeout(pendingVaultIdbTimer);
    pendingVaultIdbTimer = null;
  }

  if (immediateIdb) {
    flushVaultLocal(stamped);
    latestPendingVault = null;
    latestVaultForIdb = null;
    void saveUserVaultRecord(VAULT_IDB_RECORD_ID, stamped);
  } else {
    pendingVaultLocalTimer = window.setTimeout(() => {
      pendingVaultLocalTimer = null;
      if (latestPendingVault) {
        flushVaultLocal(latestPendingVault);
        latestPendingVault = null;
      }
    }, 60);
    pendingVaultIdbTimer = window.setTimeout(() => {
      pendingVaultIdbTimer = null;
      if (latestVaultForIdb) {
        const snap = latestVaultForIdb;
        latestVaultForIdb = null;
        void saveUserVaultRecord(VAULT_IDB_RECORD_ID, snap);
      }
    }, 180);
  }
}

export async function hydrateUserVaultFromIDB(
  currentVault: UserPhysicsVault
): Promise<UserPhysicsVault | null> {
  const idbVault = await loadUserVaultRecord<Partial<UserPhysicsVault>>(VAULT_IDB_RECORD_ID);
  if (!idbVault || typeof idbVault !== 'object') {
    // Seed IndexedDB copy immediately from localStorage so future browser updates cannot lose it
    void saveUserVaultRecord(VAULT_IDB_RECORD_ID, currentVault);
    return null;
  }
  const normalizedIdb = normalizeVault(idbVault, currentVault);
  // Restore from IndexedDB if boot localStorage had no vault record or IDB copy is strictly newer
  let hasLocalVault = hadLocalVaultOnBoot ?? false;
  if (hadLocalVaultOnBoot === null) {
    try {
      hasLocalVault = Boolean(localStorage.getItem(VAULT_LOCAL_KEY));
    } catch {
      hasLocalVault = false;
    }
  }

  if (!hasLocalVault || normalizedIdb.updatedAt > currentVault.updatedAt + 500) {
    flushVaultLocal(normalizedIdb);
    return normalizedIdb;
  }
  return null;
}

export function exportFullVaultBackupJson(vault: UserPhysicsVault): string {
  return JSON.stringify(
    {
      app: 'MMD Studio Physics Vault',
      exportedAt: new Date().toISOString(),
      ...vault,
    },
    null,
    2
  );
}

export function parseFullVaultBackupJson(
  rawText: string,
  fallback: UserPhysicsVault
): UserPhysicsVault {
  const parsed = JSON.parse(rawText) as Partial<UserPhysicsVault>;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Backup file is not a valid JSON object.');
  }
  const normalized = normalizeVault(parsed, fallback);
  normalized.updatedAt = Date.now();
  return normalized;
}

const VALID_SHADER_IDS = new Set<ShaderId>(SHADER_PRESETS.map((s) => s.id));
const VALID_BACKDROPS = new Set<StageBackdrop>([
  'obsidian',
  'midnight_cyclorama',
  'transparent_dark',
]);

const VALID_DOCK_TABS = new Set<DockTab>([
  'import',
  'model_editor',
  'editor',
  'stages',
  'physics',
  'jiggle',
  'motion',
  'shaders',
  'rendering',
  'export',
  'experimental',
  'ui',
]);

const VALID_EXPORT_QUALITIES = new Set<VideoExportQuality>([
  'mobile_720p_60',
  'native_60',
  'lite_30',
  'hd_1080p_60',
  'hd_1080p_30',
  'hd_720p_30',
  'native_30',
]);

const VALID_RESOLUTIONS = new Set<ResolutionPreset>([
  '1080p_60',
  '1080p_30',
  '720p_60',
  '720p_30',
  'native_60',
  'native_30',
]);

const VALID_EFFECT_SCOPES = new Set<EffectTargetScope>(['scene', 'model', 'body_part', 'stage_floor']);
const VALID_BODY_PARTS = new Set<ExperimentalBodyPart>(['all', 'chest', 'ass', 'thighs', 'head']);

function sanitizeHexColor(v: unknown, fallback: string): string {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim() : fallback;
}

export const STUDIO_SETTINGS_SCHEMA_VERSION = 7;

export function createDefaultStudioAppSettings(): StudioAppSettings {
  return {
    version: STUDIO_SETTINGS_SCHEMA_VERSION,
    updatedAt: Date.now(),
    shaderId: 'ue5_pbr',
    shaderSettings: createDefaultShaderSettingsMap(),
    backdrop: 'obsidian',
    showGrid: false,
    showAxes: false,
    shadowsEnabled: false,
    fogEnabled: true,
    physicsFrozen: false,
    cameraMode: 'free360',
    cameraFov: 40,
    portraitCameraAdapt: true,
    portraitAdaptStrength: 1.0,
    followActiveChar: false,
    autoCenterMode: 'active',
    autoOrbit360: false,
    cameraPresets: loadSavedCameraPresets(),
    camKeyframes: [],
    perfMode: 'helio_60fps',
    audioVolume: 0.85,
    audioMuted: false,
    audioOffset: 0,
    lipSync: false,
    studioBeatEnabled: true,
    eyeTracking: true,
    autoBlink: true,
    exportQuality: 'mobile_720p_60',
    transparentSnapshot: false,
    showFreeViewHud: true,
    showFloatingPause: true,
    activeTab: 'model_editor',
    dockCollapsed: false,
    playbackSpeed: 1.0,
    loopPlayback: true,
    uiSettings: { ...DEFAULT_UI_HUD_SETTINGS },
    stageConfig: { ...DEFAULT_STAGE_ADVANCED_CONFIG },
    crowdConfig: { ...DEFAULT_CROWD_CONFIG },
    experimentalSettings: { ...DEFAULT_EXPERIMENTAL_SETTINGS },
    resolutionPreset: 'native_60',
  };
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : fallback;
}

export function normalizeStudioAppSettings(
  raw: Partial<StudioAppSettings>,
  fallback: StudioAppSettings
): StudioAppSettings {
  const shaderId: ShaderId =
    typeof raw.shaderId === 'string' && VALID_SHADER_IDS.has(raw.shaderId as ShaderId)
      ? (raw.shaderId as ShaderId)
      : fallback.shaderId;

  // NEVER discard or wipe existing user shader values across schema updates; always preserve & merge
  const shaderSettings = createDefaultShaderSettingsMap();
  for (const preset of SHADER_PRESETS) {
    const id = preset.id;
    const base = fallback.shaderSettings[id] ?? DEFAULT_PER_SHADER_PARAMS[id];
    const incoming = raw.shaderSettings?.[id];
    if (incoming && typeof incoming === 'object') {
      const cleaned: ShaderParams = { ...base };
      (Object.keys(DEFAULT_PER_SHADER_PARAMS[id]) as (keyof ShaderParams)[]).forEach((k) => {
        const v = incoming[k];
        if (k === 'keyLightTint') {
          if (typeof v === 'string' && v.trim()) cleaned.keyLightTint = v.trim();
        } else if (typeof v === 'number' && Number.isFinite(v)) {
          (cleaned[k] as number) = v;
        }
      });
      shaderSettings[id] = cleaned;
    } else {
      shaderSettings[id] = { ...base };
    }
  }

  const backdrop: StageBackdrop =
    typeof raw.backdrop === 'string' && VALID_BACKDROPS.has(raw.backdrop as StageBackdrop)
      ? (raw.backdrop as StageBackdrop)
      : fallback.backdrop;

  const cameraMode: CameraViewMode =
    raw.cameraMode === 'free360' || raw.cameraMode === 'vmd' ? raw.cameraMode : fallback.cameraMode;
  const autoCenterMode: AutoCenterMode =
    raw.autoCenterMode === 'off' || raw.autoCenterMode === 'active' || raw.autoCenterMode === 'all'
      ? raw.autoCenterMode
      : fallback.autoCenterMode;
  const perfMode: PerformanceMode =
    raw.perfMode === 'helio_60fps' || raw.perfMode === 'native_max' ? raw.perfMode : fallback.perfMode;
  const exportQuality: VideoExportQuality =
    typeof raw.exportQuality === 'string' && VALID_EXPORT_QUALITIES.has(raw.exportQuality as VideoExportQuality)
      ? (raw.exportQuality as VideoExportQuality)
      : fallback.exportQuality;

  const cameraPresets = {} as Record<CameraPreset, CameraPresetConfig>;
  for (const id of CAMERA_PRESET_ORDER) {
    const fbPreset = fallback.cameraPresets[id] ?? DEFAULT_CAMERA_PRESETS[id];
    const inc = raw.cameraPresets?.[id];
    cameraPresets[id] =
      inc && typeof inc === 'object'
        ? {
            ...fbPreset,
            yawDeg: clampNum(inc.yawDeg, -180, 180, fbPreset.yawDeg),
            pitchDeg: clampNum(inc.pitchDeg, -88, 88, fbPreset.pitchDeg),
            distance: clampNum(inc.distance, 0.35, 7.0, fbPreset.distance),
            targetYFrac: clampNum(inc.targetYFrac, -0.2, 1.3, fbPreset.targetYFrac),
            targetOffsetX: clampNum(inc.targetOffsetX, -1.5, 1.5, fbPreset.targetOffsetX),
            fov: clampNum(inc.fov, 16, 85, fbPreset.fov),
          }
        : { ...fbPreset };
  }

  const camKeyframes: CustomCameraKeyframe[] = Array.isArray(raw.camKeyframes)
    ? raw.camKeyframes.filter(
        (k) =>
          k &&
          typeof k.id === 'string' &&
          typeof k.frame === 'number' &&
          typeof k.yawDeg === 'number' &&
          typeof k.distance === 'number'
      )
    : fallback.camKeyframes;

  const fbStage = fallback.stageConfig ?? DEFAULT_STAGE_ADVANCED_CONFIG;
  const isPreV7Schema = typeof raw.version !== 'number' || raw.version < 7;
  const incStage = isPreV7Schema ? undefined : raw.stageConfig;
  const stageConfig: StageAdvancedConfig =
    incStage && typeof incStage === 'object'
      ? {
          floorEnabled: typeof incStage.floorEnabled === 'boolean' ? incStage.floorEnabled : fbStage.floorEnabled,
          floorShape: 'circle',
          floorType: 'matte_metallic',
          floorSize: clampNum(incStage.floorSize, 1.8, 12.0, fbStage.floorSize),
          plinthHeight: clampNum(incStage.plinthHeight, 0.02, 0.25, fbStage.plinthHeight),
          matteRoughness: clampNum(incStage.matteRoughness, 0.08, 0.96, fbStage.matteRoughness),
          metallicStrength: clampNum(incStage.metallicStrength, 0.0, 1.0, fbStage.metallicStrength),
          reflectiveReflection: clampNum(incStage.reflectiveReflection, 0.0, 0.9, fbStage.reflectiveReflection),
          envReflectionIntensity: clampNum(incStage.envReflectionIntensity, 0.0, 2.5, fbStage.envReflectionIntensity),
          floorColor: sanitizeHexColor(incStage.floorColor, fbStage.floorColor),
          metallicTrimColor: sanitizeHexColor(incStage.metallicTrimColor, fbStage.metallicTrimColor),
          rimGlowEnabled: typeof incStage.rimGlowEnabled === 'boolean' ? incStage.rimGlowEnabled : fbStage.rimGlowEnabled,
          rimGlowIntensity: clampNum(incStage.rimGlowIntensity, 0.0, 2.5, fbStage.rimGlowIntensity),
          rimGlowColor: sanitizeHexColor(incStage.rimGlowColor, fbStage.rimGlowColor),
          keyLightIntensity: clampNum(incStage.keyLightIntensity, 0.2, 3.0, fbStage.keyLightIntensity),
          keyLightColor: sanitizeHexColor(incStage.keyLightColor, fbStage.keyLightColor),
          spotLightIntensity: clampNum(incStage.spotLightIntensity, 0.0, 8.0, fbStage.spotLightIntensity),
          spotLightAngle: clampNum(incStage.spotLightAngle, 0.2, 1.2, fbStage.spotLightAngle),
          spotLightColor: sanitizeHexColor(incStage.spotLightColor, fbStage.spotLightColor),
          rimLightIntensity: clampNum(incStage.rimLightIntensity, 0.0, 2.5, fbStage.rimLightIntensity),
          rimLightColor: sanitizeHexColor(incStage.rimLightColor, fbStage.rimLightColor),
          fillLightIntensity: clampNum(incStage.fillLightIntensity, 0.1, 2.0, fbStage.fillLightIntensity),
          floorPoolGlow: clampNum(incStage.floorPoolGlow, 0.0, 1.5, fbStage.floorPoolGlow),
          undersideTransparent:
            typeof incStage.undersideTransparent === 'boolean'
              ? incStage.undersideTransparent
              : fbStage.undersideTransparent,
          undersideFadeHeight: clampNum(incStage.undersideFadeHeight, 0.02, 0.6, fbStage.undersideFadeHeight),
          neonLightsEnabled:
            typeof incStage.neonLightsEnabled === 'boolean'
              ? incStage.neonLightsEnabled
              : fbStage.neonLightsEnabled,
          neonColor: sanitizeHexColor(incStage.neonColor, fbStage.neonColor),
          neonGlowIntensity: clampNum(incStage.neonGlowIntensity, 0.0, 3.0, fbStage.neonGlowIntensity),
          neonPulseSpeed: clampNum(incStage.neonPulseSpeed, 0.2, 5.0, fbStage.neonPulseSpeed),
          neonCount: Math.round(clampNum(incStage.neonCount, 4, 32, fbStage.neonCount)),
        }
      : { ...fbStage };

  const fbCrowd = fallback.crowdConfig ?? DEFAULT_CROWD_CONFIG;
  const incCrowd = raw.crowdConfig;
  const crowdConfig: CrowdSilhouetteConfig =
    incCrowd && typeof incCrowd === 'object'
      ? {
          enabled: typeof incCrowd.enabled === 'boolean' ? incCrowd.enabled : fbCrowd.enabled,
          outlineNeonOnly:
            typeof incCrowd.outlineNeonOnly === 'boolean' ? incCrowd.outlineNeonOnly : fbCrowd.outlineNeonOnly,
          backgroundOpacity: clampNum(incCrowd.backgroundOpacity, 0, 1.0, fbCrowd.backgroundOpacity),
          count: Math.round(clampNum(incCrowd.count, 4, 64, fbCrowd.count)),
          cheerSpeed: clampNum(incCrowd.cheerSpeed, 0.3, 3.0, fbCrowd.cheerSpeed),
        }
      : { ...fbCrowd };

  const isPreV6Schema = typeof raw.version !== 'number' || raw.version < 6;
  const fbExp = fallback.experimentalSettings ?? DEFAULT_EXPERIMENTAL_SETTINGS;
  const incExp = raw.experimentalSettings;
  const hadUntouchedOldBloomDefaults =
    isPreV6Schema &&
    incExp &&
    typeof incExp === 'object' &&
    Math.abs((incExp.bloomIntensity ?? 0.45) - 0.45) < 0.001 &&
    Math.abs((incExp.bloomRadius ?? 0.45) - 0.45) < 0.001 &&
    Math.abs((incExp.bloomThreshold ?? 0.65) - 0.65) < 0.001;

  const experimentalSettings: ExperimentalSettings =
    incExp && typeof incExp === 'object'
      ? {
          autoOptimizeHighPoly:
            typeof incExp.autoOptimizeHighPoly === 'boolean'
              ? incExp.autoOptimizeHighPoly
              : fbExp.autoOptimizeHighPoly,
          bloomEnabled: typeof incExp.bloomEnabled === 'boolean' ? incExp.bloomEnabled : fbExp.bloomEnabled,
          bloomIntensity: hadUntouchedOldBloomDefaults
            ? fbExp.bloomIntensity
            : clampNum(incExp.bloomIntensity, 0.05, 2.5, fbExp.bloomIntensity),
          bloomRadius: hadUntouchedOldBloomDefaults
            ? fbExp.bloomRadius
            : clampNum(incExp.bloomRadius, 0.05, 1.2, fbExp.bloomRadius),
          bloomThreshold: hadUntouchedOldBloomDefaults
            ? fbExp.bloomThreshold
            : clampNum(incExp.bloomThreshold, 0.05, 0.98, fbExp.bloomThreshold),
          bloomSoftKnee: clampNum(incExp.bloomSoftKnee, 0, 1.0, fbExp.bloomSoftKnee),
          bloomClamp: clampNum(incExp.bloomClamp, 0.5, 5.0, fbExp.bloomClamp),
          bloomSaturation: clampNum(incExp.bloomSaturation, 0.2, 2.2, fbExp.bloomSaturation),
          bloomScatterMix: clampNum(incExp.bloomScatterMix, 0, 1.0, fbExp.bloomScatterMix),
          bloomFloorReaction: clampNum(incExp.bloomFloorReaction, 0, 2.5, fbExp.bloomFloorReaction),
          bloomModelPreserve: clampNum(incExp.bloomModelPreserve, 0, 1.0, fbExp.bloomModelPreserve),
          bloomTintMix: clampNum(incExp.bloomTintMix, 0, 1.0, fbExp.bloomTintMix),
          bloomTint: sanitizeHexColor(incExp.bloomTint, fbExp.bloomTint),
          bloomTarget: VALID_EFFECT_SCOPES.has(incExp.bloomTarget) ? incExp.bloomTarget : fbExp.bloomTarget,
          bloomBodyPart:
            incExp.bloomBodyPart && VALID_BODY_PARTS.has(incExp.bloomBodyPart)
              ? incExp.bloomBodyPart
              : (fbExp.bloomBodyPart ?? 'all'),
          motionBlurEnabled:
            typeof incExp.motionBlurEnabled === 'boolean' ? incExp.motionBlurEnabled : fbExp.motionBlurEnabled,
          motionBlurStrength: clampNum(incExp.motionBlurStrength, 0, 1.0, fbExp.motionBlurStrength),
          motionBlurTarget: VALID_EFFECT_SCOPES.has(incExp.motionBlurTarget)
            ? incExp.motionBlurTarget
            : fbExp.motionBlurTarget,
          motionBlurBodyPart:
            incExp.motionBlurBodyPart && VALID_BODY_PARTS.has(incExp.motionBlurBodyPart)
              ? incExp.motionBlurBodyPart
              : (fbExp.motionBlurBodyPart ?? 'all'),
          stageShaderApplier:
            typeof incExp.stageShaderApplier === 'boolean'
              ? incExp.stageShaderApplier
              : fbExp.stageShaderApplier,
        }
      : { ...fbExp };

  const resolutionPreset: ResolutionPreset =
    typeof raw.resolutionPreset === 'string' && VALID_RESOLUTIONS.has(raw.resolutionPreset as ResolutionPreset)
      ? (raw.resolutionPreset as ResolutionPreset)
      : (fallback.resolutionPreset ?? 'native_60');

  return {
    version: STUDIO_SETTINGS_SCHEMA_VERSION,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    shaderId,
    shaderSettings,
    backdrop,
    showGrid: isPreV7Schema ? false : typeof raw.showGrid === 'boolean' ? raw.showGrid : fallback.showGrid,
    showAxes: typeof raw.showAxes === 'boolean' ? raw.showAxes : fallback.showAxes,
    shadowsEnabled: isPreV6Schema
      ? false
      : typeof raw.shadowsEnabled === 'boolean'
        ? raw.shadowsEnabled
        : fallback.shadowsEnabled,
    fogEnabled: typeof raw.fogEnabled === 'boolean' ? raw.fogEnabled : fallback.fogEnabled,
    physicsFrozen: typeof raw.physicsFrozen === 'boolean' ? raw.physicsFrozen : fallback.physicsFrozen,
    cameraMode,
    cameraFov: clampNum(raw.cameraFov, 16, 85, fallback.cameraFov),
    portraitCameraAdapt:
      typeof raw.portraitCameraAdapt === 'boolean' ? raw.portraitCameraAdapt : fallback.portraitCameraAdapt,
    portraitAdaptStrength: clampNum(raw.portraitAdaptStrength, 0.0, 1.5, fallback.portraitAdaptStrength),
    followActiveChar: typeof raw.followActiveChar === 'boolean' ? raw.followActiveChar : fallback.followActiveChar,
    autoCenterMode,
    autoOrbit360: typeof raw.autoOrbit360 === 'boolean' ? raw.autoOrbit360 : fallback.autoOrbit360,
    cameraPresets,
    camKeyframes,
    perfMode,
    audioVolume: clampNum(raw.audioVolume, 0, 1, fallback.audioVolume),
    audioMuted: typeof raw.audioMuted === 'boolean' ? raw.audioMuted : fallback.audioMuted,
    audioOffset: clampNum(raw.audioOffset, -0.5, 0.5, fallback.audioOffset),
    lipSync: typeof raw.lipSync === 'boolean' ? raw.lipSync : fallback.lipSync,
    studioBeatEnabled: typeof raw.studioBeatEnabled === 'boolean' ? raw.studioBeatEnabled : fallback.studioBeatEnabled,
    eyeTracking: typeof raw.eyeTracking === 'boolean' ? raw.eyeTracking : fallback.eyeTracking,
    autoBlink: typeof raw.autoBlink === 'boolean' ? raw.autoBlink : fallback.autoBlink,
    exportQuality,
    transparentSnapshot:
      typeof raw.transparentSnapshot === 'boolean' ? raw.transparentSnapshot : fallback.transparentSnapshot,
    showFreeViewHud:
      typeof raw.showFreeViewHud === 'boolean' ? raw.showFreeViewHud : fallback.showFreeViewHud,
    showFloatingPause:
      typeof raw.showFloatingPause === 'boolean' ? raw.showFloatingPause : fallback.showFloatingPause,
    activeTab:
      typeof raw.activeTab === 'string' && VALID_DOCK_TABS.has(raw.activeTab as DockTab)
        ? (raw.activeTab as DockTab)
        : fallback.activeTab,
    dockCollapsed:
      typeof raw.dockCollapsed === 'boolean' ? raw.dockCollapsed : fallback.dockCollapsed,
    playbackSpeed: clampNum(raw.playbackSpeed, 0.25, 2.0, fallback.playbackSpeed ?? 1.0),
    loopPlayback:
      typeof raw.loopPlayback === 'boolean' ? raw.loopPlayback : (fallback.loopPlayback ?? true),
    uiSettings: sanitizeUiHudSettings(raw.uiSettings, fallback.uiSettings),
    stageConfig,
    crowdConfig,
    experimentalSettings,
    resolutionPreset,
  };
}

export function loadInitialStudioAppSettings(): StudioAppSettings {
  const defaults = createDefaultStudioAppSettings();
  try {
    const raw = localStorage.getItem(APP_SETTINGS_LOCAL_KEY);
    if (hadLocalStudioOnBoot === null) {
      hadLocalStudioOnBoot = Boolean(raw);
    }
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StudioAppSettings>;
    return normalizeStudioAppSettings(parsed, defaults);
  } catch {
    if (hadLocalStudioOnBoot === null) hadLocalStudioOnBoot = false;
    return defaults;
  }
}

let pendingAppSettingsLocalTimer: number | null = null;
let pendingAppSettingsIdbTimer: number | null = null;
let latestPendingAppSettings: StudioAppSettings | null = null;
let latestStudioForIdb: StudioAppSettings | null = null;
let flushListenersAttached = false;

function flushStudioSettingsLocal(settings: StudioAppSettings): void {
  try {
    localStorage.setItem(APP_SETTINGS_LOCAL_KEY, JSON.stringify(settings));
    saveCameraPresets(settings.cameraPresets);
  } catch {
    // ignore quota issues
  }
}

function flushAllPendingSettings(): void {
  if (pendingVaultLocalTimer !== null) {
    window.clearTimeout(pendingVaultLocalTimer);
    pendingVaultLocalTimer = null;
  }
  if (pendingVaultIdbTimer !== null) {
    window.clearTimeout(pendingVaultIdbTimer);
    pendingVaultIdbTimer = null;
  }
  if (pendingAppSettingsLocalTimer !== null) {
    window.clearTimeout(pendingAppSettingsLocalTimer);
    pendingAppSettingsLocalTimer = null;
  }
  if (pendingAppSettingsIdbTimer !== null) {
    window.clearTimeout(pendingAppSettingsIdbTimer);
    pendingAppSettingsIdbTimer = null;
  }
  if (latestPendingVault) {
    flushVaultLocal(latestPendingVault);
    latestPendingVault = null;
  }
  if (latestVaultForIdb) {
    const vaultSnap = latestVaultForIdb;
    latestVaultForIdb = null;
    void saveUserVaultRecord(VAULT_IDB_RECORD_ID, vaultSnap);
  }
  if (latestPendingAppSettings) {
    flushStudioSettingsLocal(latestPendingAppSettings);
    latestPendingAppSettings = null;
  }
  if (latestStudioForIdb) {
    const studioSnap = latestStudioForIdb;
    latestStudioForIdb = null;
    void saveUserVaultRecord(APP_SETTINGS_IDB_RECORD_ID, studioSnap);
  }
}

function ensureFlushListeners(): void {
  if (flushListenersAttached || typeof window === 'undefined') return;
  flushListenersAttached = true;
  window.addEventListener('pagehide', flushAllPendingSettings);
  window.addEventListener('beforeunload', flushAllPendingSettings);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushAllPendingSettings();
      }
    });
  }
}

export function persistStudioAppSettings(settings: StudioAppSettings, immediateIdb = false): void {
  ensureFlushListeners();
  const stamped: StudioAppSettings = {
    ...settings,
    version: STUDIO_SETTINGS_SCHEMA_VERSION,
    updatedAt: settings.updatedAt || Date.now(),
  };

  latestPendingAppSettings = stamped;
  latestStudioForIdb = stamped;

  if (pendingAppSettingsLocalTimer !== null) {
    window.clearTimeout(pendingAppSettingsLocalTimer);
    pendingAppSettingsLocalTimer = null;
  }
  if (pendingAppSettingsIdbTimer !== null) {
    window.clearTimeout(pendingAppSettingsIdbTimer);
    pendingAppSettingsIdbTimer = null;
  }

  if (immediateIdb) {
    flushStudioSettingsLocal(stamped);
    latestPendingAppSettings = null;
    latestStudioForIdb = null;
    void saveUserVaultRecord(APP_SETTINGS_IDB_RECORD_ID, stamped);
  } else {
    pendingAppSettingsLocalTimer = window.setTimeout(() => {
      pendingAppSettingsLocalTimer = null;
      if (latestPendingAppSettings) {
        flushStudioSettingsLocal(latestPendingAppSettings);
        latestPendingAppSettings = null;
      }
    }, 60);
    pendingAppSettingsIdbTimer = window.setTimeout(() => {
      pendingAppSettingsIdbTimer = null;
      if (latestStudioForIdb) {
        const snap = latestStudioForIdb;
        latestStudioForIdb = null;
        void saveUserVaultRecord(APP_SETTINGS_IDB_RECORD_ID, snap);
      }
    }, 180);
  }
}

export async function hydrateStudioAppSettingsFromIDB(
  currentSettings: StudioAppSettings
): Promise<StudioAppSettings | null> {
  const idbSettings = await loadUserVaultRecord<Partial<StudioAppSettings>>(APP_SETTINGS_IDB_RECORD_ID);
  if (!idbSettings || typeof idbSettings !== 'object') {
    void saveUserVaultRecord(APP_SETTINGS_IDB_RECORD_ID, currentSettings);
    return null;
  }
  const normalizedIdb = normalizeStudioAppSettings(idbSettings, currentSettings);
  let hasLocal = hadLocalStudioOnBoot ?? false;
  if (hadLocalStudioOnBoot === null) {
    try {
      hasLocal = Boolean(localStorage.getItem(APP_SETTINGS_LOCAL_KEY));
    } catch {
      hasLocal = false;
    }
  }
  if (!hasLocal || normalizedIdb.updatedAt > currentSettings.updatedAt + 500) {
    flushStudioSettingsLocal(normalizedIdb);
    return normalizedIdb;
  }
  return null;
}

export function exportFullSettingsBackupJson(backup: FullStudioSettingsBackup): string {
  return JSON.stringify(
    {
      app: 'MMD Studio Full Settings',
      formatVersion: 2,
      exportedAt: new Date().toISOString(),
      ...backup,
    },
    null,
    2
  );
}

export function parseFullSettingsBackupJson(
  rawText: string,
  fallback: FullStudioSettingsBackup
): { backup: FullStudioSettingsBackup; hasStudioSettings: boolean } {
  const parsed = JSON.parse(rawText) as Partial<FullStudioSettingsBackup>;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Settings file is not a valid JSON object.');
  }

  const now = Date.now();
  const normalizedVault = normalizeVault(parsed, fallback);
  normalizedVault.updatedAt = now;

  const hasStudioSettings = Boolean(
    parsed.studioSettings && typeof parsed.studioSettings === 'object' && !Array.isArray(parsed.studioSettings)
  );

  const normalizedStudio = hasStudioSettings
    ? normalizeStudioAppSettings(parsed.studioSettings!, fallback.studioSettings)
    : { ...fallback.studioSettings };
  normalizedStudio.updatedAt = now;

  return {
    backup: {
      ...normalizedVault,
      studioSettings: normalizedStudio,
    },
    hasStudioSettings,
  };
}
