import React, { useRef, useState } from 'react';
import { Lock, RotateCcw, Sparkles, Trash2, Unlock, Upload } from 'lucide-react';
import { StageAdvancedConfig } from '../../types';
import { DEFAULT_STAGE_ADVANCED_CONFIG } from '../../mmd/StageThemes';
import { SliderRow } from './SliderRow';

export interface StagesTabProps {
  stageConfig: StageAdvancedConfig;
  onStageConfigChange: (next: StageAdvancedConfig) => void;
  stageShaderApplier: boolean;
  onToggleStageShaderApplier: () => void;
  importedStageName: string | null;
  onImportStageFiles: (files: FileList | File[]) => void;
  onClearImportedStage: () => void;
  locked: boolean;
  onToggleLock: () => void;
}

export const StagesTab: React.FC<StagesTabProps> = React.memo(
  ({
    stageConfig,
    onStageConfigChange,
    stageShaderApplier,
    onToggleStageShaderApplier,
    importedStageName,
    onImportStageFiles,
    onClearImportedStage,
    locked,
    onToggleLock,
  }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [showLighting, setShowLighting] = useState(true);

    const setField = <K extends keyof StageAdvancedConfig>(key: K, val: StageAdvancedConfig[K]) => {
      onStageConfigChange({ ...stageConfig, [key]: val });
    };

    const resetStage = () => {
      onStageConfigChange({ ...DEFAULT_STAGE_ADVANCED_CONFIG });
    };

    return (
      <div className="space-y-2.5 text-xs">
        <div className="flex items-center justify-between pb-1.5 border-b border-white/15">
          <div>
            <h3 className="font-semibold text-white uppercase tracking-[0.14em] text-[11px]">
              Pentas · Circular Stage
            </h3>
            <p className="text-[9.5px] text-zinc-400">
              Matte &amp; Metallic Reflective Dance Floor + Studio Lighting
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={resetStage}
              className="min-h-[22px] px-1.5 rounded border border-white/30 text-white text-[9.5px] font-semibold flex items-center gap-0.5 hover:border-white"
              title="Reset Pentas stage & lighting to default"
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

        {/* Circular Pentas Surface & Reflection */}
        <div className="space-y-2 bg-zinc-950/45 p-2 rounded-lg border border-white/20">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white text-[10.5px]">Circular Floor &amp; Finish</span>
            <button
              onClick={() => setField('floorEnabled', !stageConfig.floorEnabled)}
              className={`min-h-[22px] px-2.5 rounded text-[9.5px] font-bold border ${
                stageConfig.floorEnabled
                  ? 'bg-white text-zinc-950 border-white'
                  : 'border-white/25 text-zinc-300 opacity-70'
              }`}
            >
              {stageConfig.floorEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-zinc-300">Rim Edge Glow</span>
            <button
              onClick={() => setField('rimGlowEnabled', !stageConfig.rimGlowEnabled)}
              className={`min-h-[20px] px-2 rounded text-[9.5px] font-semibold border ${
                stageConfig.rimGlowEnabled
                  ? 'bg-white text-zinc-950 border-white'
                  : 'border-white/25 text-zinc-400 opacity-70'
              }`}
            >
              {stageConfig.rimGlowEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-zinc-300">360° Underside Floor Transparent</span>
            <button
              onClick={() => setField('undersideTransparent', !stageConfig.undersideTransparent)}
              className={`min-h-[20px] px-2 rounded text-[9.5px] font-semibold border ${
                stageConfig.undersideTransparent
                  ? 'bg-white text-zinc-950 border-white'
                  : 'border-white/25 text-zinc-400 opacity-70'
              }`}
            >
              {stageConfig.undersideTransparent ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
            <label className="flex items-center justify-between gap-1 px-1.5 py-1 rounded border border-white/20">
              <span className="text-[9.5px] text-zinc-300">Floor</span>
              <input
                type="color"
                value={stageConfig.floorColor}
                disabled={locked}
                onChange={(e) => setField('floorColor', e.target.value)}
                className="w-5 h-4 bg-transparent border-0 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-1 px-1.5 py-1 rounded border border-white/20">
              <span className="text-[9.5px] text-zinc-300">Metallic</span>
              <input
                type="color"
                value={stageConfig.metallicTrimColor}
                disabled={locked}
                onChange={(e) => setField('metallicTrimColor', e.target.value)}
                className="w-5 h-4 bg-transparent border-0 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-1 px-1.5 py-1 rounded border border-white/20">
              <span className="text-[9.5px] text-zinc-300">Rim Glow</span>
              <input
                type="color"
                value={stageConfig.rimGlowColor}
                disabled={locked}
                onChange={(e) => setField('rimGlowColor', e.target.value)}
                className="w-5 h-4 bg-transparent border-0 cursor-pointer"
              />
            </label>
          </div>

          <div className={`flex flex-col gap-1.5 pt-1 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
            <SliderRow
              label="Stage Radius (Circular Floor)"
              value={stageConfig.floorSize}
              defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.floorSize}
              min={1.8}
              max={12.0}
              step={0.2}
              unit="m"
              locked={locked}
              onChange={(v) => setField('floorSize', v)}
            />
            <SliderRow
              label="Plinth Height"
              value={stageConfig.plinthHeight}
              defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.plinthHeight}
              min={0.02}
              max={0.25}
              step={0.01}
              unit="m"
              locked={locked}
              onChange={(v) => setField('plinthHeight', v)}
            />
            <SliderRow
              label="Matte Softness (Roughness)"
              description="Low = Satin glossy sheen · High = Velvety brushed matte reflection."
              value={stageConfig.matteRoughness}
              defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.matteRoughness}
              min={0.08}
              max={0.96}
              step={0.02}
              locked={locked}
              onChange={(v) => setField('matteRoughness', v)}
            />
            <SliderRow
              label="Metallic Sheen Strength"
              description="Controls metallic response of the dark brushed stage surface & collar."
              value={stageConfig.metallicStrength}
              defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.metallicStrength}
              min={0.0}
              max={1.0}
              step={0.02}
              locked={locked}
              onChange={(v) => setField('metallicStrength', v)}
            />
            <SliderRow
              label="Floor Planar Reflection"
              description="Matte-diffused mirror reflection of your dancer right under her feet."
              value={stageConfig.reflectiveReflection}
              defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.reflectiveReflection}
              min={0.0}
              max={0.9}
              step={0.02}
              rose
              locked={locked}
              onChange={(v) => setField('reflectiveReflection', v)}
            />
            <SliderRow
              label="Studio IBL Reflection"
              value={stageConfig.envReflectionIntensity}
              defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.envReflectionIntensity}
              min={0.0}
              max={2.5}
              step={0.05}
              locked={locked}
              onChange={(v) => setField('envReflectionIntensity', v)}
            />
            {stageConfig.rimGlowEnabled && (
              <SliderRow
                label="Rim Ring Glow Intensity"
                value={stageConfig.rimGlowIntensity}
                defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.rimGlowIntensity}
                min={0.0}
                max={2.5}
                step={0.05}
                locked={locked}
                onChange={(v) => setField('rimGlowIntensity', v)}
              />
            )}
            {stageConfig.undersideTransparent && (
              <SliderRow
                label="Underside Fade Threshold"
                description="Camera Y height where stage fades invisible so 360° bottom views stay unobstructed."
                value={stageConfig.undersideFadeHeight}
                defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.undersideFadeHeight}
                min={0.02}
                max={0.5}
                step={0.02}
                unit="m"
                locked={locked}
                onChange={(v) => setField('undersideFadeHeight', v)}
              />
            )}
          </div>
        </div>

        {/* Animated Neon Stage Lights & Glowing Rings */}
        <div className="space-y-2 bg-zinc-950/45 p-2 rounded-lg border border-white/20">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white text-[10.5px] flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-cyan-400" /> Animated Stage Neon Lights
            </span>
            <button
              onClick={() => setField('neonLightsEnabled', !stageConfig.neonLightsEnabled)}
              className={`min-h-[22px] px-2.5 rounded text-[9.5px] font-bold border ${
                stageConfig.neonLightsEnabled
                  ? 'bg-white text-zinc-950 border-white'
                  : 'border-white/25 text-zinc-300 opacity-70'
              }`}
            >
              {stageConfig.neonLightsEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-1 px-1.5 py-1 rounded border border-white/20">
            <span className="text-[9.5px] text-zinc-300">Neon Glow Color</span>
            <input
              type="color"
              value={stageConfig.neonColor}
              disabled={locked}
              onChange={(e) => setField('neonColor', e.target.value)}
              className="w-5 h-4 bg-transparent border-0 cursor-pointer"
            />
          </div>

          <div className={`flex flex-col gap-1.5 pt-1 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
            <SliderRow
              label="Neon Glow Intensity"
              description="Emissive brightness of stage rim neon tube."
              value={stageConfig.neonGlowIntensity}
              defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.neonGlowIntensity}
              min={0.1}
              max={3.0}
              step={0.05}
              locked={locked}
              onChange={(v) => setField('neonGlowIntensity', v)}
            />
            <SliderRow
              label="Neon Pulse Speed"
              description="Breathing animation speed linked to stage beat & rhythm."
              value={stageConfig.neonPulseSpeed}
              defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.neonPulseSpeed}
              min={0.2}
              max={5.0}
              step={0.1}
              unit="x"
              locked={locked}
              onChange={(v) => setField('neonPulseSpeed', v)}
            />
          </div>
        </div>

        {/* Center-Stage Dance Lighting */}
        <div className="space-y-2 bg-zinc-950/45 p-2 rounded-lg border border-white/20">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white text-[10.5px]">Center Dance Lighting</span>
            <button
              onClick={() => setShowLighting((v) => !v)}
              className="min-h-[20px] px-2 rounded border border-white/25 text-[9.5px] font-semibold text-zinc-200"
            >
              {showLighting ? 'Hide' : 'Show'}
            </button>
          </div>

          {showLighting && (
            <div className={`space-y-2 pt-1 border-t border-white/15 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
              <div className="grid grid-cols-3 gap-1.5">
                <label className="flex items-center justify-between gap-1 px-1.5 py-1 rounded border border-white/20">
                  <span className="text-[9.5px] text-zinc-300">Spot</span>
                  <input
                    type="color"
                    value={stageConfig.spotLightColor}
                    disabled={locked}
                    onChange={(e) => setField('spotLightColor', e.target.value)}
                    className="w-5 h-4 bg-transparent border-0 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-1 px-1.5 py-1 rounded border border-white/20">
                  <span className="text-[9.5px] text-zinc-300">Key</span>
                  <input
                    type="color"
                    value={stageConfig.keyLightColor}
                    disabled={locked}
                    onChange={(e) => setField('keyLightColor', e.target.value)}
                    className="w-5 h-4 bg-transparent border-0 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-1 px-1.5 py-1 rounded border border-white/20">
                  <span className="text-[9.5px] text-zinc-300">Rim</span>
                  <input
                    type="color"
                    value={stageConfig.rimLightColor}
                    disabled={locked}
                    onChange={(e) => setField('rimLightColor', e.target.value)}
                    className="w-5 h-4 bg-transparent border-0 cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-1.5">
                <SliderRow
                  label="Hero Spotlight Intensity"
                  value={stageConfig.spotLightIntensity}
                  defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.spotLightIntensity}
                  min={0.0}
                  max={8.0}
                  step={0.1}
                  locked={locked}
                  onChange={(v) => setField('spotLightIntensity', v)}
                />
                <SliderRow
                  label="Spotlight Cone Angle"
                  value={stageConfig.spotLightAngle}
                  defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.spotLightAngle}
                  min={0.2}
                  max={1.2}
                  step={0.02}
                  unit="rad"
                  locked={locked}
                  onChange={(v) => setField('spotLightAngle', v)}
                />
                <SliderRow
                  label="Center Floor Light Pool"
                  description="Soft radial spotlight halo directly beneath the center dancer."
                  value={stageConfig.floorPoolGlow}
                  defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.floorPoolGlow}
                  min={0.0}
                  max={1.5}
                  step={0.04}
                  rose
                  locked={locked}
                  onChange={(v) => setField('floorPoolGlow', v)}
                />
                <SliderRow
                  label="Studio Key Light"
                  value={stageConfig.keyLightIntensity}
                  defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.keyLightIntensity}
                  min={0.2}
                  max={3.0}
                  step={0.05}
                  locked={locked}
                  onChange={(v) => setField('keyLightIntensity', v)}
                />
                <SliderRow
                  label="Backlight / Rim Light"
                  value={stageConfig.rimLightIntensity}
                  defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.rimLightIntensity}
                  min={0.0}
                  max={2.5}
                  step={0.05}
                  locked={locked}
                  onChange={(v) => setField('rimLightIntensity', v)}
                />
                <SliderRow
                  label="Ambient Fill Light"
                  value={stageConfig.fillLightIntensity}
                  defaultValue={DEFAULT_STAGE_ADVANCED_CONFIG.fillLightIntensity}
                  min={0.1}
                  max={2.0}
                  step={0.05}
                  locked={locked}
                  onChange={(v) => setField('fillLightIntensity', v)}
                />
              </div>
            </div>
          )}
        </div>

        {/* Stage Shader Applier & Custom 3D Stage Import */}
        <div className="space-y-1.5 bg-zinc-950/45 p-2 rounded-lg border border-white/20">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white text-[10.5px] flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Stage Shader Applier
            </span>
            <button
              onClick={onToggleStageShaderApplier}
              className={`min-h-[22px] px-2.5 rounded text-[9.5px] font-bold border ${
                stageShaderApplier
                  ? 'bg-white text-zinc-950 border-white'
                  : 'border-white/25 text-zinc-300 opacity-70'
              }`}
            >
              {stageShaderApplier ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/15">
            <span className="font-semibold text-zinc-200 text-[10px]">
              Custom 3D Stage (.glb / .obj / .pmx)
            </span>
            {importedStageName && (
              <button
                onClick={onClearImportedStage}
                className="min-h-[20px] px-2 rounded border border-white/35 text-zinc-200 text-[9.5px] font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-2.5 h-2.5" /> Clear
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".glb,.gltf,.obj,.pmx,.zip"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) onImportStageFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[28px] px-2 rounded border border-white/40 hover:border-white text-white text-[10px] font-semibold flex items-center justify-center gap-1.5"
          >
            <Upload className="w-3 h-3" />
            <span>{importedStageName ? `Stage: ${importedStageName}` : 'Import Custom 3D Stage'}</span>
          </button>
        </div>
      </div>
    );
  }
);
