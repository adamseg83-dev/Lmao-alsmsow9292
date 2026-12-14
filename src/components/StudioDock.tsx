import React, { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Film,
  FolderOpen,
  Layers,
  Monitor,
  Palette,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Unlock,
  User,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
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
  ImportedAudioTrack,
  LoadedMMDModel,
  ModelPartInfo,
  MorphQuickPreset,
  ParsedVMD,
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
  TapJiggleZone,
  UiHudSettings,
  VideoExportQuality,
  ZZZCustomPreset,
  ZZZPhysicsConfig,
} from '../types';
import { SimpleCameraRecipe } from '../mmd/CameraPresets';
import { ImportTab } from './dock/ImportTab';
import { ModelEditorTab } from './dock/ModelEditorTab';
import { PhysicsTab } from './dock/PhysicsTab';
import { ShadersTab } from './dock/ShadersTab';
import { RenderingTab } from './dock/RenderingTab';
import { EditorTab } from './dock/EditorTab';
import { UiTab } from './dock/UiTab';
import { ExportTab } from './dock/ExportTab';
import { StagesTab } from './dock/StagesTab';
import { JiggleCreatorTab } from './dock/JiggleCreatorTab';
import { MotionEditorTab } from './dock/MotionEditorTab';
import { ExperimentalTab } from './dock/ExperimentalTab';

