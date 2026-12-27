import type { AppSettings, DisplayInfo, LiveSystemState, VisibilityMode } from '../types/notch';
import { PREVIEW_DISPLAYS } from '../data/defaults';

const STORAGE_KEY = 'coconotch_settings_v1';
const LEGACY_STORAGE_KEY = 'novanotch_settings_v2';

export const isElectron = typeof window !== 'undefined' && Boolean(window.novaElectron?.isElectron);

export async function loadSettings(): Promise<Partial<AppSettings> | null> {
  if (isElectron && window.novaElectron) {
    const remote = await window.novaElectron.readSettings();
    if (remote && Array.isArray(remote.enabledPanels) && 'closedBar' in remote) {
      return remote;
    }
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<AppSettings>) : null;
  } catch {
    return null;
  }
}

export async function persistSettings(settings: AppSettings): Promise<void> {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {}
  if (isElectron && window.novaElectron) {
    await window.novaElectron.saveSettings(settings);
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (isElectron && window.novaElectron) {
    await window.novaElectron.writeClipboardText(text);
    return true;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export async function openExternalOrApp(target: string): Promise<boolean> {
  if (isElectron && window.novaElectron) {
    return window.novaElectron.openPath(target);
  }
  if (/^https?:\/\//i.test(target)) {
    window.open(target, '_blank', 'noopener,noreferrer');
    return true;
  }
  return false;
}

export function setMouseIgnore(ignore: boolean) {
  if (isElectron && window.novaElectron) {
    window.novaElectron.setIgnoreMouseEvents(ignore);
  }
}

export function setWindowFocusable(focusable: boolean) {
  if (isElectron && window.novaElectron?.setFocusable) {
    window.novaElectron.setFocusable(focusable);
  }
}

export function setNativeUiActive(active: boolean) {
  if (isElectron && window.novaElectron?.setUiActive) {
    window.novaElectron.setUiActive(active);
  }
}

export function syncSettingsWindowBg(bgHex: string) {
  if (isElectron && window.novaElectron?.syncSettingsTheme) {
    window.novaElectron.syncSettingsTheme(bgHex);
  }
}

export function syncVisibilityToTray(mode: VisibilityMode) {
  if (isElectron && window.novaElectron) {
    window.novaElectron.setVisibilityMode(mode);
  }
}

export async function getDisplays(): Promise<DisplayInfo[]> {
  if (isElectron && window.novaElectron?.getDisplays) {
    try {
      const list = await window.novaElectron.getDisplays();
      if (Array.isArray(list) && list.length > 0) return list;
    } catch {}
  }
  return PREVIEW_DISPLAYS;
}

export function subscribeDisplays(cb: (displays: DisplayInfo[]) => void): () => void {
  if (isElectron && window.novaElectron?.onDisplaysUpdated) {
    return window.novaElectron.onDisplaysUpdated(cb);
  }
  return () => {};
}

export function computeHealthScore(s: LiveSystemState): number {
  const cpuScore = Math.max(15, 100 - s.cpu * 0.65);
  const ramScore = Math.max(15, 100 - Math.max(0, s.ramPercent - 30) * 1.15);
  const batScore = s.hasBattery ? Math.max(30, s.batteryPercent + 12) : 100;
  return Math.min(100, Math.round(cpuScore * 0.4 + ramScore * 0.4 + batScore * 0.2));
}
