import React, { useEffect, useState } from 'react';
import { Clipboard, Copy, Download, Layers, Plus, RotateCcw, Scissors } from 'lucide-react';
import { ParsedVMD } from '../../types';
import {
  combineVMDClips,
  MotionTrackFilter,
  serializeVMDToBinary,
  sliceVMDRange,
} from '../../mmd/VMDParser';
import { SliderRow } from './SliderRow';

export interface MotionEditorTabProps {
  activeVMD: ParsedVMD | null;
  onApplyEditedVMD: (vmd: ParsedVMD) => void;
  onClearVMD: () => void;
}

const TRACK_FILTERS: { id: MotionTrackFilter; label: string }[] = [
  { id: 'all', label: 'All Tracks' },
  { id: 'upper_body', label: 'Upper Body' },
  { id: 'lower_body', label: 'Lower Body' },
  { id: 'arms', label: 'Arms Only' },
  { id: 'legs', label: 'Legs Only' },
  { id: 'head_morphs', label: 'Head & Face' },
];

export const MotionEditorTab: React.FC<MotionEditorTabProps> = React.memo(
  ({ activeVMD, onApplyEditedVMD, onClearVMD }) => {
    const duration = Math.max(0.5, activeVMD?.duration || 8.0);
    const [trimStart, setTrimStart] = useState(0);
    const [trimEnd, setTrimEnd] = useState(duration);
    const [insertAt, setInsertAt] = useState(0);
    const [trackFilter, setTrackFilter] = useState<MotionTrackFilter>('all');
    const [clipClipboard, setClipClipboard] = useState<ParsedVMD | null>(null);
    const [originalSnapshot, setOriginalSnapshot] = useState<ParsedVMD | null>(null);
    const [statusMsg, setStatusMsg] = useState('');

    useEffect(() => {
      if (activeVMD) {
        setTrimStart(0);
        setTrimEnd(Number(activeVMD.duration.toFixed(2)));
        setInsertAt(0);
        if (!activeVMD.id.startsWith('vmd_slice_') && !activeVMD.id.startsWith('vmd_mix_')) {
          setOriginalSnapshot(activeVMD);
        }
      }
    }, [activeVMD]);

    const handleCopyClipToBuffer = () => {
      if (!activeVMD) return;
      const sliced = sliceVMDRange(activeVMD, trimStart, trimEnd, trackFilter);
      setClipClipboard(sliced);
      setStatusMsg(
        `Copied "${sliced.name}" (${sliced.boneFrames.size} bones, ${sliced.duration.toFixed(2)}s) into clipboard!`
      );
    };

    const handleApplyTrimLive = () => {
      if (!activeVMD) return;
      const sliced = sliceVMDRange(activeVMD, trimStart, trimEnd, trackFilter);
      onApplyEditedVMD(sliced);
      setStatusMsg(`Trimmed live timeline to ${sliced.duration.toFixed(2)}s (${trackFilter}).`);
    };

    const handlePasteCombine = (mode: 'append' | 'layer' | 'insert_at') => {
      if (!activeVMD || !clipClipboard) return;
      const mixed = combineVMDClips(activeVMD, clipClipboard, mode, insertAt);
      onApplyEditedVMD(mixed);
      setStatusMsg(
        mode === 'append'
          ? `Appended clipboard clip after end -> total ${mixed.duration.toFixed(2)}s.`
          : mode === 'layer'
            ? `Layered clipboard tracks over active motion cleanly.`
            : `Inserted clipboard clip at ${insertAt.toFixed(2)}s -> total ${mixed.duration.toFixed(2)}s.`
      );
    };

    const handleRevertOriginal = () => {
      if (!originalSnapshot) return;
      onApplyEditedVMD(originalSnapshot);
      setStatusMsg(`Restored original motion "${originalSnapshot.name}".`);
    };

    const handleExportBinaryVMD = () => {
      const target = activeVMD || clipClipboard;
      if (!target) return;
      const binaryBuffer = serializeVMDToBinary(target);
      const blob = new Blob([binaryBuffer], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const safeName = (target.name || 'custom_motion').replace(/[^a-z0-9_\-.]+/gi, '_');
      const a = document.createElement('a');
      a.href = url;
      a.download = safeName.endsWith('.vmd') ? safeName : `${safeName}.vmd`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setStatusMsg(
        `Exported binary VMD (${(binaryBuffer.byteLength / 1024).toFixed(1)} KB): ${a.download}`
      );
    };

    return (
      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between pb-1.5 border-b border-white/30">
          <div>
            <h3 className="font-bold neon-cyan uppercase tracking-wider text-[11px]">
              Experimental VMD Motion Editor
            </h3>
            <p className="text-[9.5px] neon-ui/75">
              Cut time ranges or body parts, paste/combine clips, and export real .vmd binary files
            </p>
          </div>
          {activeVMD && (
            <button
              onClick={onClearVMD}
              className="min-h-[22px] px-2 rounded border border-zinc-300/75 neon-pink text-[9.5px] font-semibold"
            >
              Unload
            </button>
          )}
        </div>

        {!activeVMD ? (
          <div className="p-3 text-center bg-transparent rounded-lg border border-white/35 neon-ui text-[10.5px]">
            No VMD motion loaded. Load a VMD dance or "Model Walk" in the Import tab first.
          </div>
        ) : (
          <div className="space-y-2">
            {/* Loaded Clip Info & Track Filter */}
            <div className="bg-transparent p-2 rounded-lg border border-white/45 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold neon-cyan truncate">{activeVMD.name}</span>
                <span className="font-mono-tabular text-[10px] neon-amber shrink-0">
                  {activeVMD.duration.toFixed(2)}s · {activeVMD.boneFrames.size}b
                </span>
              </div>

              <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
                {TRACK_FILTERS.map((tf) => (
                  <button
                    key={tf.id}
                    onClick={() => setTrackFilter(tf.id)}
                    className={`shrink-0 min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent ${
                      trackFilter === tf.id
                        ? 'border-white neon-pink'
                        : 'border-white/30 neon-ui'
                    }`}
                  >
                    {tf.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Cut Range Sliders */}
            <div className="bg-transparent p-2 rounded-lg border border-white/45 space-y-2">
              <SliderRow
                label="Cut Start Time"
                description="Metaphor: Left scissor mark — chooses the exact second where your clip starts."
                value={trimStart}
                defaultValue={0}
                min={0}
                max={Math.max(0.25, duration - 0.25)}
                step={0.05}
                unit="s"
                onChange={(v) => setTrimStart(Math.min(v, trimEnd - 0.2))}
              />
              <SliderRow
                label="Cut End Time"
                description="Metaphor: Right scissor mark — chooses where your copied or trimmed clip stops."
                value={trimEnd}
                defaultValue={Number(duration.toFixed(2))}
                min={0.25}
                max={duration}
                step={0.05}
                unit="s"
                rose
                onChange={(v) => setTrimEnd(Math.max(v, trimStart + 0.2))}
              />

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  onClick={handleCopyClipToBuffer}
                  className="min-h-[26px] px-2 rounded bg-transparent border border-white neon-cyan text-[10px] font-semibold flex items-center justify-center gap-1"
                >
                  <Copy className="w-3 h-3" /> Cut to Clipboard
                </button>
                <button
                  onClick={handleApplyTrimLive}
                  className="min-h-[26px] px-2 rounded bg-transparent border border-white neon-pink text-[10px] font-semibold flex items-center justify-center gap-1"
                >
                  <Scissors className="w-3 h-3" /> Trim Active Live
                </button>
              </div>
            </div>

            {/* Paste / Combine Clipboard */}
            <div className="bg-transparent p-2 rounded-lg border border-white/45 space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold neon-green text-[10.5px] flex items-center gap-1 truncate">
                  <Clipboard className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {clipClipboard
                      ? `Clipboard: ${clipClipboard.name} (${clipClipboard.duration.toFixed(1)}s)`
                      : 'Clipboard Empty (Tap "Cut to Clipboard" above)'}
                  </span>
                </span>
              </div>

              {clipClipboard && (
                <>
                  <SliderRow
                    label="Insert / Overlay Time"
                    description="Metaphor: Places the copied dance move at this exact second inside the current timeline."
                    value={insertAt}
                    defaultValue={0}
                    min={0}
                    max={duration}
                    step={0.1}
                    unit="s"
                    onChange={setInsertAt}
                  />
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      onClick={() => handlePasteCombine('append')}
                      className="min-h-[24px] px-1.5 rounded border border-white neon-green text-[9.5px] font-semibold flex items-center justify-center gap-0.5"
                    >
                      <Plus className="w-2.5 h-2.5" /> Append
                    </button>
                    <button
                      onClick={() => handlePasteCombine('layer')}
                      className="min-h-[24px] px-1.5 rounded border border-white neon-cyan text-[9.5px] font-semibold flex items-center justify-center gap-0.5"
                      title="Mix upper/lower body tracks on top of active dance"
                    >
                      <Layers className="w-2.5 h-2.5" /> Mix Layer
                    </button>
                    <button
                      onClick={() => handlePasteCombine('insert_at')}
                      className="min-h-[24px] px-1.5 rounded border border-white/80 neon-amber text-[9.5px] font-semibold"
                    >
                      Insert @{insertAt.toFixed(1)}s
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Export Real Binary VMD & Revert */}
            <div className="grid grid-cols-2 gap-1.5">
              {originalSnapshot && (
                <button
                  onClick={handleRevertOriginal}
                  className="min-h-[28px] px-2 rounded bg-transparent border border-zinc-400/80 neon-amber text-[10px] font-semibold flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Revert Original
                </button>
              )}
              <button
                onClick={handleExportBinaryVMD}
                className={`min-h-[28px] px-2 rounded bg-transparent border border-white neon-green text-[10px] font-semibold flex items-center justify-center gap-1 ${
                  originalSnapshot ? '' : 'col-span-2'
                }`}
              >
                <Download className="w-3 h-3" /> Export Binary .VMD
              </button>
            </div>

            {statusMsg && (
              <div className="text-[9.5px] neon-green border border-white/60 rounded px-2 py-1 break-words">
                {statusMsg}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
);
