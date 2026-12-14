import React from 'react';
import {
  Box,
  Copy,
  Eye,
  EyeOff,
  Layers,
  Music,
  Plus,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import {
  BuiltinMotionPreset,
  CachedAssetEntry,
  ImportedAudioTrack,
  ParsedVMD,
  SceneCharacterSummary,
} from '../../types';
import { translateMMDName } from '../../mmd/AutoTranslator';
import { SliderRow } from './SliderRow';

export interface ImportTabProps {
  cast: SceneCharacterSummary[];
  activeCharacterId: string;
  importMode: 'replace' | 'add';
  activeBuiltinModel: 'aria_idol' | 'luna_cyber' | 'custom';
  activeVMD: ParsedVMD | null;
  audioTrack: ImportedAudioTrack | null;
  audioVolume: number;
  audioOffset: number;
  lipSync: boolean;
  importStatus: string;
  cachedAssets: CachedAssetEntry[];
  importedStageName: string | null;
  onImportModeChange: (mode: 'replace' | 'add') => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onUploadCameraFiles: (files: FileList | File[]) => void;
  onUploadStageFiles: (files: FileList | File[]) => void;
  onClearStageProp: () => void;
  onSelectBuiltinModel: (v: 'aria_idol' | 'luna_cyber') => void;
  onAddBuiltinModel: (v: 'aria_idol' | 'luna_cyber') => void;
  onSelectBuiltinVMD: (preset: BuiltinMotionPreset) => void;
  onClearVMD: () => void;
  onSelectCharacter: (id: string) => void;
  onCloneCharacter: (id: string) => void;
  onToggleCharacterVisible: (id: string, visible: boolean) => void;
  onRemoveCharacter: (id: string) => void;
  onVolumeChange: (v: number) => void;
  onAudioOffsetChange: (sec: number) => void;
  onToggleLipSync: () => void;
  studioBeatEnabled: boolean;
  onRemoveAudio: () => void;
  onToggleStudioBeat: () => void;
  onLoadCachedAsset: (entry: CachedAssetEntry) => void;
  onDeleteCachedAsset: (id: string) => void;
}

export const ImportTab: React.FC<ImportTabProps> = React.memo((props) => {
  const {
    cast,
    activeCharacterId,
    importMode,
    activeBuiltinModel,
    activeVMD,
    audioTrack,
    audioVolume,
    audioOffset,
    lipSync,
    importStatus,
    cachedAssets,
    importedStageName,
    onImportModeChange,
    onUploadFiles,
    onUploadCameraFiles,
    onUploadStageFiles,
    onClearStageProp,
    onSelectBuiltinModel,
    onAddBuiltinModel,
    onSelectBuiltinVMD,
    onClearVMD,
    onSelectCharacter,
    onCloneCharacter,
    onToggleCharacterVisible,
    onRemoveCharacter,
    onVolumeChange,
    onAudioOffsetChange,
    onToggleLipSync,
    studioBeatEnabled,
    onRemoveAudio,
    onToggleStudioBeat,
    onLoadCachedAsset,
    onDeleteCachedAsset,
  } = props;

  return (
    <div className="flex flex-col gap-2">
      {/* 01. CHARACTER MODELS */}
      <div className="bg-transparent p-2 rounded-lg border border-white/55 space-y-1.5">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 text-[11px] neon-cyan font-bold">
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>01. Character Models ({cast.length})</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onImportModeChange('replace')}
              className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent ${
                importMode === 'replace'
                  ? 'border-white neon-cyan'
                  : 'border-white/35 neon-ui'
              }`}
            >
              Replace
            </button>
            <button
              onClick={() => onImportModeChange('add')}
              className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-0.5 ${
                importMode === 'add'
                  ? 'border-white neon-pink'
                  : 'border-white/35 neon-ui'
              }`}
            >
              <Plus className="w-2.5 h-2.5" />
              <span>Add</span>
            </button>
          </div>
        </div>

        <label className="w-full min-h-[30px] px-2.5 rounded-lg bg-transparent border border-white/85 flex items-center justify-between gap-2 cursor-pointer text-[11px] font-semibold neon-cyan">
          <span className="flex items-center gap-1.5">
            <Box className="w-3.5 h-3.5 shrink-0" />
            <span>{importMode === 'add' ? 'Add Model (.pmx / .pmd / .zip)' : 'Import Model (.pmx / .pmd / .zip)'}</span>
          </span>
          <span className="text-[10px]">Browse</span>
          <input
            type="file"
            multiple
            accept=".pmx,.pmd,.zip,.png,.jpg,.jpeg,.webp,.bmp,.tga"
            onChange={(e) => {
              if (e.target.files?.length) onUploadFiles(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>

        <div className="grid grid-cols-2 gap-1">
          <div className="flex gap-1">
            <button
              onClick={() => onSelectBuiltinModel('aria_idol')}
              className={`flex-1 min-h-[26px] px-2 rounded text-[10.5px] font-semibold text-left truncate border bg-transparent ${
                activeBuiltinModel === 'aria_idol'
                  ? 'border-white neon-cyan'
                  : 'border-white/35 neon-ui'
              }`}
            >
              Aria (Idol)
            </button>
            <button
              onClick={() => onAddBuiltinModel('aria_idol')}
              title="Add Aria to stage"
              className="min-h-[26px] px-1.5 rounded bg-transparent border border-zinc-300/80 neon-pink text-[9.5px] font-semibold flex items-center shrink-0"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
          <div className="flex gap-1">
            <button
              onClick={() => onSelectBuiltinModel('luna_cyber')}
              className={`flex-1 min-h-[26px] px-2 rounded text-[10.5px] font-semibold text-left truncate border bg-transparent ${
                activeBuiltinModel === 'luna_cyber'
                  ? 'border-white neon-cyan'
                  : 'border-white/35 neon-ui'
              }`}
            >
              Luna (Cyber)
            </button>
            <button
              onClick={() => onAddBuiltinModel('luna_cyber')}
              title="Add Luna to stage"
              className="min-h-[26px] px-1.5 rounded bg-transparent border border-zinc-300/80 neon-pink text-[9.5px] font-semibold flex items-center shrink-0"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* 02. DANCE MOTIONS (.VMD) */}
      <div className="bg-transparent p-2 rounded-lg border border-zinc-300/55 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold neon-pink">
          <span className="truncate flex items-center gap-1">
            <Video className="w-3.5 h-3.5 shrink-0" />
            <span>02. Motion ({activeVMD ? translateMMDName(activeVMD.name, 'Motion') : 'None'})</span>
          </span>
          {activeVMD && (
            <button onClick={onClearVMD} className="neon-pink underline shrink-0 ml-2 text-[10px] bg-transparent">
              Stop
            </button>
          )}
        </div>

        <label className="w-full min-h-[30px] px-2.5 rounded-lg bg-transparent border border-zinc-300/85 flex items-center justify-between gap-2 cursor-pointer text-[11px] font-semibold neon-pink">
          <span className="flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5 shrink-0" />
            <span>Import Dance / Motion (.vmd / .zip)</span>
          </span>
          <span className="text-[10px]">Browse</span>
          <input
            type="file"
            multiple
            accept=".vmd,.zip"
            onChange={(e) => {
              if (e.target.files?.length) onUploadFiles(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>

        <label className="w-full min-h-[30px] px-2.5 rounded-lg bg-transparent border border-white/75 flex items-center justify-between gap-2 cursor-pointer text-[11px] font-semibold neon-cyan">
          <span className="flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5 shrink-0" />
            <span>
              Import Camera Motion (.vmd) {activeVMD?.hasCamera ? '✓' : ''}
            </span>
          </span>
          <span className="text-[10px]">Browse</span>
          <input
            type="file"
            multiple
            accept=".vmd,.zip"
            onChange={(e) => {
              if (e.target.files?.length) onUploadCameraFiles(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>

        <button
          onClick={() => onSelectBuiltinVMD('model_walk')}
          className={`w-full min-h-[26px] px-2 rounded text-[10.5px] font-semibold truncate border bg-transparent ${
            activeVMD?.id === 'builtin_model_walk'
              ? 'border-white neon-pink'
              : 'border-white/35 neon-ui'
          }`}
        >
          Built-In: Model Walk Loop
        </button>
      </div>

      {/* 03. STAGE 3D PROPS & ENVIRONMENTS */}
      <div className="bg-transparent p-2 rounded-lg border border-white/55 space-y-1.5">
        <div className="flex items-center justify-between gap-1 text-[11px] font-bold neon-green">
          <span className="flex items-center gap-1 truncate">
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>03. 3D Stage Prop</span>
          </span>
          {importedStageName && (
            <button
              onClick={onClearStageProp}
              className="min-h-[20px] px-1.5 rounded text-[9.5px] border border-zinc-300/80 neon-pink bg-transparent flex items-center gap-0.5 shrink-0"
            >
              <Trash2 className="w-2.5 h-2.5" /> Clear Stage
            </button>
          )}
        </div>
        <label className="w-full min-h-[30px] px-2.5 rounded-lg bg-transparent border border-white/85 flex items-center justify-between gap-2 cursor-pointer text-[11px] font-semibold neon-green">
          <span className="flex items-center gap-1.5 truncate">
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {importedStageName ? `Stage: ${importedStageName}` : 'Import Stage (.glb / .obj / .pmx / .zip)'}
            </span>
          </span>
          <span className="text-[10px] shrink-0">Browse</span>
          <input
            type="file"
            multiple
            accept=".glb,.gltf,.obj,.pmx,.pmd,.zip,.png,.jpg,.jpeg,.webp,.bmp,.tga"
            onChange={(e) => {
              if (e.target.files?.length) onUploadStageFiles(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>
      </div>

      {/* 04. AUDIO & LIP-SYNC */}
      <div className="flex flex-col gap-2 bg-transparent p-2 rounded-lg border border-zinc-400/55">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <Music className="w-3.5 h-3.5 neon-amber shrink-0" />
            <span className="text-[11px] font-bold neon-amber truncate">
              04. {audioTrack ? audioTrack.name : studioBeatEnabled ? 'Studio Beat' : 'No Audio'}
            </span>
          </div>
          {audioTrack ? (
            <button
              onClick={onRemoveAudio}
              title="Stop & remove loaded song"
              className="min-h-[20px] px-1.5 rounded text-[9.5px] font-semibold border border-zinc-300/85 neon-pink bg-transparent flex items-center gap-0.5 shrink-0"
            >
              <Trash2 className="w-2.5 h-2.5" />
              <span>Remove</span>
            </button>
          ) : (
            <button
              onClick={onToggleStudioBeat}
              className={`min-h-[20px] px-1.5 rounded text-[9.5px] font-semibold border bg-transparent shrink-0 ${
                studioBeatEnabled ? 'border-white neon-green' : 'border-white/35 neon-ui opacity-70'
              }`}
            >
              {studioBeatEnabled ? 'Beat ON' : 'Beat OFF'}
            </button>
          )}
          <button
            onClick={onToggleLipSync}
            className={`min-h-[20px] px-1.5 rounded text-[9.5px] font-semibold border bg-transparent shrink-0 ${
              lipSync ? 'border-white neon-pink' : 'border-white/35 neon-ui opacity-70'
            }`}
          >
            LipSync
          </button>
        </div>

        <label className="w-full min-h-[28px] px-2.5 rounded-lg bg-transparent border border-zinc-400/80 flex items-center justify-between gap-2 cursor-pointer text-[10.5px] font-semibold neon-amber">
          <span className="flex items-center gap-1.5">
            <Music className="w-3 h-3 shrink-0" />
            <span>Import Music (.mp3 / .wav / .m4a)</span>
          </span>
          <span className="text-[9.5px]">Browse</span>
          <input
            type="file"
            accept=".mp3,.wav,.ogg,.m4a,.aac,.flac,.webm,.opus"
            onChange={(e) => {
              if (e.target.files?.length) onUploadFiles(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>

        <SliderRow
          label="Audio Volume"
          description="Metaphor: Like your phone speaker knob — sets music loudness during playback."
          value={Math.round(audioVolume * 100)}
          defaultValue={85}
          min={0}
          max={100}
          step={5}
          unit="%"
          onChange={(pct) => onVolumeChange(Number((pct / 100).toFixed(2)))}
        />
        <SliderRow
          label="Audio Sync Offset"
          description="Metaphor: Like nudging subtitles earlier or later so dance steps land cleanly on the beat."
          value={audioOffset}
          defaultValue={0}
          min={-0.5}
          max={0.5}
          step={0.05}
          unit="s"
          rose
          onChange={onAudioOffsetChange}
        />
      </div>

      {/* ON STAGE CAST QUICK LIST */}
      {cast.length > 0 && (
        <div className="bg-transparent p-2 rounded-lg border border-white/45 space-y-1">
          <div className="text-[10.5px] font-semibold neon-cyan">Active Stage Cast</div>
          <div className="flex flex-col gap-1">
            {cast.map((c, idx) => {
              const isSelected = c.id === activeCharacterId;
              return (
                <div
                  key={c.id}
                  className={`flex items-center justify-between gap-1.5 rounded border bg-transparent px-2 py-1 ${
                    isSelected ? 'border-white' : 'border-white/35'
                  }`}
                >
                  <button
                    onClick={() => onSelectCharacter(c.id)}
                    className={`text-[10.5px] font-medium truncate text-left flex-1 min-w-0 bg-transparent ${
                      isSelected ? 'neon-cyan' : 'neon-ui'
                    } ${c.visible ? '' : 'opacity-50 line-through'}`}
                  >
                    #{idx + 1} {c.name}
                  </button>
                  <button
                    onClick={() => onToggleCharacterVisible(c.id, !c.visible)}
                    aria-label={c.visible ? `Hide ${c.name}` : `Show ${c.name}`}
                    className="p-0.5 neon-cyan shrink-0 bg-transparent"
                  >
                    {c.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 opacity-60" />}
                  </button>
                  <button
                    onClick={() => onCloneCharacter(c.id)}
                    aria-label={`Clone ${c.name}`}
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
        </div>
      )}

      {importStatus && (
        <div className="text-[10.5px] neon-cyan bg-transparent border border-white/75 rounded px-2 py-1 break-words leading-snug">
          {importStatus}
        </div>
      )}

      {/* Cached Assets Library */}
      {cachedAssets.length > 0 && (
        <div className="space-y-1">
          <div className="text-[10.5px] font-medium neon-cyan">Saved Offline Library</div>
          <div className="flex flex-col gap-1">
            {cachedAssets.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-1.5 bg-transparent px-2 py-1 rounded border border-white/40"
              >
                <button onClick={() => onLoadCachedAsset(item)} className="flex-1 text-left min-w-0 bg-transparent">
                  <div className="text-[10.5px] font-medium neon-ui truncate">
                    {translateMMDName(item.name, item.kind)}
                  </div>
                  <div className="text-[9.5px] neon-cyan font-mono-tabular">
                    {item.kind.toUpperCase()} · {(item.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                  </div>
                </button>
                <button
                  onClick={() => onDeleteCachedAsset(item.id)}
                  aria-label={`Delete ${item.name}`}
                  className="min-w-[26px] min-h-[26px] flex items-center justify-center neon-pink shrink-0 bg-transparent"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
