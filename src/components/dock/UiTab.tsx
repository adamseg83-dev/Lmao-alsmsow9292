import React from 'react';
import { Columns2, Rows2 } from 'lucide-react';
import { UiHudSettings, UiLayoutOrientation } from '../../types';
import { SliderRow } from './SliderRow';

export interface UiTabProps {
  uiSettings: UiHudSettings;
  onUiSettingsChange: (next: UiHudSettings) => void;
}

export const UiTab: React.FC<UiTabProps> = React.memo(({ uiSettings, onUiSettingsChange }) => {
  const setLayout = (uiLayout: UiLayoutOrientation) => {
    onUiSettingsChange({
      ...uiSettings,
      presetId: 'bw_elegant',
      uiLayout,
    });
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="pb-1.5 border-b border-white/15">
        <h3 className="font-semibold text-white uppercase tracking-[0.14em] text-[11px]">
          UI Settings
        </h3>
        <p className="text-[9.5px] text-zinc-400">Black &amp; White ELEGANT</p>
      </div>

      {/* 1. UI Size */}
      <div className="p-2.5 rounded-lg border border-white/20 bg-zinc-950/60 space-y-2">
        <SliderRow
          label="UI Size"
          description="Scale the dock and controls to fit your phone screen cleanly."
          value={uiSettings.uiScale}
          defaultValue={0.8}
          min={0.55}
          max={1.1}
          step={0.05}
          unit="x"
          onChange={(v) =>
            onUiSettingsChange({
              ...uiSettings,
              presetId: 'bw_elegant',
              uiScale: v,
            })
          }
        />
      </div>

      {/* 2. Background Opacity */}
      <div className="p-2.5 rounded-lg border border-white/20 bg-zinc-950/60 space-y-2">
        <SliderRow
          label="Background Opacity"
          description="Adjust obsidian backdrop transparency behind the panels."
          value={Math.round(uiSettings.panelBgOpacity * 100)}
          defaultValue={78}
          min={0}
          max={95}
          step={5}
          unit="%"
          onChange={(v) =>
            onUiSettingsChange({
              ...uiSettings,
              presetId: 'bw_elegant',
              panelBgOpacity: v / 100,
            })
          }
        />
      </div>

      {/* 3. UI Layout: Vertical UI or Horizontal UI */}
      <div className="p-2.5 rounded-lg border border-white/20 bg-zinc-950/60 space-y-2">
        <div className="text-[11px] font-semibold text-white">UI Layout</div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setLayout('vertical')}
            className={`min-h-[34px] px-2.5 rounded-md border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              uiSettings.uiLayout === 'vertical'
                ? 'bg-white text-zinc-950 border-white'
                : 'bg-transparent text-zinc-200 border-white/25 hover:border-white/60'
            }`}
          >
            <Rows2 className="w-3.5 h-3.5" />
            <span>Vertical UI</span>
          </button>
          <button
            type="button"
            onClick={() => setLayout('horizontal')}
            className={`min-h-[34px] px-2.5 rounded-md border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              uiSettings.uiLayout === 'horizontal'
                ? 'bg-white text-zinc-950 border-white'
                : 'bg-transparent text-zinc-200 border-white/25 hover:border-white/60'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>Horizontal UI</span>
          </button>
        </div>
      </div>
    </div>
  );
});
