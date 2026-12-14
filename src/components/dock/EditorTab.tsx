import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Clipboard,
  Copy,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  Film,
  FlipHorizontal,
  Focus,
  Lock,
  Minus,
  Pencil,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Trash2,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import {
  AutoCenterMode,
  BonePoseOffset,
  CameraCreatorMode,
  CameraKeyframeCurve,
  CameraPreset,
  CameraPresetConfig,
  CameraViewMode,
  CastFormation,
  CustomCameraKeyframe,
  ExtendedPosePreset,
  LoadedMMDModel,
  ModelPartInfo,
  MorphQuickPreset,
  SavedModelState,
  SceneCharacterSummary,
} from '../../types';
import { CAMERA_PRESET_ORDER, DEFAULT_CAMERA_PRESETS, SimpleCameraRecipe } from '../../mmd/CameraPresets';
import { isShirtPartName, isSkirtPartName, translateMMDName } from '../../mmd/AutoTranslator';
import { SliderRow } from './SliderRow';

export type EditorSection = 'parts' | 'camera' | 'pose' | 'morphs' | 'cast';
type BoneCategory = 'all' | 'body' | 'arms' | 'legs' | 'face';

export interface EditorTabProps {
  model: LoadedMMDModel | null;
  cast: SceneCharacterSummary[];
  activeCharacterId: string;
  parts: ModelPartInfo[];
  cameraMode: CameraViewMode;
  cameraFov: number;
  followActiveChar: boolean;
  autoCenterMode: AutoCenterMode;
  cameraPresets: Record<CameraPreset, CameraPresetConfig>;
  camCreatorEnabled: boolean;
  camCreatorMode: CameraCreatorMode;
  camCreatorPlaying: boolean;
  camKeyframes: CustomCameraKeyframe[];
  hasVMDCamera: boolean;
  portraitCameraAdapt: boolean;
  portraitAdaptStrength: number;
  autoOrbit360: boolean;
  showSkeleton: boolean;
  showAxes: boolean;
  eyeTracking: boolean;
  autoBlink: boolean;
  lipSync: boolean;
  selectedBone: string;
  boneOffset: BonePoseOffset;
  hasCopiedPose: boolean;
  morphValues: Record<string, number>;
  savedModels: SavedModelState[];
  hasSavedForActive: boolean;
  activeSaveKey: string;
  saveStatus: string;
  poseLocked: boolean;
  morphsLocked: boolean;
  onTogglePoseLock: () => void;
  onToggleMorphsLock: () => void;
  onSaveModelChanges: () => void;
  onExportPMX: () => void;
  onApplySavedChanges: (key: string) => void;
  onDeleteSavedChanges: (key: string) => void;
  onAddBuiltinModel: (v: 'aria_idol' | 'luna_cyber') => void;
  onUploadExtraModelFiles: (files: FileList | File[]) => void;
  onSelectCharacter: (id: string) => void;
  onCloneCharacter: (id: string) => void;
  onToggleCharacterVisible: (id: string, visible: boolean) => void;
  onRemoveCharacter: (id: string) => void;
  onApplyFormation: (formation: CastFormation) => void;
  onTogglePart: (partId: string, visible: boolean) => void;
  onTogglePartKeyword: (keyword: 'skirt' | 'shirt', visible: boolean) => void;
  onRestoreAllParts: () => void;
  onCameraModeChange: (mode: CameraViewMode) => void;
  onUploadCameraFiles: (files: FileList | File[]) => void;
  onCameraFovChange: (fov: number) => void;
  onTogglePortraitCameraAdapt: () => void;
  onPortraitAdaptStrengthChange: (v: number) => void;
  onToggleFollowActiveChar: () => void;
  onCycleAutoCenterMode: () => void;
  onUpdateCameraPreset: (id: CameraPreset, next: CameraPresetConfig) => void;
  onCaptureCurrentAsPreset: (id: CameraPreset) => void;
  onResetCameraPreset: (id: CameraPreset) => void;
  onToggleCamCreatorEnabled: () => void;
  onCamCreatorModeChange: (mode: CameraCreatorMode) => void;
  onToggleCamCreatorPlaying: () => void;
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
  onToggleAutoOrbit360: () => void;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onResetCamera: () => void;
  onApplyPosePreset: (preset: ExtendedPosePreset) => void;
  onMirrorPose: () => void;
  onCopyPose: () => void;
  onPastePose: () => void;
  onResetSingleBone: (boneName: string) => void;
  onResetPose: () => void;
  onToggleSkeleton: () => void;
  onToggleAxes: () => void;
  onToggleEyeTracking: () => void;
  onToggleAutoBlink: () => void;
  onToggleLipSync: () => void;
  onSelectBone: (boneName: string) => void;
  onBoneOffsetChange: (boneName: string, offset: BonePoseOffset) => void;
  onMorphChange: (name: string, val: number) => void;
  onApplyMorphPreset: (preset: MorphQuickPreset) => void;
  onOpenDiagnostics?: () => void;
  showFreeViewHud: boolean;
  onToggleFreeViewHud: () => void;
}

const CURVE_OPTIONS: readonly [CameraKeyframeCurve, string][] = [
  ['smooth', 'Smooth'],
  ['linear', 'Linear'],
  ['ease_in_out', 'Ease'],
  ['snap', 'Snap'],
];

const SIMPLE_RECIPES: readonly [SimpleCameraRecipe, string][] = [
  ['showcase_360', '360° Orbit'],
  ['top_to_under', 'Top→Under'],
  ['glamour_scan', 'Body Scan'],
  ['front_to_back', 'Front↔Back'],
];

const POSE_PRESETS: readonly [ExtendedPosePreset, string][] = [
  ['idle', 'Idle'],
  ['model_pose', 'Model'],
  ['hip_sway', 'Sway'],
  ['sit', 'Sit'],
  ['jump', 'Jump'],
  ['t_pose', 'T-Pose'],
];

const FORMATIONS: readonly [CastFormation, string][] = [
  ['solo', 'Solo'],
  ['duo', 'Duo'],
  ['trio_v', 'Trio V'],
  ['lineup', 'Lineup'],
  ['circle', 'Circle'],
];

const MORPH_PRESETS: readonly [MorphQuickPreset, string][] = [
  ['smile', 'Smile'],
  ['wink', 'Wink'],
  ['surprised', 'Shock'],
  ['shy', 'Shy'],
  ['neutral', 'Neutral'],
];

const BONE_CATEGORIES: readonly [BoneCategory, string][] = [
  ['all', 'All'],
  ['body', 'Body'],
  ['arms', 'Arms'],
  ['legs', 'Legs'],
  ['face', 'Face'],
];

const EDITOR_SUBTABS: readonly { id: EditorSection; label: string }[] = [
  { id: 'parts', label: 'Parts' },
  { id: 'camera', label: 'Cam' },
  { id: 'pose', label: 'Pose' },
  { id: 'morphs', label: 'Morphs' },
  { id: 'cast', label: 'Cast/Save' },
];

