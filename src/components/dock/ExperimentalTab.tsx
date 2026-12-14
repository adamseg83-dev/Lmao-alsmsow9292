import React from 'react';
import { Lock, RotateCcw, Sparkles, Unlock } from 'lucide-react';
import {
  CrowdSilhouetteConfig,
  EffectTargetScope,
  ExperimentalBodyPart,
  ExperimentalSettings,
} from '../../types';
import { DEFAULT_EXPERIMENTAL_SETTINGS } from '../../mmd/StageThemes';
import { SliderRow } from './SliderRow';

export interface ExperimentalTabProps {
  experimental: ExperimentalSettings;
  onExperimentalChange: (next: ExperimentalSettings) => void;
  crowd: CrowdSilhouetteConfig;
  onCrowdChange: (next: CrowdSilhouetteConfig) => void;
  locked: boolean;
  onToggleLock: () => void;
}

const TARGET_SCOPES: { id: EffectTargetScope; label: string }[] = [
  { id: 'scene', label: 'Whole Scene' },
  { id: 'model', label: 'Model Focus' },
  { id: 'body_part', label: 'Body Part' },
  { id: 'stage_floor', label: 'Stage & Floor' },
];

const BODY_PART_OPTIONS: { id: ExperimentalBodyPart; label: string }[] = [
  { id: 'all', label: 'Core Body' },
  { id: 'chest', label: 'Chest' },
  { id: 'ass', label: 'Ass / Hips' },
  { id: 'thighs', label: 'Thighs' },
  { id: 'head', label: 'Head / Hair' },
];

