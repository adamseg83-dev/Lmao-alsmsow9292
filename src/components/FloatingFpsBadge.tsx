import React, { useEffect, useRef, useState } from 'react';

const POS_STORAGE_KEY = 'mmd_studio_floating_fps_pos_v1';

interface Pos {
  x: number;
  y: number;
}

function getDefaultPos(): Pos {
  if (typeof window === 'undefined') return { x: 12, y: 52 };
  return {
    x: Math.max(12, window.innerWidth - 42),
    y: Math.max(52, window.innerHeight - 38),
  };
}

function clampPos(x: number, y: number): Pos {
  if (typeof window === 'undefined') return { x, y };
  const maxX = Math.max(8, window.innerWidth - 36);
  const maxY = Math.max(8, window.innerHeight - 28);
  return {
    x: Math.max(8, Math.min(maxX, x)),
    y: Math.max(8, Math.min(maxY, y)),
  };
}

function loadSavedPos(): Pos {
  try {
    const raw = localStorage.getItem(POS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Pos>;
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        return clampPos(parsed.x, parsed.y);
      }
    }
  } catch {
    // ignore storage read error
  }
  return getDefaultPos();
}

export interface FloatingFpsBadgeProps {
  fpsTextRef: React.RefObject<HTMLSpanElement | null>;
  fpsBarRef?: React.RefObject<HTMLDivElement | null>;
  initialFps?: number;
  hudScale: number;
  resetTrigger: number;
}

export const FloatingFpsBadge: React.FC<FloatingFpsBadgeProps> = React.memo(
  ({ fpsTextRef, fpsBarRef, initialFps = 60, hudScale, resetTrigger }) => {
    const [pos, setPos] = useState<Pos>(() => loadSavedPos());
    const dragRef = useRef<{
      pointerId: number;
      startClientX: number;
      startClientY: number;
      originX: number;
      originY: number;
    } | null>(null);

    useEffect(() => {
      if (resetTrigger > 0) {
        const def = getDefaultPos();
        setPos(def);
        try {
          localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(def));
        } catch {
          // ignore
        }
      }
    }, [resetTrigger]);

    useEffect(() => {
      const onResize = () => {
        setPos((prev) => clampPos(prev.x, prev.y));
      };
      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    }, []);

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        originX: pos.x,
        originY: pos.y,
      };
    };

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      const next = clampPos(
        d.originX + (e.clientX - d.startClientX),
        d.originY + (e.clientY - d.startClientY)
      );
      setPos(next);
    };

    const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      dragRef.current = null;
      const finalPos = clampPos(
        d.originX + (e.clientX - d.startClientX),
        d.originY + (e.clientY - d.startClientY)
      );
      setPos(finalPos);
      try {
        localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(finalPos));
      } catch {
        // ignore
      }
    };

    const pct = Math.max(8, Math.min(100, Math.round((initialFps / 60) * 100)));

    return (
      <div
        role="status"
        aria-label="Draggable FPS counter"
        title="Drag to move FPS counter"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{
          left: pos.x,
          top: pos.y,
          transform: `scale(${hudScale})`,
          transformOrigin: 'top left',
        }}
        className="fixed z-30 inline-flex flex-col items-end gap-0.5 px-1.5 py-1 rounded border border-white/20 bg-zinc-950/70 cursor-grab active:cursor-grabbing select-none touch-none pointer-events-auto"
      >
        <div className="flex items-baseline gap-1 leading-none">
          <span
            ref={fpsTextRef}
            className="font-mono-tabular text-[12px] font-bold leading-none text-white neon-live"
          >
            {Math.round(initialFps)}
          </span>
          <span className="text-[8px] font-semibold tracking-wider text-zinc-400">FPS</span>
        </div>
        <div className="w-9 h-[2.5px] rounded-full bg-white/15 overflow-hidden">
          <div
            ref={fpsBarRef}
            style={{ width: `${pct}%` }}
            className="h-full rounded-full bg-white fps-bar-fill"
          />
        </div>
      </div>
    );
  }
);
