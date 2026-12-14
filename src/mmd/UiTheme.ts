import { UiHudSettings, UiLayoutOrientation } from '../types';

export const DEFAULT_UI_HUD_SETTINGS: UiHudSettings = {
  presetId: 'bw_elegant',
  uiScale: 0.8,
  uiLayout: 'vertical',
  panelBgOpacity: 0.78,
  // Fixed Black & White ELEGANT monochrome tokens
  textColor: '#f5f5f5',
  accentColor: '#ffffff',
  secondaryColor: '#d4d4d8',
  textGlow: 0,
  textShadowDepth: 1.0,
  neonStrength: 0.55,
  panelBgColor: '#09090b',
  panelBlur: 0,
  borderOpacity: 0.28,
  panelRadius: 12,
  hudScale: 0.8,
  floatingPauseOpacity: 0.92,
  neonPulseEnabled: false,
  neonPulseSpeed: 0.75,
  showTopStats: true,
};

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : fallback;
}

export function sanitizeUiHudSettings(
  raw: Partial<UiHudSettings> | undefined,
  fallback: UiHudSettings = DEFAULT_UI_HUD_SETTINGS
): UiHudSettings {
  const uiScale = raw && typeof raw === 'object'
    ? clampNum(raw.uiScale ?? raw.hudScale, 0.55, 1.15, fallback.uiScale)
    : fallback.uiScale;
  const panelBgOpacity = raw && typeof raw === 'object'
    ? clampNum(raw.panelBgOpacity, 0, 0.95, fallback.panelBgOpacity)
    : fallback.panelBgOpacity;
  const uiLayout: UiLayoutOrientation =
    raw && typeof raw === 'object' && (raw.uiLayout === 'vertical' || raw.uiLayout === 'horizontal')
      ? raw.uiLayout
      : fallback.uiLayout;

  return {
    ...DEFAULT_UI_HUD_SETTINGS,
    uiScale,
    hudScale: uiScale,
    uiLayout,
    panelBgOpacity,
  };
}

const appliedRootVars = new Map<string, string>();
let lastPulseAttr = '';

function setRootVar(root: HTMLElement, name: string, value: string): void {
  if (appliedRootVars.get(name) === value) return;
  appliedRootVars.set(name, value);
  root.style.setProperty(name, value);
}

export function setUiSliderDragging(_dragging: boolean): void {
  // Static GPU-only CSS variables require no JS frame loop pause.
}

export function applyUiHudCssVars(s: UiHudSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const hudAlpha = Math.max(s.panelBgOpacity, 0.52);

  setRootVar(root, '--ui-text-color', '#f5f5f5');
  setRootVar(root, '--ui-accent-color', '#ffffff');
  setRootVar(root, '--ui-accent-rgb', '255, 255, 255');
  setRootVar(root, '--ui-secondary-color', '#d4d4d8');
  setRootVar(root, '--ui-secondary-rgb', '212, 212, 216');
  setRootVar(root, '--ui-text-glow', '0');
  setRootVar(root, '--ui-text-shadow', '1');
  setRootVar(root, '--ui-neon-strong', '0.55');
  setRootVar(root, '--ui-panel-bg', `rgba(9, 9, 11, ${s.panelBgOpacity})`);
  setRootVar(root, '--ui-hud-bg', `rgba(9, 9, 11, ${hudAlpha})`);
  setRootVar(root, '--ui-border-opacity', '0.26');
  setRootVar(root, '--ui-panel-radius', '12px');
  setRootVar(root, '--ui-hud-scale', String(s.uiScale));
  setRootVar(root, '--ui-pulse-duration', '4.2s');

  if (lastPulseAttr !== 'off') {
    lastPulseAttr = 'off';
    root.setAttribute('data-neon-pulse', 'off');
  }
}

export function syncUiThemeEffects(s: UiHudSettings): void {
  applyUiHudCssVars(s);
}
