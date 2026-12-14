import React, { useCallback, useRef } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Hand,
  Lock,
  Move,
  RotateCcw,
  RotateCw,
  Save,
  Shield,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  BodyProportions,
  SavedModelState,
  SceneCharacterSummary,
  StageInteractionMode,
} from '../../types';
import { DEFAULT_BODY_PROPORTIONS } from '../../mmd/ShaderLibrary';
import { SliderRow } from './SliderRow';

export interface ModelEditorTabProps {
  cast: SceneCharacterSummary[];
  activeCharacterId: string;
  bodyProportions: BodyProportions;
  characterTransform: {
    posX: number;
    posY: number;
    posZ: number;
    rotationY: number;
    scale: number;
    visible: boolean;
  };
  stageInteractionMode: StageInteractionMode;
  locked: boolean;
  onToggleLock: () => void;
  onSelectCharacter: (id: string) => void;
  onToggleCharacterVisible: (id: string, visible: boolean) => void;
  onStageInteractionModeChange: (mode: StageInteractionMode) => void;
  onBodyProportionsChange: (p: BodyProportions) => void;
  onCharacterTransformChange: (
    posX: number,
    posZ: number,
    rotationY: number,
    posY?: number,
    scale?: number
  ) => void;
  onResetCharacterTransform: () => void;
  savedModels: SavedModelState[];
  hasSavedForActive: boolean;
  activeSaveKey: string;
  saveStatus: string;
  onSaveModelChanges: () => void;
  onApplySavedChanges: (key: string) => void;
  onDeleteSavedChanges: (key: string) => void;
  onExportPMX: () => void;
}