export const ExperimentalTab: React.FC<ExperimentalTabProps> = React.memo(
  ({ experimental, onExperimentalChange, locked, onToggleLock }) => {
    const resetAllExperimental = () => {
      onExperimentalChange({ ...DEFAULT_EXPERIMENTAL_SETTINGS });
    };

    return (
      <div className="space-y-2.5 text-xs">
        <div className="flex items-center justify-between pb-1.5 border-b border-white/15">
          <div>
            <h3 className="font-semibold text-white uppercase tracking-[0.14em] text-[11px]">
              Experimental Lab
            </h3>
            <p className="text-[9.5px] text-zinc-400">
              High-poly optimizer, Bloom glow, and Motion Blur
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={resetAllExperimental}
              className="min-h-[22px] px-1.5 rounded border border-white/30 text-white text-[9.5px] font-semibold flex items-center gap-0.5 hover:border-white"
            >
              <RotateCcw className="w-2.5 h-2.5" /> Reset
            </button>
            <button
              onClick={onToggleLock}
              className={`min-h-[22px] px-2 rounded text-[10px] font-semibold border flex items-center gap-1 ${
                locked ? 'border-white/30 text-zinc-300' : 'bg-white text-zinc-950 border-white'
              }`}
            >
              {locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
              <span>{locked ? 'Locked' : 'Unlocked'}</span>
            </button>
          </div>
        </div>

        {/* 1. High-Poly Auto Optimization */}
        <div className="space-y-1.5 bg-zinc-950/45 p-2 rounded-lg border border-white/20">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white text-[10.5px]">Auto-Optimize High-Poly Models</span>
            <button
              onClick={() =>
                onExperimentalChange({
                  ...experimental,
                  autoOptimizeHighPoly: !experimental.autoOptimizeHighPoly,
                })
              }
              className={`min-h-[22px] px-2.5 rounded text-[9.5px] font-bold border ${
                experimental.autoOptimizeHighPoly
                  ? 'bg-white text-zinc-950 border-white'
                  : 'border-white/25 text-zinc-300 opacity-70'
              }`}
            >
              {experimental.autoOptimizeHighPoly ? 'ON' : 'OFF'}
            </button>
          </div>
          <p className="text-[9.5px] text-zinc-400">
            Merges identical duplicate vertices on heavy PMX models for smooth mobile FPS.
          </p>
        </div>

        {/* 2. Experimental Bloom */}
        <div className="space-y-2 bg-zinc-950/45 p-2 rounded-lg border border-white/20">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white text-[10.5px]">Experimental Bloom Glow (Pro)</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() =>
                  onExperimentalChange({
                    ...experimental,
                    bloomIntensity: DEFAULT_EXPERIMENTAL_SETTINGS.bloomIntensity,
                    bloomRadius: DEFAULT_EXPERIMENTAL_SETTINGS.bloomRadius,
                    bloomThreshold: DEFAULT_EXPERIMENTAL_SETTINGS.bloomThreshold,
                    bloomSoftKnee: DEFAULT_EXPERIMENTAL_SETTINGS.bloomSoftKnee,
                    bloomClamp: DEFAULT_EXPERIMENTAL_SETTINGS.bloomClamp,
                    bloomSaturation: DEFAULT_EXPERIMENTAL_SETTINGS.bloomSaturation,
                    bloomScatterMix: DEFAULT_EXPERIMENTAL_SETTINGS.bloomScatterMix,
                    bloomFloorReaction: DEFAULT_EXPERIMENTAL_SETTINGS.bloomFloorReaction,
                    bloomModelPreserve: DEFAULT_EXPERIMENTAL_SETTINGS.bloomModelPreserve,
                    bloomTintMix: DEFAULT_EXPERIMENTAL_SETTINGS.bloomTintMix,
                    bloomTint: DEFAULT_EXPERIMENTAL_SETTINGS.bloomTint,
                    bloomTarget: DEFAULT_EXPERIMENTAL_SETTINGS.bloomTarget,
                    bloomBodyPart: DEFAULT_EXPERIMENTAL_SETTINGS.bloomBodyPart,
                  })
                }
                title="Reset Bloom Defaults"
                className="min-h-[22px] px-1.5 rounded border border-white/25 text-zinc-200 text-[9px] font-semibold flex items-center gap-0.5"
              >
                <RotateCcw className="w-2.5 h-2.5" /> Reset
              </button>
              <button
                onClick={() =>
                  onExperimentalChange({ ...experimental, bloomEnabled: !experimental.bloomEnabled })
                }
                className={`min-h-[22px] px-2.5 rounded text-[9.5px] font-bold border ${
                  experimental.bloomEnabled
                    ? 'bg-white text-zinc-950 border-white'
                    : 'border-white/25 text-zinc-300 opacity-70'
                }`}
              >
                {experimental.bloomEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {experimental.bloomEnabled && (
            <div className="space-y-2 pt-1 border-t border-white/15">
              <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
                <span className="text-[9.5px] text-zinc-400 shrink-0">Apply To:</span>
                {TARGET_SCOPES.map((sc) => (
                  <button
                    key={`bl-${sc.id}`}
                    onClick={() => onExperimentalChange({ ...experimental, bloomTarget: sc.id })}
                    className={`shrink-0 min-h-[20px] px-2 rounded text-[9.5px] font-semibold border ${
                      experimental.bloomTarget === sc.id
                        ? 'bg-white text-zinc-950 border-white'
                        : 'border-white/20 text-zinc-300'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>

              {experimental.bloomTarget === 'body_part' && (
                <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
                  <span className="text-[9.5px] text-zinc-300 shrink-0">Body Part:</span>
                  {BODY_PART_OPTIONS.map((bp) => (
                    <button
                      key={`blbp-${bp.id}`}
                      onClick={() => onExperimentalChange({ ...experimental, bloomBodyPart: bp.id })}
                      className={`shrink-0 min-h-[20px] px-2 rounded text-[9.5px] font-semibold border ${
                        (experimental.bloomBodyPart ?? 'all') === bp.id
                          ? 'bg-white text-zinc-950 border-white'
                          : 'border-white/20 text-zinc-300'
                      }`}
                    >
                      {bp.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 px-1 py-0.5 rounded border border-white/15">
                <span className="text-[9.5px] text-zinc-200">
                  Bloom Halo Tint Color{' '}
                  <span className="opacity-65">(outer glow tint)</span>
                </span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <span className="text-[9px] font-mono text-white uppercase">
                    {experimental.bloomTint}
                  </span>
                  <input
                    type="color"
                    value={experimental.bloomTint}
                    disabled={locked}
                    onChange={(e) =>
                      onExperimentalChange({ ...experimental, bloomTint: e.target.value })
                    }
                    className="w-6 h-5 rounded border border-white/30 bg-transparent cursor-pointer"
                  />
                </label>
              </div>

              <div className={`flex flex-col gap-1.5 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
                <SliderRow label="1. Bloom Intensity" value={experimental.bloomIntensity} defaultValue={DEFAULT_EXPERIMENTAL_SETTINGS.bloomIntensity} min={0.05} max={2.5} step={0.05} locked={locked} onChange={(v) => onExperimentalChange({ ...experimental, bloomIntensity: v })} />
                <SliderRow label="2. Bloom Spread Radius" value={experimental.bloomRadius} defaultValue={DEFAULT_EXPERIMENTAL_SETTINGS.bloomRadius} min={0.05} max={1.2} step={0.02} locked={locked} onChange={(v) => onExperimentalChange({ ...experimental, bloomRadius: v })} />
                <SliderRow label="3. Brightness Cutoff" value={experimental.bloomThreshold} defaultValue={DEFAULT_EXPERIMENTAL_SETTINGS.bloomThreshold} min={0.05} max={0.98} step={0.02} locked={locked} onChange={(v) => onExperimentalChange({ ...experimental, bloomThreshold: v })} />
                <SliderRow label="4. Soft Knee Feather" value={experimental.bloomSoftKnee} defaultValue={DEFAULT_EXPERIMENTAL_SETTINGS.bloomSoftKnee} min={0} max={1.0} step={0.02} locked={locked} onChange={(v) => onExperimentalChange({ ...experimental, bloomSoftKnee: v })} />
                <SliderRow label="5. Highlight Clamp Ceiling" value={experimental.bloomClamp} defaultValue={DEFAULT_EXPERIMENTAL_SETTINGS.bloomClamp} min={0.5} max={5.0} step={0.1} locked={locked} onChange={(v) => onExperimentalChange({ ...experimental, bloomClamp: v })} />
                <SliderRow label="6. Glow Color Saturation" value={experimental.bloomSaturation} defaultValue={DEFAULT_EXPERIMENTAL_SETTINGS.bloomSaturation} min={0.2} max={2.2} step={0.05} locked={locked} onChange={(v) => onExperimentalChange({ ...experimental, bloomSaturation: v })} />
                <SliderRow label="7. Halo Scatter Balance" value={experimental.bloomScatterMix} defaultValue={DEFAULT_EXPERIMENTAL_SETTINGS.bloomScatterMix} min={0} max={1.0} step={0.02} locked={locked} onChange={(v) => onExperimentalChange({ ...experimental, bloomScatterMix: v })} />
                <SliderRow label="8. Stage & Floor Glow Boost" value={experimental.bloomFloorReaction} defaultValue={DEFAULT_EXPERIMENTAL_SETTINGS.bloomFloorReaction} min={0} max={2.5} step={0.05} locked={locked} onChange={(v) => onExperimentalChange({ ...experimental, bloomFloorReaction: v })} />
                <SliderRow label="9. Model Skin Protection" value={experimental.bloomModelPreserve} defaultValue={DEFAULT_EXPERIMENTAL_SETTINGS.bloomModelPreserve} min={0} max={1.0} step={0.02} locked={locked} onChange={(v) => onExperimentalChange({ ...experimental, bloomModelPreserve: v })} />
                <SliderRow label="10. Tint Color Strength" value={experimental.bloomTintMix} defaultValue={DEFAULT_EXPERIMENTAL_SETTINGS.bloomTintMix} min={0} max={1.0} step={0.02} rose locked={locked} onChange={(v) => onExperimentalChange({ ...experimental, bloomTintMix: v })} />
              </div>
            </div>
          )}
        </div>

        {/* 3. Experimental Motion Blur */}
        <div className="space-y-2 bg-zinc-950/45 p-2 rounded-lg border border-white/20">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white text-[10.5px]">Experimental Motion Blur</span>
            <button
              onClick={() =>
                onExperimentalChange({
                  ...experimental,
                  motionBlurEnabled: !experimental.motionBlurEnabled,
                })
              }
              className={`min-h-[22px] px-2.5 rounded text-[9.5px] font-bold border ${
                experimental.motionBlurEnabled
                  ? 'bg-white text-zinc-950 border-white'
                  : 'border-white/25 text-zinc-300 opacity-70'
              }`}
            >
              {experimental.motionBlurEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {experimental.motionBlurEnabled && (
            <div className="space-y-2 pt-1 border-t border-white/15">
              <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
                <span className="text-[9.5px] text-zinc-400 shrink-0">Apply To:</span>
                {TARGET_SCOPES.map((sc) => (
                  <button
                    key={`mb-${sc.id}`}
                    onClick={() => onExperimentalChange({ ...experimental, motionBlurTarget: sc.id })}
                    className={`shrink-0 min-h-[20px] px-2 rounded text-[9.5px] font-semibold border ${
                      experimental.motionBlurTarget === sc.id
                        ? 'bg-white text-zinc-950 border-white'
                        : 'border-white/20 text-zinc-300'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>

              {experimental.motionBlurTarget === 'body_part' && (
                <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
                  <span className="text-[9.5px] text-zinc-300 shrink-0">Body Part:</span>
                  {BODY_PART_OPTIONS.map((bp) => (
                    <button
                      key={`mbbp-${bp.id}`}
                      onClick={() => onExperimentalChange({ ...experimental, motionBlurBodyPart: bp.id })}
                      className={`shrink-0 min-h-[20px] px-2 rounded text-[9.5px] font-semibold border ${
                        (experimental.motionBlurBodyPart ?? 'all') === bp.id
                          ? 'bg-white text-zinc-950 border-white'
                          : 'border-white/20 text-zinc-300'
                      }`}
                    >
                      {bp.label}
                    </button>
                  ))}
                </div>
              )}

              <div className={locked ? 'pointer-events-none opacity-75' : ''}>
                <SliderRow
                  label="Motion Blur Strength"
                  value={experimental.motionBlurStrength}
                  defaultValue={DEFAULT_EXPERIMENTAL_SETTINGS.motionBlurStrength}
                  min={0.05}
                  max={2.0}
                  step={0.05}
                  rose
                  locked={locked}
                  onChange={(v) => onExperimentalChange({ ...experimental, motionBlurStrength: v })}
                />
              </div>
            </div>
          )}
        </div>

        {/* 4. Stage Shader Applier */}
        <div className="space-y-1.5 bg-zinc-950/45 p-2 rounded-lg border border-white/20">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white text-[10.5px] flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Stage Shader Applier (Beta)
            </span>
            <button
              onClick={() =>
                onExperimentalChange({
                  ...experimental,
                  stageShaderApplier: !experimental.stageShaderApplier,
                })
              }
              className={`min-h-[22px] px-2.5 rounded text-[9.5px] font-bold border ${
                experimental.stageShaderApplier
                  ? 'bg-white text-zinc-950 border-white'
                  : 'border-white/25 text-zinc-300 opacity-70'
              }`}
            >
              {experimental.stageShaderApplier ? 'ON' : 'OFF'}
            </button>
          </div>
          <p className="text-[9.5px] text-zinc-400">
            Enhances matte-metallic Pentas reflections and clearcoat highlight sheen.
          </p>
        </div>
      </div>
    );
  }
);
