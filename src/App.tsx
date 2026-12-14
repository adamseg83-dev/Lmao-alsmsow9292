import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Columns2, EyeOff, FolderOpen, Palette, Pause, Play, Plus, Rows2, X } from 'lucide-react';
import {
  AutoCenterMode,
  BodyProportions,
  BonePoseOffset,
  BuiltinMotionPreset,
  BulletCustomPreset,
  BulletMMDPhysicsConfig,
  BulletTelemetry,
  CachedAssetEntry,
  CameraCreatorMode,
  CameraKeyframeCurve,
  CameraPreset,
  CameraPresetConfig,
  CameraViewMode,
  CastFormation,
  CrowdSilhouetteConfig,
  CustomCameraKeyframe,
  DockTab,
  ExperimentalSettings,
  ExtendedPosePreset,
  FullStudioSettingsBackup,
  ImportedAudioTrack,
  LoadedMMDModel,
  ModelPartInfo,
  MorphQuickPreset,
  ParsedVMD,
  PerformanceMode,
  PhysicsEngineMode,
  ResolutionPreset,
  SavedModelState,
  SceneCharacterSummary,
  SecondJiggleConfig,
  SecondJiggleCustomPreset,
  ShaderId,
  ShaderParams,
  StageAdvancedConfig,
  StageBackdrop,
  StageInteractionMode,
  StageRenderStats,
  StudioAppSettings,
  TapJiggleZone,
  UiHudSettings,
  UserPhysicsVault,
  VideoExportQuality,
  ZZZCustomPreset,
  ZZZPhysicsConfig,
} from './types';
import { DEFAULT_UI_HUD_SETTINGS, syncUiThemeEffects } from './mmd/UiTheme';
import { MMDStageEngine } from './mmd/MMDStageEngine';
import {
  DEFAULT_CROWD_CONFIG,
  DEFAULT_EXPERIMENTAL_SETTINGS,
  DEFAULT_STAGE_ADVANCED_CONFIG,
} from './mmd/StageThemes';
import {
  DEFAULT_BODY_PROPORTIONS,
  DEFAULT_PER_SHADER_PARAMS,
} from './mmd/ShaderLibrary';
import {
  buildKeyframesFromPresetChain,
  createSimpleRecipeKeyframes,
  DEFAULT_CAMERA_PRESETS,
  saveCameraPresets,
  SimpleCameraRecipe,
} from './mmd/CameraPresets';
import {
  exportFullSettingsBackupJson,
  exportFullVaultBackupJson,
  hydrateStudioAppSettingsFromIDB,
  hydrateUserVaultFromIDB,
  loadInitialStudioAppSettings,
  loadInitialUserVault,
  parseFullSettingsBackupJson,
  parseFullVaultBackupJson,
  persistStudioAppSettings,
  persistUserVault,
  STUDIO_SETTINGS_SCHEMA_VERSION,
} from './mmd/SettingsVault';
import { StudioDock } from './components/StudioDock';
import { BonesLagModal } from './components/BonesLagModal';
import { FloatingFpsBadge } from './components/FloatingFpsBadge';
import {
  decodeTexturesFromCache,
  processImportedFiles,
  processStageImportFiles,
} from './mmd/AssetImporter';
import {
  deleteCachedAsset,
  deleteSavedModelChanges,
  getCachedAsset,
  getSavedModelChanges,
  listCachedAssets,
  listSavedModelChanges,
  saveModelChanges,
} from './mmd/AssetCache';
import { createBuiltinDanceVMD, parseVMD } from './mmd/VMDParser';
import { audioSyncManager } from './mmd/AudioSyncManager';
import { downloadFreeWebToAPKBundle, downloadFullSourceZip } from './mmd/ZipExporter';
import { isShirtPartName, isSkirtPartName } from './mmd/AutoTranslator';

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const EMPTY_BONE_OFFSET: BonePoseOffset = { rx: 0, ry: 0, rz: 0 };

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<MMDStageEngine | null>(null);
  const stopRecordingRef = useRef<(() => void) | null>(null);
  const fpsTextRef = useRef<HTMLSpanElement>(null);
  const fpsBarRef = useRef<HTMLDivElement>(null);
  const freeViewFpsTextRef = useRef<HTMLSpanElement>(null);
  const freeViewFpsBarRef = useRef<HTMLDivElement>(null);
  const timeTextRef = useRef<HTMLSpanElement>(null);
  const durationTextRef = useRef<HTMLSpanElement>(null);
  const frameTextRef = useRef<HTMLSpanElement>(null);
  const timeRangeRef = useRef<HTMLInputElement>(null);
  const timelineVisibleRef = useRef(true);
  const cameraFileInputRef = useRef<HTMLInputElement>(null);

  const initialStudioRef = useRef<StudioAppSettings | null>(null);
  if (!initialStudioRef.current) {
    initialStudioRef.current = loadInitialStudioAppSettings();
  }

  const [zenMode, setZenMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(() => initialStudioRef.current!.dockCollapsed ?? false);
  const [activeTab, setActiveTab] = useState<DockTab>(() => initialStudioRef.current!.activeTab ?? 'model_editor');
  const [dragActive, setDragActive] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Playback & Camera state
  const [isPlaying, setIsPlaying] = useState(true);
  const [loopPlayback, setLoopPlayback] = useState(() => initialStudioRef.current!.loopPlayback ?? true);
  const [playbackSpeed, setPlaybackSpeed] = useState(() => initialStudioRef.current!.playbackSpeed ?? 1.0);
  const [cameraMode, setCameraMode] = useState<CameraViewMode>(() => initialStudioRef.current!.cameraMode);
  const [cameraFov, setCameraFov] = useState(() => initialStudioRef.current!.cameraFov);
  const [portraitCameraAdapt, setPortraitCameraAdapt] = useState(
    () => initialStudioRef.current!.portraitCameraAdapt ?? true
  );
  const [portraitAdaptStrength, setPortraitAdaptStrength] = useState(
    () => initialStudioRef.current!.portraitAdaptStrength ?? 1.0
  );
  const [followActiveChar, setFollowActiveChar] = useState(() => initialStudioRef.current!.followActiveChar);
  const [autoCenterMode, setAutoCenterMode] = useState<AutoCenterMode>(() => initialStudioRef.current!.autoCenterMode);
  const [cameraPresets, setCameraPresets] = useState<Record<CameraPreset, CameraPresetConfig>>(
    () => initialStudioRef.current!.cameraPresets
  );
  const cameraPresetsRef = useRef(cameraPresets);
  cameraPresetsRef.current = cameraPresets;
  const [camCreatorEnabled, setCamCreatorEnabled] = useState(false);
  const [camCreatorMode, setCamCreatorMode] = useState<CameraCreatorMode>('simple');
  const [camCreatorPlaying, setCamCreatorPlaying] = useState(false);
  const [camKeyframes, setCamKeyframes] = useState<CustomCameraKeyframe[]>(
    () => initialStudioRef.current!.camKeyframes
  );
  const [autoOrbit360, setAutoOrbit360] = useState(() => initialStudioRef.current!.autoOrbit360);

  // Multi-Model Cast, Interaction Mode & Motion state
  const [model, setModel] = useState<LoadedMMDModel | null>(null);
  const [cast, setCast] = useState<SceneCharacterSummary[]>([]);
  const [activeCharacterId, setActiveCharacterId] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'add'>('replace');
  const [stageInteractionMode, setStageInteractionMode] = useState<StageInteractionMode>('jiggle');
  const [modelParts, setModelParts] = useState<ModelPartInfo[]>([]);
  const [activeBuiltinModel, setActiveBuiltinModel] = useState<'aria_idol' | 'luna_cyber' | 'custom'>('aria_idol');
  const [activeVMD, setActiveVMD] = useState<ParsedVMD | null>(null);
  const [importStatus, setImportStatus] = useState('');
  const [cachedAssets, setCachedAssets] = useState<CachedAssetEntry[]>([]);

  // Saved Model Changes state
  const [savedModels, setSavedModels] = useState<SavedModelState[]>([]);
  const [saveStatus, setSaveStatus] = useState('');

  // Audio & LipSync state
  const [audioTrack, setAudioTrack] = useState<ImportedAudioTrack | null>(null);
  const [audioMuted, setAudioMuted] = useState(() => initialStudioRef.current!.audioMuted);
  const [audioVolume, setAudioVolume] = useState(() => initialStudioRef.current!.audioVolume);
  const [audioOffset, setAudioOffset] = useState(() => initialStudioRef.current!.audioOffset);
  const [lipSync, setLipSync] = useState(() => initialStudioRef.current!.lipSync);
  const [studioBeatEnabled, setStudioBeatEnabled] = useState(() => initialStudioRef.current!.studioBeatEnabled);

  // Dual Separated Physics Engines + Update-Safe Settings Vault
  const initialVaultRef = useRef<UserPhysicsVault | null>(null);
  if (!initialVaultRef.current) {
    initialVaultRef.current = loadInitialUserVault();
  }
  const [physicsEngineMode, setPhysicsEngineMode] = useState<PhysicsEngineMode>(
    () => initialVaultRef.current!.physicsEngineMode
  );
  const [zzzPhysics, setZzzPhysics] = useState<ZZZPhysicsConfig>(
    () => initialVaultRef.current!.zzzPhysics
  );
  const [secondPhysics, setSecondPhysics] = useState<SecondJiggleConfig>(
    () => initialVaultRef.current!.secondPhysics
  );
  const [bulletPhysics, setBulletPhysics] = useState<BulletMMDPhysicsConfig>(
    () => initialVaultRef.current!.bulletPhysics!
  );
  const [bulletTelemetry, setBulletTelemetry] = useState<BulletTelemetry | null>(null);
  const [bulletCustomPresets, setBulletCustomPresets] = useState<BulletCustomPreset[]>(
    () => initialVaultRef.current!.bulletCustomPresets ?? []
  );
  const [zzzCustomPresets, setZzzCustomPresets] = useState<ZZZCustomPreset[]>(
    () => initialVaultRef.current!.zzzCustomPresets
  );
  const [secondCustomPresets, setSecondCustomPresets] = useState<SecondJiggleCustomPreset[]>(
    () => initialVaultRef.current!.secondCustomPresets
  );
  const [vaultUpdatedAt, setVaultUpdatedAt] = useState<number>(
    () => initialVaultRef.current!.updatedAt
  );
  const [physicsFrozen, setPhysicsFrozen] = useState(() => initialStudioRef.current!.physicsFrozen);

  // Diagnostics Modal & Live Stage Polygon / Bone Telemetry
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [renderStats, setRenderStats] = useState<StageRenderStats>({
    fps: 60,
    activeModelName: 'Aria',
    activeVertices: 0,
    activeTriangles: 0,
    sceneVertices: 0,
    sceneTriangles: 0,
    renderedTriangles: 0,
    drawCalls: 0,
    visibleModelCount: 1,
    totalModelCount: 1,
    activeBones: 0,
    totalCastBones: 0,
    springBones: 0,
    ikChains: 0,
    ikIterations: 0,
    grantBones: 0,
    movableBones: 0,
    materialCount: 0,
    morphCount: 0,
    pixelRatio: 1,
    isSoftwareGl: false,
    shadowsEnabled: initialStudioRef.current!.shadowsEnabled,
    showSkeleton: false,
    physicsFrozen: initialStudioRef.current!.physicsFrozen,
    physicsEngineMode: initialVaultRef.current!.physicsEngineMode,
    shaderId: initialStudioRef.current!.shaderId,
    perfMode: initialStudioRef.current!.perfMode,
  });

  // Shaders (each with independent settings) & Stage Environment
  const [shaderId, setShaderId] = useState<ShaderId>(() => initialStudioRef.current!.shaderId);
  const [shaderSettings, setShaderSettings] = useState<Record<ShaderId, ShaderParams>>(
    () => initialStudioRef.current!.shaderSettings
  );
  const [backdrop, setBackdrop] = useState<StageBackdrop>(() => initialStudioRef.current!.backdrop);
  const [showGrid, setShowGrid] = useState(() => initialStudioRef.current!.showGrid);
  const [showAxes, setShowAxes] = useState(() => initialStudioRef.current!.showAxes);
  const [shadowsEnabled, setShadowsEnabled] = useState(() => initialStudioRef.current!.shadowsEnabled);
  const [fogEnabled, setFogEnabled] = useState(() => initialStudioRef.current!.fogEnabled);

  // Bone & Morph Editor
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [eyeTracking, setEyeTracking] = useState(() => initialStudioRef.current!.eyeTracking);
  const [autoBlink, setAutoBlink] = useState(() => initialStudioRef.current!.autoBlink);
  const [selectedBone, setSelectedBone] = useState('腰');
  const [boneOffsets, setBoneOffsets] = useState<Record<string, BonePoseOffset>>({});
  const [hasCopiedPose, setHasCopiedPose] = useState(false);
  const [morphValues, setMorphValues] = useState<Record<string, number>>({});

  // Export & APK
  const [exportQuality, setExportQuality] = useState<VideoExportQuality>(() => initialStudioRef.current!.exportQuality);
  const [perfMode, setPerfMode] = useState<PerformanceMode>(() => initialStudioRef.current!.perfMode);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [transparentSnapshot, setTransparentSnapshot] = useState(() => initialStudioRef.current!.transparentSnapshot);
  const [showFreeViewHud, setShowFreeViewHud] = useState(() => initialStudioRef.current!.showFreeViewHud);
  const [showFloatingFps, setShowFloatingFps] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('mmd_studio_show_floating_fps_v1');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [fpsResetTrigger, setFpsResetTrigger] = useState(0);
  const [uiSettings, setUiSettings] = useState<UiHudSettings>(() => initialStudioRef.current!.uiSettings);
  const [exportStatus, setExportStatus] = useState('');
  const [importedStageName, setImportedStageName] = useState<string | null>(null);

  const [stageConfig, setStageConfig] = useState<StageAdvancedConfig>(
    () => initialStudioRef.current!.stageConfig ?? { ...DEFAULT_STAGE_ADVANCED_CONFIG }
  );

  const [experimentalSettings, setExperimentalSettings] = useState<ExperimentalSettings>(
    () => initialStudioRef.current!.experimentalSettings ?? { ...DEFAULT_EXPERIMENTAL_SETTINGS }
  );

  const [crowdConfig, setCrowdConfig] = useState<CrowdSilhouetteConfig>(
    () => initialStudioRef.current!.crowdConfig ?? { ...DEFAULT_CROWD_CONFIG }
  );

  const [resolutionPreset, setResolutionPreset] = useState<ResolutionPreset>(
    () => initialStudioRef.current!.resolutionPreset ?? 'native_60'
  );

  useEffect(() => {
    syncUiThemeEffects(uiSettings);
  }, [uiSettings]);

  const syncTimelineDOM = useCallback((t: number, d: number) => {
    if (timeTextRef.current) timeTextRef.current.textContent = formatTime(t);
    if (durationTextRef.current) durationTextRef.current.textContent = formatTime(d);
    if (frameTextRef.current) frameTextRef.current.textContent = `F${Math.round(t * 30)}`;
    if (timeRangeRef.current) {
      timeRangeRef.current.max = String(Math.max(0.1, d));
      timeRangeRef.current.value = String(Math.min(t, d));
    }
  }, []);

  useEffect(() => {
    timelineVisibleRef.current = !zenMode && !dockCollapsed;
    if (!zenMode && engineRef.current) {
      syncTimelineDOM(engineRef.current.currentTime, engineRef.current.activeVMD?.duration || 8.0);
    }
  }, [zenMode, dockCollapsed, syncTimelineDOM]);

  const refreshCachedLibrary = useCallback(async () => {
    const items = await listCachedAssets();
    setCachedAssets(items);
  }, []);

  const refreshSavedModels = useCallback(async () => {
    const saves = await listSavedModelChanges();
    setSavedModels(saves);
  }, []);

  const syncFromSlot = useCallback((loaded: LoadedMMDModel | null, nextCast: SceneCharacterSummary[], activeId: string) => {
    setModel(loaded);
    setCast(nextCast);
    setActiveCharacterId(activeId);
    setModelParts(loaded ? loaded.parts.map((p) => ({ ...p })) : []);
    if (loaded) {
      setSelectedBone(loaded.boneNames.find((n) => n === '腰' || n.toLowerCase().includes('hip')) || loaded.boneNames[0] || '');
    }
    const slot = engineRef.current?.activeCharacter;
    if (slot) {
      const po: Record<string, BonePoseOffset> = {};
      slot.poseOverrides.forEach((v, k) => {
        po[k] = v;
      });
      setBoneOffsets(po);
      const mo: Record<string, number> = {};
      slot.morphOverrides.forEach((v, k) => {
        mo[k] = v;
      });
      setMorphValues(mo);
    } else {
      setBoneOffsets({});
      setMorphValues({});
    }
  }, []);

  const tryAutoApplySavedForSlot = useCallback(async (charId: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    const slot = engine.characters.find((c) => c.id === charId);
    if (!slot) return;
    const key = engine.getSaveKey(slot);
    const saved = await getSavedModelChanges(key);
    if (!saved) return;
    engine.applySavedModelState(saved, slot.id);
    // IMPORTANT: Never overwrite live real-time shaders, backdrop, or jiggle physics sliders
    // when refreshing the page or loading a model so real-time user settings always persist.
    setSaveStatus(`Loaded saved shape/pose for ${saved.modelName}`);
  }, []);

  useEffect(() => {
    if (!canvasMountRef.current) return;

    const engine = new MMDStageEngine(canvasMountRef.current, {
      onTimeUpdate: (t, d) => {
        if (!timelineVisibleRef.current) return;
        syncTimelineDOM(t, d);
      },
      onFpsUpdate: (measured) => {
        const rounded = Math.round(measured);
        const pct = Math.max(8, Math.min(100, Math.round((measured / 60) * 100)));
        if (fpsTextRef.current) {
          fpsTextRef.current.textContent = String(rounded);
        }
        if (fpsBarRef.current) {
          fpsBarRef.current.style.width = `${pct}%`;
        }
        if (freeViewFpsTextRef.current) {
          freeViewFpsTextRef.current.textContent = `${rounded} FPS`;
        }
        if (freeViewFpsBarRef.current) {
          freeViewFpsBarRef.current.style.width = `${pct}%`;
        }
      },
      onStatsUpdate: (stats) => {
        setRenderStats(stats);
      },
      onModelLoaded: (loaded, nextCast, activeId) => {
        syncFromSlot(loaded, nextCast, activeId);
        if (engineRef.current) {
          setRenderStats(engineRef.current.getRenderStats());
          setBulletTelemetry(engineRef.current.getBulletTelemetry());
        }
      },
      onCastChanged: (nextCast, activeId, activeModel) => {
        syncFromSlot(activeModel, nextCast, activeId);
        if (engineRef.current) {
          setRenderStats(engineRef.current.getRenderStats());
          setBulletTelemetry(engineRef.current.getBulletTelemetry());
        }
      },

      onContextLost: (lost) => setContextLost(lost),
    });

    const s0 = initialStudioRef.current!;
    engineRef.current = engine;
    engine.setCameraPresetConfigs(s0.cameraPresets);
    engine.zzzPhysics = zzzPhysicsRef.current;
    engine.secondPhysics = secondPhysicsRef.current;
    engine.bulletPhysics = bulletPhysicsRef.current;
    engine.setPhysicsEngineMode(physicsEngineModeRef.current);
    engine.setShader(s0.shaderId, s0.shaderSettings[s0.shaderId] ?? DEFAULT_PER_SHADER_PARAMS[s0.shaderId]);
    engine.setBackdrop(s0.backdrop);
    engine.setShowGrid(s0.showGrid);
    engine.setShowAxes(s0.showAxes);
    engine.setShadowsEnabled(s0.shadowsEnabled);
    engine.setFogEnabled(s0.fogEnabled);
    engine.setPhysicsFrozen(s0.physicsFrozen);
    engine.setCameraFov(s0.cameraFov);
    engine.setPortraitCameraAdapt(s0.portraitCameraAdapt ?? true, s0.portraitAdaptStrength ?? 1.0);
    engine.setCameraFollowActive(s0.followActiveChar);
    engine.setAutoCenterMode(s0.autoCenterMode);
    engine.setAutoOrbit360(s0.autoOrbit360);
    engine.setPerformanceMode(s0.perfMode);
    engine.setEyeTracking(s0.eyeTracking);
    engine.setAutoBlink(s0.autoBlink);
    engine.setLipSyncEnabled(s0.lipSync);
    engine.setAudioOffset(s0.audioOffset);
    engine.playbackSpeed = s0.playbackSpeed ?? 1.0;
    engine.setLoopPlayback(s0.loopPlayback ?? true);
    engine.setStageConfig(s0.stageConfig ?? DEFAULT_STAGE_ADVANCED_CONFIG);
    engine.setCrowdConfig(s0.crowdConfig ?? DEFAULT_CROWD_CONFIG);
    engine.setExperimentalSettings(s0.experimentalSettings ?? DEFAULT_EXPERIMENTAL_SETTINGS);
    engine.setResolutionPreset(s0.resolutionPreset ?? 'native_60');
    audioSyncManager.setVolume(s0.audioVolume);
    audioSyncManager.setMuted(s0.audioMuted);
    audioSyncManager.setProceduralBeatEnabled(s0.studioBeatEnabled);

    syncFromSlot(engine.model, engine.getCastSummaries(), engine.activeCharacterId || '');
    setRenderStats(engine.getRenderStats());
    setBulletTelemetry(engine.getBulletTelemetry());
    setActiveVMD(engine.activeVMD);
    refreshCachedLibrary();
    refreshSavedModels();
    if (engine.activeCharacterId) {
      tryAutoApplySavedForSlot(engine.activeCharacterId);
    }

    // Hydrate from IndexedDB vault if browser update wiped localStorage or IDB is newer
    hydrateUserVaultFromIDB({
      version: 1,
      updatedAt: vaultUpdatedAtRef.current,
      physicsEngineMode: physicsEngineModeRef.current,
      bulletPhysics: bulletPhysicsRef.current,
      zzzPhysics: zzzPhysicsRef.current,
      secondPhysics: secondPhysicsRef.current,
      bulletCustomPresets: bulletCustomPresetsRef.current,
      zzzCustomPresets: zzzCustomPresetsRef.current,
      secondCustomPresets: secondCustomPresetsRef.current,
    }).then((restored) => {
      if (!restored) return;
      setPhysicsEngineMode(restored.physicsEngineMode);
      setZzzPhysics(restored.zzzPhysics);
      setSecondPhysics(restored.secondPhysics);
      if (restored.bulletPhysics) setBulletPhysics(restored.bulletPhysics);
      if (restored.bulletCustomPresets) setBulletCustomPresets(restored.bulletCustomPresets);
      setZzzCustomPresets(restored.zzzCustomPresets);
      setSecondCustomPresets(restored.secondCustomPresets);
      setVaultUpdatedAt(restored.updatedAt);
      if (engineRef.current) {
        engineRef.current.zzzPhysics = restored.zzzPhysics;
        engineRef.current.secondPhysics = restored.secondPhysics;
        if (restored.bulletPhysics) engineRef.current.bulletPhysics = restored.bulletPhysics;
        engineRef.current.setPhysicsEngineMode(restored.physicsEngineMode);
      }
    });

    hydrateStudioAppSettingsFromIDB(s0).then((restoredStudio) => {
      if (!restoredStudio) return;
      setShaderId(restoredStudio.shaderId);
      setShaderSettings(restoredStudio.shaderSettings);
      setBackdrop(restoredStudio.backdrop);
      setShowGrid(restoredStudio.showGrid);
      setShowAxes(restoredStudio.showAxes);
      setShadowsEnabled(restoredStudio.shadowsEnabled);
      setFogEnabled(restoredStudio.fogEnabled);
      setPhysicsFrozen(restoredStudio.physicsFrozen);
      setCameraMode(restoredStudio.cameraMode);
      setCameraFov(restoredStudio.cameraFov);
      setPortraitCameraAdapt(restoredStudio.portraitCameraAdapt ?? true);
      setPortraitAdaptStrength(restoredStudio.portraitAdaptStrength ?? 1.0);
      setFollowActiveChar(restoredStudio.followActiveChar);
      setAutoCenterMode(restoredStudio.autoCenterMode);
      setAutoOrbit360(restoredStudio.autoOrbit360);
      setCameraPresets(restoredStudio.cameraPresets);
      setCamKeyframes(restoredStudio.camKeyframes);
      setPerfMode(restoredStudio.perfMode);
      setAudioVolume(restoredStudio.audioVolume);
      setAudioMuted(restoredStudio.audioMuted);
      setAudioOffset(restoredStudio.audioOffset);
      setLipSync(restoredStudio.lipSync);
      setStudioBeatEnabled(restoredStudio.studioBeatEnabled);
      setEyeTracking(restoredStudio.eyeTracking);
      setAutoBlink(restoredStudio.autoBlink);
      setExportQuality(restoredStudio.exportQuality);
      setTransparentSnapshot(restoredStudio.transparentSnapshot);
      setShowFreeViewHud(restoredStudio.showFreeViewHud);
      if (restoredStudio.activeTab) setActiveTab(restoredStudio.activeTab);
      if (typeof restoredStudio.dockCollapsed === 'boolean') setDockCollapsed(restoredStudio.dockCollapsed);
      if (typeof restoredStudio.playbackSpeed === 'number') setPlaybackSpeed(restoredStudio.playbackSpeed);
      if (typeof restoredStudio.loopPlayback === 'boolean') setLoopPlayback(restoredStudio.loopPlayback);
      setUiSettings(restoredStudio.uiSettings);
      if (restoredStudio.stageConfig) setStageConfig(restoredStudio.stageConfig);
      if (restoredStudio.crowdConfig) setCrowdConfig(restoredStudio.crowdConfig);
      if (restoredStudio.experimentalSettings) setExperimentalSettings(restoredStudio.experimentalSettings);
      if (restoredStudio.resolutionPreset) setResolutionPreset(restoredStudio.resolutionPreset);

      audioSyncManager.setVolume(restoredStudio.audioVolume);
      audioSyncManager.setMuted(restoredStudio.audioMuted);
      audioSyncManager.setProceduralBeatEnabled(restoredStudio.studioBeatEnabled);

      const eng = engineRef.current;
      if (eng) {
        eng.setShader(
          restoredStudio.shaderId,
          restoredStudio.shaderSettings[restoredStudio.shaderId] ??
            DEFAULT_PER_SHADER_PARAMS[restoredStudio.shaderId]
        );
        eng.setBackdrop(restoredStudio.backdrop);
        eng.setShowGrid(restoredStudio.showGrid);
        eng.setShowAxes(restoredStudio.showAxes);
        eng.setShadowsEnabled(restoredStudio.shadowsEnabled);
        eng.setFogEnabled(restoredStudio.fogEnabled);
        eng.setPhysicsFrozen(restoredStudio.physicsFrozen);
        eng.setCameraFov(restoredStudio.cameraFov);
        eng.setPortraitCameraAdapt(
          restoredStudio.portraitCameraAdapt ?? true,
          restoredStudio.portraitAdaptStrength ?? 1.0
        );
        eng.setCameraFollowActive(restoredStudio.followActiveChar);
        eng.setAutoCenterMode(restoredStudio.autoCenterMode);
        eng.setAutoOrbit360(restoredStudio.autoOrbit360);
        eng.setCameraPresetConfigs(restoredStudio.cameraPresets);
        eng.setPerformanceMode(restoredStudio.perfMode);
        eng.setEyeTracking(restoredStudio.eyeTracking);
        eng.setAutoBlink(restoredStudio.autoBlink);
        eng.setLipSyncEnabled(restoredStudio.lipSync);
        eng.setAudioOffset(restoredStudio.audioOffset);
        eng.playbackSpeed = restoredStudio.playbackSpeed ?? 1.0;
        eng.setLoopPlayback(restoredStudio.loopPlayback ?? true);
        if (restoredStudio.stageConfig) eng.setStageConfig(restoredStudio.stageConfig);
        if (restoredStudio.crowdConfig) eng.setCrowdConfig(restoredStudio.crowdConfig);
        if (restoredStudio.experimentalSettings) eng.setExperimentalSettings(restoredStudio.experimentalSettings);
        if (restoredStudio.resolutionPreset) eng.setResolutionPreset(restoredStudio.resolutionPreset);
      }
    });

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [refreshCachedLibrary, refreshSavedModels, syncFromSlot, syncTimelineDOM, tryAutoApplySavedForSlot]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const didMountStudioSaveRef = useRef(false);
  useEffect(() => {
    if (!didMountStudioSaveRef.current) {
      didMountStudioSaveRef.current = true;
      return;
    }
    const snapshot: StudioAppSettings = {
      version: STUDIO_SETTINGS_SCHEMA_VERSION,
      updatedAt: Date.now(),
      shaderId,
      shaderSettings,
      backdrop,
      showGrid,
      showAxes,
      shadowsEnabled,
      fogEnabled,
      physicsFrozen,
      cameraMode,
      cameraFov,
      portraitCameraAdapt,
      portraitAdaptStrength,
      followActiveChar,
      autoCenterMode,
      autoOrbit360,
      cameraPresets,
      camKeyframes,
      perfMode,
      audioVolume,
      audioMuted,
      audioOffset,
      lipSync,
      studioBeatEnabled,
      eyeTracking,
      autoBlink,
      exportQuality,
      transparentSnapshot,
      showFreeViewHud,
      showFloatingPause: false,
      activeTab,
      dockCollapsed,
      playbackSpeed,
      loopPlayback,
      uiSettings,
      stageConfig,
      crowdConfig,
      experimentalSettings,
      resolutionPreset,
    };
    persistStudioAppSettings(snapshot, false);
  }, [
    activeTab,
    audioMuted,
    audioOffset,
    audioVolume,
    autoBlink,
    autoCenterMode,
    autoOrbit360,
    backdrop,
    camKeyframes,
    cameraFov,
    cameraMode,
    cameraPresets,
    crowdConfig,
    dockCollapsed,
    experimentalSettings,
    exportQuality,
    eyeTracking,
    fogEnabled,
    followActiveChar,
    lipSync,
    loopPlayback,
    perfMode,
    physicsFrozen,
    playbackSpeed,
    portraitAdaptStrength,
    portraitCameraAdapt,
    resolutionPreset,
    shaderId,
    shaderSettings,
    shadowsEnabled,
    showAxes,
    showFreeViewHud,
    showGrid,
    stageConfig,
    studioBeatEnabled,
    transparentSnapshot,
    uiSettings,
  ]);

  useEffect(() => {
    engineRef.current?.setStageConfig(stageConfig);
  }, [stageConfig]);

  useEffect(() => {
    engineRef.current?.setCrowdConfig(crowdConfig);
  }, [crowdConfig]);

  useEffect(() => {
    engineRef.current?.setExperimentalSettings(experimentalSettings);
  }, [experimentalSettings]);

  useEffect(() => {
    engineRef.current?.setResolutionPreset(resolutionPreset);
  }, [resolutionPreset]);

  useEffect(() => {
    engineRef.current?.setCustomCameraTrack(camCreatorEnabled, camCreatorPlaying, camKeyframes);
  }, [camCreatorEnabled, camCreatorPlaying, camKeyframes]);

  useEffect(() => {
    engineRef.current?.setPortraitCameraAdapt(portraitCameraAdapt, portraitAdaptStrength);
  }, [portraitCameraAdapt, portraitAdaptStrength]);

  useEffect(() => {
    if (!isRecording) {
      setRecordingSeconds(0);
      return;
    }
    const id = window.setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [isRecording]);

  const activeSummary = useMemo(
    () => cast.find((c) => c.id === activeCharacterId) ?? cast[0] ?? null,
    [cast, activeCharacterId]
  );

  const activeBodyProportions: BodyProportions = activeSummary?.proportions ?? DEFAULT_BODY_PROPORTIONS;
  const activeCharacterTransform = useMemo(
    () => ({
      posX: activeSummary?.posX ?? 0,
      posY: activeSummary?.posY ?? 0,
      posZ: activeSummary?.posZ ?? 0,
      rotationY: activeSummary?.rotationY ?? 0,
      scale: activeSummary?.scale ?? 1.0,
      visible: activeSummary?.visible ?? true,
    }),
    [activeSummary]
  );

  const handleUploadFiles = useCallback(
    async (files: FileList | File[], forceMode?: 'replace' | 'add') => {
      const engine = engineRef.current;
      if (!engine) return;
      setImportStatus('Parsing MMD assets...');

      try {
        const res = await processImportedFiles(files);
        const loadMode = forceMode ?? importMode;

        if (res.modelFiles.length > 0) {
          for (let idx = 0; idx < res.modelFiles.length; idx++) {
            const mf = res.modelFiles[idx];
            const mode = idx === 0 ? loadMode : 'add';
            const loaded = engine.loadBinaryModel(mf.buffer, mf.name, mf.textures, mode, mf.cacheId);
            await tryAutoApplySavedForSlot(loaded.id);
          }
          setActiveBuiltinModel('custom');
        }

        if (res.vmdFiles.length > 0) {
          const primaryVMD = parseVMD(res.vmdFiles[0].buffer, res.vmdFiles[0].name);
          primaryVMD.cacheId = res.vmdFiles[0].cacheId;
          for (let i = 1; i < res.vmdFiles.length; i++) {
            const extra = parseVMD(res.vmdFiles[i].buffer, res.vmdFiles[i].name);
            if (extra.hasCamera && !primaryVMD.hasCamera) {
              primaryVMD.cameraFrames = extra.cameraFrames;
              primaryVMD.hasCamera = true;
              primaryVMD.duration = Math.max(primaryVMD.duration, extra.duration);
            } else if (extra.boneFrames.size > 0 && primaryVMD.boneFrames.size === 0) {
              primaryVMD.boneFrames = extra.boneFrames;
              primaryVMD.morphFrames = extra.morphFrames;
              primaryVMD.hasFootIKMotion = extra.hasFootIKMotion;
              primaryVMD.duration = Math.max(primaryVMD.duration, extra.duration);
            }
          }
          engine.setVMDMotion(primaryVMD);
          engine.isPlaying = true;
          setIsPlaying(true);
          setActiveVMD(primaryVMD);
          syncTimelineDOM(0, primaryVMD.duration);
          if (primaryVMD.hasCamera) {
            engine.setCameraMode('vmd');
            setCameraMode('vmd');
          }
        }

        if (res.audioFiles.length > 0) {
          const af = res.audioFiles[0];
          const source = af.file ?? af.buffer;
          if (source) {
            const track = await audioSyncManager.loadAudioFile(source, af.name, af.mimeType);
            af.buffer = undefined;
            setAudioTrack(track);
            if (audioMuted) {
              audioSyncManager.setMuted(false);
              setAudioMuted(false);
            }
            engine.currentTime = 0;
            engine.isPlaying = true;
            setIsPlaying(true);
            syncTimelineDOM(0, engine.activeVMD?.duration || track.duration || 8.0);
          }
        }

        setImportStatus(res.summary);
        await refreshCachedLibrary();
      } catch (err) {
        setImportStatus(err instanceof Error ? err.message : 'Failed to parse MMD file.');
      }
    },
    [audioMuted, importMode, refreshCachedLibrary, syncTimelineDOM, tryAutoApplySavedForSlot]
  );

  const handleImportCameraMotion = useCallback(
    async (files: FileList | File[]) => {
      const engine = engineRef.current;
      if (!engine) return;
      setImportStatus('Importing VMD camera track...');
      try {
        const res = await processImportedFiles(files);
        if (res.vmdFiles.length === 0) {
          setImportStatus('Please select a .vmd (or .zip containing .vmd) camera motion file.');
          return;
        }
        let camVmd: ParsedVMD | null = null;
        for (let i = 0; i < res.vmdFiles.length; i++) {
          const parsed = parseVMD(res.vmdFiles[i].buffer, res.vmdFiles[i].name);
          parsed.cacheId = res.vmdFiles[i].cacheId;
          if (parsed.hasCamera && parsed.cameraFrames.length > 0) {
            camVmd = parsed;
            break;
          }
        }
        if (!camVmd) {
          setImportStatus('Selected VMD file contains 0 camera keyframes.');
          return;
        }
        const merged = engine.setCameraTrackVMD(camVmd);
        if (merged) {
          engine.isPlaying = true;
          setIsPlaying(true);
          setActiveVMD(merged);
          setCameraMode('vmd');
          syncTimelineDOM(engine.currentTime, merged.duration);
          setImportStatus(
            `Camera motion loaded (${camVmd.cameraFrames.length} keys): ${camVmd.name}`
          );
        }
        await refreshCachedLibrary();
      } catch (err) {
        setImportStatus(err instanceof Error ? err.message : 'Failed to parse camera VMD.');
      }
    },
    [refreshCachedLibrary, syncTimelineDOM]
  );

  const activeCharIdRef = useRef(activeCharacterId);
  activeCharIdRef.current = activeCharacterId;
  const shaderSettingsRef = useRef(shaderSettings);
  shaderSettingsRef.current = shaderSettings;
  const backdropRef = useRef(backdrop);
  backdropRef.current = backdrop;
  const shaderIdRef = useRef(shaderId);
  shaderIdRef.current = shaderId;
  const physicsEngineModeRef = useRef(physicsEngineMode);
  physicsEngineModeRef.current = physicsEngineMode;
  const zzzPhysicsRef = useRef(zzzPhysics);
  zzzPhysicsRef.current = zzzPhysics;
  const secondPhysicsRef = useRef(secondPhysics);
  secondPhysicsRef.current = secondPhysics;
  const bulletPhysicsRef = useRef(bulletPhysics);
  bulletPhysicsRef.current = bulletPhysics;
  const bulletCustomPresetsRef = useRef(bulletCustomPresets);
  bulletCustomPresetsRef.current = bulletCustomPresets;
  const zzzCustomPresetsRef = useRef(zzzCustomPresets);
  zzzCustomPresetsRef.current = zzzCustomPresets;
  const secondCustomPresetsRef = useRef(secondCustomPresets);
  secondCustomPresetsRef.current = secondCustomPresets;
  const vaultUpdatedAtRef = useRef(vaultUpdatedAt);
  vaultUpdatedAtRef.current = vaultUpdatedAt;
  const importModeRef = useRef(importMode);
  importModeRef.current = importMode;
  const exportQualityRef = useRef(exportQuality);
  exportQualityRef.current = exportQuality;
  const transparentSnapshotRef = useRef(transparentSnapshot);
  transparentSnapshotRef.current = transparentSnapshot;
  const isRecordingRef = useRef(isRecording);
  isRecordingRef.current = isRecording;

  const commitVault = useCallback(
    (patch: Partial<UserPhysicsVault>, immediateIdb = false) => {
      const nextTs = Date.now();
      setVaultUpdatedAt(nextTs);
      const nextVault: UserPhysicsVault = {
        version: 1,
        updatedAt: nextTs,
        physicsEngineMode: patch.physicsEngineMode ?? physicsEngineModeRef.current,
        bulletPhysics: patch.bulletPhysics ?? bulletPhysicsRef.current,
        zzzPhysics: patch.zzzPhysics ?? zzzPhysicsRef.current,
        secondPhysics: patch.secondPhysics ?? secondPhysicsRef.current,
        bulletCustomPresets: patch.bulletCustomPresets ?? bulletCustomPresetsRef.current,
        zzzCustomPresets: patch.zzzCustomPresets ?? zzzCustomPresetsRef.current,
        secondCustomPresets: patch.secondCustomPresets ?? secondCustomPresetsRef.current,
      };
      persistUserVault(nextVault, immediateIdb);
    },
    []
  );

  const handleLoadCachedAsset = useCallback(
    async (entry: CachedAssetEntry) => {
      const engine = engineRef.current;
      if (!engine) return;
      const payload = await getCachedAsset(entry.id);
      if (!payload) return;

      const mode = importModeRef.current;
      if (payload.kind === 'model') {
        if (!payload.buffer) return;
        const texMap = await decodeTexturesFromCache(payload.textures || []);
        const loaded = engine.loadBinaryModel(payload.buffer, payload.name, texMap, mode, entry.id);
        setActiveBuiltinModel('custom');
        await tryAutoApplySavedForSlot(loaded.id);
        setImportStatus(`${mode === 'add' ? 'Added' : 'Loaded'} cached model: ${payload.name}`);
      } else if (payload.kind === 'motion') {
        if (!payload.buffer) return;
        const vmd = parseVMD(payload.buffer, payload.name);
        vmd.cacheId = entry.id;
        if (vmd.hasCamera && vmd.boneFrames.size === 0) {
          const merged = engine.setCameraTrackVMD(vmd);
          if (merged) {
            engine.isPlaying = true;
            setIsPlaying(true);
            setActiveVMD(merged);
            setCameraMode('vmd');
            syncTimelineDOM(engine.currentTime, merged.duration);
            setImportStatus(`Loaded cached camera: ${payload.name}`);
          }
        } else {
          engine.setVMDMotion(vmd);
          engine.isPlaying = true;
          setIsPlaying(true);
          setActiveVMD(vmd);
          syncTimelineDOM(0, vmd.duration);
          if (vmd.hasCamera) {
            engine.setCameraMode('vmd');
            setCameraMode('vmd');
          }
          setImportStatus(`Loaded cached motion: ${payload.name}`);
        }
      } else if (payload.kind === 'audio') {
        const audioSource = payload.blob ?? payload.buffer;
        if (!audioSource) return;
        const track = await audioSyncManager.loadAudioFile(audioSource, payload.name, payload.mimeType);
        setAudioTrack(track);
        if (audioMuted) {
          audioSyncManager.setMuted(false);
          setAudioMuted(false);
        }
        engine.currentTime = 0;
        engine.isPlaying = true;
        setIsPlaying(true);
        syncTimelineDOM(0, engine.activeVMD?.duration || track.duration || 8.0);
        setImportStatus(`Synced cached audio: ${payload.name}`);
      }
    },
    [audioMuted, syncTimelineDOM, tryAutoApplySavedForSlot]
  );

  const handleDeleteCachedAsset = useCallback(
    async (id: string) => {
      await deleteCachedAsset(id);
      await refreshCachedLibrary();
    },
    [refreshCachedLibrary]
  );

  const handleSaveModelChanges = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    const state = engine.exportCharacterSaveState(activeCharIdRef.current);
    if (!state) return;
    state.backdrop = backdropRef.current;
    await saveModelChanges(state);
    await refreshSavedModels();
    setSaveStatus(`Saved changes for ${state.modelName}`);
  }, [refreshSavedModels]);

  const handleExportPMX = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const state = engine.exportCharacterSaveState(activeCharIdRef.current);
    if (!state) return;
    const curShaderId = shaderIdRef.current;
    state.backdrop = backdropRef.current;
    state.shaderId = curShaderId;
    state.shaderParams = shaderSettingsRef.current[curShaderId];
    state.physicsEngineMode = physicsEngineModeRef.current;
    state.bulletPhysics = bulletPhysicsRef.current;
    state.zzzPhysics = zzzPhysicsRef.current;
    state.secondJigglePhysics = secondPhysicsRef.current;
    const jsonStr = JSON.stringify(state, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.modelName || 'mmd-model'}-modified-export.pmx.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setSaveStatus(`Exported modified PMX model package for ${state.modelName}`);
  }, []);

  const handleApplySavedChanges = useCallback(async (key: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    const saved = await getSavedModelChanges(key);
    if (!saved) return;
    engine.applySavedModelState(saved, activeCharIdRef.current);
    if (saved.shaderId && saved.shaderId in DEFAULT_PER_SHADER_PARAMS) {
      const safeId = saved.shaderId;
      const mergedParams: ShaderParams = {
        ...DEFAULT_PER_SHADER_PARAMS[safeId],
        ...(saved.shaderParams || {}),
      };
      setShaderId(safeId);
      setShaderSettings((prev) => ({ ...prev, [safeId]: mergedParams }));
      engine.setShader(safeId, mergedParams);
    }
    if (saved.backdrop) {
      setBackdrop(saved.backdrop);
      engine.setBackdrop(saved.backdrop);
    }
    setSaveStatus(`Applied saved shape/pose preset: ${saved.modelName}`);
  }, []);

  const handleDeleteSavedChanges = useCallback(
    async (key: string) => {
      await deleteSavedModelChanges(key);
      await refreshSavedModels();
      setSaveStatus('Removed saved model preset.');
    },
    [refreshSavedModels]
  );

  const handleTogglePlay = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.isPlaying = !engine.isPlaying;
    setIsPlaying(engine.isPlaying);
  }, []);

  const handleToggleLoop = useCallback(() => {
    setLoopPlayback((prev) => {
      const next = !prev;
      engineRef.current?.setLoopPlayback(next);
      return next;
    });
  }, []);

  const handleStepFrame = useCallback((deltaFrames: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.isPlaying = false;
    setIsPlaying(false);
    engine.stepFrame(deltaFrames);
  }, []);

  const handleSeek = useCallback(
    (t: number) => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.seekToTime(t);
      syncTimelineDOM(
        t,
        engine.activeVMD?.duration || audioSyncManager.getActiveTrackDuration() || 8.0
      );
    },
    [syncTimelineDOM]
  );

  const handleSpeedChange = useCallback((s: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.playbackSpeed = s;
    setPlaybackSpeed(s);
  }, []);

  const handleCameraModeChange = useCallback((mode: CameraViewMode) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setCameraMode(mode);
    setCameraMode(mode);
  }, []);

  const handleCameraFovChange = useCallback((fov: number) => {
    setCameraFov(fov);
    engineRef.current?.setCameraFov(fov);
  }, []);

  const handleTogglePortraitCameraAdapt = useCallback(() => {
    setPortraitCameraAdapt((prev) => !prev);
  }, []);

  const handlePortraitAdaptStrengthChange = useCallback((val: number) => {
    setPortraitAdaptStrength(val);
  }, []);

  const handleToggleFollowActiveChar = useCallback(() => {
    setFollowActiveChar((prev) => {
      const next = !prev;
      engineRef.current?.setCameraFollowActive(next);
      return next;
    });
  }, []);

  const handleCycleAutoCenterMode = useCallback(() => {
    setAutoCenterMode((prev) => {
      const next: AutoCenterMode = prev === 'active' ? 'all' : prev === 'all' ? 'off' : 'active';
      engineRef.current?.setAutoCenterMode(next);
      return next;
    });
  }, []);

  const handleUpdateCameraPreset = useCallback((id: CameraPreset, next: CameraPresetConfig) => {
    setCameraPresets((prev) => {
      const updated = { ...prev, [id]: next };
      saveCameraPresets(updated);
      engineRef.current?.setCameraPresetConfigs(updated);
      engineRef.current?.setCameraPreset(id);
      return updated;
    });
  }, []);

  const handleCaptureCurrentAsPreset = useCallback((id: CameraPreset) => {
    const engine = engineRef.current;
    if (!engine) return;
    const captured = engine.captureCurrentViewAsPreset(id);
    setCameraPresets((prev) => {
      const updated = { ...prev, [id]: captured };
      saveCameraPresets(updated);
      engine.setCameraPresetConfigs(updated);
      return updated;
    });
  }, []);

  const handleResetCameraPreset = useCallback((id: CameraPreset) => {
    const def = { ...DEFAULT_CAMERA_PRESETS[id] };
    setCameraPresets((prev) => {
      const updated = { ...prev, [id]: def };
      saveCameraPresets(updated);
      engineRef.current?.setCameraPresetConfigs(updated);
      engineRef.current?.setCameraPreset(id);
      return updated;
    });
  }, []);

  const handleToggleCamCreatorEnabled = useCallback(() => {
    setCamCreatorEnabled((prev) => {
      const next = !prev;
      if (!next) setCamCreatorPlaying(false);
      return next;
    });
  }, []);

  const handleToggleCamCreatorPlaying = useCallback(() => {
    setCamCreatorPlaying((prev) => !prev);
  }, []);

  const handleApplySimpleCamRecipe = useCallback(
    (recipe: SimpleCameraRecipe, zoomScale: number, cycles: number, curve: CameraKeyframeCurve) => {
      const dur = activeVMD?.duration || 8.0;
      const kfs = createSimpleRecipeKeyframes(
        recipe,
        cameraPresetsRef.current,
        dur,
        zoomScale,
        cycles,
        curve
      );
      setCamKeyframes(kfs);
      setCamCreatorPlaying(true);
    },
    [activeVMD]
  );

  const handleApplySimpleCamChain = useCallback(
    (chain: CameraPreset[], zoomScale: number, cycles: number, curve: CameraKeyframeCurve) => {
      const dur = activeVMD?.duration || 8.0;
      const kfs = buildKeyframesFromPresetChain(chain, cameraPresetsRef.current, dur, {
        zoomScale,
        speedCycles: cycles,
        curve,
      });
      setCamKeyframes(kfs);
      setCamCreatorPlaying(true);
    },
    [activeVMD]
  );

  const handleAddCamKeyframeAtNow = useCallback((presetTag?: CameraPreset) => {
    const engine = engineRef.current;
    if (!engine) return;
    const frame = Math.round((engine.currentTime || 0) * 30);
    let kf: CustomCameraKeyframe;
    if (presetTag) {
      const p = cameraPresetsRef.current[presetTag];
      kf = {
        id: `ckf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        frame,
        yawDeg: p.yawDeg,
        pitchDeg: p.pitchDeg,
        rollDeg: 0,
        distance: p.distance,
        targetYFrac: p.targetYFrac,
        targetOffsetX: p.targetOffsetX,
        fov: p.fov,
        curve: 'smooth',
        presetTag,
      };
      engine.previewCustomKeyframe(kf);
    } else {
      kf = engine.captureCurrentViewAsKeyframe(frame, 'smooth');
    }
    setCamKeyframes((prev) => {
      const filtered = prev.filter((item) => item.frame !== kf.frame);
      return [...filtered, kf].sort((a, b) => a.frame - b.frame);
    });
  }, []);

  const handleUpdateCamKeyframeFromNow = useCallback((id: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    setCamKeyframes((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const snap = engine.captureCurrentViewAsKeyframe(item.frame, item.curve, item.presetTag);
        return { ...snap, id: item.id, rollDeg: item.rollDeg };
      })
    );
  }, []);

  const handleUpdateCamKeyframeFields = useCallback(
    (id: string, patch: Partial<CustomCameraKeyframe>) => {
      setCamKeyframes((prev) => {
        const next = prev
          .map((item) => (item.id === id ? { ...item, ...patch } : item))
          .sort((a, b) => a.frame - b.frame);
        const updated = next.find((item) => item.id === id);
        if (updated && !camCreatorPlaying) {
          engineRef.current?.previewCustomKeyframe(updated);
        }
        return next;
      });
    },
    [camCreatorPlaying]
  );

  const handleDuplicateCamKeyframe = useCallback((id: string) => {
    setCamKeyframes((prev) => {
      const src = prev.find((item) => item.id === id);
      if (!src) return prev;
      const dup: CustomCameraKeyframe = {
        ...src,
        id: `ckf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        frame: src.frame + 30,
      };
      return [...prev, dup].sort((a, b) => a.frame - b.frame);
    });
  }, []);

  const handleDeleteCamKeyframe = useCallback((id: string) => {
    setCamKeyframes((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearCamKeyframes = useCallback(() => {
    setCamCreatorPlaying(false);
    setCamKeyframes([]);
  }, []);

  const handlePreviewCamKeyframe = useCallback((kf: CustomCameraKeyframe) => {
    setCamCreatorPlaying(false);
    const engine = engineRef.current;
    if (!engine) return;
    engine.currentTime = kf.frame / 30;
    syncTimelineDOM(engine.currentTime, engine.activeVMD?.duration || 8.0);
    engine.previewCustomKeyframe(kf);
  }, [syncTimelineDOM]);

  const handleFocusFace = useCallback(() => {
    engineRef.current?.focusCharacterFace(activeCharIdRef.current || undefined);
    setCameraMode('free360');
  }, []);

  const handleToggleAutoOrbit360 = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setAutoOrbit360((prev) => {
      const next = !prev;
      engine.setAutoOrbit360(next);
      if (next && engine.cameraMode === 'vmd') {
        engine.setCameraMode(engine.freeViewMode);
        setCameraMode(engine.freeViewMode);
      }
      return next;
    });
  }, []);

  const handleSelectCameraPreset = useCallback((preset: CameraPreset) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setCameraPreset(preset);
    setCameraMode(engine.cameraMode);
  }, []);

  const handleResetCamera = useCallback(() => {
    engineRef.current?.resetCameraView();
    setCameraMode(engineRef.current?.cameraMode || 'free360');
  }, []);

  const handlePhysicsEngineModeChange = useCallback(
    (mode: PhysicsEngineMode) => {
      setPhysicsEngineMode(mode);
      engineRef.current?.setPhysicsEngineMode(mode);
      setBulletTelemetry(engineRef.current?.getBulletTelemetry() ?? null);
      commitVault({ physicsEngineMode: mode }, true);
    },
    [commitVault]
  );

  const handleBulletPhysicsChange = useCallback(
    (cfg: BulletMMDPhysicsConfig) => {
      setBulletPhysics(cfg);
      if (engineRef.current) {
        engineRef.current.bulletPhysics = cfg;
      }
      commitVault({ bulletPhysics: cfg });
    },
    [commitVault]
  );

  const handleZzzPhysicsChange = useCallback(
    (cfg: ZZZPhysicsConfig) => {
      setZzzPhysics(cfg);
      if (engineRef.current) {
        engineRef.current.zzzPhysics = cfg;
      }
      commitVault({ zzzPhysics: cfg });
    },
    [commitVault]
  );

  const handleSecondPhysicsChange = useCallback(
    (cfg: SecondJiggleConfig) => {
      setSecondPhysics(cfg);
      if (engineRef.current) {
        engineRef.current.secondPhysics = cfg;
      }
      commitVault({ secondPhysics: cfg });
    },
    [commitVault]
  );

  const handleBulletCustomPresetsChange = useCallback(
    (list: BulletCustomPreset[]) => {
      setBulletCustomPresets(list);
      commitVault({ bulletCustomPresets: list }, true);
    },
    [commitVault]
  );

  const handleZzzCustomPresetsChange = useCallback(
    (list: ZZZCustomPreset[]) => {
      setZzzCustomPresets(list);
      commitVault({ zzzCustomPresets: list }, true);
    },
    [commitVault]
  );

  const handleSecondCustomPresetsChange = useCallback(
    (list: SecondJiggleCustomPreset[]) => {
      setSecondCustomPresets(list);
      commitVault({ secondCustomPresets: list }, true);
    },
    [commitVault]
  );

  const handleExportVaultBackup = useCallback(() => {
    const vault: UserPhysicsVault = {
      version: 1,
      updatedAt: vaultUpdatedAtRef.current,
      physicsEngineMode: physicsEngineModeRef.current,
      bulletPhysics: bulletPhysicsRef.current,
      zzzPhysics: zzzPhysicsRef.current,
      secondPhysics: secondPhysicsRef.current,
      bulletCustomPresets: bulletCustomPresetsRef.current,
      zzzCustomPresets: zzzCustomPresetsRef.current,
      secondCustomPresets: secondCustomPresetsRef.current,
    };
    const json = exportFullVaultBackupJson(vault);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mmd-studio-physics-vault-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, []);

  const buildCurrentFullBackup = useCallback((): FullStudioSettingsBackup => {
    const now = Date.now();
    return {
      version: 1,
      updatedAt: vaultUpdatedAtRef.current || now,
      physicsEngineMode: physicsEngineModeRef.current,
      bulletPhysics: bulletPhysicsRef.current,
      zzzPhysics: zzzPhysicsRef.current,
      secondPhysics: secondPhysicsRef.current,
      bulletCustomPresets: bulletCustomPresetsRef.current,
      zzzCustomPresets: zzzCustomPresetsRef.current,
      secondCustomPresets: secondCustomPresetsRef.current,
      studioSettings: {
        version: STUDIO_SETTINGS_SCHEMA_VERSION,
        updatedAt: now,
        shaderId: shaderIdRef.current,
        shaderSettings: shaderSettingsRef.current,
        backdrop: backdropRef.current,
        showGrid,
        showAxes,
        shadowsEnabled,
        fogEnabled,
        physicsFrozen,
        cameraMode,
        cameraFov,
        portraitCameraAdapt,
        portraitAdaptStrength,
        followActiveChar,
        autoCenterMode,
        autoOrbit360,
        cameraPresets: cameraPresetsRef.current,
        camKeyframes,
        perfMode,
        audioVolume,
        audioMuted,
        audioOffset,
        lipSync,
        studioBeatEnabled,
        eyeTracking,
        autoBlink,
        exportQuality: exportQualityRef.current,
        transparentSnapshot: transparentSnapshotRef.current,
        showFreeViewHud,
        showFloatingPause: false,
        activeTab,
        dockCollapsed,
        playbackSpeed,
        loopPlayback,
        uiSettings,
        stageConfig,
        crowdConfig,
        experimentalSettings,
        resolutionPreset,
      },
    };
  }, [
    activeTab,
    audioMuted,
    audioOffset,
    audioVolume,
    autoBlink,
    autoCenterMode,
    autoOrbit360,
    camKeyframes,
    cameraFov,
    cameraMode,
    crowdConfig,
    dockCollapsed,
    experimentalSettings,
    eyeTracking,
    fogEnabled,
    followActiveChar,
    lipSync,
    loopPlayback,
    perfMode,
    physicsFrozen,
    playbackSpeed,
    portraitAdaptStrength,
    portraitCameraAdapt,
    resolutionPreset,
    shadowsEnabled,
    showAxes,
    showFreeViewHud,
    showGrid,
    stageConfig,
    studioBeatEnabled,
    uiSettings,
  ]);

  const handleSaveAllSettingsNow = useCallback(() => {
    const full = buildCurrentFullBackup();
    const now = Date.now();
    full.updatedAt = now;
    full.studioSettings.updatedAt = now;
    setVaultUpdatedAt(now);
    persistUserVault(full, true);
    persistStudioAppSettings(full.studioSettings, true);
    setExportStatus('Saved all physics, shader, camera & stage settings to browser & IndexedDB storage.');
  }, [buildCurrentFullBackup]);

  const handleExportSettingsBackup = useCallback(() => {
    const full = buildCurrentFullBackup();
    const json = exportFullSettingsBackupJson(full);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dayTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `mmd-studio-settings-${dayTag}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setExportStatus(`Exported settings to device storage (mmd-studio-settings-${dayTag}.json).`);
  }, [buildCurrentFullBackup]);

  const handleImportSettingsBackup = useCallback(
    async (file: File) => {
      const text = await file.text();
      const currentBackup = buildCurrentFullBackup();
      const { backup: restored, hasStudioSettings } = parseFullSettingsBackupJson(text, currentBackup);

      setPhysicsEngineMode(restored.physicsEngineMode);
      setZzzPhysics(restored.zzzPhysics);
      setSecondPhysics(restored.secondPhysics);
      if (restored.bulletPhysics) setBulletPhysics(restored.bulletPhysics);
      if (restored.bulletCustomPresets) setBulletCustomPresets(restored.bulletCustomPresets);
      setZzzCustomPresets(restored.zzzCustomPresets);
      setSecondCustomPresets(restored.secondCustomPresets);
      setVaultUpdatedAt(restored.updatedAt);
      persistUserVault(restored, true);

      const eng = engineRef.current;
      if (eng) {
        eng.zzzPhysics = restored.zzzPhysics;
        eng.secondPhysics = restored.secondPhysics;
        if (restored.bulletPhysics) eng.bulletPhysics = restored.bulletPhysics;
        eng.setPhysicsEngineMode(restored.physicsEngineMode);
      }

      if (hasStudioSettings) {
        const s = restored.studioSettings;
        setShaderId(s.shaderId);
        setShaderSettings(s.shaderSettings);
        setBackdrop(s.backdrop);
        setShowGrid(s.showGrid);
        setShowAxes(s.showAxes);
        setShadowsEnabled(s.shadowsEnabled);
        setFogEnabled(s.fogEnabled);
        setPhysicsFrozen(s.physicsFrozen);
        setCameraMode(s.cameraMode);
        setCameraFov(s.cameraFov);
        setPortraitCameraAdapt(s.portraitCameraAdapt ?? true);
        setPortraitAdaptStrength(s.portraitAdaptStrength ?? 1.0);
        setFollowActiveChar(s.followActiveChar);
        setAutoCenterMode(s.autoCenterMode);
        setAutoOrbit360(s.autoOrbit360);
        setCameraPresets(s.cameraPresets);
        setCamKeyframes(s.camKeyframes);
        setPerfMode(s.perfMode);
        setAudioVolume(s.audioVolume);
        setAudioMuted(s.audioMuted);
        setAudioOffset(s.audioOffset);
        setLipSync(s.lipSync);
        setStudioBeatEnabled(s.studioBeatEnabled);
        setEyeTracking(s.eyeTracking);
        setAutoBlink(s.autoBlink);
        setExportQuality(s.exportQuality);
        setTransparentSnapshot(s.transparentSnapshot);
        setShowFreeViewHud(s.showFreeViewHud);
        if (s.activeTab) setActiveTab(s.activeTab);
        if (typeof s.dockCollapsed === 'boolean') setDockCollapsed(s.dockCollapsed);
        if (typeof s.playbackSpeed === 'number') setPlaybackSpeed(s.playbackSpeed);
        if (typeof s.loopPlayback === 'boolean') setLoopPlayback(s.loopPlayback);
        setUiSettings(s.uiSettings);
        if (s.stageConfig) setStageConfig(s.stageConfig);
        if (s.crowdConfig) setCrowdConfig(s.crowdConfig);
        if (s.experimentalSettings) setExperimentalSettings(s.experimentalSettings);
        if (s.resolutionPreset) setResolutionPreset(s.resolutionPreset);

        audioSyncManager.setVolume(s.audioVolume);
        audioSyncManager.setMuted(s.audioMuted);
        audioSyncManager.setProceduralBeatEnabled(s.studioBeatEnabled);
        persistStudioAppSettings(s, true);

        if (eng) {
          eng.setShader(s.shaderId, s.shaderSettings[s.shaderId] ?? DEFAULT_PER_SHADER_PARAMS[s.shaderId]);
          eng.setBackdrop(s.backdrop);
          eng.setShowGrid(s.showGrid);
          eng.setShowAxes(s.showAxes);
          eng.setShadowsEnabled(s.shadowsEnabled);
          eng.setFogEnabled(s.fogEnabled);
          eng.setPhysicsFrozen(s.physicsFrozen);
          eng.setCameraMode(s.cameraMode);
          eng.setCameraFov(s.cameraFov);
          eng.setPortraitCameraAdapt(s.portraitCameraAdapt ?? true, s.portraitAdaptStrength ?? 1.0);
          eng.setCameraFollowActive(s.followActiveChar);
          eng.setAutoCenterMode(s.autoCenterMode);
          eng.setAutoOrbit360(s.autoOrbit360);
          eng.setCameraPresetConfigs(s.cameraPresets);
          eng.setPerformanceMode(s.perfMode);
          eng.setEyeTracking(s.eyeTracking);
          eng.setAutoBlink(s.autoBlink);
          eng.setLipSyncEnabled(s.lipSync);
          eng.setAudioOffset(s.audioOffset);
          eng.playbackSpeed = s.playbackSpeed ?? 1.0;
          eng.setLoopPlayback(s.loopPlayback ?? true);
          if (s.stageConfig) eng.setStageConfig(s.stageConfig);
          if (s.crowdConfig) eng.setCrowdConfig(s.crowdConfig);
          if (s.experimentalSettings) eng.setExperimentalSettings(s.experimentalSettings);
          if (s.resolutionPreset) eng.setResolutionPreset(s.resolutionPreset);
        }
      }

      setExportStatus(`Imported & saved settings from ${file.name}.`);
    },
    [buildCurrentFullBackup]
  );

  const handleImportVaultBackup = useCallback(
    async (file: File) => {
      const text = await file.text();
      const currentVault: UserPhysicsVault = {
        version: 1,
        updatedAt: vaultUpdatedAtRef.current,
        physicsEngineMode: physicsEngineModeRef.current,
        bulletPhysics: bulletPhysicsRef.current,
        zzzPhysics: zzzPhysicsRef.current,
        secondPhysics: secondPhysicsRef.current,
        bulletCustomPresets: bulletCustomPresetsRef.current,
        zzzCustomPresets: zzzCustomPresetsRef.current,
        secondCustomPresets: secondCustomPresetsRef.current,
      };
      const restored = parseFullVaultBackupJson(text, currentVault);
      setPhysicsEngineMode(restored.physicsEngineMode);
      setZzzPhysics(restored.zzzPhysics);
      setSecondPhysics(restored.secondPhysics);
      if (restored.bulletPhysics) setBulletPhysics(restored.bulletPhysics);
      if (restored.bulletCustomPresets) setBulletCustomPresets(restored.bulletCustomPresets);
      setZzzCustomPresets(restored.zzzCustomPresets);
      setSecondCustomPresets(restored.secondCustomPresets);
      setVaultUpdatedAt(restored.updatedAt);
      if (engineRef.current) {
        engineRef.current.zzzPhysics = restored.zzzPhysics;
        engineRef.current.secondPhysics = restored.secondPhysics;
        if (restored.bulletPhysics) engineRef.current.bulletPhysics = restored.bulletPhysics;
        engineRef.current.setPhysicsEngineMode(restored.physicsEngineMode);
      }
      persistUserVault(restored, true);
    },
    []
  );

  const handleTogglePhysicsFrozen = useCallback(() => {
    setPhysicsFrozen((prev) => {
      const next = !prev;
      engineRef.current?.setPhysicsFrozen(next);
      return next;
    });
  }, []);

  const handleSelectShader = useCallback((id: ShaderId) => {
    const nextParams = shaderSettingsRef.current[id] ?? DEFAULT_PER_SHADER_PARAMS[id];
    setShaderId(id);
    engineRef.current?.setShader(id, nextParams);
  }, []);

  const handleShaderChange = useCallback((id: ShaderId, params: ShaderParams) => {
    setShaderId(id);
    setShaderSettings((prev) => ({ ...prev, [id]: params }));
    engineRef.current?.setShader(id, params);
  }, []);

  const handleResetShader = useCallback((id: ShaderId) => {
    const resetParams = { ...DEFAULT_PER_SHADER_PARAMS[id] };
    setShaderId(id);
    setShaderSettings((prev) => ({ ...prev, [id]: resetParams }));
    engineRef.current?.setShader(id, resetParams);
  }, []);

  const handleBackdropChange = useCallback((b: StageBackdrop) => {
    setBackdrop(b);
    engineRef.current?.setBackdrop(b);
  }, []);

  const handleToggleGrid = useCallback(() => {
    setShowGrid((prev) => {
      const next = !prev;
      engineRef.current?.setShowGrid(next);
      return next;
    });
  }, []);

  const handleToggleAxes = useCallback(() => {
    setShowAxes((prev) => {
      const next = !prev;
      engineRef.current?.setShowAxes(next);
      return next;
    });
  }, []);

  const handleToggleShadows = useCallback(() => {
    setShadowsEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setShadowsEnabled(next);
      return next;
    });
  }, []);

  const handleToggleFog = useCallback(() => {
    setFogEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setFogEnabled(next);
      return next;
    });
  }, []);

  const handleBoneOffsetChange = useCallback((boneName: string, offset: BonePoseOffset) => {
    if (!boneName) return;
    setBoneOffsets((prev) => ({ ...prev, [boneName]: offset }));
    engineRef.current?.setBonePoseOffset(boneName, offset);
  }, []);

  const handleResetSingleBone = useCallback((boneName: string) => {
    if (!boneName) return;
    engineRef.current?.resetSingleBoneOffset(boneName);
    setBoneOffsets((prev) => {
      const next = { ...prev };
      delete next[boneName];
      return next;
    });
  }, []);

  const handleMirrorPose = useCallback(() => {
    const next = engineRef.current?.mirrorActivePose();
    if (next) setBoneOffsets(next);
  }, []);

  const handleCopyPose = useCallback(() => {
    const ok = engineRef.current?.copyActivePose();
    if (ok) setHasCopiedPose(true);
  }, []);

  const handlePastePose = useCallback(() => {
    const pasted = engineRef.current?.pastePoseToActive();
    if (pasted) setBoneOffsets(pasted);
  }, []);

  const handleApplyPosePreset = useCallback((preset: ExtendedPosePreset) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setVMDMotion(null);
    engine.isPlaying = false;
    setActiveVMD(null);
    setIsPlaying(false);
    engine.applyPosePreset(preset);
    setBoneOffsets({});
  }, []);

  const handleResetPose = useCallback(() => {
    engineRef.current?.clearPoseOverrides();
    setBoneOffsets({});
  }, []);

  const handleTogglePart = useCallback((partId: string, visible: boolean) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setPartVisibility(partId, visible);
    setModelParts((prev) => prev.map((p) => (p.id === partId ? { ...p, visible } : p)));
  }, []);

  const handleTogglePartKeyword = useCallback((keyword: 'skirt' | 'shirt', visible: boolean) => {
    const engine = engineRef.current;
    if (!engine) return;
    const matcher = keyword === 'skirt' ? isSkirtPartName : isShirtPartName;
    const slotParts = engine.activeCharacter?.model.parts || [];
    for (const p of slotParts) {
      if (matcher(p.rawName, p.name)) {
        engine.setPartVisibility(p.id, visible);
      }
    }
    setModelParts((prev) => prev.map((p) => (matcher(p.rawName, p.name) ? { ...p, visible } : p)));
  }, []);

  const handleRestoreAllParts = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setAllPartsVisible(true);
    setModelParts((prev) => prev.map((p) => ({ ...p, visible: true })));
  }, []);

  const handleToggleRecording = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;

    if (isRecordingRef.current) {
      stopRecordingRef.current?.();
      stopRecordingRef.current = null;
      setIsRecording(false);
      return;
    }

    const q = exportQualityRef.current;
    const qLabels: Record<VideoExportQuality, string> = {
      hd_1080p_60: '1080p 60FPS',
      hd_1080p_30: '1080p 30FPS',
      mobile_720p_60: '720p 60FPS',
      hd_720p_30: '720p 30FPS',
      native_60: 'Native 60FPS',
      native_30: 'Native 30FPS',
      lite_30: '30FPS Safe',
    };
    const qLabel = qLabels[q] || '1080p 60FPS';
    setExportStatus(`Recording ${qLabel} video + synced audio...`);
    setIsRecording(true);
    stopRecordingRef.current = engine.start60FPSRecording(
      q,
      (blob, ext) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `mmd-studio-${q}-${Date.now()}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        setExportStatus(`Saved ${qLabel} ${ext.toUpperCase()} (${(blob.size / (1024 * 1024)).toFixed(2)} MB)`);
      },
      (msg) => {
        setIsRecording(false);
        setExportStatus(msg);
      }
    );
  }, []);

  const handleCapturePNG = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const dataUrl = engine.capturePNG(transparentSnapshotRef.current);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `mmd-studio-render-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setExportStatus('Saved PNG snapshot to device.');
  }, []);

  const handleDownloadAPKBundle = useCallback(async () => {
    setExportStatus('Compiling offline FreeWebToAPK HTML5 bundle...');
    try {
      const { fileCount } = await downloadFreeWebToAPKBundle();
      setExportStatus(`FreeWebToAPK .ZIP ready (${fileCount} compiled files) — upload directly to FreeWebToAPK.`);
    } catch (err) {
      setExportStatus(err instanceof Error ? err.message : 'Failed to package FreeWebToAPK bundle.');
    }
  }, []);

  const handleDownloadSourceZip = useCallback(async () => {
    setExportStatus('Packaging WebFreeAPK-ready .zip + source/ folder...');
    try {
      const { fileCount } = await downloadFullSourceZip();
      setExportStatus(`Source .ZIP ready (${fileCount} files, compiled index.html at root + source/).`);
    } catch {
      setExportStatus('Failed to package source zip.');
    }
  }, []);

  const handleTabChange = useCallback((tab: DockTab) => {
    setActiveTab(tab);
    setDockCollapsed(false);
  }, []);

  const handleToggleCollapse = useCallback(() => setDockCollapsed((c) => !c), []);

  const handleToggleMute = useCallback(() => {
    setAudioMuted((prev) => {
      const next = !prev;
      audioSyncManager.setMuted(next);
      return next;
    });
  }, []);

  const handleVolumeChange = useCallback((v: number) => {
    setAudioVolume(v);
    audioSyncManager.setVolume(v);
  }, []);

  const handleAudioOffsetChange = useCallback((sec: number) => {
    setAudioOffset(sec);
    engineRef.current?.setAudioOffset(sec);
  }, []);

  const handleToggleLipSync = useCallback(() => {
    setLipSync((prev) => {
      const next = !prev;
      engineRef.current?.setLipSyncEnabled(next);
      return next;
    });
  }, []);

  const handleRemoveAudio = useCallback(() => {
    audioSyncManager.clearExternalTrack(true);
    setAudioTrack(null);
    setStudioBeatEnabled(false);
    setImportStatus('Audio removed.');
  }, []);

  const handleToggleStudioBeat = useCallback(() => {
    setStudioBeatEnabled((prev) => {
      const next = !prev;
      audioSyncManager.setProceduralBeatEnabled(next);
      return next;
    });
  }, []);

  const handleSelectCharacter = useCallback((id: string) => {
    engineRef.current?.selectCharacter(id);
  }, []);

  const handleCloneCharacter = useCallback((id: string) => {
    engineRef.current?.cloneCharacter(id);
  }, []);

  const handleToggleCharacterVisible = useCallback((id: string, visible: boolean) => {
    engineRef.current?.setCharacterVisibility(id, visible);
  }, []);

  const handleRemoveCharacter = useCallback((id: string) => {
    engineRef.current?.removeCharacter(id);
  }, []);

  const handleApplyFormation = useCallback((formation: CastFormation) => {
    engineRef.current?.applyCastFormation(formation);
  }, []);

  const handleStageInteractionModeChange = useCallback((mode: StageInteractionMode) => {
    setStageInteractionMode(mode);
    engineRef.current?.setStageInteractionMode(mode);
  }, []);

  const handleAddBuiltinModel = useCallback(
    async (v: 'aria_idol' | 'luna_cyber') => {
      const loaded = engineRef.current?.loadBuiltinModel(v, 'add');
      if (loaded) await tryAutoApplySavedForSlot(loaded.id);
    },
    [tryAutoApplySavedForSlot]
  );

  const handleUploadExtraModelFiles = useCallback(
    (files: FileList | File[]) => handleUploadFiles(files, 'add'),
    [handleUploadFiles]
  );

  const handleBodyProportionsChange = useCallback((p: BodyProportions) => {
    if (activeCharIdRef.current) {
      engineRef.current?.setBodyProportions(activeCharIdRef.current, p);
    }
  }, []);

  const handleCharacterTransformChange = useCallback(
    (posX: number, posZ: number, rotationY: number, posY?: number, scale?: number) => {
      if (activeCharIdRef.current) {
        engineRef.current?.setCharacterTransform(
          activeCharIdRef.current,
          posX,
          posZ,
          rotationY,
          posY,
          scale
        );
      }
    },
    []
  );

  const handleResetCharacterTransform = useCallback(() => {
    if (activeCharIdRef.current) {
      engineRef.current?.resetCharacterTransform(activeCharIdRef.current);
    }
  }, []);

  const handleSelectBuiltinModel = useCallback(
    async (v: 'aria_idol' | 'luna_cyber') => {
      const loaded = engineRef.current?.loadBuiltinModel(v, importModeRef.current);
      setActiveBuiltinModel(v);
      if (loaded) await tryAutoApplySavedForSlot(loaded.id);
    },
    [tryAutoApplySavedForSlot]
  );

  const handleSelectBuiltinVMD = useCallback(
    (preset: BuiltinMotionPreset) => {
      const vmd = createBuiltinDanceVMD(preset);
      engineRef.current?.setVMDMotion(vmd);
      if (engineRef.current) engineRef.current.isPlaying = true;
      setActiveVMD(vmd);
      syncTimelineDOM(0, vmd.duration);
      setIsPlaying(true);
    },
    [syncTimelineDOM]
  );

  const handleClearVMD = useCallback(() => {
    engineRef.current?.setVMDMotion(null);
    setActiveVMD(null);
  }, []);

  const handleUploadDefault = useCallback((files: FileList | File[]) => handleUploadFiles(files), [handleUploadFiles]);

  const handleTriggerImpulse = useCallback((target: TapJiggleZone) => {
    engineRef.current?.injectImpulseAll(target, 1.35);
  }, []);

  const handleToggleSkeleton = useCallback(() => {
    setShowSkeleton((prev) => {
      const next = !prev;
      engineRef.current?.setShowSkeleton(next);
      return next;
    });
  }, []);

  const handleToggleEyeTracking = useCallback(() => {
    setEyeTracking((prev) => {
      const next = !prev;
      engineRef.current?.setEyeTracking(next);
      return next;
    });
  }, []);

  const handleToggleAutoBlink = useCallback(() => {
    setAutoBlink((prev) => {
      const next = !prev;
      engineRef.current?.setAutoBlink(next);
      return next;
    });
  }, []);

  const handleMorphChange = useCallback((name: string, val: number) => {
    setMorphValues((prev) => ({ ...prev, [name]: val }));
    engineRef.current?.setMorphWeight(name, val);
  }, []);

  const handleApplyMorphPreset = useCallback((preset: MorphQuickPreset) => {
    const updated = engineRef.current?.applyMorphPreset(preset);
    if (updated) setMorphValues(updated);
  }, []);

  const handleToggleTransparentSnapshot = useCallback(() => setTransparentSnapshot((t) => !t), []);
  const handleToggleFreeViewHud = useCallback(() => setShowFreeViewHud((v) => !v), []);
  const handleToggleFloatingFps = useCallback(() => {
    setShowFloatingFps((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('mmd_studio_show_floating_fps_v1', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);
  const handleResetFloatingFpsPos = useCallback(() => setFpsResetTrigger((n) => n + 1), []);
  const handleResetUiSettings = useCallback(() => setUiSettings({ ...DEFAULT_UI_HUD_SETTINGS }), []);

  const handleUploadStageFiles = useCallback(async (files: FileList | File[]) => {
    const engine = engineRef.current;
    if (!engine) return;
    setImportStatus('Loading 3D stage prop...');
    try {
      const asset = await processStageImportFiles(files);
      if (!asset) {
        setImportStatus('No valid .glb/.gltf/.obj/.pmx/.pmd/.zip stage file found.');
        return;
      }
      const loadedName = await engine.loadImportedStageAsset(asset);
      setImportedStageName(loadedName);
      setImportStatus(`Loaded 3D stage prop: ${loadedName}`);
    } catch (err) {
      setImportStatus(err instanceof Error ? err.message : 'Failed to load 3D stage.');
    }
  }, []);

  const handleClearStageProp = useCallback(() => {
    engineRef.current?.clearImportedStageProp();
    setImportedStageName(null);
    setImportStatus('Cleared imported 3D stage prop.');
  }, []);

  const handleApplyEditedVMD = useCallback(
    (vmd: ParsedVMD) => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.setVMDMotion(vmd);
      engine.isPlaying = true;
      setIsPlaying(true);
      setActiveVMD(vmd);
      syncTimelineDOM(0, vmd.duration);
    },
    [syncTimelineDOM]
  );

  const activeSaveKey = activeSummary?.saveKey || '';
  const hasSavedForActive = Boolean(activeSaveKey && savedModels.some((s) => s.key === activeSaveKey));

  return (
    <div
      className="relative w-full h-[100dvh] bg-[#0b0d12] overflow-hidden"
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragActive(false);
        if (e.dataTransfer.files?.length) {
          setActiveTab('import');
          setDockCollapsed(false);
          handleUploadFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Isolated 3D WebGL Canvas Mount */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Drag & Drop Overlay */}
      {dragActive && (
        <div className="fixed inset-0 z-40 bg-zinc-950/60 border-2 border-dashed border-white/75 flex flex-col items-center justify-center pointer-events-none">
          <FolderOpen className="w-12 h-12 text-white mb-3" />
          <div className="font-display text-xl font-semibold text-white">
            Drop PMX / PMD, VMD Motion, Audio, or ZIP
          </div>
          <div className="text-sm text-zinc-300 mt-1">Instant offline loading with real-time physics</div>
        </div>
      )}

      {/* WebGL Context Lost Banner */}
      {contextLost && (
        <div className="fixed inset-0 z-50 bg-zinc-950/80 flex flex-col items-center justify-center p-6 text-center">
          <div className="font-display text-lg font-semibold text-white">WebGL Context Paused</div>
          <p className="text-sm text-zinc-300 mt-1">Restoring 3D viewport cleanly without reloading...</p>
        </div>
      )}

      {/* Free View Polygon Counter, Bones & Animated FPS Bar HUD */}
      {!zenMode && cameraMode === 'free360' && showFreeViewHud && (
        <div
          style={{ transform: `scale(${uiSettings.hudScale})` }}
          className="fixed top-12 left-2 origin-top-left z-20 pointer-events-auto max-w-[calc(100vw-16px)] md:max-w-[calc(100vw-356px)] flex items-stretch gap-1"
        >
          <button
            onClick={() => setDiagnosticsOpen(true)}
            title="Tap to open Polygon Count, Bones & Diagnostics"
            className="px-2.5 py-1.5 rounded-md ui-hud-surface border border-white/25 hover:border-white text-left flex flex-col gap-1 text-[10px] font-mono-tabular leading-tight text-zinc-200"
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-bold text-white whitespace-nowrap tracking-wide">FREE VIEW</span>
              <span
                ref={freeViewFpsTextRef}
                className="font-bold text-white whitespace-nowrap"
              >
                {Math.round(renderStats.fps)} FPS
              </span>
              <span className="font-semibold text-zinc-200 whitespace-nowrap">
                {renderStats.sceneTriangles.toLocaleString()} tris
              </span>
              <span className="text-zinc-300 whitespace-nowrap">
                {renderStats.renderedTriangles.toLocaleString()} drawn
              </span>
              <span className="text-zinc-200 whitespace-nowrap">
                {renderStats.activeBones}b ({renderStats.springBones} phys)
              </span>
              <span className="text-zinc-400 whitespace-nowrap">{renderStats.drawCalls} draws</span>
            </div>
            {/* Elegant Animated Monochrome FPS Bar */}
            <div className="w-full h-[3px] rounded-full bg-white/15 overflow-hidden">
              <div
                ref={freeViewFpsBarRef}
                style={{
                  width: `${Math.max(8, Math.min(100, Math.round((renderStats.fps / 60) * 100)))}%`,
                }}
                className="h-full rounded-full bg-white fps-bar-fill"
              />
            </div>
          </button>
          <button
            onClick={handleToggleFreeViewHud}
            title="Hide Free View polygon HUD"
            aria-label="Hide Free View polygon HUD"
            className="px-1.5 rounded-md ui-hud-surface border border-white/25 hover:border-white text-white flex items-center justify-center shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Small Moveable Floating FPS Counter */}
      {!zenMode && showFloatingFps && (
        <FloatingFpsBadge
          fpsTextRef={fpsTextRef}
          fpsBarRef={fpsBarRef}
          initialFps={renderStats.fps}
          hudScale={uiSettings.hudScale}
          resetTrigger={fpsResetTrigger}
        />
      )}

      {/* Collapsible Top-Right Studio Panel */}
      {!zenMode && (
        <StudioDock
          activeTab={activeTab}
          onTabChange={handleTabChange}
          collapsed={dockCollapsed}
          onToggleCollapse={handleToggleCollapse}
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          loopPlayback={loopPlayback}
          onToggleLoop={handleToggleLoop}
          onStepFrame={handleStepFrame}
          timeTextRef={timeTextRef}
          durationTextRef={durationTextRef}
          frameTextRef={frameTextRef}
          timeRangeRef={timeRangeRef}
          initialTime={engineRef.current?.currentTime ?? 0}
          initialDuration={activeVMD?.duration ?? 8}
          onSeek={handleSeek}
          playbackSpeed={playbackSpeed}
          onSpeedChange={handleSpeedChange}
          cameraMode={cameraMode}
          cameraFov={cameraFov}
          onCameraFovChange={handleCameraFovChange}
          followActiveChar={followActiveChar}
          onToggleFollowActiveChar={handleToggleFollowActiveChar}
          autoCenterMode={autoCenterMode}
          onCycleAutoCenterMode={handleCycleAutoCenterMode}
          cameraPresets={cameraPresets}
          onUpdateCameraPreset={handleUpdateCameraPreset}
          onCaptureCurrentAsPreset={handleCaptureCurrentAsPreset}
          onResetCameraPreset={handleResetCameraPreset}
          camCreatorEnabled={camCreatorEnabled}
          onToggleCamCreatorEnabled={handleToggleCamCreatorEnabled}
          camCreatorMode={camCreatorMode}
          onCamCreatorModeChange={setCamCreatorMode}
          camCreatorPlaying={camCreatorPlaying}
          onToggleCamCreatorPlaying={handleToggleCamCreatorPlaying}
          camKeyframes={camKeyframes}
          onApplySimpleCamRecipe={handleApplySimpleCamRecipe}
          onApplySimpleCamChain={handleApplySimpleCamChain}
          onAddCamKeyframeAtNow={handleAddCamKeyframeAtNow}
          onUpdateCamKeyframeFromNow={handleUpdateCamKeyframeFromNow}
          onUpdateCamKeyframeFields={handleUpdateCamKeyframeFields}
          onDuplicateCamKeyframe={handleDuplicateCamKeyframe}
          onDeleteCamKeyframe={handleDeleteCamKeyframe}
          onClearCamKeyframes={handleClearCamKeyframes}
          onPreviewCamKeyframe={handlePreviewCamKeyframe}
          onFocusFace={handleFocusFace}
          hasVMDCamera={Boolean(activeVMD?.hasCamera)}
          onCameraModeChange={handleCameraModeChange}
          onUploadCameraFiles={handleImportCameraMotion}
          portraitCameraAdapt={portraitCameraAdapt}
          portraitAdaptStrength={portraitAdaptStrength}
          onTogglePortraitCameraAdapt={handleTogglePortraitCameraAdapt}
          onPortraitAdaptStrengthChange={handlePortraitAdaptStrengthChange}
          autoOrbit360={autoOrbit360}
          onToggleAutoOrbit360={handleToggleAutoOrbit360}
          onSelectCameraPreset={handleSelectCameraPreset}
          onResetCamera={handleResetCamera}
          audioTrack={audioTrack}
          audioMuted={audioMuted}
          onToggleMute={handleToggleMute}
          audioVolume={audioVolume}
          onVolumeChange={handleVolumeChange}
          audioOffset={audioOffset}
          onAudioOffsetChange={handleAudioOffsetChange}
          lipSync={lipSync}
          onToggleLipSync={handleToggleLipSync}
          studioBeatEnabled={studioBeatEnabled}
          onRemoveAudio={handleRemoveAudio}
          onToggleStudioBeat={handleToggleStudioBeat}
          model={model}
          cast={cast}
          activeCharacterId={activeCharacterId}
          onSelectCharacter={handleSelectCharacter}
          onCloneCharacter={handleCloneCharacter}
          onToggleCharacterVisible={handleToggleCharacterVisible}
          onRemoveCharacter={handleRemoveCharacter}
          onApplyFormation={handleApplyFormation}
          importMode={importMode}
          onImportModeChange={setImportMode}
          onAddBuiltinModel={handleAddBuiltinModel}
          onUploadExtraModelFiles={handleUploadExtraModelFiles}
          stageInteractionMode={stageInteractionMode}
          onStageInteractionModeChange={handleStageInteractionModeChange}
          bodyProportions={activeBodyProportions}
          onBodyProportionsChange={handleBodyProportionsChange}
          characterTransform={activeCharacterTransform}
          onCharacterTransformChange={handleCharacterTransformChange}
          onResetCharacterTransform={handleResetCharacterTransform}
          parts={modelParts}
          onTogglePart={handleTogglePart}
          onTogglePartKeyword={handleTogglePartKeyword}
          onRestoreAllParts={handleRestoreAllParts}
          activeBuiltinModel={activeBuiltinModel}
          onSelectBuiltinModel={handleSelectBuiltinModel}
          activeVMD={activeVMD}
          onSelectBuiltinVMD={handleSelectBuiltinVMD}
          onClearVMD={handleClearVMD}
          onUploadFiles={handleUploadDefault}
          importStatus={importStatus}
          cachedAssets={cachedAssets}
          onLoadCachedAsset={handleLoadCachedAsset}
          onDeleteCachedAsset={handleDeleteCachedAsset}
          savedModels={savedModels}
          hasSavedForActive={hasSavedForActive}
          activeSaveKey={activeSaveKey}
          saveStatus={saveStatus}
          onSaveModelChanges={handleSaveModelChanges}
          onApplySavedChanges={handleApplySavedChanges}
          onDeleteSavedChanges={handleDeleteSavedChanges}
          onExportPMX={handleExportPMX}
          physicsEngineMode={physicsEngineMode}
          onPhysicsEngineModeChange={handlePhysicsEngineModeChange}
          bulletPhysics={bulletPhysics}
          onBulletPhysicsChange={handleBulletPhysicsChange}
          bulletTelemetry={bulletTelemetry}
          zzzPhysics={zzzPhysics}
          secondPhysics={secondPhysics}
          bulletCustomPresets={bulletCustomPresets}
          zzzCustomPresets={zzzCustomPresets}
          secondCustomPresets={secondCustomPresets}
          onBulletCustomPresetsChange={handleBulletCustomPresetsChange}
          onZzzCustomPresetsChange={handleZzzCustomPresetsChange}
          onSecondCustomPresetsChange={handleSecondCustomPresetsChange}
          physicsFrozen={physicsFrozen}
          onTogglePhysicsFrozen={handleTogglePhysicsFrozen}
          onZzzPhysicsChange={handleZzzPhysicsChange}
          onSecondPhysicsChange={handleSecondPhysicsChange}
          onTriggerImpulse={handleTriggerImpulse}
          onExportVaultBackup={handleExportVaultBackup}
          onImportVaultBackup={handleImportVaultBackup}
          vaultUpdatedAt={vaultUpdatedAt}
          onOpenDiagnostics={() => setDiagnosticsOpen(true)}
          shaderId={shaderId}
          shaderParams={shaderSettings[shaderId]}
          onSelectShader={handleSelectShader}
          onShaderChange={handleShaderChange}
          onResetShader={handleResetShader}
          backdrop={backdrop}
          onBackdropChange={handleBackdropChange}
          showGrid={showGrid}
          onToggleGrid={handleToggleGrid}
          showAxes={showAxes}
          onToggleAxes={handleToggleAxes}
          shadowsEnabled={shadowsEnabled}
          onToggleShadows={handleToggleShadows}
          fogEnabled={fogEnabled}
          onToggleFog={handleToggleFog}
          showFreeViewHud={showFreeViewHud}
          onToggleFreeViewHud={handleToggleFreeViewHud}
          showSkeleton={showSkeleton}
          onToggleSkeleton={handleToggleSkeleton}
          eyeTracking={eyeTracking}
          onToggleEyeTracking={handleToggleEyeTracking}
          autoBlink={autoBlink}
          onToggleAutoBlink={handleToggleAutoBlink}
          selectedBone={selectedBone}
          onSelectBone={setSelectedBone}
          boneOffset={boneOffsets[selectedBone] || EMPTY_BONE_OFFSET}
          onBoneOffsetChange={handleBoneOffsetChange}
          onApplyPosePreset={handleApplyPosePreset}
          onMirrorPose={handleMirrorPose}
          onCopyPose={handleCopyPose}
          onPastePose={handlePastePose}
          hasCopiedPose={hasCopiedPose}
          onResetSingleBone={handleResetSingleBone}
          onResetPose={handleResetPose}
          morphValues={morphValues}
          onMorphChange={handleMorphChange}
          onApplyMorphPreset={handleApplyMorphPreset}
          exportQuality={exportQuality}
          onExportQualityChange={setExportQuality}
          isRecording={isRecording}
          recordingSeconds={recordingSeconds}
          onToggleRecording={handleToggleRecording}
          transparentSnapshot={transparentSnapshot}
          onToggleTransparentSnapshot={handleToggleTransparentSnapshot}
          onCapturePNG={handleCapturePNG}
          onDownloadAPKBundle={handleDownloadAPKBundle}
          onDownloadSourceZip={handleDownloadSourceZip}
          onSaveAllSettingsNow={handleSaveAllSettingsNow}
          onExportSettingsBackup={handleExportSettingsBackup}
          onImportSettingsBackup={handleImportSettingsBackup}
          exportStatus={exportStatus}
          uiSettings={uiSettings}
          onUiSettingsChange={setUiSettings}
          onResetUiSettings={handleResetUiSettings}
          showFloatingFps={showFloatingFps}
          onToggleFloatingFps={handleToggleFloatingFps}
          onResetFloatingFpsPos={handleResetFloatingFpsPos}
          stageConfig={stageConfig}
          onStageConfigChange={setStageConfig}
          experimentalSettings={experimentalSettings}
          onExperimentalSettingsChange={setExperimentalSettings}
          crowdConfig={crowdConfig}
          onCrowdConfigChange={setCrowdConfig}
          resolutionPreset={resolutionPreset}
          onResolutionPresetChange={setResolutionPreset}
          renderStats={renderStats}
          importedStageName={importedStageName}
          onUploadStageFiles={handleUploadStageFiles}
          onClearStageProp={handleClearStageProp}
          onApplyEditedVMD={handleApplyEditedVMD}
        />
      )}

      {/* Minimal Top Bar: Strictly 3 Essential Buttons (Black & White ELEGANT) */}
      {!zenMode && (
        <div className="fixed top-2 left-0 right-0 z-30 flex items-center justify-between px-2.5 pointer-events-none">
          {/* Top-Left: Pause / Play */}
          <button
            onClick={handleTogglePlay}
            className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg ui-hud-surface border border-white/35 hover:border-white text-[11px] font-semibold text-white shadow-lg"
            title="Pause or Unpause motion"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          {/* Top-Center: Hide UI for Clean Screen Recording */}
          <button
            onClick={() => setZenMode(true)}
            className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg ui-hud-surface border border-white/35 hover:border-white text-[11px] font-semibold text-white shadow-lg"
            title="Hide entire UI including top buttons for screen recording"
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>Hide UI</span>
          </button>

          {/* Top-Right: Open UI Settings */}
          <button
            onClick={() => {
              if (!dockCollapsed && activeTab === 'ui') {
                setDockCollapsed(true);
              } else {
                setActiveTab('ui');
                setDockCollapsed(false);
              }
            }}
            className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg ui-hud-surface border border-white/35 hover:border-white text-[11px] font-semibold text-white shadow-lg"
            title="Open UI Settings"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>UI Settings</span>
          </button>
        </div>
      )}

      {/* Bottom-Left Quick Controls: 4-Mode Camera Bar (M | A | 360 | V) Above [   ] Fullscreen + Orientation */}
      {!zenMode && (
        <div className="fixed bottom-2 left-2 z-30 flex flex-col items-start gap-1.5 pointer-events-none">
          <input
            ref={cameraFileInputRef}
            type="file"
            multiple
            accept=".vmd,.zip"
            onChange={(e) => {
              if (e.target.files?.length) handleImportCameraMotion(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />

          {/* 4-Mode Quick Camera Bar: M (Center Model) | A (Center All) | 360 (Free 360) | V (Camera Motion) */}
          <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-lg ui-hud-surface border border-white/30 shadow-lg">
            <button
              type="button"
              onClick={() => {
                const eng = engineRef.current;
                if (!eng) return;
                eng.setCameraMode('free360');
                eng.setAutoCenterMode('active');
                setCameraMode('free360');
                setAutoCenterMode('active');
              }}
              title="M: Center Active Model"
              className={`min-w-[26px] h-6 px-1.5 rounded text-[10.5px] font-bold tracking-wide border transition-colors ${
                cameraMode === 'free360' && autoCenterMode === 'active'
                  ? 'bg-white text-zinc-950 border-white'
                  : 'bg-transparent text-zinc-200 border-white/20 hover:border-white/70'
              }`}
            >
              M
            </button>

            <button
              type="button"
              onClick={() => {
                const eng = engineRef.current;
                if (!eng) return;
                eng.setCameraMode('free360');
                eng.setAutoCenterMode('all');
                setCameraMode('free360');
                setAutoCenterMode('all');
              }}
              title="A: Center All Models"
              className={`min-w-[26px] h-6 px-1.5 rounded text-[10.5px] font-bold tracking-wide border transition-colors ${
                cameraMode === 'free360' && autoCenterMode === 'all'
                  ? 'bg-white text-zinc-950 border-white'
                  : 'bg-transparent text-zinc-200 border-white/20 hover:border-white/70'
              }`}
            >
              A
            </button>

            <button
              type="button"
              onClick={() => {
                const eng = engineRef.current;
                if (!eng) return;
                eng.setCameraMode('free360');
                eng.setAutoCenterMode('off');
                setCameraMode('free360');
                setAutoCenterMode('off');
              }}
              title="360: Free 360° Orbit"
              className={`min-w-[30px] h-6 px-1.5 rounded text-[10.5px] font-bold tracking-wide border transition-colors ${
                cameraMode === 'free360' && autoCenterMode === 'off'
                  ? 'bg-white text-zinc-950 border-white'
                  : 'bg-transparent text-zinc-200 border-white/20 hover:border-white/70'
              }`}
            >
              360
            </button>

            <button
              type="button"
              onClick={() => {
                const eng = engineRef.current;
                if (!eng) return;
                if (activeVMD?.hasCamera) {
                  eng.setCameraMode('vmd');
                  setCameraMode('vmd');
                } else {
                  cameraFileInputRef.current?.click();
                }
              }}
              title={activeVMD?.hasCamera ? 'V: Play VMD Camera Motion' : 'V: Import Camera Motion (.vmd)'}
              className={`min-w-[26px] h-6 px-1.5 rounded text-[10.5px] font-bold tracking-wide border transition-colors flex items-center justify-center gap-0.5 ${
                cameraMode === 'vmd'
                  ? 'bg-white text-zinc-950 border-white'
                  : 'bg-transparent text-zinc-200 border-white/20 hover:border-white/70'
              }`}
            >
              <span>V</span>
            </button>

            <button
              type="button"
              onClick={() => cameraFileInputRef.current?.click()}
              title="Import VMD Camera Motion (.vmd / .zip)"
              aria-label="Import VMD Camera Motion"
              className="min-w-[24px] h-6 px-1 rounded border border-white/20 hover:border-white text-zinc-200 bg-transparent flex items-center justify-center transition-colors"
            >
              <Camera className="w-3 h-3" />
              <Plus className="w-2.5 h-2.5 -ml-0.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={async () => {
                try {
                  if (!document.fullscreenElement) {
                    await document.documentElement.requestFullscreen?.();
                    setIsFullscreen(true);
                  } else {
                    await document.exitFullscreen?.();
                    setIsFullscreen(false);
                  }
                } catch {
                  // Fallback if mobile WebView or iframe blocks native fullscreen
                  setZenMode((z) => !z);
                }
              }}
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              className={`pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold shadow-lg transition-colors ${
                isFullscreen
                  ? 'bg-white text-zinc-950 border-white'
                  : 'ui-hud-surface border-white/35 hover:border-white text-white'
              }`}
            >
              {/* Simple [   ] Corner-Bracket Fullscreen SVG Icon */}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="square"
                className="w-3.5 h-3.5 shrink-0"
                aria-hidden="true"
              >
                {isFullscreen ? (
                  <>
                    <path d="M8 4v4H4" />
                    <path d="M16 4v4h4" />
                    <path d="M8 20v-4H4" />
                    <path d="M16 20v-4h4" />
                  </>
                ) : (
                  <>
                    <path d="M7 4H4v3" />
                    <path d="M17 4h3v3" />
                    <path d="M7 20H4v-3" />
                    <path d="M17 20h3v-3" />
                  </>
                )}
              </svg>
              <span>Full</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const nextLayout = uiSettings.uiLayout === 'horizontal' ? 'vertical' : 'horizontal';
                setUiSettings((prev) => ({
                  ...prev,
                  presetId: 'bw_elegant',
                  uiLayout: nextLayout,
                }));
                setDockCollapsed(false);
              }}
              title="Switch between Horizontal UI and Vertical UI"
              aria-label="Toggle Horizontal or Vertical UI"
              className={`pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold shadow-lg transition-colors ${
                uiSettings.uiLayout === 'horizontal'
                  ? 'bg-white text-zinc-950 border-white'
                  : 'ui-hud-surface border-white/35 hover:border-white text-white'
              }`}
            >
              {uiSettings.uiLayout === 'horizontal' ? (
                <Columns2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Rows2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{uiSettings.uiLayout === 'horizontal' ? 'Horizontal' : 'Vertical'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Completely Invisible Tap Zone to Restore UI from Screen Recording Hide Mode */}
      {zenMode && (
        <button
          onClick={() => setZenMode(false)}
          aria-label="Unhide UI"
          title="Tap top-center to unhide UI"
          className="fixed top-1 left-1/2 -translate-x-1/2 z-40 w-40 h-10 opacity-0 cursor-pointer"
        />
      )}

      {/* Polygon Count, Bones Breakdown & Why It Sometimes Lags Modal */}
      <BonesLagModal
        open={diagnosticsOpen}
        onClose={() => setDiagnosticsOpen(false)}
        stats={renderStats}
        onEnablePerfModeG96={() => {
          setPerfMode('helio_60fps');
          engineRef.current?.setPerformanceMode('helio_60fps');
        }}
        onToggleShadows={handleToggleShadows}
        onSwitchFastShader={handleSelectShader}
        onToggleSkeleton={handleToggleSkeleton}
        onTogglePhysicsFrozen={handleTogglePhysicsFrozen}
        showFreeViewHud={showFreeViewHud}
        onToggleFreeViewHud={handleToggleFreeViewHud}
      />
    </div>
  );
}