export const ModelEditorTab: React.FC<ModelEditorTabProps> = React.memo((props) => {
  const {
    cast,
    activeCharacterId,
    bodyProportions,
    characterTransform,
    stageInteractionMode,
    locked,
    onToggleLock,
    onSelectCharacter,
    onToggleCharacterVisible,
    onStageInteractionModeChange,
    onBodyProportionsChange,
    onCharacterTransformChange,
    onResetCharacterTransform,
    savedModels,
    hasSavedForActive,
    activeSaveKey,
    saveStatus,
    onSaveModelChanges,
    onApplySavedChanges,
    onDeleteSavedChanges,
    onExportPMX,
  } = props;

  const propRef = useRef(bodyProportions);
  propRef.current = bodyProportions;
  const xformRef = useRef(characterTransform);
  xformRef.current = characterTransform;

  const updateProp = useCallback(
    <K extends keyof BodyProportions>(key: K, val: BodyProportions[K]) => {
      onBodyProportionsChange({ ...propRef.current, [key]: val });
    },
    [onBodyProportionsChange]
  );

  const onBoobSize = useCallback((v: number) => updateProp('boobSize', v), [updateProp]);
  const onBoobProj = useCallback((v: number) => updateProp('boobProjection', v), [updateProp]);
  const onBoobSpacing = useCallback((v: number) => updateProp('boobSpacing', v), [updateProp]);
  const onBoobDrop = useCallback((v: number) => updateProp('boobDrop', v), [updateProp]);
  const onUpperCutoff = useCallback((v: number) => updateProp('chestUpperCutoff', v), [updateProp]);
  const onWaistSize = useCallback((v: number) => updateProp('waistSize', v), [updateProp]);
  const onHipWidth = useCallback((v: number) => updateProp('hipWidth', v), [updateProp]);
  const onAssSize = useCallback((v: number) => updateProp('assSize', v), [updateProp]);
  const onAssLift = useCallback((v: number) => updateProp('assLift', v), [updateProp]);
  const onThighSize = useCallback((v: number) => updateProp('thighSize', v), [updateProp]);
  const onClearance = useCallback((v: number) => updateProp('outfitClearance', v), [updateProp]);
  const onToggleHideInner = useCallback(
    () => updateProp('hideInnerBody', !propRef.current.hideInnerBody),
    [updateProp]
  );

  const onStageX = useCallback(
    (v: number) =>
      onCharacterTransformChange(
        v,
        xformRef.current.posZ,
        xformRef.current.rotationY,
        xformRef.current.posY,
        xformRef.current.scale
      ),
    [onCharacterTransformChange]
  );
  const onStageY = useCallback(
    (v: number) =>
      onCharacterTransformChange(
        xformRef.current.posX,
        xformRef.current.posZ,
        xformRef.current.rotationY,
        v,
        xformRef.current.scale
      ),
    [onCharacterTransformChange]
  );
  const onStageZ = useCallback(
    (v: number) =>
      onCharacterTransformChange(
        xformRef.current.posX,
        v,
        xformRef.current.rotationY,
        xformRef.current.posY,
        xformRef.current.scale
      ),
    [onCharacterTransformChange]
  );
  const onTurnDeg = useCallback(
    (deg: number) =>
      onCharacterTransformChange(
        xformRef.current.posX,
        xformRef.current.posZ,
        (deg * Math.PI) / 180,
        xformRef.current.posY,
        xformRef.current.scale
      ),
    [onCharacterTransformChange]
  );
  const onStageScale = useCallback(
    (v: number) =>
      onCharacterTransformChange(
        xformRef.current.posX,
        xformRef.current.posZ,
        xformRef.current.rotationY,
        xformRef.current.posY,
        v
      ),
    [onCharacterTransformChange]
  );

  const activeIdx = cast.findIndex((c) => c.id === activeCharacterId);

  return (
    <div className="space-y-2">
      {/* Header + Character Switcher + Lock/Reset */}
      <div className="bg-transparent p-2 rounded-lg border border-zinc-300/60 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div>
            <h3 className="text-[11px] font-bold neon-pink uppercase tracking-wider">Advanced Model Editor</h3>
            <p className="text-[9.5px] neon-ui/75">
              Neck-shielded sculpting: grows chest roundness cleanly without pulling collarbones or chin
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => onBodyProportionsChange({ ...DEFAULT_BODY_PROPORTIONS })}
              className="min-h-[24px] px-2 rounded bg-transparent border border-zinc-300/80 text-[10px] font-semibold neon-pink flex items-center gap-1"
              title="Reset all body proportions to default"
            >
              <RotateCcw className="w-2.5 h-2.5" /> Reset Body
            </button>
            <button
              onClick={onToggleLock}
              className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                locked ? 'border-white/80 neon-cyan' : 'border-white/80 neon-amber'
              }`}
            >
              {locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
              <span>{locked ? 'Locked' : 'Unlocked'}</span>
            </button>
          </div>
        </div>

        {cast.length > 1 && (
          <div className="flex items-center gap-1 overflow-x-auto studio-hscroll pt-1 border-t border-white/25">
            {cast.map((c, idx) => (
              <button
                key={c.id}
                onClick={() => onSelectCharacter(c.id)}
                className={`shrink-0 min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent ${
                  c.id === activeCharacterId ? 'border-white neon-cyan' : 'border-white/35 neon-ui'
                }`}
              >
                #{idx + 1} {c.name}
              </button>
            ))}
          </div>
        )}

        {/* Direct Stage Touch Mode */}
        <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/25 overflow-x-auto studio-hscroll">
          <span className="text-[9.5px] font-semibold neon-cyan shrink-0">
            Touch #{activeIdx >= 0 ? activeIdx + 1 : 1}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => onStageInteractionModeChange('jiggle')}
              className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-1 ${
                stageInteractionMode === 'jiggle' ? 'border-white neon-pink' : 'border-white/30 neon-ui'
              }`}
            >
              <Hand className="w-2.5 h-2.5" /> Poke
            </button>
            <button
              onClick={() => onStageInteractionModeChange('move_xz')}
              className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-1 ${
                stageInteractionMode === 'move_xz' ? 'border-white neon-green' : 'border-white/30 neon-ui'
              }`}
            >
              <Move className="w-2.5 h-2.5" /> Move XZ
            </button>
            <button
              onClick={() => onStageInteractionModeChange('rotate_y')}
              className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-1 ${
                stageInteractionMode === 'rotate_y' ? 'border-white/80 neon-amber' : 'border-white/30 neon-ui'
              }`}
            >
              <RotateCw className="w-2.5 h-2.5" /> Turn
            </button>
          </div>
        </div>
      </div>

      {/* Bust Sculpting with Collarbone / Chin Guard */}
      <div className={`bg-transparent p-2 rounded-lg border ${locked ? 'border-white/45' : 'border-white'} space-y-2`}>
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-bold neon-pink flex items-center gap-1">
            <Shield className="w-3 h-3" /> Bust Sculpting &amp; Neck Guard
          </span>
          <span className="text-[10px] font-mono-tabular neon-cyan">
            {bodyProportions.boobSize.toFixed(2)}x · {(bodyProportions.boobProjection ?? 1).toFixed(2)}x
          </span>
        </div>

        <div className={`flex flex-col gap-2 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
          <SliderRow
            label="Boob Volume"
            description="Metaphor: Like filling two soft water balloons under a shirt — grows bust fullness without stretching shoulders."
            value={bodyProportions.boobSize}
            defaultValue={DEFAULT_BODY_PROPORTIONS.boobSize}
            min={0.5}
            max={2.2}
            step={0.04}
            unit="x"
            rose
            locked={locked}
            onChange={onBoobSize}
          />
          <SliderRow
            label="Forward Projection"
            description="Metaphor: Like pushing out forward like a camera lens — adds front depth without bulging sideways into arms."
            value={bodyProportions.boobProjection ?? 1.0}
            defaultValue={1.0}
            min={0.6}
            max={1.8}
            step={0.04}
            unit="x"
            rose
            locked={locked}
            onChange={onBoobProj}
          />
          <SliderRow
            label="Bust Spacing (Gap)"
            description="Metaphor: Sliding two cushions slightly closer together or wider apart across the ribcage."
            value={bodyProportions.boobSpacing ?? 1.0}
            defaultValue={1.0}
            min={0.7}
            max={1.4}
            step={0.02}
            unit="x"
            locked={locked}
            onChange={onBoobSpacing}
          />
          <SliderRow
            label="Gravity Settle Drop"
            description="Metaphor: Like heavier fruit resting lower in a soft hammock — sets bust height up or down gently."
            value={bodyProportions.boobDrop ?? 0.0}
            defaultValue={0.0}
            min={-0.05}
            max={0.06}
            step={0.005}
            unit="m"
            locked={locked}
            onChange={onBoobDrop}
          />
          <SliderRow
            label="Upper Chest & Chin Shield"
            description="Metaphor: Like an invisible collar brace — keeps upper sternum, neck, and chin locked in place so they never stretch upward."
            value={bodyProportions.chestUpperCutoff ?? 0.85}
            defaultValue={0.85}
            min={0.55}
            max={1.15}
            step={0.02}
            unit="x"
            locked={locked}
            onChange={onUpperCutoff}
          />
        </div>
      </div>

      {/* Waist, Hips, Glutes & Thighs */}
      <div className={`bg-transparent p-2 rounded-lg border ${locked ? 'border-white/45' : 'border-white'} space-y-2`}>
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-bold neon-cyan">Waist, Glutes &amp; Thighs</span>
          <span className="text-[10px] font-mono-tabular neon-pink">
            {bodyProportions.assSize.toFixed(2)}x · {bodyProportions.thighSize.toFixed(2)}x
          </span>
        </div>

        <div className={`flex flex-col gap-2 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
          <SliderRow
            label="Waist Width"
            description="Metaphor: Like tightening a belt gently around the tummy to shape an hourglass silhouette."
            value={bodyProportions.waistSize ?? 1.0}
            defaultValue={1.0}
            min={0.72}
            max={1.25}
            step={0.02}
            unit="x"
            locked={locked}
            onChange={onWaistSize}
          />
          <SliderRow
            label="Hip Curve Width"
            description="Metaphor: Widens outer hips side-to-side smoothly like sculpting clay without bending leg bones."
            value={bodyProportions.hipWidth ?? 1.0}
            defaultValue={1.0}
            min={0.75}
            max={1.45}
            step={0.02}
            unit="x"
            locked={locked}
            onChange={onHipWidth}
          />
          <SliderRow
            label="Ass Volume"
            description="Metaphor: Plumps rear curves evenly like inflating a soft sofa cushion."
            value={bodyProportions.assSize}
            defaultValue={DEFAULT_BODY_PROPORTIONS.assSize}
            min={0.5}
            max={2.2}
            step={0.04}
            unit="x"
            rose
            locked={locked}
            onChange={onAssSize}
          />
          <SliderRow
            label="Ass Lift"
            description="Metaphor: Nudges glute fullness upward or downward without shifting legs."
            value={bodyProportions.assLift ?? 0.0}
            defaultValue={0.0}
            min={-0.05}
            max={0.06}
            step={0.005}
            unit="m"
            rose
            locked={locked}
            onChange={onAssLift}
          />
          <SliderRow
            label="Thigh Fullness"
            description="Metaphor: Thickens or slims upper thighs smoothly like tailoring fitted jeans."
            value={bodyProportions.thighSize}
            defaultValue={DEFAULT_BODY_PROPORTIONS.thighSize}
            min={0.5}
            max={2.0}
            step={0.04}
            unit="x"
            rose
            locked={locked}
            onChange={onThighSize}
          />
        </div>
      </div>

      {/* Anti-Clipping & Outfit Cushion */}
      <div className="bg-transparent p-2 rounded-lg border border-white/50 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-bold neon-green">Anti-Clipping Armor</span>
          <button
            type="button"
            onClick={onToggleHideInner}
            className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-1 ${
              bodyProportions.hideInnerBody ? 'border-white neon-green' : 'border-white/35 neon-ui'
            }`}
          >
            <Sparkles className="w-2.5 h-2.5" />
            <span>Tuck Inner Skin: {bodyProportions.hideInnerBody ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div className={locked ? 'pointer-events-none opacity-75' : ''}>
          <SliderRow
            label="Outfit Air Clearance"
            description="Metaphor: Like slipping a thin air cushion between skin and clothes so fabric never pokes through during dance moves."
            value={bodyProportions.outfitClearance ?? 1.0}
            defaultValue={1.0}
            min={0.5}
            max={2.5}
            step={0.05}
            unit="x"
            locked={locked}
            onChange={onClearance}
          />
        </div>
      </div>

      {/* Stage Position, Turn & Scale */}
      <div className="bg-transparent p-2 rounded-lg border border-white/45 space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10.5px] font-semibold neon-cyan">
            Model #{activeIdx >= 0 ? activeIdx + 1 : 1} Stage Position &amp; Size
          </span>
          <div className="flex items-center gap-1">
            {activeCharacterId && (
              <button
                onClick={() => onToggleCharacterVisible(activeCharacterId, !characterTransform.visible)}
                className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-1 ${
                  characterTransform.visible ? 'border-white/80 neon-cyan' : 'border-white neon-pink'
                }`}
              >
                {characterTransform.visible ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
                <span>{characterTransform.visible ? 'Visible' : 'Hidden'}</span>
              </button>
            )}
            <button
              onClick={onResetCharacterTransform}
              className="min-h-[22px] px-2 rounded bg-transparent border border-white/75 text-[9.5px] font-semibold neon-cyan flex items-center gap-1"
            >
              <RotateCcw className="w-2.5 h-2.5" /> Center
            </button>
          </div>
        </div>

        <div className={`flex flex-col gap-1.5 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
          <SliderRow
            label="Stage Left / Right (X)"
            description="Metaphor: Slides your character sideways across the floor like moving a chess piece."
            value={characterTransform.posX}
            defaultValue={0}
            min={-4.0}
            max={4.0}
            step={0.05}
            unit="m"
            locked={locked}
            onChange={onStageX}
          />
          <SliderRow
            label="Floor Height (Y)"
            description="Metaphor: Lifts the model onto a raised stage platform or drops closer to the floor."
            value={characterTransform.posY}
            defaultValue={0}
            min={-0.6}
            max={2.0}
            step={0.05}
            unit="m"
            locked={locked}
            onChange={onStageY}
          />
          <SliderRow
            label="Depth Forward / Back (Z)"
            description="Metaphor: Walks your dancer closer to the front camera or farther toward the back wall."
            value={characterTransform.posZ}
            defaultValue={0}
            min={-4.0}
            max={4.0}
            step={0.05}
            unit="m"
            locked={locked}
            onChange={onStageZ}
          />
          <SliderRow
            label="Facing Angle"
            description="Metaphor: Spins your character around like standing on a showroom turntable."
            value={Math.round((characterTransform.rotationY * 180) / Math.PI)}
            defaultValue={0}
            min={-180}
            max={180}
            step={5}
            unit="°"
            locked={locked}
            onChange={onTurnDeg}
          />
          <SliderRow
            label="Character Scale"
            description="Metaphor: Zooms overall character height like holding a miniature figure vs giant statue."
            value={characterTransform.scale}
            defaultValue={1.0}
            min={0.4}
            max={2.2}
            step={0.05}
            unit="x"
            locked={locked}
            onChange={onStageScale}
          />
        </div>
      </div>

      {/* Save / Load / Export Modified Shape */}
      <div className="bg-transparent p-2 rounded-lg border border-zinc-400/60 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 text-[10.5px] font-semibold neon-amber">
            <Save className="w-3 h-3 shrink-0" />
            <span>Save &amp; Export Edits</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onSaveModelChanges}
              className="min-h-[24px] px-2 rounded bg-transparent border border-white/80 neon-amber text-[10px] font-semibold flex items-center gap-1"
            >
              <Save className="w-2.5 h-2.5" /> Save
            </button>
            <button
              onClick={onExportPMX}
              className="min-h-[24px] px-2 rounded bg-transparent border border-white neon-cyan text-[10px] font-semibold flex items-center gap-1"
            >
              <Download className="w-2.5 h-2.5" /> Export JSON
            </button>
            {hasSavedForActive && (
              <>
                <button
                  onClick={() => onApplySavedChanges(activeSaveKey)}
                  className="min-h-[24px] px-2 rounded bg-transparent border border-white/80 neon-green text-[10px] font-semibold"
                >
                  Apply
                </button>
                <button
                  onClick={() => onDeleteSavedChanges(activeSaveKey)}
                  aria-label="Delete saved model edits"
                  className="min-h-[24px] px-1.5 rounded bg-transparent border border-zinc-300/80 neon-pink text-[10px]"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </>
            )}
          </div>
        </div>
        {saveStatus && <div className="text-[10px] neon-cyan truncate">{saveStatus}</div>}
        {savedModels.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {savedModels.slice(0, 4).map((sv) => (
              <button
                key={sv.key}
                onClick={() => onApplySavedChanges(sv.key)}
                className="px-2 py-0.5 rounded bg-transparent border border-white/40 text-[9.5px] neon-cyan truncate max-w-[140px]"
              >
                {sv.modelName}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
