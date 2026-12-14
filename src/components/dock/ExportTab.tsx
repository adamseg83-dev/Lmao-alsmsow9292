import React, { useRef, useState } from 'react';
import { Download, FileArchive, Image as ImageIcon, Save, ShieldCheck, Upload, Video } from 'lucide-react';
import { VideoExportQuality } from '../../types';

export interface ExportTabProps {
  exportQuality: VideoExportQuality;
  isRecording: boolean;
  recordingSeconds: number;
  transparentSnapshot: boolean;
  exportStatus: string;
  onExportQualityChange: (q: VideoExportQuality) => void;
  onToggleRecording: () => void;
  onToggleTransparentSnapshot: () => void;
  onCapturePNG: () => void;
  onDownloadAPKBundle: () => void;
  onDownloadSourceZip: () => void;
  onSaveAllSettingsNow: () => void;
  onExportSettingsBackup: () => void;
  onImportSettingsBackup: (file: File) => Promise<void>;
}

const VIDEO_PRESETS: { id: VideoExportQuality; label: string }[] = [
  { id: 'hd_1080p_60', label: '1080p 60' },
  { id: 'hd_1080p_30', label: '1080p 30' },
  { id: 'mobile_720p_60', label: '720p 60' },
  { id: 'hd_720p_30', label: '720p 30' },
  { id: 'native_60', label: 'Native 60' },
  { id: 'native_30', label: 'Native 30' },
  { id: 'lite_30', label: 'Lite 30' },
];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const ExportTab: React.FC<ExportTabProps> = React.memo((props) => {
  const {
    exportQuality,
    isRecording,
    recordingSeconds,
    transparentSnapshot,
    exportStatus,
    onExportQualityChange,
    onToggleRecording,
    onToggleTransparentSnapshot,
    onCapturePNG,
    onDownloadAPKBundle,
    onDownloadSourceZip,
    onSaveAllSettingsNow,
    onExportSettingsBackup,
    onImportSettingsBackup,
  } = props;

  const settingsInputRef = useRef<HTMLInputElement>(null);
  const [settingsNotice, setSettingsNotice] = useState<{ text: string; ok: boolean } | null>(null);

  return (
    <div className="flex flex-col gap-2">
      {/* Reworked Video Recorder with All Resolution + 30fps/60fps Presets */}
      <div className="bg-transparent p-2 rounded-lg border border-zinc-300/60 space-y-1.5">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold neon-pink">
            <Video className="w-3.5 h-3.5" />
            <span>Video Recorder Presets</span>
          </div>
          <span className="text-[9.5px] font-mono-tabular neon-cyan">
            {VIDEO_PRESETS.find((v) => v.id === exportQuality)?.label ?? '1080p 60'}
          </span>
        </div>
        <p className="text-[9.5px] neon-ui/75 leading-snug">
          Pick video crispness and framerate (30fps for light files, 60fps for ultra-smooth dance capture).
        </p>
        <div className="grid grid-cols-3 gap-1">
          {VIDEO_PRESETS.map((q) => (
            <button
              key={q.id}
              disabled={isRecording}
              onClick={() => onExportQualityChange(q.id)}
              className={`min-h-[24px] px-1 rounded text-[10px] font-semibold border bg-transparent whitespace-nowrap ${
                exportQuality === q.id
                  ? 'border-white neon-pink'
                  : 'border-white/35 neon-ui hover:border-zinc-300/60'
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>
        <button
          onClick={onToggleRecording}
          className={`min-h-[30px] w-full rounded-lg text-[11px] font-semibold border bg-transparent flex items-center justify-center ${
            isRecording
              ? 'border-white neon-pink neon-frame-anim'
              : 'border-zinc-300/85 neon-pink'
          }`}
        >
          {isRecording ? `Stop Recording (${formatTime(recordingSeconds)})` : 'Start Video Record'}
        </button>
      </div>

      {/* PNG Snapshot */}
      <div className="bg-transparent p-2 rounded-lg border border-white/55 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold neon-cyan">
            <ImageIcon className="w-3.5 h-3.5" />
            <span>High-Res PNG Snapshot</span>
          </div>
          <label className="flex items-center gap-1 text-[10.5px] neon-ui cursor-pointer">
            <input
              type="checkbox"
              checked={transparentSnapshot}
              onChange={onToggleTransparentSnapshot}
              className="accent-[#18ffff] w-3.5 h-3.5"
            />
            <span>Transparent BG</span>
          </label>
        </div>
        <button
          onClick={onCapturePNG}
          className="min-h-[30px] w-full rounded-lg bg-transparent border border-white/85 neon-cyan text-[11px] font-semibold"
        >
          Save PNG Snapshot
        </button>
      </div>

      {/* Save, Export & Import All Studio Settings to Device Storage */}
      <div className="bg-transparent p-2 rounded-lg border border-white/70 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold neon-green">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Settings Save &amp; Backup (.json)</span>
        </div>
        <button
          onClick={() => {
            onSaveAllSettingsNow();
            setSettingsNotice({
              text: `Saved all physics, shaders, stage & render settings (${new Date().toLocaleTimeString()}).`,
              ok: true,
            });
          }}
          className="min-h-[28px] w-full px-2 rounded-md bg-transparent border border-zinc-400/85 neon-amber text-[10px] font-semibold flex items-center justify-center gap-1"
        >
          <Save className="w-3 h-3 shrink-0" />
          <span>Save Changes Now</span>
        </button>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => {
              onExportSettingsBackup();
              setSettingsNotice({ text: 'Exported full settings .json to device.', ok: true });
            }}
            className="min-h-[28px] px-1.5 rounded-md bg-transparent border border-white/85 neon-green text-[10px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Download className="w-3 h-3 shrink-0" />
            <span>Export JSON</span>
          </button>
          <button
            onClick={() => settingsInputRef.current?.click()}
            className="min-h-[28px] px-1.5 rounded-md bg-transparent border border-white/85 neon-cyan text-[10px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Upload className="w-3 h-3 shrink-0" />
            <span>Import JSON</span>
          </button>
          <input
            ref={settingsInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                await onImportSettingsBackup(file);
                setSettingsNotice({ text: `Imported & applied settings from ${file.name}!`, ok: true });
              } catch (err) {
                setSettingsNotice({
                  text: err instanceof Error ? err.message : 'Failed to import settings file.',
                  ok: false,
                });
              }
            }}
          />
        </div>
        {settingsNotice && (
          <div
            className={`text-[9.5px] px-2 py-1 rounded border bg-transparent leading-snug ${
              settingsNotice.ok ? 'border-white/75 neon-green' : 'border-zinc-300/85 neon-pink'
            }`}
          >
            {settingsNotice.text}
          </div>
        )}
      </div>

      {/* App & Source Bundles */}
      <div className="bg-transparent p-2 rounded-lg border border-zinc-400/60 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold neon-amber">
          <FileArchive className="w-3.5 h-3.5" />
          <span>APK Bundle &amp; Source Code</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={onDownloadAPKBundle}
            className="min-h-[28px] rounded-lg bg-transparent border border-white/80 neon-amber text-[10px] font-semibold px-2"
          >
            FreeWebToAPK .ZIP
          </button>
          <button
            onClick={onDownloadSourceZip}
            className="min-h-[28px] rounded-lg bg-transparent border border-white/75 neon-cyan text-[10px] font-semibold px-2"
          >
            Full Source .ZIP
          </button>
        </div>
      </div>

      {exportStatus && (
        <div className="text-[10.5px] neon-cyan bg-transparent border border-white/75 rounded px-2 py-1 break-words leading-snug">
          {exportStatus}
        </div>
      )}
    </div>
  );
});
