import React, { useMemo, useState } from 'react';
import { Check, Lock, RotateCcw, Save, Sliders, Trash2, Unlock, Zap } from 'lucide-react';
import {
  BulletCustomPreset,
  BulletMMDPhysicsConfig,
  PhysicsEngineMode,
  TapJiggleZone,
  ZZZCustomPreset,
  ZZZPartKey,
  ZZZPhysicsConfig,
} from '../../types';
import {
  BULLET_PRESETS,
  createBulletPresetConfig,
} from '../../mmd/BulletMMDPhysicsEngine';
import {
  clonePartOverrides,
  createZZZPresetConfig,
  DEFAULT_ZZZ_CONFIG,
  DEFAULT_ZZZ_PART_OVERRIDES,
  ZZZ_PRESETS,
} from '../../mmd/ZZZPhysicsEngine';
import { BULLET_VERTICAL_GROUPS, BulletPropertyDef } from './bulletPhysicsProps';
import { SliderRow } from './SliderRow';

export interface JiggleCreatorTabProps {
  physicsEngineMode: PhysicsEngineMode;
  onPhysicsEngineModeChange: (mode: PhysicsEngineMode) => void;
  bulletPhysics: BulletMMDPhysicsConfig;
  onBulletPhysicsChange: (next: BulletMMDPhysicsConfig) => void;
  bulletCustomPresets: BulletCustomPreset[];
  onBulletCustomPresetsChange: (list: BulletCustomPreset[]) => void;
  zzzConfig: ZZZPhysicsConfig;
  onZzzChange: (next: ZZZPhysicsConfig) => void;
  zzzCustomPresets: ZZZCustomPreset[];
  onZzzCustomPresetsChange: (list: ZZZCustomPreset[]) => void;
  locked: boolean;
  onToggleLock: () => void;
  onTriggerImpulse: (zone: TapJiggleZone) => void;
  onOpenPhysicsTab: () => void;
}

const CREATOR_PART_META: {
  key: ZZZPartKey;
  label: string;
  zone: TapJiggleZone;
  rose?: boolean;
}[] = [
  { key: 'boobs', label: 'Boobs', zone: 'chest', rose: true },
  { key: 'ass', label: 'Ass / Glutes', zone: 'hips', rose: true },
  { key: 'hair', label: 'Hair & Twin-Tails', zone: 'head' },
  { key: 'skirt', label: 'Skirt & Dress', zone: 'hips' },
  { key: 'thighs', label: 'Thighs', zone: 'thigh_l', rose: true },
  { key: 'belly', label: 'Belly', zone: 'belly' },
  { key: 'arms', label: 'Sleeves & Arms', zone: 'arm_l' },
  { key: 'head', label: 'Head & Ears', zone: 'head' },
];