export interface StudioDockProps {
  activeTab: DockTab;
  onTabChange: (tab: DockTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;

  // Playback & timeline (DOM-ref driven to eliminate 60fps React re-renders)
  isPlaying: boolean;
  onTogglePlay: () => void;
  loopPlayback: boolean;
  onToggleLoop: () => void;
  onStepFrame: (deltaFrames: number) => void;
  timeTextRef: React.RefObject<HTMLSpanElement | null>;
  durationTextRef: React.RefObject<HTMLSpanElement | null>;
  frameTextRef: React.RefObject<HTMLSpanElement | null>;
  timeRangeRef: React.RefObject<HTMLInputElement | null>;
  initialTime?: number;
  initialDuration?: number;
  onSeek: (time: number) => void;
  playbackSpeed: number;
  onSpeedChange: (speed: number) => void;
  cameraMode: CameraViewMode;
  cameraFov: number;
  onCameraFovChange: (fov: number) => void;
  followActiveChar: boolean;
  onToggleFollowActiveChar: () => void;
  autoCenterMode: AutoCenterMode;
  onCycleAutoCenterMode: () => void;
  cameraPresets: Record<CameraPreset, CameraPresetConfig>;
  onUpdateCameraPreset: (id: CameraPreset, next: CameraPresetConfig) => void;
  onCaptureCurrentAsPreset: (id: CameraPreset) => void;
  onResetCameraPreset: (id: CameraPreset) => void;
  camCreatorEnabled: boolean;
  onToggleCamCreatorEnabled: () => void;
  camCreatorMode: CameraCreatorMode;
  onCamCreatorModeChange: (mode: CameraCreatorMode) => void;
  camCreatorPlaying: boolean;
  onToggleCamCreatorPlaying: () => void;
  camKeyframes: CustomCameraKeyframe[];
  onApplySimpleCamRecipe: (recipe: SimpleCameraRecipe, zoomScale: number, cycles: number, curve: CameraKeyframeCurve) => void;
  onApplySimpleCamChain: (chain: CameraPreset[], zoomScale: number, cycles: number, curve: CameraKeyframeCurve) => void;
  onAddCamKeyframeAtNow: (presetTag?: CameraPreset) => void;
  onUpdateCamKeyframeFromNow: (id: string) => void;
  onUpdateCamKeyframeFields: (id: string, patch: Partial<CustomCameraKeyframe>) => void;
  onDuplicateCamKeyframe: (id: string) => void;
  onDeleteCamKeyframe: (id: string) => void;
  onClearCamKeyframes: () => void;
  onPreviewCamKeyframe: (kf: CustomCameraKeyframe) => void;
  onFocusFace: () => void;
  hasVMDCamera: boolean;
  onCameraModeChange: (mode: CameraViewMode) => void;
  onUploadCameraFiles: (files: FileList | File[]) => void;
  portraitCameraAdapt: boolean;
  portraitAdaptStrength: number;
  onTogglePortraitCameraAdapt: () => void;
  onPortraitAdaptStrengthChange: (v: number) => void;
  autoOrbit360: boolean;
  onToggleAutoOrbit360: () => void;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onResetCamera: () => void;

  // Audio & LipSync
  audioTrack: ImportedAudioTrack | null;
  audioMuted: boolean;
  onToggleMute: () => void;
  audioVolume: number;
  onVolumeChange: (v: number) => void;
  audioOffset: number;
  onAudioOffsetChange: (sec: number) => void;
  lipSync: boolean;
  onToggleLipSync: () => void;
  studioBeatEnabled: boolean;
  onRemoveAudio: () => void;
  onToggleStudioBeat: () => void;

  // Multi-Model Scene Cast & Import
  model: LoadedMMDModel | null;
  cast: SceneCharacterSummary[];
  activeCharacterId: string;
  onSelectCharacter: (id: string) => void;
  onCloneCharacter: (id: string) => void;
  onToggleCharacterVisible: (id: string, visible: boolean) => void;
  onRemoveCharacter: (id: string) => void;
  onApplyFormation: (formation: CastFormation) => void;
  importMode: 'replace' | 'add';
  onImportModeChange: (mode: 'replace' | 'add') => void;
  onAddBuiltinModel: (v: 'aria_idol' | 'luna_cyber') => void;
  onUploadExtraModelFiles: (files: FileList | File[]) => void;

  // Stage Interaction Mode, Model Proportions, Transform & Parts
  stageInteractionMode: StageInteractionMode;
  onStageInteractionModeChange: (mode: StageInteractionMode) => void;
  bodyProportions: BodyProportions;
  onBodyProportionsChange: (p: BodyProportions) => void;
  characterTransform: {
    posX: number;
    posY: number;
    posZ: number;
    rotationY: number;
    scale: number;
    visible: boolean;
  };
  onCharacterTransformChange: (
    posX: number,
    posZ: number,
    rotationY: number,
    posY?: number,
    scale?: number
  ) => void;
  onResetCharacterTransform: () => void;
  parts: ModelPartInfo[];
  onTogglePart: (partId: string, visible: boolean) => void;
  onTogglePartKeyword: (keyword: 'skirt' | 'shirt', visible: boolean) => void;
  onRestoreAllParts: () => void;

  activeBuiltinModel: 'aria_idol' | 'luna_cyber' | 'custom';
  onSelectBuiltinModel: (v: 'aria_idol' | 'luna_cyber') => void;
  activeVMD: ParsedVMD | null;
  onSelectBuiltinVMD: (preset: BuiltinMotionPreset) => void;
  onClearVMD: () => void;
  onUploadFiles: (files: FileList | File[]) => void;
  importStatus: string;
  cachedAssets: CachedAssetEntry[];
  onLoadCachedAsset: (entry: CachedAssetEntry) => void;
  onDeleteCachedAsset: (id: string) => void;

  // Save Changes on Models
  savedModels: SavedModelState[];
  hasSavedForActive: boolean;
  activeSaveKey: string;
  saveStatus: string;
  onSaveModelChanges: () => void;
  onApplySavedChanges: (key: string) => void;
  onDeleteSavedChanges: (key: string) => void;
  onExportPMX: () => void;

  // Physics (PC MMD Bullet + ZZZ + Soft-Body 50 + Update-Safe Vault)
  physicsEngineMode: PhysicsEngineMode;
  onPhysicsEngineModeChange: (mode: PhysicsEngineMode) => void;
  bulletPhysics: BulletMMDPhysicsConfig;
  onBulletPhysicsChange: (cfg: BulletMMDPhysicsConfig) => void;
  bulletTelemetry?: BulletTelemetry | null;
  zzzPhysics: ZZZPhysicsConfig;
  secondPhysics: SecondJiggleConfig;
  bulletCustomPresets: BulletCustomPreset[];
  zzzCustomPresets: ZZZCustomPreset[];
  secondCustomPresets: SecondJiggleCustomPreset[];
  onBulletCustomPresetsChange: (list: BulletCustomPreset[]) => void;
  onZzzCustomPresetsChange: (list: ZZZCustomPreset[]) => void;
  onSecondCustomPresetsChange: (list: SecondJiggleCustomPreset[]) => void;
  physicsFrozen: boolean;
  onTogglePhysicsFrozen: () => void;
  onZzzPhysicsChange: (cfg: ZZZPhysicsConfig) => void;
  onSecondPhysicsChange: (cfg: SecondJiggleConfig) => void;
  onTriggerImpulse: (target: TapJiggleZone) => void;
  onExportVaultBackup: () => void;
  onImportVaultBackup: (file: File) => Promise<void>;
  vaultUpdatedAt: number;
  onOpenDiagnostics: () => void;

  // Shaders & Stage
  shaderId: ShaderId;
  shaderParams: ShaderParams;
  onSelectShader: (id: ShaderId) => void;
  onShaderChange: (id: ShaderId, params: ShaderParams) => void;
  onResetShader: (id: ShaderId) => void;
  backdrop: StageBackdrop;
  onBackdropChange: (b: StageBackdrop) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  showAxes: boolean;
  onToggleAxes: () => void;
  shadowsEnabled: boolean;
  onToggleShadows: () => void;
  fogEnabled: boolean;
  onToggleFog: () => void;
  showFreeViewHud: boolean;
  onToggleFreeViewHud: () => void;

  // Pose & Bone Editor
  showSkeleton: boolean;
  onToggleSkeleton: () => void;
  eyeTracking: boolean;
  onToggleEyeTracking: () => void;
  autoBlink: boolean;
  onToggleAutoBlink: () => void;
  selectedBone: string;
  onSelectBone: (boneName: string) => void;
  boneOffset: BonePoseOffset;
  onBoneOffsetChange: (boneName: string, offset: BonePoseOffset) => void;
  onApplyPosePreset: (preset: ExtendedPosePreset) => void;
  onMirrorPose: () => void;
  onCopyPose: () => void;
  onPastePose: () => void;
  hasCopiedPose: boolean;
  onResetSingleBone: (boneName: string) => void;
  onResetPose: () => void;
  morphValues: Record<string, number>;
  onMorphChange: (name: string, val: number) => void;
  onApplyMorphPreset: (preset: MorphQuickPreset) => void;

  // Export & APK
  exportQuality: VideoExportQuality;
  onExportQualityChange: (q: VideoExportQuality) => void;
  isRecording: boolean;
  recordingSeconds: number;
  onToggleRecording: () => void;
  transparentSnapshot: boolean;
  onToggleTransparentSnapshot: () => void;
  onCapturePNG: () => void;
  onDownloadAPKBundle: () => void;
  onDownloadSourceZip: () => void;
  onSaveAllSettingsNow: () => void;
  onExportSettingsBackup: () => void;
  onImportSettingsBackup: (file: File) => Promise<void>;
  exportStatus: string;

  // UI & HUD Customisation
  uiSettings: UiHudSettings;
  onUiSettingsChange: (next: UiHudSettings) => void;
  onResetUiSettings: () => void;
  showFloatingFps: boolean;
  onToggleFloatingFps: () => void;
  onResetFloatingFpsPos: () => void;

  // New Advanced Stages, Jiggle Creator, Motion Editor, Rendering & Experimental props
  stageConfig: StageAdvancedConfig;
  onStageConfigChange: (c: StageAdvancedConfig) => void;
  experimentalSettings: ExperimentalSettings;
  onExperimentalSettingsChange: (e: ExperimentalSettings) => void;
  crowdConfig: CrowdSilhouetteConfig;
  onCrowdConfigChange: (c: CrowdSilhouetteConfig) => void;
  resolutionPreset: ResolutionPreset;
  onResolutionPresetChange: (preset: ResolutionPreset) => void;
  renderStats: StageRenderStats;
  importedStageName: string | null;
  onUploadStageFiles: (files: FileList | File[]) => void;
  onClearStageProp: () => void;
  onApplyEditedVMD: (vmd: ParsedVMD) => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const TAB_ITEMS: { id: DockTab; label: string; icon: React.ReactNode }[] = [
  { id: 'import', label: 'Import', icon: <FolderOpen className="w-3.5 h-3.5" /> },
  { id: 'model_editor', label: 'Model Editor', icon: <User className="w-3.5 h-3.5" /> },
  { id: 'editor', label: 'Editor', icon: <Sliders className="w-3.5 h-3.5" /> },
  { id: 'stages', label: 'Stages', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'physics', label: 'Physics', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'jiggle', label: 'Jiggle Creator', icon: <Zap className="w-3.5 h-3.5" /> },
  { id: 'motion', label: 'Motion Editor', icon: <Film className="w-3.5 h-3.5" /> },
  { id: 'shaders', label: 'Shaders', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'rendering', label: 'Rendering', icon: <Monitor className="w-3.5 h-3.5" /> },
  { id: 'export', label: 'Export', icon: <Download className="w-3.5 h-3.5" /> },
  { id: 'experimental', label: 'Experimental', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'ui', label: 'UI', icon: <Palette className="w-3.5 h-3.5" /> },
];

const SPEED_STEPS = [0.25, 0.5, 1, 1.5, 2];

export const StudioDock: React.FC<StudioDockProps> = React.memo((props) => {
  const {
    activeTab,
    onTabChange,
    collapsed,
    onToggleCollapse,
    isPlaying,
    onTogglePlay,
    loopPlayback,
    onToggleLoop,
    onStepFrame,
    timeTextRef,
    durationTextRef,
    frameTextRef,
    timeRangeRef,
    initialTime = 0,
    initialDuration = 8,
    onSeek,
    playbackSpeed,
    onSpeedChange,
    cameraMode,
    cameraFov,
    onCameraFovChange,
    followActiveChar,
    onToggleFollowActiveChar,
    autoCenterMode,
    onCycleAutoCenterMode,
    cameraPresets,
    onUpdateCameraPreset,
    onCaptureCurrentAsPreset,
    onResetCameraPreset,
    camCreatorEnabled,
    onToggleCamCreatorEnabled,
    camCreatorMode,
    onCamCreatorModeChange,
    camCreatorPlaying,
    onToggleCamCreatorPlaying,
    camKeyframes,
    onApplySimpleCamRecipe,
    onApplySimpleCamChain,
    onAddCamKeyframeAtNow,
    onUpdateCamKeyframeFromNow,
    onUpdateCamKeyframeFields,
    onDuplicateCamKeyframe,
    onDeleteCamKeyframe,
    onClearCamKeyframes,
    onPreviewCamKeyframe,
    onFocusFace,
    hasVMDCamera,
    onCameraModeChange,
    autoOrbit360,
    onToggleAutoOrbit360,
    onSelectCameraPreset,
    onResetCamera,
    audioTrack,
    audioMuted,
    onToggleMute,
    audioVolume,
    onVolumeChange,
    audioOffset,
    onAudioOffsetChange,
    lipSync,
    onToggleLipSync,
    studioBeatEnabled,
    onRemoveAudio,
    onToggleStudioBeat,
    model,
    cast,
    activeCharacterId,
    onSelectCharacter,
    onCloneCharacter,
    onToggleCharacterVisible,
    onRemoveCharacter,
    onApplyFormation,
    importMode,
    onImportModeChange,
    onAddBuiltinModel,
    onUploadExtraModelFiles,
    stageInteractionMode,
    onStageInteractionModeChange,
    bodyProportions,
    onBodyProportionsChange,
    characterTransform,
    onCharacterTransformChange,
    onResetCharacterTransform,
    parts,
    onTogglePart,
    onTogglePartKeyword,
    onRestoreAllParts,
    activeBuiltinModel,
    onSelectBuiltinModel,
    activeVMD,
    onSelectBuiltinVMD,
    onClearVMD,
    onUploadFiles,
    importStatus,
    cachedAssets,
    onLoadCachedAsset,
    onDeleteCachedAsset,
    savedModels,
    hasSavedForActive,
    activeSaveKey,
    saveStatus,
    onSaveModelChanges,
    onApplySavedChanges,
    onDeleteSavedChanges,
    onExportPMX,
    physicsEngineMode,
    onPhysicsEngineModeChange,
    bulletPhysics,
    onBulletPhysicsChange,
    bulletTelemetry,
    zzzPhysics,
    secondPhysics,
    bulletCustomPresets,
    zzzCustomPresets,
    secondCustomPresets,
    onBulletCustomPresetsChange,
    onZzzCustomPresetsChange,
    onSecondCustomPresetsChange,
    physicsFrozen,
    onTogglePhysicsFrozen,
    onZzzPhysicsChange,
    onSecondPhysicsChange,
    onTriggerImpulse,
    onExportVaultBackup,
    onImportVaultBackup,
    vaultUpdatedAt,
    onOpenDiagnostics,
    shaderId,
    shaderParams,
    onSelectShader,
    onShaderChange,
    onResetShader,
    backdrop,
    onBackdropChange,
    showGrid,
    onToggleGrid,
    showAxes,
    onToggleAxes,
    shadowsEnabled,
    onToggleShadows,
    fogEnabled,
    onToggleFog,
    showFreeViewHud,
    onToggleFreeViewHud,
    showSkeleton,
    onToggleSkeleton,
    eyeTracking,
    onToggleEyeTracking,
    autoBlink,
    onToggleAutoBlink,
    selectedBone,
    onSelectBone,
    boneOffset,
    onBoneOffsetChange,
    onApplyPosePreset,
    onMirrorPose,
    onCopyPose,
    onPastePose,
    hasCopiedPose,
    onResetSingleBone,
    onResetPose,
    morphValues,
    onMorphChange,
    onApplyMorphPreset,
    exportQuality,
    onExportQualityChange,
    isRecording,
    recordingSeconds,
    onToggleRecording,
    transparentSnapshot,
    onToggleTransparentSnapshot,
    onCapturePNG,
    onDownloadAPKBundle,
    onDownloadSourceZip,
    onSaveAllSettingsNow,
    onExportSettingsBackup,
    onImportSettingsBackup,
    exportStatus,
    uiSettings,
    onUiSettingsChange,
  } = props;

  const uiScale = uiSettings.uiScale;
  const isHorizontal = uiSettings.uiLayout === 'horizontal';

  // Lazy-mount each tab on first visit, then keep warm in DOM via hidden CSS class for <4ms tab switching
  const [visitedTabs, setVisitedTabs] = useState<Record<DockTab, boolean>>(() => ({
    import: activeTab === 'import',
    model_editor: activeTab === 'model_editor',
    editor: activeTab === 'editor',
    stages: activeTab === 'stages',
    physics: activeTab === 'physics',
    jiggle: activeTab === 'jiggle',
    motion: activeTab === 'motion',
    shaders: activeTab === 'shaders',
    rendering: activeTab === 'rendering',
    export: activeTab === 'export',
    experimental: activeTab === 'experimental',
    ui: activeTab === 'ui',
  }));

  useEffect(() => {
    setVisitedTabs((prev) => (prev[activeTab] ? prev : { ...prev, [activeTab]: true }));
  }, [activeTab]);

  // Per-section scroll-safe precautions against accidental touch dragging while scrolling
  const [physicsLocked, setPhysicsLocked] = useState(false);
  const [shaderControlsLocked, setShaderControlsLocked] = useState(true);
  const [shapeLocked, setShapeLocked] = useState(true);
  const [poseLocked, setPoseLocked] = useState(true);
  const [morphsLocked, setMorphsLocked] = useState(true);

  const togglePhysicsLock = useCallback(() => setPhysicsLocked((l) => !l), []);
  const toggleShaderLock = useCallback(() => setShaderControlsLocked((l) => !l), []);
  const toggleShapeLock = useCallback(() => setShapeLocked((l) => !l), []);
  const togglePoseLock = useCallback(() => setPoseLocked((l) => !l), []);
  const toggleMorphsLock = useCallback(() => setMorphsLocked((l) => !l), []);

  const anySliderUnlocked =
    !physicsLocked ||
    !shaderControlsLocked ||
    !shapeLocked ||
    !poseLocked ||
    !morphsLocked;

  const toggleAllSliderLocks = useCallback(() => {
    const nextLocked = anySliderUnlocked;
    setPhysicsLocked(nextLocked);
    setShaderControlsLocked(nextLocked);
    setShapeLocked(nextLocked);
    setPoseLocked(nextLocked);
    setMorphsLocked(nextLocked);
  }, [anySliderUnlocked]);

  const adjustUiScale = useCallback(
    (delta: number) => {
      const next = Math.max(0.55, Math.min(1.1, Number((uiSettings.uiScale + delta).toFixed(2))));
      onUiSettingsChange({ ...uiSettings, uiScale: next });
    },
    [onUiSettingsChange, uiSettings]
  );

  const cycleSpeed = useCallback(() => {
    const idx = SPEED_STEPS.indexOf(playbackSpeed);
    const next = SPEED_STEPS[(idx + 1) % SPEED_STEPS.length];
    onSpeedChange(next);
  }, [playbackSpeed, onSpeedChange]);

  return (
    <div
      className={
        isHorizontal
          ? 'fixed bottom-12 lg:bottom-2 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none neon-ui'
          : 'fixed top-12 right-1.5 z-20 flex flex-col items-end pointer-events-none neon-ui'
      }
    >
      {/* Black & White ELEGANT Studio Dock (Vertical OR Horizontal Orientation) */}
      <div
        style={{
          transform: `scale(${uiScale})`,
          transformOrigin: isHorizontal ? 'bottom center' : 'top right',
        }}
        className={`${
          isHorizontal ? 'w-[min(760px,calc(100vw-12px))] lg:w-[min(760px,calc(100vw-240px))]' : 'w-[min(328px,calc(100vw-12px))]'
        } ui-panel-surface border overflow-hidden flex flex-col ${
          collapsed ? 'hidden' : 'pointer-events-auto'
        }`}
      >
        <div className="h-[1px] w-full bg-white/25 shrink-0" />

        {/* Compact Panel Controls Strip inside Dock */}
        <div className="flex items-center justify-between gap-1 px-2 py-1 border-b border-white/15 bg-transparent shrink-0">
          <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-white truncate">
            Studio Controls
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <div className="flex items-center rounded bg-transparent border border-white/25 min-h-[20px]">
              <button
                onClick={() => adjustUiScale(-0.05)}
                aria-label="Decrease UI size"
                className="px-1.5 text-[10px] font-bold text-white hover:opacity-80"
              >
                -
              </button>
              <span className="px-1 text-[9px] font-mono-tabular text-zinc-200">
                {Math.round(uiScale * 100)}%
              </span>
              <button
                onClick={() => adjustUiScale(0.05)}
                aria-label="Increase UI size"
                className="px-1.5 text-[10px] font-bold text-white hover:opacity-80"
              >
                +
              </button>
            </div>
            <button
              onClick={onToggleCollapse}
              className="flex items-center gap-0.5 px-1.5 rounded bg-transparent border border-white/30 text-[9.5px] font-semibold text-white min-h-[20px] hover:border-white"
            >
              <ChevronUp className="w-3 h-3 text-white" />
              <span>Hide</span>
            </button>
          </div>
        </div>

        {/* Horizontal Sector Navigation Strip */}
        <div className="flex items-center gap-1 px-1.5 py-1.5 border-b border-white/15 bg-transparent overflow-x-auto studio-hscroll shrink-0">
          {TAB_ITEMS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`shrink-0 whitespace-nowrap min-h-[26px] px-2.5 rounded-md flex items-center gap-1 text-[10.5px] font-semibold border transition-colors ${
                  active
                    ? 'bg-white text-zinc-950 border-white'
                    : 'bg-transparent text-zinc-200 border-white/20 hover:border-white/55'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Non-Overlapping Playback & Quick MMD Frame Strip */}
        <div className="px-2 py-1.5 border-b border-white/15 space-y-1.5 bg-transparent shrink-0">
          <div className="flex items-center gap-1 min-w-0">
            <button
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-6 h-6 rounded bg-white text-zinc-950 border border-white flex items-center justify-center shrink-0"
            >
              {isPlaying ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current ml-0.5" />}
            </button>

            <span ref={timeTextRef} className="font-mono-tabular text-[10px] text-white neon-live shrink-0">
              {formatTime(initialTime)}
            </span>

            <input
              ref={timeRangeRef}
              type="range"
              min={0}
              max={Math.max(0.1, initialDuration)}
              step={0.01}
              defaultValue={Math.min(initialTime, initialDuration)}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="studio-slider flex-1 min-w-0"
            />

            <span ref={durationTextRef} className="font-mono-tabular text-[10px] text-zinc-300 neon-live shrink-0">
              {formatTime(initialDuration)}
            </span>

            <span
              ref={frameTextRef}
              className="font-mono-tabular text-[9.5px] text-zinc-200 neon-live shrink-0 pl-0.5"
              title="MMD 30FPS Frame Counter"
            >
              F{Math.round(initialTime * 30)}
            </span>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
            <button
              onClick={() => onSeek(0)}
              title="Jump to frame 0"
              className="shrink-0 min-h-[24px] px-1.5 rounded bg-transparent border border-white/25 text-[9.5px] font-mono-tabular text-white hover:border-white"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>

            <button
              onClick={() => onStepFrame(-1)}
              title="Step -1 frame (30fps)"
              className="shrink-0 min-h-[24px] px-1.5 rounded bg-transparent border border-white/25 text-[9.5px] font-mono-tabular text-white hover:border-white flex items-center"
            >
              <ChevronLeft className="w-2.5 h-2.5" />1f
            </button>

            <button
              onClick={() => onStepFrame(1)}
              title="Step +1 frame (30fps)"
              className="shrink-0 min-h-[24px] px-1.5 rounded bg-transparent border border-white/25 text-[9.5px] font-mono-tabular text-white hover:border-white flex items-center"
            >
              1f<ChevronRight className="w-2.5 h-2.5" />
            </button>

            <button
              onClick={onToggleLoop}
              title="Loop playback"
              className={`shrink-0 min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold flex items-center gap-0.5 border ${
                loopPlayback ? 'bg-white text-zinc-950 border-white' : 'bg-transparent border-white/25 text-zinc-300 opacity-70'
              }`}
            >
              <Repeat className="w-2.5 h-2.5" />
            </button>

            <button
              onClick={cycleSpeed}
              className="shrink-0 whitespace-nowrap min-h-[24px] px-1.5 rounded bg-transparent border border-white/25 text-[9.5px] font-mono-tabular text-white hover:border-white"
              title="Cycle playback speed"
            >
              {playbackSpeed}x
            </button>

            <button
              onClick={() => {
                if (cameraMode === 'vmd') onCameraModeChange('free360');
                else if (hasVMDCamera) onCameraModeChange('vmd');
                else onResetCamera();
              }}
              className={`shrink-0 whitespace-nowrap min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold flex items-center gap-1 border ${
                cameraMode === 'vmd'
                  ? 'bg-white text-zinc-950 border-white'
                  : 'bg-transparent text-white border-white/35'
              }`}
              title={hasVMDCamera ? 'Switch 360° Free View or VMD Camera' : 'Reset 360° Camera'}
            >
              <Camera className="w-2.5 h-2.5" />
              <span>{cameraMode === 'vmd' ? 'VMD' : '360°'}</span>
            </button>

            <button
              onClick={onToggleMute}
              aria-label={audioMuted ? 'Unmute audio' : 'Mute audio'}
              className={`shrink-0 min-w-[24px] min-h-[24px] rounded border flex items-center justify-center ${
                audioMuted ? 'bg-transparent border-white/25 text-zinc-400' : 'bg-transparent border-white/40 text-white'
              }`}
            >
              {audioMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
            </button>

            <button
              onClick={toggleAllSliderLocks}
              title={anySliderUnlocked ? 'Lock all settings sliders' : 'Unlock all settings sliders'}
              className={`shrink-0 whitespace-nowrap min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border flex items-center gap-0.5 ${
                anySliderUnlocked
                  ? 'bg-white text-zinc-950 border-white'
                  : 'bg-transparent border-white/35 text-zinc-200'
              }`}
            >
              {anySliderUnlocked ? <Unlock className="w-2.5 h-2.5" /> : <Shield className="w-2.5 h-2.5" />}
              <span>{anySliderUnlocked ? 'Lock' : 'Safe'}</span>
            </button>

            <button
              onClick={() => onTriggerImpulse('all')}
              className="shrink-0 whitespace-nowrap min-h-[24px] px-1.5 rounded bg-transparent border border-white/45 text-white text-[9.5px] font-semibold active:scale-95 hover:border-white"
            >
              Bounce
            </button>
          </div>
        </div>

        {/* Scrollable Tab Body (Adapts cleanly between Vertical & Horizontal UI) */}
        <div
          style={{
            maxHeight: isHorizontal
              ? `calc(min(38dvh, 260px) / ${uiScale})`
              : `calc(min(82dvh, 100dvh - 104px) / ${uiScale} - 108px)`,
          }}
          className="p-2.5 overflow-y-auto overflow-x-hidden studio-scroll bg-transparent"
        >
          {visitedTabs.import && (
            <div className={activeTab === 'import' ? 'block dock-tab-panel' : 'hidden'}>
              <ImportTab
                cast={cast}
                activeCharacterId={activeCharacterId}
                importMode={importMode}
                activeBuiltinModel={activeBuiltinModel}
                activeVMD={activeVMD}
                audioTrack={audioTrack}
                audioVolume={audioVolume}
                audioOffset={audioOffset}
                lipSync={lipSync}
                importStatus={importStatus}
                cachedAssets={cachedAssets}
                importedStageName={props.importedStageName}
                onImportModeChange={onImportModeChange}
                onUploadFiles={onUploadFiles}
                onUploadCameraFiles={props.onUploadCameraFiles}
                onUploadStageFiles={props.onUploadStageFiles}
                onClearStageProp={props.onClearStageProp}
                onSelectBuiltinModel={onSelectBuiltinModel}
                onAddBuiltinModel={onAddBuiltinModel}
                onSelectBuiltinVMD={onSelectBuiltinVMD}
                onClearVMD={onClearVMD}
                onSelectCharacter={onSelectCharacter}
                onCloneCharacter={onCloneCharacter}
                onToggleCharacterVisible={onToggleCharacterVisible}
                onRemoveCharacter={onRemoveCharacter}
                onVolumeChange={onVolumeChange}
                onAudioOffsetChange={onAudioOffsetChange}
                onToggleLipSync={onToggleLipSync}
                studioBeatEnabled={studioBeatEnabled}
                onRemoveAudio={onRemoveAudio}
                onToggleStudioBeat={onToggleStudioBeat}
                onLoadCachedAsset={onLoadCachedAsset}
                onDeleteCachedAsset={onDeleteCachedAsset}
              />
            </div>
          )}

          {visitedTabs.model_editor && (
            <div className={activeTab === 'model_editor' ? 'block dock-tab-panel' : 'hidden'}>
              <ModelEditorTab
                cast={cast}
                activeCharacterId={activeCharacterId}
                bodyProportions={bodyProportions}
                characterTransform={characterTransform}
                stageInteractionMode={stageInteractionMode}
                locked={shapeLocked}
                onToggleLock={toggleShapeLock}
                onSelectCharacter={onSelectCharacter}
                onToggleCharacterVisible={onToggleCharacterVisible}
                onStageInteractionModeChange={onStageInteractionModeChange}
                onBodyProportionsChange={onBodyProportionsChange}
                onCharacterTransformChange={onCharacterTransformChange}
                onResetCharacterTransform={onResetCharacterTransform}
                savedModels={savedModels}
                hasSavedForActive={hasSavedForActive}
                activeSaveKey={activeSaveKey}
                saveStatus={saveStatus}
                onSaveModelChanges={onSaveModelChanges}
                onApplySavedChanges={onApplySavedChanges}
                onDeleteSavedChanges={onDeleteSavedChanges}
                onExportPMX={onExportPMX}
              />
            </div>
          )}

          {visitedTabs.physics && (
            <div className={activeTab === 'physics' ? 'block dock-tab-panel' : 'hidden'}>
              <PhysicsTab
                physicsEngineMode={physicsEngineMode}
                onPhysicsEngineModeChange={onPhysicsEngineModeChange}
                bulletPhysics={bulletPhysics}
                onBulletPhysicsChange={onBulletPhysicsChange}
                bulletTelemetry={bulletTelemetry}
                zzzPhysics={zzzPhysics}
                secondPhysics={secondPhysics}
                bulletCustomPresets={bulletCustomPresets}
                zzzCustomPresets={zzzCustomPresets}
                secondCustomPresets={secondCustomPresets}
                onBulletCustomPresetsChange={onBulletCustomPresetsChange}
                onZzzCustomPresetsChange={onZzzCustomPresetsChange}
                onSecondCustomPresetsChange={onSecondCustomPresetsChange}
                physicsFrozen={physicsFrozen}
                onTogglePhysicsFrozen={onTogglePhysicsFrozen}
                locked={physicsLocked}
                onToggleLock={togglePhysicsLock}
                onPhysicsChange={onZzzPhysicsChange}
                onSecondPhysicsChange={onSecondPhysicsChange}
                onTriggerImpulse={onTriggerImpulse}
                onExportVaultBackup={onExportVaultBackup}
                onImportVaultBackup={onImportVaultBackup}
                vaultUpdatedAt={vaultUpdatedAt}
              />
            </div>
          )}

          {visitedTabs.shaders && (
            <div className={activeTab === 'shaders' ? 'block dock-tab-panel' : 'hidden'}>
              <ShadersTab
                shaderId={shaderId}
                shaderParams={shaderParams}
                backdrop={backdrop}
                showGrid={showGrid}
                showAxes={showAxes}
                shadowsEnabled={shadowsEnabled}
                fogEnabled={fogEnabled}
                locked={shaderControlsLocked}
                onToggleLock={toggleShaderLock}
                onSelectShader={onSelectShader}
                onShaderChange={onShaderChange}
                onResetShader={onResetShader}
                onBackdropChange={onBackdropChange}
                onToggleGrid={onToggleGrid}
                onToggleAxes={onToggleAxes}
                onToggleShadows={onToggleShadows}
                onToggleFog={onToggleFog}
              />
            </div>
          )}

          {visitedTabs.rendering && (
            <div className={activeTab === 'rendering' ? 'block dock-tab-panel' : 'hidden'}>
              <RenderingTab
                resolutionPreset={props.resolutionPreset}
                onResolutionPresetChange={props.onResolutionPresetChange}
                stats={props.renderStats}
                autoOptimizeHighPoly={props.experimentalSettings.autoOptimizeHighPoly}
                onToggleAutoOptimize={() =>
                  props.onExperimentalSettingsChange({
                    ...props.experimentalSettings,
                    autoOptimizeHighPoly: !props.experimentalSettings.autoOptimizeHighPoly,
                  })
                }
                shadowsEnabled={shadowsEnabled}
                onToggleShadows={onToggleShadows}
                onOpenExportTab={() => onTabChange('export')}
              />
            </div>
          )}

          {visitedTabs.editor && (
            <div className={activeTab === 'editor' ? 'block dock-tab-panel' : 'hidden'}>
              <EditorTab
                model={model}
                cast={cast}
                activeCharacterId={activeCharacterId}
                parts={parts}
                cameraMode={cameraMode}
                cameraFov={cameraFov}
                followActiveChar={followActiveChar}
                autoCenterMode={autoCenterMode}
                cameraPresets={cameraPresets}
                camCreatorEnabled={camCreatorEnabled}
                camCreatorMode={camCreatorMode}
                camCreatorPlaying={camCreatorPlaying}
                camKeyframes={camKeyframes}
                hasVMDCamera={hasVMDCamera}
                portraitCameraAdapt={props.portraitCameraAdapt}
                portraitAdaptStrength={props.portraitAdaptStrength}
                autoOrbit360={autoOrbit360}
                showSkeleton={showSkeleton}
                showAxes={showAxes}
                eyeTracking={eyeTracking}
                autoBlink={autoBlink}
                lipSync={lipSync}
                selectedBone={selectedBone}
                boneOffset={boneOffset}
                hasCopiedPose={hasCopiedPose}
                morphValues={morphValues}
                savedModels={savedModels}
                hasSavedForActive={hasSavedForActive}
                activeSaveKey={activeSaveKey}
                saveStatus={saveStatus}
                poseLocked={poseLocked}
                morphsLocked={morphsLocked}
                onTogglePoseLock={togglePoseLock}
                onToggleMorphsLock={toggleMorphsLock}
                onSaveModelChanges={onSaveModelChanges}
                onExportPMX={onExportPMX}
                onApplySavedChanges={onApplySavedChanges}
                onDeleteSavedChanges={onDeleteSavedChanges}
                onAddBuiltinModel={onAddBuiltinModel}
                onUploadExtraModelFiles={onUploadExtraModelFiles}
                onSelectCharacter={onSelectCharacter}
                onCloneCharacter={onCloneCharacter}
                onToggleCharacterVisible={onToggleCharacterVisible}
                onRemoveCharacter={onRemoveCharacter}
                onApplyFormation={onApplyFormation}
                onTogglePart={onTogglePart}
                onTogglePartKeyword={onTogglePartKeyword}
                onRestoreAllParts={onRestoreAllParts}
                onCameraModeChange={onCameraModeChange}
                onUploadCameraFiles={props.onUploadCameraFiles}
                onCameraFovChange={onCameraFovChange}
                onTogglePortraitCameraAdapt={props.onTogglePortraitCameraAdapt}
                onPortraitAdaptStrengthChange={props.onPortraitAdaptStrengthChange}
                onToggleFollowActiveChar={onToggleFollowActiveChar}
                onCycleAutoCenterMode={onCycleAutoCenterMode}
                onUpdateCameraPreset={onUpdateCameraPreset}
                onCaptureCurrentAsPreset={onCaptureCurrentAsPreset}
                onResetCameraPreset={onResetCameraPreset}
                onToggleCamCreatorEnabled={onToggleCamCreatorEnabled}
                onCamCreatorModeChange={onCamCreatorModeChange}
                onToggleCamCreatorPlaying={onToggleCamCreatorPlaying}
                onApplySimpleCamRecipe={onApplySimpleCamRecipe}
                onApplySimpleCamChain={onApplySimpleCamChain}
                onAddCamKeyframeAtNow={onAddCamKeyframeAtNow}
                onUpdateCamKeyframeFromNow={onUpdateCamKeyframeFromNow}
                onUpdateCamKeyframeFields={onUpdateCamKeyframeFields}
                onDuplicateCamKeyframe={onDuplicateCamKeyframe}
                onDeleteCamKeyframe={onDeleteCamKeyframe}
                onClearCamKeyframes={onClearCamKeyframes}
                onPreviewCamKeyframe={onPreviewCamKeyframe}
                onFocusFace={onFocusFace}
                onToggleAutoOrbit360={onToggleAutoOrbit360}
                onSelectCameraPreset={onSelectCameraPreset}
                onResetCamera={onResetCamera}
                onApplyPosePreset={onApplyPosePreset}
                onMirrorPose={onMirrorPose}
                onCopyPose={onCopyPose}
                onPastePose={onPastePose}
                onResetSingleBone={onResetSingleBone}
                onResetPose={onResetPose}
                onToggleSkeleton={onToggleSkeleton}
                onToggleAxes={onToggleAxes}
                onToggleEyeTracking={onToggleEyeTracking}
                onToggleAutoBlink={onToggleAutoBlink}
                onToggleLipSync={onToggleLipSync}
                onSelectBone={onSelectBone}
                onBoneOffsetChange={onBoneOffsetChange}
                onMorphChange={onMorphChange}
                onApplyMorphPreset={onApplyMorphPreset}
                onOpenDiagnostics={onOpenDiagnostics}
                showFreeViewHud={showFreeViewHud}
                onToggleFreeViewHud={onToggleFreeViewHud}
              />
            </div>
          )}

          {visitedTabs.stages && (
            <div className={activeTab === 'stages' ? 'block dock-tab-panel' : 'hidden'}>
              <StagesTab
                stageConfig={props.stageConfig}
                onStageConfigChange={props.onStageConfigChange}
                locked={shapeLocked}
                onToggleLock={toggleShapeLock}
                importedStageName={props.importedStageName}
                onImportStageFiles={props.onUploadStageFiles}
                onClearImportedStage={props.onClearStageProp}
                stageShaderApplier={props.experimentalSettings.stageShaderApplier}
                onToggleStageShaderApplier={() =>
                  props.onExperimentalSettingsChange({
                    ...props.experimentalSettings,
                    stageShaderApplier: !props.experimentalSettings.stageShaderApplier,
                  })
                }
              />
            </div>
          )}

          {visitedTabs.jiggle && (
            <div className={activeTab === 'jiggle' ? 'block dock-tab-panel' : 'hidden'}>
              <JiggleCreatorTab
                physicsEngineMode={physicsEngineMode}
                onPhysicsEngineModeChange={onPhysicsEngineModeChange}
                bulletPhysics={bulletPhysics}
                onBulletPhysicsChange={onBulletPhysicsChange}
                bulletCustomPresets={bulletCustomPresets}
                onBulletCustomPresetsChange={onBulletCustomPresetsChange}
                zzzConfig={zzzPhysics}
                onZzzChange={onZzzPhysicsChange}
                zzzCustomPresets={zzzCustomPresets}
                onZzzCustomPresetsChange={onZzzCustomPresetsChange}
                locked={physicsLocked}
                onToggleLock={togglePhysicsLock}
                onTriggerImpulse={onTriggerImpulse}
                onOpenPhysicsTab={() => onTabChange('physics')}
              />
            </div>
          )}

          {visitedTabs.motion && (
            <div className={activeTab === 'motion' ? 'block dock-tab-panel' : 'hidden'}>
              <MotionEditorTab
                activeVMD={activeVMD}
                onApplyEditedVMD={props.onApplyEditedVMD}
                onClearVMD={onClearVMD}
              />
            </div>
          )}

          {visitedTabs.experimental && (
            <div className={activeTab === 'experimental' ? 'block dock-tab-panel' : 'hidden'}>
              <ExperimentalTab
                experimental={props.experimentalSettings}
                onExperimentalChange={props.onExperimentalSettingsChange}
                crowd={props.crowdConfig}
                onCrowdChange={props.onCrowdConfigChange}
                locked={physicsLocked}
                onToggleLock={togglePhysicsLock}
              />
            </div>
          )}

          {visitedTabs.ui && (
            <div className={activeTab === 'ui' ? 'block dock-tab-panel' : 'hidden'}>
              <UiTab
                uiSettings={uiSettings}
                onUiSettingsChange={onUiSettingsChange}
              />
            </div>
          )}

          {visitedTabs.export && (
            <div className={activeTab === 'export' ? 'block dock-tab-panel' : 'hidden'}>
              <ExportTab
                exportQuality={exportQuality}
                isRecording={isRecording}
                recordingSeconds={recordingSeconds}
                transparentSnapshot={transparentSnapshot}
                exportStatus={exportStatus}
                onExportQualityChange={onExportQualityChange}
                onToggleRecording={onToggleRecording}
                onToggleTransparentSnapshot={onToggleTransparentSnapshot}
                onCapturePNG={onCapturePNG}
                onDownloadAPKBundle={onDownloadAPKBundle}
                onDownloadSourceZip={onDownloadSourceZip}
                onSaveAllSettingsNow={onSaveAllSettingsNow}
                onExportSettingsBackup={onExportSettingsBackup}
                onImportSettingsBackup={onImportSettingsBackup}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
