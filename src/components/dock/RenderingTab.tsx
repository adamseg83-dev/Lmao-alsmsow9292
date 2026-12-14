import React from 'react';
import { Activity, Monitor, Sparkles, Sun, Video } from 'lucide-react';
import { ResolutionPreset, StageRenderStats } from '../../types';

export interface RenderingTabProps {
  resolutionPreset: ResolutionPreset;
  onResolutionPresetChange: (preset: ResolutionPreset) => void;
  stats: StageRenderStats;
  autoOptimizeHighPoly: boolean;
  onToggleAutoOptimize: () => void;
  shadowsEnabled: boolean;
  onToggleShadows: () => void;
  onOpenExportTab: () => void;
}

const RENDER_PRESETS: {
  id: ResolutionPreset;
  title: string;
  subtitle: string;
  tag: string;
}[] = [
  { id: '1080p_60', title: '1080p · 60 FPS', subtitle: 'Full HD sharp + silky motion', tag: 'FHD' },
  { id: '1080p_30', title: '1080p · 30 FPS', subtitle: 'Full HD sharp, lower heat', tag: 'FHD' },
  { id: '720p_60', title: '720p · 60 FPS', subtitle: 'Smooth 60fps on mobile GPUs', tag: 'HD' },
  { id: '720p_30', title: '720p · 30 FPS', subtitle: 'Best battery & zero lag', tag: 'HD' },
  { id: 'native_60', title: 'Native · 60 FPS', subtitle: 'Full screen DPR at max speed', tag: 'MAX' },
  { id: 'native_30', title: 'Native · 30 FPS', subtitle: 'Crisp native pixels, 30fps cap', tag: 'CRISP' },
];

export const RenderingTab: React.FC<RenderingTabProps> = React.memo((props) => {
  const {
    resolutionPreset,
    onResolutionPresetChange,
    stats,
    autoOptimizeHighPoly,
    onToggleAutoOptimize,
    shadowsEnabled,
    onToggleShadows,
    onOpenExportTab,
  } = props;

  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex items-center justify-between pb-1.5 border-b border-white/35">
        <div>
          <h3 className="font-bold text-white uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <Monitor className="w-3.5 h-3.5" /> Viewport Rendering Quality
          </h3>
          <p className="text-[9.5px] neon-ui/75">
            Metaphor: Resolution is like photo sharpness; FPS is like how many flipbook pages flip each second.
          </p>
        </div>
      </div>

      {/* 6 Core Presets Grid */}
      <div className="grid grid-cols-2 gap-1.5">
        {RENDER_PRESETS.map((p) => {
          const active = resolutionPreset === p.id;
          return (
            <button
              key={p.id}
              onClick={() => onResolutionPresetChange(p.id)}
              className={`p-2 rounded-lg border text-left bg-transparent transition-colors ${
                active
                  ? 'border-white neon-cyan'
                  : 'border-white/35 neon-ui hover:border-white/75'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-[10.5px]">{p.title}</span>
                <span
                  className={`text-[9px] px-1 rounded border ${
                    active ? 'border-white neon-green' : 'border-white/35 opacity-70'
                  }`}
                >
                  {p.tag}
                </span>
              </div>
              <div className="text-[9px] opacity-75 mt-0.5 leading-snug">{p.subtitle}</div>
            </button>
          );
        })}
      </div>

      {/* Optimization & Shadow Switches */}
      <div className="bg-transparent p-2 rounded-lg border border-white/40 space-y-1.5">
        <div className="text-[10.5px] font-semibold neon-green flex items-center gap-1">
          <Sparkles className="w-3 h-3" /> Speed &amp; Polygon Guard
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={onToggleAutoOptimize}
            className={`min-h-[28px] px-2 rounded border bg-transparent text-[10px] font-semibold flex items-center justify-center gap-1 ${
              autoOptimizeHighPoly ? 'border-white neon-green' : 'border-white/35 neon-ui opacity-75'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>Auto-Optimize: {autoOptimizeHighPoly ? 'ON' : 'OFF'}</span>
          </button>
          <button
            onClick={onToggleShadows}
            className={`min-h-[28px] px-2 rounded border bg-transparent text-[10px] font-semibold flex items-center justify-center gap-1 ${
              shadowsEnabled ? 'border-white neon-cyan' : 'border-white/35 neon-ui opacity-75'
            }`}
          >
            <Sun className="w-3 h-3" />
            <span>Shadows: {shadowsEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>
        <p className="text-[9.5px] neon-ui/75 leading-snug">
          Auto-Optimize removes hidden duplicate mesh corners on heavy models so dance motion stays smooth.
        </p>
      </div>

      {/* Live Viewport Performance Readout */}
      <div className="bg-transparent p-2 rounded-lg border border-zinc-300/45 space-y-1.5">
        <div className="flex items-center justify-between text-[10.5px] font-semibold neon-pink">
          <span className="flex items-center gap-1">
            <Activity className="w-3 h-3" /> Live Viewport Readout
          </span>
          <span className="font-mono-tabular neon-green">{stats.fps} FPS</span>
        </div>
        <div className="grid grid-cols-2 gap-1 text-[10px] font-mono-tabular neon-ui">
          <div className="px-2 py-1 rounded border border-white/30">
            Pixel Scale: <span className="neon-cyan">{stats.pixelRatio}x</span>
          </div>
          <div className="px-2 py-1 rounded border border-white/30">
            Draw Calls: <span className="neon-amber">{stats.drawCalls}</span>
          </div>
          <div className="px-2 py-1 rounded border border-white/30">
            Active Polys: <span className="neon-cyan">{stats.activeTriangles.toLocaleString()}</span>
          </div>
          <div className="px-2 py-1 rounded border border-white/30">
            Scene Drawn: <span className="neon-pink">{stats.renderedTriangles.toLocaleString()}</span>
          </div>
        </div>
      </div>

      <button
        onClick={onOpenExportTab}
        className="w-full min-h-[30px] px-2.5 rounded-lg border border-white neon-pink bg-transparent text-[10.5px] font-semibold flex items-center justify-center gap-1.5"
      >
        <Video className="w-3.5 h-3.5" />
        <span>Go to Video Export &amp; Snapshots</span>
      </button>
    </div>
  );
});