export const JiggleCreatorTab: React.FC<JiggleCreatorTabProps> = React.memo((props) => {
  const {
    physicsEngineMode,
    onPhysicsEngineModeChange,
    bulletPhysics,
    onBulletPhysicsChange,
    bulletCustomPresets,
    onBulletCustomPresetsChange,
    zzzConfig,
    onZzzChange,
    zzzCustomPresets,
    onZzzCustomPresetsChange,
    locked,
    onToggleLock,
    onTriggerImpulse,
    onOpenPhysicsTab,
  } = props;

  // Allow crafting either PC MMD Bullet (20 props) or ZZZ 120FPS, linked straight to Physics section
  const [creatorEngine, setCreatorEngine] = useState<'mmd_bullet' | 'zzz_120fps'>(() =>
    physicsEngineMode === 'zzz_120fps' ? 'zzz_120fps' : 'mmd_bullet'
  );
  const [presetName, setPresetName] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const isBulletCreator = creatorEngine === 'mmd_bullet';

  const switchCreatorEngine = (nextMode: 'mmd_bullet' | 'zzz_120fps') => {
    setCreatorEngine(nextMode);
    if (physicsEngineMode !== nextMode) {
      onPhysicsEngineModeChange(nextMode);
    }
    setSavedNotice(null);
  };

  const resetCreatorFields = () => {
    if (isBulletCreator) {
      onBulletPhysicsChange(
        createBulletPresetConfig('pc_mmd_default', bulletPhysics.parts, true)
      );
      setSavedNotice('Reset PC MMD Bullet creator to Authentic defaults.');
    } else {
      onZzzChange(createZZZPresetConfig('zzz_signature', zzzConfig.parts, true));
      setSavedNotice('Reset ZZZ 120FPS creator to Signature defaults.');
    }
  };

  const handleSaveAndBindToPhysics = () => {
    const trimmed = presetName.trim();
    if (isBulletCreator) {
      const finalName = (
        trimmed || `Custom Bullet Rig ${bulletCustomPresets.length + 1}`
      ).slice(0, 48);
      const entry: BulletCustomPreset = {
        id: `bullet_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: finalName,
        basedOn: bulletPhysics.presetId || 'pc_mmd_default',
        config: {
          ...bulletPhysics,
          enabled: true,
          parts: clonePartOverrides(bulletPhysics.parts),
        },
        createdAt: Date.now(),
      };
      onBulletCustomPresetsChange([entry, ...bulletCustomPresets]);
      if (physicsEngineMode !== 'mmd_bullet') {
        onPhysicsEngineModeChange('mmd_bullet');
      }
      onBulletPhysicsChange({ ...bulletPhysics, enabled: true });
      setPresetName('');
      setSavedNotice(`Saved "${finalName}" -> Now visible in Physics > My Saved Presets.`);
    } else {
      const finalName = (
        trimmed || `Custom ZZZ Jiggle ${zzzCustomPresets.length + 1}`
      ).slice(0, 48);
      const entry: ZZZCustomPreset = {
        id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: finalName,
        basedOn: zzzConfig.presetId || 'zzz_signature',
        config: {
          ...zzzConfig,
          enabled: true,
          parts: clonePartOverrides(zzzConfig.parts),
        },
        createdAt: Date.now(),
      };
      onZzzCustomPresetsChange([entry, ...zzzCustomPresets]);
      if (physicsEngineMode !== 'zzz_120fps') {
        onPhysicsEngineModeChange('zzz_120fps');
      }
      onZzzChange({ ...zzzConfig, enabled: true });
      setPresetName('');
      setSavedNotice(`Saved "${finalName}" -> Now visible in Physics > My Saved Presets.`);
    }
  };

  const updateBulletProp = (key: BulletPropertyDef['key'], val: number) => {
    if (physicsEngineMode !== 'mmd_bullet') {
      onPhysicsEngineModeChange('mmd_bullet');
    }
    onBulletPhysicsChange({
      ...bulletPhysics,
      enabled: true,
      [key]: val,
    });
  };

  const updatePart = (partKey: ZZZPartKey, enabled: boolean, intensity: number) => {
    const baseParts = isBulletCreator ? bulletPhysics.parts : zzzConfig.parts;
    const nextParts = clonePartOverrides(baseParts);
    nextParts[partKey] = {
      ...nextParts[partKey],
      enabled,
      intensity,
    };
    if (isBulletCreator) {
      onBulletPhysicsChange({ ...bulletPhysics, parts: nextParts });
    } else {
      onZzzChange({ ...zzzConfig, parts: nextParts });
    }
  };

  const activeParts = isBulletCreator ? bulletPhysics.parts : zzzConfig.parts;
  const activeCustomList = useMemo(
    () => (isBulletCreator ? bulletCustomPresets : zzzCustomPresets),
    [bulletCustomPresets, isBulletCreator, zzzCustomPresets]
  );

  return (
    <div className="space-y-2.5 text-xs">
      {/* Header */}
      <div className="flex items-center justify-between pb-1.5 border-b border-white/20">
        <div>
          <h3 className="font-bold text-white uppercase tracking-[0.12em] text-[11px]">
            Jiggle Physics Creator
          </h3>
          <p className="text-[9.5px] text-zinc-400">
            Craft &amp; save custom Bullet/Jiggle presets directly into the Physics section
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={resetCreatorFields}
            className="min-h-[24px] px-2 rounded border border-white/30 text-white text-[9.5px] font-semibold flex items-center gap-0.5 hover:border-white"
          >
            <RotateCcw className="w-2.5 h-2.5" /> Reset
          </button>
          <button
            onClick={onToggleLock}
            className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border flex items-center gap-1 ${
              locked ? 'border-white/30 text-zinc-300' : 'bg-white text-zinc-950 border-white'
            }`}
          >
            {locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
            <span>{locked ? 'Locked' : 'Open'}</span>
          </button>
        </div>
      </div>

      {/* Creator Engine Selector (Bound to Physics Section) */}
      <div className="p-2 rounded-lg border border-white/25 bg-zinc-950/60 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-bold text-white">Creator Physics Target</span>
          <button
            onClick={onOpenPhysicsTab}
            className="px-2 py-0.5 rounded border border-white/30 text-[9.5px] text-zinc-200 hover:border-white flex items-center gap-1"
          >
            <Sliders className="w-2.5 h-2.5" />
            <span>Open Physics Tab</span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => switchCreatorEngine('mmd_bullet')}
            className={`min-h-[30px] px-2 rounded-md border text-left transition-colors ${
              isBulletCreator
                ? 'bg-white text-zinc-950 border-white'
                : 'bg-transparent border-white/25 text-zinc-200'
            }`}
          >
            <div className="text-[10px] font-bold leading-tight">PC MMD Bullet</div>
            <div className="text-[8.5px] opacity-75">20 Bullet + Blender Props</div>
          </button>
          <button
            onClick={() => switchCreatorEngine('zzz_120fps')}
            className={`min-h-[30px] px-2 rounded-md border text-left transition-colors ${
              !isBulletCreator
                ? 'bg-white text-zinc-950 border-white'
                : 'bg-transparent border-white/25 text-zinc-200'
            }`}
          >
            <div className="text-[10px] font-bold leading-tight">ZZZ Soft Jiggle</div>
            <div className="text-[8.5px] opacity-75">12 Core Soft-Body Props</div>
          </button>
        </div>
      </div>

      {/* Create & Save Preset Card (Appears in Physics Tab) */}
      <div className="p-2.5 rounded-lg border border-white/35 bg-zinc-950/75 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold text-white">
              Save Custom Jiggle Preset
            </div>
            <div className="text-[9.5px] text-zinc-400">
              Saved presets sync straight to Physics &gt; My Saved Presets
            </div>
          </div>
          <span className="text-[9.5px] font-mono-tabular text-zinc-300 shrink-0">
            {activeCustomList.length} saved
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder={
              isBulletCreator
                ? 'Name (e.g. Silk Skirt + Soft Boobs)'
                : 'Name (e.g. My Custom Jiggle)'
            }
            className="select-text flex-1 min-w-0 h-7 px-2 rounded border border-white/30 bg-transparent text-[10.5px] text-white placeholder:text-zinc-500 focus:outline-none focus:border-white"
          />
          <button
            onClick={handleSaveAndBindToPhysics}
            className="shrink-0 min-h-[28px] px-2.5 rounded bg-white text-zinc-950 border border-white text-[10.5px] font-bold flex items-center gap-1"
          >
            <Save className="w-3 h-3" />
            <span>Create &amp; Save</span>
          </button>
        </div>

        {savedNotice && (
          <div className="flex items-center justify-between gap-2 px-2 py-1 rounded border border-white/30 bg-white/5 text-[9.5px] text-white">
            <span className="flex items-center gap-1 min-w-0">
              <Check className="w-3 h-3 shrink-0" />
              <span className="truncate">{savedNotice}</span>
            </span>
            <button
              onClick={onOpenPhysicsTab}
              className="shrink-0 underline font-semibold text-[9.5px]"
            >
              View
            </button>
          </div>
        )}
      </div>

      {/* Master Toggle + Quick Poke Tests */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 bg-zinc-950/50 p-2 rounded-lg border border-white/25">
        <button
          onClick={() =>
            isBulletCreator
              ? onBulletPhysicsChange({ ...bulletPhysics, enabled: !bulletPhysics.enabled })
              : onZzzChange({ ...zzzConfig, enabled: !zzzConfig.enabled })
          }
          className={`min-h-[26px] px-2.5 rounded text-[10px] font-bold border ${
            (isBulletCreator ? bulletPhysics.enabled : zzzConfig.enabled)
              ? 'bg-white text-zinc-950 border-white'
              : 'bg-transparent border-white/30 text-zinc-300'
          }`}
        >
          Sim {(isBulletCreator ? bulletPhysics.enabled : zzzConfig.enabled) ? 'ON' : 'OFF'}
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onTriggerImpulse('chest')}
            className="min-h-[24px] px-2 rounded border border-white/35 text-white text-[9.5px] font-semibold flex items-center gap-0.5 hover:border-white"
          >
            <Zap className="w-2.5 h-2.5" /> Boobs
          </button>
          <button
            onClick={() => onTriggerImpulse('hips')}
            className="min-h-[24px] px-2 rounded border border-white/35 text-white text-[9.5px] font-semibold flex items-center gap-0.5 hover:border-white"
          >
            <Zap className="w-2.5 h-2.5" /> Ass/Skirt
          </button>
          <button
            onClick={() => onTriggerImpulse('head')}
            className="min-h-[24px] px-2 rounded border border-white/35 text-white text-[9.5px] font-semibold flex items-center gap-0.5 hover:border-white"
          >
            <Zap className="w-2.5 h-2.5" /> Hair
          </button>
          <button
            onClick={() => onTriggerImpulse('all')}
            className="min-h-[24px] px-2 rounded border border-white/50 text-white text-[9.5px] font-semibold hover:border-white"
          >
            All
          </button>
        </div>
      </div>

      {/* Adjustable Properties */}
      {isBulletCreator ? (
        <div className={`space-y-2 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
          {BULLET_VERTICAL_GROUPS.map((grp) => (
            <div
              key={grp.id}
              className="p-2 rounded-lg border border-white/25 bg-zinc-950/50 space-y-2"
            >
              <div>
                <div className="text-[11px] font-bold text-white">{grp.title}</div>
                <div className="text-[9.5px] text-zinc-400 leading-snug">{grp.subtitle}</div>
              </div>
              <div className="flex flex-col gap-2.5">
                {grp.items.map((prop) => {
                  const val = bulletPhysics[prop.key];
                  return (
                    <SliderRow
                      key={prop.key}
                      label={prop.label}
                      description={prop.description}
                      value={typeof val === 'number' ? val : 1.0}
                      defaultValue={
                        BULLET_PRESETS[bulletPhysics.presetId]?.values[prop.key] ??
                        BULLET_PRESETS.pc_mmd_default.values[prop.key]
                      }
                      min={prop.min}
                      max={prop.max}
                      step={prop.step}
                      unit={prop.unit}
                      rose={prop.rose}
                      locked={locked}
                      testAction={
                        prop.testZone
                          ? { label: 'Poke', onClick: () => onTriggerImpulse(prop.testZone!) }
                          : undefined
                      }
                      onChange={(nextVal) => updateBulletProp(prop.key, nextVal)}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          className={`space-y-2 bg-zinc-950/50 p-2 rounded-lg border border-white/25 ${locked ? 'pointer-events-none opacity-75' : ''}`}
        >
          <SliderRow
            label="Spring Firmness (Stiffness)"
            description="Tight rubber band vs loose soft jelly."
            value={zzzConfig.stiffness}
            defaultValue={DEFAULT_ZZZ_CONFIG.stiffness}
            min={1.0}
            max={8.0}
            step={0.1}
            unit=" Hz"
            locked={locked}
            onChange={(v) => onZzzChange({ ...zzzConfig, stiffness: v })}
          />
          <SliderRow
            label="Wobble Stopping (Damping)"
            description="Lower wobbles longer; higher settles after one clean bounce."
            value={zzzConfig.damping}
            defaultValue={DEFAULT_ZZZ_CONFIG.damping}
            min={0.04}
            max={0.85}
            step={0.01}
            locked={locked}
            onChange={(v) => onZzzChange({ ...zzzConfig, damping: v })}
          />
          <SliderRow
            label="Motion Sensitivity (Inertia)"
            description="Controls how strongly steps and turns drive bounce."
            value={zzzConfig.inertia}
            defaultValue={DEFAULT_ZZZ_CONFIG.inertia}
            min={0.0}
            max={2.5}
            step={0.05}
            unit="x"
            locked={locked}
            onChange={(v) => onZzzChange({ ...zzzConfig, inertia: v })}
          />
          <SliderRow
            label="Stop & Turn Snap Punch"
            description="Adds crisp ZZZ recoil pop when stopping or turning."
            value={zzzConfig.impactSnap}
            defaultValue={DEFAULT_ZZZ_CONFIG.impactSnap}
            min={0.0}
            max={2.5}
            step={0.05}
            unit="x"
            rose
            locked={locked}
            onChange={(v) => onZzzChange({ ...zzzConfig, impactSnap: v })}
          />
          <SliderRow
            label="Squish & Stretch Elasticity"
            description="Axial stretch & squash deformation on rebound."
            value={zzzConfig.squashStretch}
            defaultValue={DEFAULT_ZZZ_CONFIG.squashStretch}
            min={0.0}
            max={2.0}
            step={0.05}
            unit="x"
            rose
            locked={locked}
            onChange={(v) => onZzzChange({ ...zzzConfig, squashStretch: v })}
          />
          <SliderRow
            label="Volume Preservation"
            description="Pushes fullness outward so soft shape stays full."
            value={zzzConfig.volumePreserve}
            defaultValue={DEFAULT_ZZZ_CONFIG.volumePreserve}
            min={0.0}
            max={1.5}
            step={0.05}
            unit="x"
            locked={locked}
            onChange={(v) => onZzzChange({ ...zzzConfig, volumePreserve: v })}
          />
          <SliderRow
            label="Gravity Weight Pull"
            description="Natural downward hang weight on soft tissue."
            value={zzzConfig.gravitySag}
            defaultValue={DEFAULT_ZZZ_CONFIG.gravitySag}
            min={0.0}
            max={1.6}
            step={0.05}
            unit="x"
            locked={locked}
            onChange={(v) => onZzzChange({ ...zzzConfig, gravitySag: v })}
          />
          <SliderRow
            label="Chest Bounce Power"
            description="Dedicated chest bounce intensity."
            value={zzzConfig.chestBounce}
            defaultValue={DEFAULT_ZZZ_CONFIG.chestBounce}
            min={0.0}
            max={2.5}
            step={0.05}
            unit="x"
            rose
            locked={locked}
            testAction={{ label: 'Test', onClick: () => onTriggerImpulse('chest') }}
            onChange={(v) => onZzzChange({ ...zzzConfig, chestBounce: v })}
          />
          <SliderRow
            label="Glute / Ass Sway Power"
            description="Dedicated hip and glute wobble on every step."
            value={zzzConfig.gluteBounce}
            defaultValue={DEFAULT_ZZZ_CONFIG.gluteBounce}
            min={0.0}
            max={2.5}
            step={0.05}
            unit="x"
            rose
            locked={locked}
            testAction={{ label: 'Test', onClick: () => onTriggerImpulse('hips') }}
            onChange={(v) => onZzzChange({ ...zzzConfig, gluteBounce: v })}
          />
          <SliderRow
            label="Thigh Soft Ripple"
            description="Soft upper leg wave on footsteps."
            value={zzzConfig.thighWave}
            defaultValue={DEFAULT_ZZZ_CONFIG.thighWave}
            min={0.0}
            max={2.4}
            step={0.05}
            unit="x"
            locked={locked}
            onChange={(v) => onZzzChange({ ...zzzConfig, thighWave: v })}
          />
          <SliderRow
            label="Hair Flow Swing"
            description="Twin-tail and long hair swing response."
            value={zzzConfig.hairFlow}
            defaultValue={DEFAULT_ZZZ_CONFIG.hairFlow}
            min={0.0}
            max={2.4}
            step={0.05}
            unit="x"
            locked={locked}
            onChange={(v) => onZzzChange({ ...zzzConfig, hairFlow: v })}
          />
          <SliderRow
            label="Skirt & Ribbon Flare"
            description="Outward skirt pleat and cloth flare during spins."
            value={zzzConfig.skirtFlare}
            defaultValue={DEFAULT_ZZZ_CONFIG.skirtFlare}
            min={0.0}
            max={2.4}
            step={0.05}
            unit="x"
            locked={locked}
            onChange={(v) => onZzzChange({ ...zzzConfig, skirtFlare: v })}
          />
        </div>
      )}

      {/* Per-Part Bindings (Ikat) */}
      <div className="p-2 rounded-lg border border-white/25 bg-zinc-950/50 space-y-2">
        <div className="text-[11px] font-bold text-white">Part Intensity Bindings</div>
        <div className="grid grid-cols-2 gap-1.5">
          {CREATOR_PART_META.map((item) => {
            const ov = activeParts?.[item.key] ?? DEFAULT_ZZZ_PART_OVERRIDES[item.key];
            return (
              <div
                key={item.key}
                className={`p-1.5 rounded border space-y-1 ${
                  ov.enabled ? 'border-white/30' : 'border-white/15 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-semibold text-white truncate">{item.label}</span>
                  <button
                    onClick={() => updatePart(item.key, !ov.enabled, ov.intensity)}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                      ov.enabled
                        ? 'bg-white text-zinc-950 border-white'
                        : 'bg-transparent border-white/30 text-zinc-300'
                    }`}
                  >
                    {ov.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                {ov.enabled && (
                  <SliderRow
                    label="Power"
                    value={ov.intensity}
                    defaultValue={1.0}
                    min={0.2}
                    max={2.0}
                    step={0.05}
                    unit="x"
                    rose={item.rose}
                    locked={locked}
                    onChange={(val) => updatePart(item.key, true, val)}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Saved Presets Synced with Physics Section */}
      {activeCustomList.length > 0 && (
        <div className="p-2 rounded-lg border border-white/25 bg-zinc-950/50 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-white">
              Saved in Physics ({activeCustomList.length})
            </span>
            <button
              onClick={onOpenPhysicsTab}
              className="text-[9.5px] text-zinc-300 underline hover:text-white"
            >
              Manage in Physics
            </button>
          </div>
          <div className="flex flex-col gap-1">
            {isBulletCreator
              ? bulletCustomPresets.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded border border-white/25"
                  >
                    <button
                      onClick={() => {
                        if (physicsEngineMode !== 'mmd_bullet') {
                          onPhysicsEngineModeChange('mmd_bullet');
                        }
                        onBulletPhysicsChange({
                          ...item.config,
                          parts: clonePartOverrides(item.config.parts),
                        });
                        setSavedNotice(`Applied "${item.name}"`);
                      }}
                      className="flex-1 text-left min-w-0"
                    >
                      <div className="text-[10.5px] font-bold text-white truncate">{item.name}</div>
                      <div className="text-[9px] text-zinc-400 truncate">
                        {BULLET_PRESETS[item.basedOn]?.label || 'Bullet'} · Boob{' '}
                        {item.config.boobBulletJiggle.toFixed(2)}x · Skirt{' '}
                        {item.config.skirtPhysics.toFixed(2)}x
                      </div>
                    </button>
                    <button
                      onClick={() =>
                        onBulletCustomPresetsChange(
                          bulletCustomPresets.filter((p) => p.id !== item.id)
                        )
                      }
                      aria-label={`Delete ${item.name}`}
                      className="p-1 rounded border border-white/25 text-zinc-300 hover:border-white hover:text-white"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))
              : zzzCustomPresets.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded border border-white/25"
                  >
                    <button
                      onClick={() => {
                        if (physicsEngineMode !== 'zzz_120fps') {
                          onPhysicsEngineModeChange('zzz_120fps');
                        }
                        onZzzChange({
                          ...item.config,
                          parts: clonePartOverrides(item.config.parts),
                        });
                        setSavedNotice(`Applied "${item.name}"`);
                      }}
                      className="flex-1 text-left min-w-0"
                    >
                      <div className="text-[10.5px] font-bold text-white truncate">{item.name}</div>
                      <div className="text-[9px] text-zinc-400 truncate">
                        {ZZZ_PRESETS[item.basedOn]?.label || 'ZZZ'} · Ass{' '}
                        {item.config.gluteBounce.toFixed(2)}x · Boob{' '}
                        {item.config.chestBounce.toFixed(2)}x
                      </div>
                    </button>
                    <button
                      onClick={() =>
                        onZzzCustomPresetsChange(
                          zzzCustomPresets.filter((p) => p.id !== item.id)
                        )
                      }
                      aria-label={`Delete ${item.name}`}
                      className="p-1 rounded border border-white/25 text-zinc-300 hover:border-white hover:text-white"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
          </div>
        </div>
      )}
    </div>
  );
});