function classifyBoneCategory(raw: string, en: string): BoneCategory {
  const s = `${raw} ${en}`.toLowerCase();
  if (/head|neck|eye|brow|jaw|mouth|hair|face|頭|首|目|眉|口|髪/.test(s)) return 'face';
  if (/arm|elbow|wrist|hand|shoulder|finger|thumb|clavicle|腕|ひじ|手|肩|指/.test(s)) return 'arms';
  if (/leg|knee|ankle|foot|toe|thigh|calf|足|ひざ|足首|つま先|腿/.test(s)) return 'legs';
  return 'body';
}

export const EditorTab: React.FC<EditorTabProps> = React.memo((props) => {
  const {
    model,
    cast,
    activeCharacterId,
    parts,
    cameraMode,
    cameraFov,
    followActiveChar,
    autoCenterMode,
    cameraPresets,
    camCreatorEnabled,
    camCreatorMode,
    camCreatorPlaying,
    camKeyframes,
    hasVMDCamera,
    autoOrbit360,
    showSkeleton,
    showAxes,
    eyeTracking,
    autoBlink,
    lipSync,
    selectedBone,
    boneOffset,
    hasCopiedPose,
    morphValues,
    savedModels,
    hasSavedForActive,
    activeSaveKey,
    saveStatus,
    poseLocked,
    morphsLocked,
    onTogglePoseLock,
    onToggleMorphsLock,
    onSaveModelChanges,
    onExportPMX,
    onApplySavedChanges,
    onDeleteSavedChanges,
    onAddBuiltinModel,
    onUploadExtraModelFiles,
    onSelectCharacter,
    onCloneCharacter,
    onToggleCharacterVisible,
    onRemoveCharacter,
    onApplyFormation,
    onTogglePart,
    onTogglePartKeyword,
    onRestoreAllParts,
    onCameraModeChange,
    onCameraFovChange,
    onToggleFollowActiveChar,
    onCycleAutoCenterMode,
    onUpdateCameraPreset,
    onCaptureCurrentAsPreset,
    onResetCameraPreset,
    onToggleCamCreatorEnabled,
    onCamCreatorModeChange,
    onToggleCamCreatorPlaying,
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
    onToggleAutoOrbit360,
    onSelectCameraPreset,
    onResetCamera,
    onApplyPosePreset,
    onMirrorPose,
    onCopyPose,
    onPastePose,
    onResetSingleBone,
    onResetPose,
    onToggleSkeleton,
    onToggleAxes,
    onToggleEyeTracking,
    onToggleAutoBlink,
    onToggleLipSync,
    onSelectBone,
    onBoneOffsetChange,
    onMorphChange,
    onApplyMorphPreset,
    onOpenDiagnostics,
    showFreeViewHud,
    onToggleFreeViewHud,
  } = props;

  const [boneQuery, setBoneQuery] = useState('');
  const [boneCategory, setBoneCategory] = useState<BoneCategory>('all');
  const [subTab, setSubTab] = useState<EditorSection>('parts');

  // Camera Presets Editing & Simple/Advanced Camera Creator UI State
  const [selectedPresetId, setSelectedPresetId] = useState<CameraPreset>('front');
  const [editingPresetOpen, setEditingPresetOpen] = useState(false);
  const [simpleChain, setSimpleChain] = useState<CameraPreset[]>(['front', 'boob', 'ass', 'under', 'front']);
  const [simpleZoom, setSimpleZoom] = useState(1.0);
  const [simpleCycles, setSimpleCycles] = useState(1.0);
  const [simpleCurve, setSimpleCurve] = useState<CameraKeyframeCurve>('smooth');
  const [selectedKfId, setSelectedKfId] = useState<string>('');

  const boneRef = useRef({ selectedBone, boneOffset });
  boneRef.current = { selectedBone, boneOffset };

  const onBonePitch = useCallback(
    (deg: number) => {
      const { selectedBone: sb, boneOffset: bo } = boneRef.current;
      onBoneOffsetChange(sb, { ...bo, rx: (deg * Math.PI) / 180 });
    },
    [onBoneOffsetChange]
  );
  const onBoneYaw = useCallback(
    (deg: number) => {
      const { selectedBone: sb, boneOffset: bo } = boneRef.current;
      onBoneOffsetChange(sb, { ...bo, ry: (deg * Math.PI) / 180 });
    },
    [onBoneOffsetChange]
  );
  const onBoneRoll = useCallback(
    (deg: number) => {
      const { selectedBone: sb, boneOffset: bo } = boneRef.current;
      onBoneOffsetChange(sb, { ...bo, rz: (deg * Math.PI) / 180 });
    },
    [onBoneOffsetChange]
  );

  const translatedBones = useMemo(() => {
    const list = model?.boneNames || [];
    return list.map((raw, idx) => {
      const en = translateMMDName(raw, 'Bone', idx + 1);
      return {
        raw,
        en,
        cat: classifyBoneCategory(raw, en),
      };
    });
  }, [model]);

  const filteredBones = useMemo(() => {
    const q = boneQuery.trim().toLowerCase();
    return translatedBones
      .filter((b) => {
        if (boneCategory !== 'all' && b.cat !== boneCategory) return false;
        if (!q) return true;
        return b.en.toLowerCase().includes(q) || b.raw.toLowerCase().includes(q);
      })
      .slice(0, 60);
  }, [translatedBones, boneQuery, boneCategory]);

  const selectedBoneLabel = useMemo(() => {
    if (!selectedBone) return 'Select bone';
    return translateMMDName(selectedBone, 'Bone');
  }, [selectedBone]);

  const skirtParts = useMemo(
    () => parts.filter((p) => isSkirtPartName(p.rawName, p.name)),
    [parts]
  );
  const shirtParts = useMemo(
    () => parts.filter((p) => isShirtPartName(p.rawName, p.name)),
    [parts]
  );
  const hasVisibleSkirt = skirtParts.some((p) => p.visible);
  const hasVisibleShirt = shirtParts.some((p) => p.visible);

  const morphItems = useMemo(() => {
    const list = model?.morphNames.slice(0, 24) || [];
    return list.map((mn, idx) => ({
      raw: mn,
      label: translateMMDName(mn, 'Expression', idx + 1),
    }));
  }, [model]);

  return (
    <div className="space-y-2">
      {/* Sub-navigation Strip */}
      <div className="flex items-center gap-1 overflow-x-auto studio-hscroll pb-1 border-b border-white/35">
        {EDITOR_SUBTABS.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              className={`shrink-0 whitespace-nowrap min-h-[24px] px-2.5 rounded text-[10px] font-semibold border bg-transparent ${
                active ? 'border-white neon-cyan' : 'border-white/35 neon-ui hover:border-white/70'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. PARTS & OUTFIT + GAZE (Vertical List) */}
      {subTab === 'parts' && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1 bg-transparent p-1.5 rounded-lg border border-white/45 overflow-x-auto studio-hscroll">
            <button
              onClick={() => onTogglePartKeyword('skirt', !hasVisibleSkirt)}
              disabled={skirtParts.length === 0}
              className={`shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                skirtParts.length === 0
                  ? 'border-white/20 opacity-45 cursor-not-allowed neon-ui'
                  : hasVisibleSkirt
                  ? 'border-white neon-pink'
                  : 'border-white neon-cyan'
              }`}
            >
              {hasVisibleSkirt ? <Minus className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
              <span>Skirt</span>
            </button>

            <button
              onClick={() => onTogglePartKeyword('shirt', !hasVisibleShirt)}
              disabled={shirtParts.length === 0}
              className={`shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                shirtParts.length === 0
                  ? 'border-white/20 opacity-45 cursor-not-allowed neon-ui'
                  : hasVisibleShirt
                  ? 'border-white neon-pink'
                  : 'border-white neon-cyan'
              }`}
            >
              {hasVisibleShirt ? <Minus className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
              <span>Shirt</span>
            </button>

            <button
              onClick={onRestoreAllParts}
              className="shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded bg-transparent border border-white/75 text-[10px] font-semibold neon-cyan flex items-center gap-1"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Show All</span>
            </button>

            <button
              onClick={onToggleEyeTracking}
              className={`shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                eyeTracking ? 'border-white neon-cyan' : 'border-white/35 neon-ui opacity-75'
              }`}
            >
              <Eye className="w-2.5 h-2.5" />
              <span>Look {eyeTracking ? 'ON' : 'OFF'}</span>
            </button>

            <button
              onClick={onToggleAutoBlink}
              className={`shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                autoBlink ? 'border-white neon-pink' : 'border-white/35 neon-ui opacity-75'
              }`}
            >
              <Sparkles className="w-2.5 h-2.5" />
              <span>Blink {autoBlink ? 'ON' : 'OFF'}</span>
            </button>

            <button
              onClick={onToggleLipSync}
              className={`shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                lipSync ? 'border-white neon-green' : 'border-white/35 neon-ui opacity-75'
              }`}
            >
              <span>LipSync</span>
            </button>
          </div>

          <div className="flex flex-col gap-1">
            {parts.length === 0 ? (
              <div className="text-[11px] neon-ui py-1.5">No editable parts on model.</div>
            ) : (
              parts.map((part) => (
                <button
                  key={part.id}
                  onClick={() => onTogglePart(part.id, !part.visible)}
                  className={`w-full min-h-[28px] px-2.5 py-1 rounded border bg-transparent flex items-center justify-between gap-2 text-left ${
                    part.visible
                      ? 'border-white/70 neon-ui'
                      : 'border-zinc-300/45 opacity-60 line-through neon-ui'
                  }`}
                >
                  <span className="text-[10.5px] font-medium truncate min-w-0 flex-1">{part.name}</span>
                  <span className={`text-[10px] font-semibold shrink-0 ${part.visible ? 'neon-pink' : 'neon-cyan'}`}>
                    {part.visible ? 'Hide' : 'Show'}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* 3. CAMERA (Free View Editable Presets + Always Center + Simple/Advanced Camera Motion Creator) */}
      {subTab === 'camera' && (
        <div className="bg-transparent p-2 rounded-lg border border-white/45 space-y-2">
          {/* Top Mode Bar: Free 360 / VMD Cam / Always Center / Camera Motion Maker Toggle */}
          <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
            <button
              onClick={() => onCameraModeChange('free360')}
              className={`shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded text-[10px] font-semibold border bg-transparent ${
                cameraMode === 'free360'
                  ? 'border-white neon-cyan'
                  : 'border-white/35 neon-ui'
              }`}
            >
              360° Free
            </button>
            {hasVMDCamera && (
              <button
                onClick={() => onCameraModeChange('vmd')}
                className={`shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded text-[10px] font-semibold border bg-transparent ${
                  cameraMode === 'vmd'
                    ? 'border-white neon-pink'
                    : 'border-white/35 neon-ui'
                }`}
              >
                VMD Cam
              </button>
            )}
            <button
              onClick={onCycleAutoCenterMode}
              title="Keep model(s) always at screen center even without Camera Motion Maker"
              className={`shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                autoCenterMode !== 'off'
                  ? 'border-white neon-green'
                  : 'border-white/35 neon-ui opacity-70'
              }`}
            >
              <Crosshair className="w-2.5 h-2.5" />
              <span>
                {autoCenterMode === 'active'
                  ? 'Center: Model'
                  : autoCenterMode === 'all'
                  ? 'Center: Cast'
                  : 'Center: OFF'}
              </span>
            </button>
            <label className="shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded text-[10px] font-semibold border border-white/55 hover:border-white neon-cyan bg-transparent flex items-center gap-1 cursor-pointer">
              <Camera className="w-2.5 h-2.5" />
              <span>Import Cam .vmd</span>
              <input
                type="file"
                multiple
                accept=".vmd,.zip"
                onChange={(e) => {
                  if (e.target.files?.length) props.onUploadCameraFiles(e.target.files);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
            {cameraMode === 'free360' && (
              <button
                onClick={onToggleCamCreatorEnabled}
                className={`shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                  camCreatorEnabled
                    ? 'border-white neon-pink'
                    : 'border-white/35 neon-ui'
                }`}
              >
                <Film className="w-2.5 h-2.5" />
                <span>Cam Maker {camCreatorEnabled ? 'ON' : 'OFF'}</span>
              </button>
            )}
          </div>

          {/* Portrait Phone Smart Auto-Adapt (keeps VMD camera framing clean on vertical phone screens) */}
          <div className="p-2 rounded-lg border border-white/30 bg-transparent space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-semibold neon-cyan">
                Mobile Portrait Auto-Adapt
              </span>
              <button
                onClick={props.onTogglePortraitCameraAdapt}
                className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent ${
                  props.portraitCameraAdapt
                    ? 'border-white neon-cyan'
                    : 'border-white/35 neon-ui opacity-65'
                }`}
              >
                {props.portraitCameraAdapt ? 'ON' : 'OFF'}
              </button>
            </div>
            <SliderRow
              label="Portrait Framing"
              description="Widens lens & nudges framing on narrow vertical phone screens so dancing models stay inside view."
              value={props.portraitAdaptStrength}
              defaultValue={1.0}
              min={0}
              max={1.5}
              step={0.05}
              unit="x"
              onChange={props.onPortraitAdaptStrengthChange}
            />
          </div>

          {/* VMD Camera Info when not in Free View */}
          {cameraMode !== 'free360' && (
            <div className="text-[10px] neon-pink border border-zinc-300/40 rounded px-2 py-1.5 flex items-center justify-between gap-2">
              <span className="truncate">Playing PC MMD VMD Camera Track</span>
              <button
                onClick={() => onCameraModeChange('free360')}
                className="shrink-0 px-2 py-0.5 rounded border border-white neon-cyan text-[9.5px] font-semibold bg-transparent"
              >
                Switch Free View
              </button>
            </div>
          )}

          {/* FREE VIEW ONLY CONTROLS (shown strictly in Free View when Camera Motion Maker is OFF) */}
          {cameraMode === 'free360' && !camCreatorEnabled && (
            <div className="space-y-2">
              <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
                <button
                  onClick={onToggleAutoOrbit360}
                  className={`shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded text-[9.5px] font-semibold border bg-transparent ${
                    autoOrbit360 ? 'border-white neon-pink' : 'border-white/35 neon-ui'
                  }`}
                >
                  Auto 360°
                </button>
                <button
                  onClick={onToggleFollowActiveChar}
                  className={`shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded text-[9.5px] font-semibold border bg-transparent ${
                    followActiveChar ? 'border-white neon-green' : 'border-white/35 neon-ui'
                  }`}
                >
                  Follow
                </button>
                <button
                  onClick={onFocusFace}
                  className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border border-zinc-400/80 neon-amber text-[9.5px] font-semibold flex items-center gap-1"
                >
                  <Focus className="w-2.5 h-2.5" /> Face
                </button>
                <button
                  onClick={onResetCamera}
                  className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border border-white/75 neon-cyan text-[9.5px] font-semibold"
                >
                  Reset
                </button>
                <button
                  onClick={() => setEditingPresetOpen((v) => !v)}
                  className={`shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-1 ${
                    editingPresetOpen ? 'border-white/80 neon-amber' : 'border-white/45 neon-ui'
                  }`}
                >
                  <Pencil className="w-2.5 h-2.5" /> Edit Preset
                </button>
                <button
                  onClick={onToggleFreeViewHud}
                  title="Turn the bottom Free View polygon & bones HUD ON or OFF"
                  className={`shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-1 ${
                    showFreeViewHud ? 'border-white neon-cyan' : 'border-white/35 neon-ui opacity-65'
                  }`}
                >
                  {showFreeViewHud ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
                  <span>Poly HUD {showFreeViewHud ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              {/* 9 Editable Camera Angle Presets (Front, Top, Bottom, Left, Right, Ass, Boob, Under, Back) */}
              <div className="grid grid-cols-3 gap-1">
                {CAMERA_PRESET_ORDER.map((presetId) => {
                  const p = cameraPresets[presetId];
                  const isSel = selectedPresetId === presetId;
                  return (
                    <button
                      key={presetId}
                      onClick={() => {
                        setSelectedPresetId(presetId);
                        onSelectCameraPreset(presetId);
                      }}
                      className={`min-h-[26px] px-2 rounded bg-transparent border text-[10.5px] font-semibold whitespace-nowrap ${
                        isSel
                          ? 'border-white neon-cyan'
                          : 'border-white/45 hover:border-white neon-ui'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              {/* Inline Preset Editor for Selected Preset */}
              {editingPresetOpen && cameraPresets[selectedPresetId] && (
                <div className="p-2 rounded-lg border border-zinc-400/75 bg-transparent space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] font-semibold neon-amber">
                      Edit: {cameraPresets[selectedPresetId].label}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onCaptureCurrentAsPreset(selectedPresetId)}
                        className="min-h-[22px] px-2 rounded bg-transparent border border-white neon-green text-[9.5px] font-semibold flex items-center gap-1"
                        title="Save current 3D view into this preset"
                      >
                        <Camera className="w-2.5 h-2.5" /> Use Cam
                      </button>
                      <button
                        onClick={() => onResetCameraPreset(selectedPresetId)}
                        className="min-h-[22px] px-1.5 rounded bg-transparent border border-zinc-300/80 neon-pink text-[9.5px] font-semibold"
                        title="Reset this preset to default"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <SliderRow
                      label="Yaw Angle"
                      description="Spins camera left/right around the model like walking around a statue."
                      value={cameraPresets[selectedPresetId].yawDeg}
                      defaultValue={DEFAULT_CAMERA_PRESETS[selectedPresetId].yawDeg}
                      min={-180}
                      max={180}
                      step={2}
                      unit="°"
                      onChange={(v) =>
                        onUpdateCameraPreset(selectedPresetId, {
                          ...cameraPresets[selectedPresetId],
                          yawDeg: v,
                        })
                      }
                    />
                    <SliderRow
                      label="Pitch Tilt"
                      description="Tilts camera up or down like nodding a phone camera."
                      value={cameraPresets[selectedPresetId].pitchDeg}
                      defaultValue={DEFAULT_CAMERA_PRESETS[selectedPresetId].pitchDeg}
                      min={-88}
                      max={88}
                      step={2}
                      unit="°"
                      onChange={(v) =>
                        onUpdateCameraPreset(selectedPresetId, {
                          ...cameraPresets[selectedPresetId],
                          pitchDeg: v,
                        })
                      }
                    />
                    <SliderRow
                      label="Distance"
                      description="Moves camera closer or farther like stepping forward or back."
                      value={cameraPresets[selectedPresetId].distance}
                      defaultValue={DEFAULT_CAMERA_PRESETS[selectedPresetId].distance}
                      min={0.35}
                      max={6.0}
                      step={0.05}
                      unit="m"
                      onChange={(v) =>
                        onUpdateCameraPreset(selectedPresetId, {
                          ...cameraPresets[selectedPresetId],
                          distance: v,
                        })
                      }
                    />
                    <SliderRow
                      label="Height Y"
                      description="Aims camera higher or lower on the body like aiming from waist vs eyes."
                      value={cameraPresets[selectedPresetId].targetYFrac}
                      defaultValue={DEFAULT_CAMERA_PRESETS[selectedPresetId].targetYFrac}
                      min={-0.1}
                      max={1.2}
                      step={0.02}
                      onChange={(v) =>
                        onUpdateCameraPreset(selectedPresetId, {
                          ...cameraPresets[selectedPresetId],
                          targetYFrac: v,
                        })
                      }
                    />
                    <SliderRow
                      label="Side X"
                      description="Slides the aim target left or right like panning along a shelf."
                      value={cameraPresets[selectedPresetId].targetOffsetX}
                      defaultValue={DEFAULT_CAMERA_PRESETS[selectedPresetId].targetOffsetX}
                      min={-1.0}
                      max={1.0}
                      step={0.05}
                      unit="m"
                      onChange={(v) =>
                        onUpdateCameraPreset(selectedPresetId, {
                          ...cameraPresets[selectedPresetId],
                          targetOffsetX: v,
                        })
                      }
                    />
                    <SliderRow
                      label="Preset FOV"
                      description="Lens zoom angle: lower zooms in like binoculars, higher widens like a fisheye."
                      value={cameraPresets[selectedPresetId].fov}
                      defaultValue={DEFAULT_CAMERA_PRESETS[selectedPresetId].fov}
                      min={16}
                      max={85}
                      step={1}
                      unit="°"
                      onChange={(v) =>
                        onUpdateCameraPreset(selectedPresetId, {
                          ...cameraPresets[selectedPresetId],
                          fov: v,
                        })
                      }
                    />
                  </div>
                </div>
              )}

              <div className="pt-1 border-t border-white/30">
                <SliderRow
                  label="Lens FOV"
                  description="Wide vs zoomed lens, like pinching from telephoto portrait to action-cam wide."
                  value={cameraFov}
                  defaultValue={40}
                  min={16}
                  max={85}
                  step={1}
                  unit="°"
                  onChange={onCameraFovChange}
                />
              </div>
            </div>
          )}

          {/* CAMERA MOTION CREATOR (Simple + Advanced) — shown strictly in Free View when Maker is ON */}
          {cameraMode === 'free360' && camCreatorEnabled && (
            <div className="space-y-2 border-t border-zinc-300/40 pt-2">
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onCamCreatorModeChange('simple')}
                    className={`min-h-[24px] px-2.5 rounded text-[10px] font-semibold border bg-transparent ${
                      camCreatorMode === 'simple'
                        ? 'border-white neon-cyan'
                        : 'border-white/35 neon-ui'
                    }`}
                  >
                    Simple
                  </button>
                  <button
                    onClick={() => onCamCreatorModeChange('advanced')}
                    className={`min-h-[24px] px-2.5 rounded text-[10px] font-semibold border bg-transparent ${
                      camCreatorMode === 'advanced'
                        ? 'border-white neon-pink'
                        : 'border-white/35 neon-ui'
                    }`}
                  >
                    Advanced
                  </button>
                </div>

                <button
                  onClick={onToggleCamCreatorPlaying}
                  className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                    camCreatorPlaying
                      ? 'border-white neon-green'
                      : 'border-zinc-400/80 neon-amber'
                  }`}
                >
                  {camCreatorPlaying ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
                  <span>{camCreatorPlaying ? 'Playing Cam' : 'Preview'}</span>
                </button>
              </div>

              {/* SIMPLE CAMERA MOTION CREATOR */}
              {camCreatorMode === 'simple' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-1">
                    {SIMPLE_RECIPES.map(([rId, label]) => (
                      <button
                        key={rId}
                        onClick={() => onApplySimpleCamRecipe(rId, simpleZoom, simpleCycles, simpleCurve)}
                        className="min-h-[24px] px-2 rounded bg-transparent border border-white/70 hover:border-white text-[10px] font-semibold neon-cyan whitespace-nowrap"
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9.5px] neon-pink">
                      <span>Tap Presets to Build Sequence ({simpleChain.length})</span>
                      {simpleChain.length > 0 && (
                        <button
                          onClick={() => setSimpleChain([])}
                          className="underline neon-pink bg-transparent text-[9.5px]"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {CAMERA_PRESET_ORDER.map((presetId) => (
                        <button
                          key={presetId}
                          onClick={() => {
                            const nextChain = [...simpleChain, presetId];
                            setSimpleChain(nextChain);
                            onApplySimpleCamChain(nextChain, simpleZoom, simpleCycles, simpleCurve);
                          }}
                          className="min-h-[24px] px-1.5 rounded bg-transparent border border-white/40 hover:border-white text-[9.5px] font-semibold neon-ui"
                        >
                          + {cameraPresets[presetId].label}
                        </button>
                      ))}
                    </div>
                    {simpleChain.length > 0 && (
                      <div className="flex items-center gap-1 overflow-x-auto studio-hscroll pt-0.5">
                        {simpleChain.map((pid, idx) => (
                          <button
                            key={`${pid}-${idx}`}
                            onClick={() => {
                              const nextChain = simpleChain.filter((_, i) => i !== idx);
                              setSimpleChain(nextChain);
                              if (nextChain.length > 0) {
                                onApplySimpleCamChain(nextChain, simpleZoom, simpleCycles, simpleCurve);
                              } else {
                                onClearCamKeyframes();
                              }
                            }}
                            className="shrink-0 whitespace-nowrap px-1.5 py-0.5 rounded border border-zinc-300/70 neon-pink text-[9px] font-semibold flex items-center gap-0.5 bg-transparent"
                            title="Remove step"
                          >
                            <span>
                              {idx + 1}.{cameraPresets[pid].label}
                            </span>
                            <X className="w-2.5 h-2.5" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
                    <span className="text-[9.5px] neon-ui shrink-0">Curve:</span>
                    {CURVE_OPTIONS.map(([cid, label]) => (
                      <button
                        key={cid}
                        onClick={() => {
                          setSimpleCurve(cid);
                          if (simpleChain.length > 0) {
                            onApplySimpleCamChain(simpleChain, simpleZoom, simpleCycles, cid);
                          }
                        }}
                        className={`shrink-0 whitespace-nowrap min-h-[20px] px-2 rounded text-[9.5px] font-semibold border bg-transparent ${
                          simpleCurve === cid ? 'border-white/80 neon-amber' : 'border-white/30 neon-ui'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <SliderRow
                      label="Zoom Scale"
                      description="Pulls the whole camera path closer or farther, like zooming a drone shot."
                      value={simpleZoom}
                      defaultValue={1.0}
                      min={0.6}
                      max={1.8}
                      step={0.05}
                      unit="x"
                      onChange={(v) => {
                        setSimpleZoom(v);
                        if (simpleChain.length > 0) {
                          onApplySimpleCamChain(simpleChain, v, simpleCycles, simpleCurve);
                        }
                      }}
                    />
                    <SliderRow
                      label="Speed Cycles"
                      description="Repeats the camera path faster, like playing a song riff at double tempo."
                      value={simpleCycles}
                      defaultValue={1.0}
                      min={0.5}
                      max={3.0}
                      step={0.1}
                      unit="x"
                      onChange={(v) => {
                        setSimpleCycles(v);
                        if (simpleChain.length > 0) {
                          onApplySimpleCamChain(simpleChain, simpleZoom, v, simpleCurve);
                        }
                      }}
                    />
                  </div>
                </div>
              )}

              {/* ADVANCED CAMERA MOTION CREATOR (Full MMD Keyframe Timeline Editor) */}
              {camCreatorMode === 'advanced' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
                    <button
                      onClick={() => onAddCamKeyframeAtNow()}
                      className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border border-white neon-green text-[9.5px] font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-2.5 h-2.5" /> Key @ Now
                    </button>
                    {selectedKfId && (
                      <>
                        <button
                          onClick={() => onUpdateCamKeyframeFromNow(selectedKfId)}
                          className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border border-white neon-cyan text-[9.5px] font-semibold"
                        >
                          Update View
                        </button>
                        <button
                          onClick={() => onDuplicateCamKeyframe(selectedKfId)}
                          className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border border-white/80 neon-amber text-[9.5px] font-semibold"
                        >
                          Dup +1s
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => {
                        setSelectedKfId('');
                        onClearCamKeyframes();
                      }}
                      className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border border-zinc-300/80 neon-pink text-[9.5px] font-semibold"
                    >
                      Clear All
                    </button>
                  </div>

                  {/* Quick-Drop Editable Presets as Keyframes */}
                  <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
                    <span className="text-[9.5px] neon-cyan shrink-0">+Preset:</span>
                    {CAMERA_PRESET_ORDER.map((presetId) => (
                      <button
                        key={presetId}
                        onClick={() => onAddCamKeyframeAtNow(presetId)}
                        className="shrink-0 whitespace-nowrap min-h-[20px] px-1.5 rounded bg-transparent border border-white/45 hover:border-white text-[9.5px] font-semibold neon-ui"
                      >
                        {cameraPresets[presetId].label}
                      </button>
                    ))}
                  </div>

                  {/* Keyframe Timeline List */}
                  <div className="flex flex-col gap-1 max-h-28 overflow-y-auto studio-scroll">
                    {camKeyframes.length === 0 ? (
                      <div className="text-[10px] neon-ui opacity-75 py-1">
                        No keyframes yet — move camera & tap "+ Key @ Now" or a "+Preset" above.
                      </div>
                    ) : (
                      camKeyframes.map((kf) => {
                        const isSel = kf.id === selectedKfId;
                        return (
                          <div
                            key={kf.id}
                            className={`flex items-center justify-between gap-1.5 rounded border px-2 py-1 bg-transparent ${
                              isSel ? 'border-white' : 'border-white/35'
                            }`}
                          >
                            <button
                              onClick={() => {
                                setSelectedKfId(kf.id);
                                onPreviewCamKeyframe(kf);
                              }}
                              className={`text-[10px] font-mono-tabular truncate text-left flex-1 min-w-0 bg-transparent ${
                                isSel ? 'neon-pink' : 'neon-ui'
                              }`}
                            >
                              F{kf.frame} · {kf.presetTag ? cameraPresets[kf.presetTag].label : 'Custom'} ({kf.yawDeg}° / {kf.distance}m)
                            </button>
                            <button
                              onClick={() => {
                                if (selectedKfId === kf.id) setSelectedKfId('');
                                onDeleteCamKeyframe(kf.id);
                              }}
                              aria-label="Delete keyframe"
                              className="p-0.5 neon-pink shrink-0 bg-transparent"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Selected Keyframe Parameter Inspector */}
                  {(() => {
                    const selKf = camKeyframes.find((k) => k.id === selectedKfId);
                    if (!selKf) return null;
                    return (
                      <div className="p-2 rounded-lg border border-zinc-300/65 bg-transparent space-y-1.5">
                        <div className="flex items-center justify-between gap-1 overflow-x-auto studio-hscroll">
                          <span className="text-[10px] font-semibold neon-pink shrink-0">
                            F{selKf.frame} Edit
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {CURVE_OPTIONS.map(([cid, label]) => (
                              <button
                                key={cid}
                                onClick={() => onUpdateCamKeyframeFields(selKf.id, { curve: cid })}
                                className={`min-h-[20px] px-1.5 rounded text-[9px] font-semibold border bg-transparent ${
                                  selKf.curve === cid ? 'border-white/80 neon-amber' : 'border-white/30 neon-ui'
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <SliderRow
                            label="Frame"
                            description="Where this camera pose lands in the timeline (30 frames = 1 second)."
                            value={selKf.frame}
                            defaultValue={0}
                            min={0}
                            max={600}
                            step={1}
                            onChange={(v) => onUpdateCamKeyframeFields(selKf.id, { frame: Math.round(v) })}
                          />
                          <SliderRow
                            label="Yaw"
                            description="Left/right turntable orbit angle around the stage."
                            value={selKf.yawDeg}
                            defaultValue={0}
                            min={-180}
                            max={180}
                            step={2}
                            unit="°"
                            onChange={(v) => onUpdateCamKeyframeFields(selKf.id, { yawDeg: v })}
                          />
                          <SliderRow
                            label="Pitch"
                            description="Up/down camera height tilt like a crane arm."
                            value={selKf.pitchDeg}
                            defaultValue={8}
                            min={-88}
                            max={88}
                            step={2}
                            unit="°"
                            onChange={(v) => onUpdateCamKeyframeFields(selKf.id, { pitchDeg: v })}
                          />
                          <SliderRow
                            label="Roll"
                            description="Tilts the horizon sideways for dynamic action shots."
                            value={selKf.rollDeg}
                            defaultValue={0}
                            min={-45}
                            max={45}
                            step={1}
                            unit="°"
                            onChange={(v) => onUpdateCamKeyframeFields(selKf.id, { rollDeg: v })}
                          />
                          <SliderRow
                            label="Distance"
                            description="Camera distance from subject in meters."
                            value={selKf.distance}
                            defaultValue={2.6}
                            min={0.35}
                            max={6.0}
                            step={0.05}
                            unit="m"
                            onChange={(v) => onUpdateCamKeyframeFields(selKf.id, { distance: v })}
                          />
                          <SliderRow
                            label="Height Y"
                            description="Vertical aim point on the character."
                            value={selKf.targetYFrac}
                            defaultValue={0.55}
                            min={-0.1}
                            max={1.2}
                            step={0.02}
                            onChange={(v) => onUpdateCamKeyframeFields(selKf.id, { targetYFrac: v })}
                          />
                          <SliderRow
                            label="Side X"
                            description="Horizontal left/right framing shift."
                            value={selKf.targetOffsetX}
                            defaultValue={0}
                            min={-1.0}
                            max={1.0}
                            step={0.05}
                            unit="m"
                            onChange={(v) => onUpdateCamKeyframeFields(selKf.id, { targetOffsetX: v })}
                          />
                          <SliderRow
                            label="FOV"
                            description="Camera lens field of view."
                            value={selKf.fov}
                            defaultValue={40}
                            min={16}
                            max={85}
                            step={1}
                            unit="°"
                            onChange={(v) => onUpdateCamKeyframeFields(selKf.id, { fov: v })}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. POSE & BONES (Vertical List with Mirror, Copy/Paste, Category Filter) */}
      {subTab === 'pose' && (
        <div className="space-y-2">
          <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
            {POSE_PRESETS.map(([id, label]) => (
              <button
                key={id}
                onClick={() => onApplyPosePreset(id)}
                className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border border-white/45 hover:border-white text-[10px] font-semibold neon-ui"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
            <button
              onClick={onMirrorPose}
              className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border border-white/75 neon-green text-[10px] font-semibold flex items-center gap-1"
              title="Mirror left/right bone pose"
            >
              <FlipHorizontal className="w-2.5 h-2.5" /> Mirror L/R
            </button>
            <button
              onClick={onCopyPose}
              className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border border-white/75 neon-cyan text-[10px] font-semibold flex items-center gap-1"
              title="Copy active character pose"
            >
              <Copy className="w-2.5 h-2.5" /> Copy
            </button>
            <button
              onClick={onPastePose}
              disabled={!hasCopiedPose}
              className={`shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border text-[10px] font-semibold flex items-center gap-1 ${
                hasCopiedPose
                  ? 'border-white/80 neon-amber'
                  : 'border-white/25 neon-ui opacity-45 cursor-not-allowed'
              }`}
              title="Paste copied pose onto active character"
            >
              <Clipboard className="w-2.5 h-2.5" /> Paste
            </button>
            <button
              onClick={onResetPose}
              className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border border-zinc-300/80 neon-pink text-[10px] font-semibold flex items-center gap-1"
            >
              <RotateCcw className="w-2.5 h-2.5" /> Reset All
            </button>
            <button
              onClick={onToggleSkeleton}
              className={`shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                showSkeleton
                  ? 'border-white neon-cyan'
                  : 'border-white/40 neon-ui'
              }`}
            >
              <Sliders className="w-2.5 h-2.5" /> Bones
            </button>
            <button
              onClick={onToggleAxes}
              className={`shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent ${
                showAxes
                  ? 'border-white/80 neon-amber'
                  : 'border-white/40 neon-ui'
              }`}
            >
              XYZ Axis
            </button>
            {onOpenDiagnostics && (
              <button
                onClick={onOpenDiagnostics}
                className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent border-white/75 neon-green"
                title="View Polygon Count, Bones & Why It Sometimes Lags"
              >
                Bones &amp; Lag Info
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div className="bg-transparent p-2 rounded-lg border border-white/40 space-y-1.5">
              <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
                {BONE_CATEGORIES.map(([catId, label]) => (
                  <button
                    key={catId}
                    onClick={() => setBoneCategory(catId)}
                    className={`shrink-0 whitespace-nowrap min-h-[20px] px-2 rounded text-[9.5px] font-semibold border bg-transparent ${
                      boneCategory === catId
                        ? 'border-white neon-cyan'
                        : 'border-white/30 neon-ui'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={boneQuery}
                onChange={(e) => setBoneQuery(e.target.value)}
                placeholder="Search bone (Breast, Glute, Waist, Head)..."
                className="w-full px-2 py-1 rounded bg-transparent border border-white/75 text-[11px] neon-ui placeholder-cyan-200/75 focus:outline-none focus:border-white"
              />
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto studio-scroll">
                {filteredBones.map((b) => (
                  <button
                    key={b.raw}
                    onClick={() => onSelectBone(b.raw)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border bg-transparent ${
                      selectedBone === b.raw
                        ? 'border-white neon-cyan'
                        : 'border-white/35 neon-ui hover:border-white'
                    }`}
                  >
                    {b.en}
                  </button>
                ))}
              </div>
            </div>

            <div className={`bg-transparent p-2 rounded-lg border ${poseLocked ? 'border-white/45' : 'border-white/80'} space-y-1.5`}>
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="text-[11px] font-semibold neon-cyan truncate min-w-0 flex-1">{selectedBoneLabel}</span>
                <button
                  onClick={() => selectedBone && onResetSingleBone(selectedBone)}
                  className="min-h-[22px] px-1.5 rounded bg-transparent border border-zinc-300/70 text-[9.5px] font-semibold neon-pink shrink-0"
                  title="Reset selected bone only"
                >
                  Zero Bone
                </button>
                <button
                  onClick={onTogglePoseLock}
                  className={`min-h-[22px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 shrink-0 ${
                    poseLocked
                      ? 'border-white/80 neon-cyan'
                      : 'border-white/80 neon-amber'
                  }`}
                >
                  {poseLocked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                  <span>{poseLocked ? 'Locked' : 'Unlocked'}</span>
                </button>
              </div>
              <div className={`flex flex-col gap-1.5 ${poseLocked ? 'pointer-events-none opacity-75' : ''}`}>
                <SliderRow
                  label="Pitch X"
                  description="Bends the bone forward or backward like nodding your head yes."
                  value={Math.round((boneOffset.rx * 180) / Math.PI)}
                  defaultValue={0}
                  min={-120}
                  max={120}
                  step={1}
                  unit="°"
                  locked={poseLocked}
                  onChange={onBonePitch}
                />
                <SliderRow
                  label="Yaw Y"
                  description="Twists the bone left or right like shaking your head no."
                  value={Math.round((boneOffset.ry * 180) / Math.PI)}
                  defaultValue={0}
                  min={-120}
                  max={120}
                  step={1}
                  unit="°"
                  locked={poseLocked}
                  onChange={onBoneYaw}
                />
                <SliderRow
                  label="Roll Z"
                  description="Tilts the bone sideways like cocking your head to your shoulder."
                  value={Math.round((boneOffset.rz * 180) / Math.PI)}
                  defaultValue={0}
                  min={-120}
                  max={120}
                  step={1}
                  unit="°"
                  locked={poseLocked}
                  onChange={onBoneRoll}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. FACIAL MORPHS & GAZE (Vertical List) */}
      {subTab === 'morphs' && (
        <div className={`bg-transparent p-2 rounded-lg border ${morphsLocked ? 'border-white/45' : 'border-white/80'} space-y-2`}>
          <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
            {MORPH_PRESETS.map(([id, label]) => (
              <button
                key={id}
                onClick={() => onApplyMorphPreset(id)}
                className="shrink-0 whitespace-nowrap min-h-[22px] px-2 rounded bg-transparent border border-zinc-300/65 hover:border-white text-[9.5px] font-semibold neon-pink"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
              <button
                onClick={onToggleEyeTracking}
                className={`shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                  eyeTracking ? 'border-white neon-cyan' : 'border-white/35 neon-ui opacity-75'
                }`}
              >
                <Eye className="w-2.5 h-2.5" />
                <span>Look {eyeTracking ? 'ON' : 'OFF'}</span>
              </button>
              <button
                onClick={onToggleAutoBlink}
                className={`shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                  autoBlink ? 'border-white neon-pink' : 'border-white/35 neon-ui opacity-75'
                }`}
              >
                <Sparkles className="w-2.5 h-2.5" />
                <span>Blink {autoBlink ? 'ON' : 'OFF'}</span>
              </button>
              <button
                onClick={onToggleLipSync}
                className={`shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent ${
                  lipSync ? 'border-white neon-green' : 'border-white/35 neon-ui opacity-75'
                }`}
              >
                LipSync
              </button>
            </div>

            <button
              onClick={onToggleMorphsLock}
              className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 shrink-0 ${
                morphsLocked
                  ? 'border-zinc-300/80 neon-pink'
                  : 'border-white/80 neon-amber'
              }`}
            >
              {morphsLocked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
              <span>{morphsLocked ? 'Locked' : 'Unlocked'}</span>
            </button>
          </div>

          {morphItems.length === 0 ? (
            <div className="text-[11px] neon-ui py-1">No facial morphs found on active model.</div>
          ) : (
            <div className={`flex flex-col gap-1.5 ${morphsLocked ? 'pointer-events-none opacity-75' : ''}`}>
              {morphItems.map((m) => (
                <MorphSliderItem
                  key={m.raw}
                  morphName={m.raw}
                  label={m.label}
                  value={morphValues[m.raw] ?? 0}
                  locked={morphsLocked}
                  onMorphChange={onMorphChange}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. STAGE CAST, FORMATIONS & MODEL SAVE (Vertical List) */}
      {subTab === 'cast' && (
        <div className="flex flex-col gap-2">
          <div className="bg-transparent p-2 rounded-lg border border-white/55 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 text-[11px] font-semibold neon-cyan">
                <Users className="w-3 h-3" />
                <span>Cast ({cast.length})</span>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
                <button
                  onClick={() => onAddBuiltinModel('aria_idol')}
                  className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border border-white/80 neon-cyan text-[10px] font-semibold flex items-center gap-0.5"
                >
                  <Plus className="w-2.5 h-2.5" /> Aria
                </button>
                <button
                  onClick={() => onAddBuiltinModel('luna_cyber')}
                  className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border border-white/80 neon-cyan text-[10px] font-semibold flex items-center gap-0.5"
                >
                  <Plus className="w-2.5 h-2.5" /> Luna
                </button>
                <label className="shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded bg-transparent border border-zinc-300/80 neon-pink text-[10px] font-semibold flex items-center gap-0.5 cursor-pointer">
                  <Plus className="w-2.5 h-2.5" /> Add .PMX
                  <input
                    type="file"
                    multiple
                    accept=".pmx,.pmd,.zip,.png,.jpg,.jpeg,.webp,.bmp,.tga"
                    onChange={(e) => {
                      if (e.target.files?.length) onUploadExtraModelFiles(e.target.files);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {cast.length > 0 && (
              <div className="flex items-center gap-1 overflow-x-auto studio-hscroll pt-0.5">
                <span className="text-[9.5px] neon-amber shrink-0">Formation:</span>
                {FORMATIONS.map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => onApplyFormation(id)}
                    className="shrink-0 whitespace-nowrap min-h-[20px] px-2 rounded bg-transparent border border-zinc-400/60 hover:border-white/80 text-[9.5px] font-semibold neon-amber"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {cast.length > 0 && (
              <div className="flex flex-col gap-1">
                {cast.map((c, idx) => {
                  const active = c.id === activeCharacterId;
                  return (
                    <div
                      key={c.id}
                      className={`flex items-center justify-between gap-1.5 rounded border bg-transparent px-2 py-1 ${
                        active ? 'border-white' : 'border-white/35'
                      }`}
                    >
                      <button
                        onClick={() => onSelectCharacter(c.id)}
                        className={`text-[10.5px] font-medium truncate text-left flex-1 min-w-0 bg-transparent ${
                          active ? 'neon-cyan' : 'neon-ui'
                        } ${c.visible ? '' : 'opacity-50 line-through'}`}
                      >
                        #{idx + 1} {c.name}
                      </button>
                      <button
                        onClick={() => onToggleCharacterVisible(c.id, !c.visible)}
                        aria-label={c.visible ? `Hide ${c.name}` : `Show ${c.name}`}
                        title={c.visible ? 'Hide character' : 'Show character'}
                        className="p-0.5 neon-cyan shrink-0 bg-transparent"
                      >
                        {c.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 opacity-60" />}
                      </button>
                      <button
                        onClick={() => onCloneCharacter(c.id)}
                        aria-label={`Clone ${c.name}`}
                        title="Clone onto stage"
                        className="p-0.5 neon-amber shrink-0 bg-transparent"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      {cast.length > 1 && (
                        <button
                          onClick={() => onRemoveCharacter(c.id)}
                          aria-label={`Remove ${c.name}`}
                          className="p-0.5 neon-pink shrink-0 bg-transparent"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-transparent p-2 rounded-lg border border-zinc-400/60 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 text-[11px] font-semibold neon-amber">
                <Save className="w-3 h-3 shrink-0" />
                <span>Model State</span>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
                <button
                  onClick={onSaveModelChanges}
                  className="shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded bg-transparent border border-white/80 neon-amber text-[10px] font-semibold flex items-center gap-1"
                >
                  <Save className="w-2.5 h-2.5" />
                  <span>Save</span>
                </button>
                <button
                  onClick={onExportPMX}
                  className="shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded bg-transparent border border-white neon-cyan text-[10px] font-semibold flex items-center gap-1"
                  title="Export modified model as PMX / JSON package"
                >
                  <Download className="w-2.5 h-2.5" />
                  <span>Export PMX</span>
                </button>
                {hasSavedForActive && (
                  <>
                    <button
                      onClick={() => onApplySavedChanges(activeSaveKey)}
                      className="shrink-0 whitespace-nowrap min-h-[26px] px-2 rounded bg-transparent border border-white/80 neon-cyan text-[10px] font-semibold"
                    >
                      Load
                    </button>
                    <button
                      onClick={() => onDeleteSavedChanges(activeSaveKey)}
                      aria-label="Delete saved model changes"
                      className="shrink-0 min-h-[26px] px-1.5 rounded bg-transparent border border-zinc-300/80 neon-pink text-[10px]"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {saveStatus && <div className="text-[10px] neon-cyan truncate">{saveStatus}</div>}

            {savedModels.length > 0 && (
              <div className="flex flex-col gap-1">
                {savedModels.slice(0, 6).map((sv) => (
                  <div
                    key={sv.key}
                    className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-transparent border border-white/40 text-[10.5px]"
                  >
                    <button
                      onClick={() => onApplySavedChanges(sv.key)}
                      className="neon-cyan hover:underline truncate flex-1 text-left min-w-0 bg-transparent"
                      title="Apply saved preset to active model"
                    >
                      Apply: {sv.modelName}
                    </button>
                    <button
                      onClick={() => onDeleteSavedChanges(sv.key)}
                      aria-label={`Delete saved preset for ${sv.modelName}`}
                      className="neon-pink shrink-0 bg-transparent"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

const MorphSliderItem: React.FC<{
  morphName: string;
  label: string;
  value: number;
  locked: boolean;
  onMorphChange: (name: string, val: number) => void;
}> = React.memo(({ morphName, label, value, locked, onMorphChange }) => {
  const handleChange = useCallback((v: number) => onMorphChange(morphName, v), [morphName, onMorphChange]);
  return (
    <SliderRow
      label={label}
      description="Blends how strongly this facial expression shows, like turning a smile dial from 0% to 100%."
      value={value}
      defaultValue={0}
      min={0}
      max={1}
      step={0.05}
      rose
      locked={locked}
      onChange={handleChange}
    />
  );
});
