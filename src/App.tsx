import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDays,
  Cpu,
  FolderUp,
  Music2,
  Pin,
  Search,
  Settings,
  SlidersHorizontal,
  Smile,
} from 'lucide-react';
import type {
  AppSettings,
  BuddyMood,
  ClipboardItem,
  DisplayInfo,
  LiveSystemState,
  NotificationItem,
  PanelId,
  ReminderItem,
  ShelfItem,
  WeatherData,
} from './types/notch';
import {
  DEFAULT_SETTINGS,
  INITIAL_CLIPBOARD,
  INITIAL_NOTIFICATIONS,
  PREVIEW_DISPLAYS,
  PREVIEW_LIVE_STATE,
} from './data/defaults';
import { getThemeById } from './data/themes';
import { getAffectionLevel, PANEL_LABELS } from './data/i18n';
import { fetchWeather } from './services/weatherService';
import { extractDominantAccent } from './services/artPalette';
import {
  copyToClipboard,
  getDisplays,
  isElectron,
  loadSettings,
  openExternalOrApp,
  persistSettings,
  setMouseIgnore,
  setNativeUiActive,
  setWindowFocusable,
  subscribeDisplays,
  syncSettingsWindowBg,
  syncVisibilityToTray,
} from './services/platformBridge';
import { useTrailingThrottle } from './hooks/useTrailingThrottle';
import { NotchBuddy } from './components/NotchBuddy';
import { EdgeHudControl } from './components/EdgeHudControl';
import { SeasonalOverlay } from './components/SeasonalOverlay';
import { DesktopSimulator } from './components/DesktopSimulator';
import { SettingsWindow, type SettingsTabId } from './components/SettingsWindow';
import { AudioVisualizer, MediaControlPanel, type MediaSubPanel } from './components/panels/MediaControlPanel';
import { NectarControlsPanel, type ControlSubView } from './components/panels/NectarControlsPanel';
import { CompactCalendarTimerPanel } from './components/panels/CompactCalendarTimerPanel';
import { CompactShelfClipPanel } from './components/panels/CompactShelfClipPanel';
import {
  CompactEmojiPanel,
  CompactLauncherPanel,
  CompactStatusPanel,
} from './components/panels/OptionalPanels';

// Nectar critically damped spring so width, height & radius settle together cleanly
const SHELL_SPRING = { type: 'spring' as const, stiffness: 400, damping: 40 };

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '0, 0, 0';
  return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
}

function isBrightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return true;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 148;
}

function BatteryGlyph({ level, charging }: { level: number; charging: boolean }) {
  const pct = Math.max(0, Math.min(100, level));
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      <svg width="20" height="10" viewBox="0 0 20 10" fill="none">
        <rect x="1" y="1" width="15" height="8" rx="2.2" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.1" />
        <path d="M18 3.5V6.5" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.3" strokeLinecap="round" />
        <rect
          x="2.8"
          y="2.7"
          width={Math.max(1, (pct / 100) * 11.4)}
          height="4.6"
          rx="1"
          fill={charging ? '#32D74B' : pct <= 20 ? '#FF453A' : 'currentColor'}
        />
      </svg>
    </div>
  );
}

const PANEL_ICONS: Record<PanelId, React.ReactNode> = {
  media: <Music2 size={12} />,
  controls: <SlidersHorizontal size={12} />,
  calendar: <CalendarDays size={12} />,
  shelf: <FolderUp size={12} />,
  emoji: <Smile size={12} />,
  launcher: <Search size={12} />,
  status: <Cpu size={12} />,
};

export function App() {
  const urlParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const windowMode = urlParams.get('window');
  const isSettingsOnlyWindow = windowMode === 'settings';
  const isEdgeHudWindow = windowMode === 'edge-hud';
  const edgeHudKind: 'volume' | 'brightness' = urlParams.get('kind') === 'brightness' ? 'brightness' : 'volume';
  const initialSettingsTab = (urlParams.get('tab') as SettingsTabId) || 'modules';

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [live, setLive] = useState<LiveSystemState>(PREVIEW_LIVE_STATE);
  const [displays, setDisplays] = useState<DisplayInfo[]>(PREVIEW_DISPLAYS);
  const [expanded, setExpanded] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [activePanel, setActivePanel] = useState<PanelId>('media');
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [mediaSubPanel, setMediaSubPanel] = useState<MediaSubPanel>('none');
  const [musicAccent, setMusicAccent] = useState<string>('#f59e0b');
  const [ccSubView, setCcSubView] = useState<ControlSubView>('main');
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [nowTick, setNowTick] = useState(() => new Date());

  // Local states
  const [dndOn, setDndOn] = useState(false);
  const [nightLight, setNightLight] = useState(false);
  const [keepAwake, setKeepAwake] = useState(false);
  const [windowOverlap, setWindowOverlap] = useState(false);
  const [sensorHover, setSensorHover] = useState(false);
  const [dropActive, setDropActive] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [petSignal, setPetSignal] = useState(0);

  // Collections
  const [shelf, setShelf] = useState<ShelfItem[]>([]);
  const [clipboard, setClipboard] = useState<ClipboardItem[]>(INITIAL_CLIPBOARD);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [weather, setWeather] = useState<WeatherData>({
    city: 'İstanbul',
    temp: 16,
    code: 2,
    conditionTr: 'Parçalı Bulutlu',
    conditionEn: 'Partly Cloudy',
    high: 19,
    low: 11,
    forecast: [],
  });

  const hoverCloseTimer = useRef<number | null>(null);
  const hoverOpenTimer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);
  const dismissedNotifIds = useRef<Set<string>>(new Set());
  const settingsRef = useRef<AppSettings>(settings);
  settingsRef.current = settings;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 1900);
  }, []);

  const pushNotification = useCallback(
    (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'> & { id?: string; timestamp?: number; read?: boolean }) => {
      const next: NotificationItem = {
        id: item.id || `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        app: item.app,
        title: item.title,
        body: item.body,
        timestamp: item.timestamp ?? Date.now(),
        read: item.read ?? false,
        category: item.category ?? 'system',
      };
      setNotifications((prev) => {
        if (dismissedNotifIds.current.has(next.id)) return prev;
        if (prev.some((x) => x.id === next.id)) return prev;
        return [next, ...prev].slice(0, 30);
      });
    },
    []
  );

  const mergeIncomingNotifications = useCallback((incoming?: LiveSystemState['notifications']) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return;
    setNotifications((prev) => {
      const existingIds = new Set(prev.map((x) => x.id));
      const fresh: NotificationItem[] = incoming
        .filter((n) => n && n.id && !existingIds.has(n.id) && !dismissedNotifIds.current.has(n.id))
        .map((n) => ({
          id: n.id,
          app: n.app,
          title: n.title,
          body: n.body,
          timestamp: n.timestamp,
          read: false,
          category: 'app',
        }));
      if (fresh.length === 0) return prev;
      return [...fresh, ...prev].slice(0, 30);
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next: AppSettings = {
        ...prev,
        ...patch,
        closedBar: { ...prev.closedBar, ...(patch.closedBar || {}) },
        buddy: { ...prev.buddy, ...(patch.buddy || {}) },
        customTheme: { ...prev.customTheme, ...(patch.customTheme || {}) },
      };
      persistSettings(next);
      return next;
    });
  }, []);

  const handlePetBuddy = useCallback(
    (combo: number) => {
      const current = settingsRef.current;
      const buddyName = current.buddy.name?.trim() || 'Coco';
      const prevCount = current.buddy.petCount || 0;
      const nextCount = prevCount + 1;
      const prevTier = getAffectionLevel(prevCount, current.language);
      const nextTier = getAffectionLevel(nextCount, current.language);

      const nextSettings: AppSettings = {
        ...current,
        buddy: { ...current.buddy, petCount: nextCount },
      };
      settingsRef.current = nextSettings;
      setSettings(nextSettings);
      persistSettings(nextSettings);

      if (nextTier.level > prevTier.level) {
        const title = current.language === 'tr' ? `${buddyName} seviye atladı!` : `${buddyName} leveled up!`;
        const body =
          current.language === 'tr'
            ? `Bağ seviyeniz artık Seviye ${nextTier.level}: ${nextTier.title} ♥`
            : `Bond level is now Lv.${nextTier.level}: ${nextTier.title} ♥`;
        pushNotification({ app: buddyName, title, body, category: 'buddy' });
        showToast(`${title} (${nextTier.title})`);
      } else if (combo === 3) {
        showToast(current.language === 'tr' ? `${buddyName} çok mutlu oldu! ♥` : `${buddyName} is thrilled! ♥`);
      }
    },
    [pushNotification, showToast]
  );

  // Load initial settings & sync live across dual Electron windows
  useEffect(() => {
    loadSettings().then((saved) => {
      if (saved) {
        setSettings((prev) => ({
          ...prev,
          ...saved,
          closedBar: { ...prev.closedBar, ...(saved.closedBar || {}) },
          buddy: { ...prev.buddy, ...(saved.buddy || {}) },
          customTheme: { ...prev.customTheme, ...(saved.customTheme || {}) },
        }));
      }
    });

    let unsubDisplays = () => {};
    getDisplays().then((list) => {
      if (Array.isArray(list) && list.length > 0) setDisplays(list);
    });
    unsubDisplays = subscribeDisplays((list) => {
      if (Array.isArray(list) && list.length > 0) setDisplays(list);
    });

    if (isElectron && window.novaElectron) {
      window.novaElectron.getSystemSnapshot().then((snap) => {
        if (snap) {
          setLive((prev) => ({ ...prev, ...snap }));
          mergeIncomingNotifications(snap.notifications);
        }
      });
      const unsubState = window.novaElectron.onLiveState((snap) => {
        setLive((prev) => ({ ...prev, ...snap }));
        mergeIncomingNotifications(snap.notifications);
        if (typeof snap.overlapTop === 'boolean') setWindowOverlap(snap.overlapTop);
      });
      const unsubSettings = window.novaElectron.onSettingsUpdated((next) => {
        setSettings(next);
      });
      const unsubClip = window.novaElectron.onClipboardChange((text) => {
        setClipboard((prev) => [
          { id: `c-${Date.now()}`, text, type: /^https?:\/\//i.test(text) ? 'url' : 'text', pinned: false, timestamp: Date.now() },
          ...prev.filter((x) => x.text !== text).slice(0, 24),
        ]);
      });
      const unsubMode = window.novaElectron.onTrayModeChange((mode) => {
        updateSettings({ visibilityMode: mode });
      });
      return () => {
        unsubDisplays();
        unsubState();
        unsubSettings();
        unsubClip();
        unsubMode();
      };
    }
    return () => {
      unsubDisplays();
    };
  }, [updateSettings, mergeIncomingNotifications]);

  // Keep native host polling cadence aligned with expanded/collapsed UI state
  useEffect(() => {
    if (!isSettingsOnlyWindow && !isEdgeHudWindow) {
      setNativeUiActive(expanded);
    }
  }, [expanded, isSettingsOnlyWindow, isEdgeHudWindow]);

  // Keep notch non-focusable on Win11 DWM to eliminate top white frame; enable focus only when typing
  useEffect(() => {
    if (isSettingsOnlyWindow || isEdgeHudWindow) return;
    const isEditable = (el: EventTarget | null) =>
      el instanceof HTMLElement &&
      (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
    const onFocusIn = (e: FocusEvent) => {
      if (isEditable(e.target)) setWindowFocusable(true);
    };
    const onFocusOut = (e: FocusEvent) => {
      if (!isEditable(e.relatedTarget)) setWindowFocusable(false);
    };
    window.addEventListener('focusin', onFocusIn);
    window.addEventListener('focusout', onFocusOut);
    return () => {
      window.removeEventListener('focusin', onFocusIn);
      window.removeEventListener('focusout', onFocusOut);
    };
  }, [isSettingsOnlyWindow, isEdgeHudWindow]);

  // Keep activePanel valid if user hides a module in Separate Settings Window
  useEffect(() => {
    if (settings.enabledPanels.length > 0 && !settings.enabledPanels.includes(activePanel)) {
      setActivePanel(settings.enabledPanels[0]);
    }
  }, [settings.enabledPanels, activePanel]);

  // Sync native flags (main notch window only)
  useEffect(() => {
    if (!isSettingsOnlyWindow && !isEdgeHudWindow && isElectron && window.novaElectron) {
      window.novaElectron.setContentProtection(settings.screenCaptureStealth);
      window.novaElectron.setKeepAwake(keepAwake);
      syncVisibilityToTray(settings.visibilityMode);
    }
  }, [settings.screenCaptureStealth, settings.visibilityMode, keepAwake, isSettingsOnlyWindow, isEdgeHudWindow]);

  // Apply active theme tokens (all 28 themes + custom studio + synchronized Settings window!)
  const activeTheme = useMemo(() => getThemeById(settings.themeId), [settings.themeId]);
  const effectiveSeasonal = settings.customTheme.enabled ? settings.customTheme.seasonal : activeTheme.seasonal || 'none';
  const effectiveTexture = settings.customTheme.enabled ? settings.customTheme.texture : activeTheme.texture || 'clean';

  useEffect(() => {
    const r = document.documentElement.style;
    const t = activeTheme.tokens;
    const ct = settings.customTheme;
    const bg = ct.enabled ? ct.bg : t.bg;
    const opacity = ct.enabled ? ct.opacity : t.opacity;
    const accent = ct.enabled ? ct.accent : t.accent;
    const rgb = hexToRgb(accent);
    const isLight = ct.enabled ? isBrightHex(bg) : Boolean(t.isLight);
    const swBg = isLight ? t.surface : bg;
    const swTitlebar = isLight ? bg : t.surface;

    r.setProperty('--notch-bg', bg);
    r.setProperty('--notch-bg-rgba', `rgba(${hexToRgb(bg)}, ${opacity})`);
    r.setProperty('--notch-surface', t.surface);
    r.setProperty('--notch-card', t.card);
    r.setProperty('--notch-hover', t.hover);
    r.setProperty('--notch-text', ct.enabled ? ct.text : t.text);
    r.setProperty('--notch-text-dim', t.textDim);
    r.setProperty('--notch-muted', t.muted);
    r.setProperty('--notch-accent', accent);
    r.setProperty('--notch-accent-soft', `rgba(${rgb}, 0.17)`);
    r.setProperty('--notch-border', t.border);
    r.setProperty('--notch-rim', t.rim);
    r.setProperty('--notch-blur', `${ct.enabled ? ct.blur : t.blur}px`);
    r.setProperty('--notch-glow', String(t.glow));

    // Settings window theme synchronization
    r.setProperty('--sw-bg', swBg);
    r.setProperty('--sw-titlebar', swTitlebar);
    r.setProperty('--sw-sidebar', t.surface);
    r.setProperty('--sw-card', t.card);
    r.setProperty('--sw-accent-fg', isBrightHex(accent) ? '#0b0c10' : '#ffffff');
    r.setProperty('--sw-toggle-off', isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.14)');
    r.setProperty(
      '--sw-shadow',
      isLight ? '0 22px 60px rgba(15, 23, 42, 0.24)' : '0 26px 68px rgba(0, 0, 0, 0.62)'
    );
    document.documentElement.dataset.themeMode = isLight ? 'light' : 'dark';
    if (isSettingsOnlyWindow || !isElectron) {
      syncSettingsWindowBg(swBg);
    }
  }, [activeTheme, settings.customTheme, isSettingsOnlyWindow]);

  // Smart Clock Timer: 1s only when seconds/timer/preview-media needs it, else 10s to save battery
  const anyMediaPlaying = live.mediaSessions.some((m) => m.isPlaying);
  useEffect(() => {
    const fastTick = settings.showSeconds || timerRunning || (!isElectron && anyMediaPlaying);
    const intervalMs = fastTick ? 1000 : 10000;
    const id = window.setInterval(() => {
      setNowTick(new Date());
      if (timerRunning) {
        setTimerSeconds((s) => (s > 1 ? s - 1 : 0));
      }
      if (!isElectron && anyMediaPlaying) {
        setLive((prev) => ({
          ...prev,
          mediaSessions: prev.mediaSessions.map((m) =>
            m.isPlaying && m.durationSec > 0
              ? { ...m, positionSec: (m.positionSec + 1) % m.durationSec }
              : m
          ),
        }));
      }
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [settings.showSeconds, timerRunning, anyMediaPlaying]);

  // Fire timer completion notification cleanly outside interval updater
  useEffect(() => {
    if (timerRunning && timerSeconds === 0) {
      setTimerRunning(false);
      const title = settings.language === 'tr' ? 'Zamanlayıcı tamamlandı!' : 'Timer finished!';
      const body =
        settings.language === 'tr' ? 'Odak süreniz doldu. Kısa bir mola verebilirsiniz.' : 'Your focus session is up. Time for a short break.';
      pushNotification({ app: 'CocoNotch', title, body, category: 'reminder' });
      showToast(title);
    }
  }, [timerRunning, timerSeconds, settings.language, pushNotification, showToast]);

  // Fetch Weather once if enabled on closed bar
  useEffect(() => {
    if (settings.closedBar.showWeather) {
      fetchWeather(settings.weatherCity, settings.weatherLat, settings.weatherLon).then(setWeather);
    }
  }, [settings.closedBar.showWeather, settings.weatherCity, settings.weatherLat, settings.weatherLon]);

  // Zero-latency optimistic slider handlers with Nectar 40ms trailing throttle
  const sendVolumeThrottled = useTrailingThrottle((v: number) => {
    if (isElectron && window.novaElectron) window.novaElectron.setVolume(v);
  }, 40);
  const handleVolumeChange = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(v)));
    setLive((p) => ({ ...p, volume: clamped, muted: clamped === 0 }));
    sendVolumeThrottled(clamped);
  }, [sendVolumeThrottled]);

  const sendBrightnessThrottled = useTrailingThrottle((v: number) => {
    if (isElectron && window.novaElectron) {
      window.novaElectron.setBrightness(v, settingsRef.current.brightnessHudDisplayId);
    }
  }, 40);
  const handleBrightnessChange = useCallback((v: number) => {
    const clamped = Math.max(5, Math.min(100, Math.round(v)));
    setLive((p) => ({ ...p, brightness: clamped }));
    sendBrightnessThrottled(clamped);
  }, [sendBrightnessThrottled]);

  const sendAppVolThrottled = useTrailingThrottle((pid: number, v: number) => {
    if (isElectron && window.novaElectron) window.novaElectron.setAppVolume(pid, v);
  }, 40);
  const handleAppVolumeChange = useCallback((pid: number, v: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(v)));
    setLive((p) => ({
      ...p,
      audioSessions: p.audioSessions.map((a) => (a.pid === pid ? { ...a, volume: clamped, muted: clamped === 0 } : a)),
    }));
    sendAppVolThrottled(pid, clamped);
  }, [sendAppVolThrottled]);

  const handleAppMuteToggle = (pid: number, muted: boolean) => {
    setLive((p) => ({
      ...p,
      audioSessions: p.audioSessions.map((a) => (a.pid === pid ? { ...a, muted } : a)),
    }));
    if (isElectron && window.novaElectron) window.novaElectron.setAppMute(pid, muted);
  };

  const handleSelectOutputDevice = (id: string) => {
    setLive((p) => ({
      ...p,
      outputDevices: p.outputDevices.map((d) => ({ ...d, isDefault: d.id === id })),
    }));
    if (isElectron && window.novaElectron) window.novaElectron.setAudioDevice(id);
  };

  const handleMediaCommand = (action: 'playpause' | 'next' | 'prev' | 'seek', positionSec?: number) => {
    const current = live.mediaSessions[activeMediaIdx] || live.mediaSessions[0];
    if (!current) return;
    if (action === 'playpause') {
      setLive((p) => ({
        ...p,
        mediaSessions: p.mediaSessions.map((m) => (m.id === current.id ? { ...m, isPlaying: !m.isPlaying } : m)),
      }));
    } else if (action === 'seek' && typeof positionSec === 'number') {
      setLive((p) => ({
        ...p,
        mediaSessions: p.mediaSessions.map((m) => (m.id === current.id ? { ...m, positionSec } : m)),
      }));
    } else if (action === 'next' || action === 'prev') {
      if (!isElectron && live.mediaSessions.length > 1) {
        setActiveMediaIdx((i) => (i + (action === 'next' ? 1 : -1) + live.mediaSessions.length) % live.mediaSessions.length);
      }
    }
    if (isElectron && window.novaElectron) {
      window.novaElectron.mediaCommand(action, { sessionId: current.id, positionSec });
    }
  };

  const openSettings = () => {
    if (isElectron && window.novaElectron) {
      window.novaElectron.openSettingsWindow('modules');
    } else {
      setSettingsModalOpen(true);
    }
  };

  const handleToggleMasterMute = () => {
    const next = !live.muted;
    setLive((p) => ({ ...p, muted: next }));
    if (isElectron && window.novaElectron) window.novaElectron.setMute(next);
  };

  // Standalone Separate Settings Window render mode (Electron ?window=settings)
  if (isSettingsOnlyWindow) {
    return (
      <SettingsWindow
        settings={settings}
        displays={displays}
        onUpdateSettings={updateSettings}
        onPetBuddy={handlePetBuddy}
        initialTab={initialSettingsTab}
        onToast={showToast}
      />
    );
  }

  // Standalone Edge-Docked Volume / Brightness HUD window (Electron ?window=edge-hud&kind=...)
  if (isEdgeHudWindow) {
    const isVol = edgeHudKind === 'volume';
    return (
      <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
        <EdgeHudControl
          kind={edgeHudKind}
          side={isVol ? settings.volumeHudSide : settings.brightnessHudSide}
          value={isVol ? live.volume : live.brightness}
          muted={isVol ? live.muted : false}
          powerSaver={settings.powerSaver}
          onChange={isVol ? handleVolumeChange : handleBrightnessChange}
          onToggleMute={isVol ? handleToggleMasterMute : undefined}
          onMouseIgnoreChange={setMouseIgnore}
        />
      </div>
    );
  }

  // Active media & Buddy mood
  const activeMedia = live.mediaSessions[activeMediaIdx] || live.mediaSessions[0] || null;
  const anyPlaying = Boolean(activeMedia?.isPlaying);
  const effectiveThemeAccent = settings.customTheme.enabled ? settings.customTheme.accent : activeTheme.tokens.accent;

  useEffect(() => {
    let cancelled = false;
    const fallback = activeMedia?.accent || effectiveThemeAccent;
    extractDominantAccent(activeMedia?.thumbnail, fallback, Boolean(activeTheme.tokens.isLight)).then((hex) => {
      if (!cancelled) setMusicAccent(hex);
    });
    return () => { cancelled = true; };
  }, [activeMedia?.thumbnail, activeMedia?.accent, effectiveThemeAccent, activeTheme.tokens.isLight]);

  useEffect(() => {
    if (!expanded) {
      setMediaSubPanel('none');
      setCcSubView('main');
    }
  }, [expanded]);

  useEffect(() => {
    if (live.mediaSessions.length === 0) {
      setActiveMediaIdx(0);
    } else if (activeMediaIdx >= live.mediaSessions.length) {
      setActiveMediaIdx(0);
    }
  }, [live.mediaSessions.length, activeMediaIdx]);

  const buddyMood: BuddyMood = dndOn
    ? 'sleeping'
    : live.cpu >= 85
      ? 'sweating'
      : live.hasBattery && live.batteryPercent <= 18 && !live.batteryCharging
        ? 'dizzy'
        : anyPlaying
          ? 'vibing'
          : timerRunning
            ? 'focus'
            : live.batteryCharging && live.batteryPercent < 100
              ? 'charging'
              : 'happy';

  // Visibility modes (Zero floating CPU/RAM/GPU strip anywhere!)
  const hiddenBySmart = settings.visibilityMode === 'smart' && windowOverlap && !sensorHover && !expanded && !pinned;
  const hiddenByPeek = settings.visibilityMode === 'peek' && !sensorHover && !expanded && !pinned;
  const hiddenByFs = live.fullscreen && settings.hideInFullscreen && !expanded;
  const isTucked = hiddenBySmart || hiddenByPeek || hiddenByFs;

  const isCompactMediaMode = expanded && activePanel === 'media' && Boolean(activeMedia);
  const showClosedMedia = settings.closedBar.showMedia && Boolean(activeMedia);

  // Compact Nectar-inspired dynamic sizing (left 5-bar viz + center clock/date/buddy + right 24px cover)
  const idleWidth = showClosedMedia
    ? 148 +
      (settings.closedBar.showClock ? 44 : 0) +
      (settings.closedBar.showDate ? 64 : 0) +
      (settings.closedBar.showBuddy && settings.buddy.enabled ? 32 : 0)
    : 156 +
      (settings.closedBar.showDate ? 56 : 0) +
      (settings.closedBar.showBuddy && settings.buddy.enabled ? 32 : 0) +
      (settings.closedBar.showWeather ? 40 : 0) +
      (settings.closedBar.showBattery && live.hasBattery ? 26 : 0);

  const getExpandedSize = (): { w: number; h: number } => {
    switch (activePanel) {
      case 'media':
        if (!activeMedia) return { w: 346, h: 196 };
        if (mediaSubPanel === 'mixer') return { w: 364, h: 294 };
        if (mediaSubPanel === 'devices') return { w: 346, h: 274 };
        if (mediaSubPanel === 'volume') return { w: 346, h: 198 };
        return { w: 346, h: 154 };
      case 'controls':
        return { w: 386, h: 312 };
      case 'calendar':
        return { w: 404, h: 250 };
      case 'shelf':
        return { w: 364, h: 198 };
      case 'emoji':
        return { w: 364, h: 228 };
      case 'launcher':
        return { w: 382, h: 208 };
      case 'status':
        return { w: 364, h: 164 };
      default:
        return { w: 346, h: 154 };
    }
  };

  const target = expanded ? getExpandedSize() : { w: idleWidth, h: 38 };

  const switchPanel = (pid: PanelId) => {
    setActivePanel(pid);
    setMediaSubPanel('none');
    setCcSubView('main');
  };

  const handleNextPanel = () => {
    if (settings.enabledPanels.length <= 1) return;
    const idx = settings.enabledPanels.indexOf(activePanel);
    const next = settings.enabledPanels[(idx + 1) % settings.enabledPanels.length];
    switchPanel(next);
  };

  const handleEnter = () => {
    setSensorHover(true);
    setMouseIgnore(false);
    if (hoverCloseTimer.current) window.clearTimeout(hoverCloseTimer.current);
    if (settings.triggerMode === 'hover' && !expanded) {
      hoverOpenTimer.current = window.setTimeout(() => setExpanded(true), 70);
    }
  };

  const handleLeave = () => {
    if (hoverOpenTimer.current) window.clearTimeout(hoverOpenTimer.current);
    setSensorHover(false);
    if (!pinned && !contextMenu) {
      hoverCloseTimer.current = window.setTimeout(() => {
        setExpanded(false);
        setMouseIgnore(true);
      }, 210);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (!expanded && settings.scrollChangesVolume) {
      e.preventDefault();
      handleVolumeChange((live.muted ? 0 : live.volume) + (e.deltaY < 0 ? 4 : -4));
    } else if (expanded && settings.enabledPanels.length > 1) {
      const idx = settings.enabledPanels.indexOf(activePanel);
      const next = (idx + (e.deltaY > 0 || e.deltaX > 0 ? 1 : -1) + settings.enabledPanels.length) % settings.enabledPanels.length;
      switchPanel(settings.enabledPanels[next]);
    }
  };

  const clockStr = nowTick.toLocaleTimeString(settings.language === 'tr' ? 'tr-TR' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: settings.showSeconds ? '2-digit' : undefined,
    hour12: !settings.clock24h,
  });
  const dateStr = nowTick.toLocaleDateString(settings.language === 'tr' ? 'tr-TR' : 'en-US', {
    day: 'numeric',
    month: 'short',
  });

  const handleAddFiles = (files: FileList) => {
    Array.from(files).forEach((f) => {
      setShelf((p) => [{ id: `sh-${Date.now()}-${Math.random()}`, name: f.name, size: f.size, kind: f.type.startsWith('image/') ? 'image' : 'file', timestamp: Date.now() }, ...p]);
    });
    showToast(`${files.length} dosya rafa eklendi`);
  };

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }} onClick={() => setContextMenu(null)}>
      {!isElectron && (
        <DesktopSimulator
          language={settings.language}
          live={live}
          onWindowOverlapChange={setWindowOverlap}
          onOpenSettings={openSettings}
        />
      )}

      {/* Browser Preview Only: Edge Volume / Brightness Hover HUDs (Electron renders them in dedicated edge-docked windows) */}
      {!isElectron && (() => {
        const volOn = settings.edgeVolumeHud;
        const brOn = settings.edgeBrightnessHud;
        const primaryId = displays.find((d) => d.isPrimary)?.id || displays[0]?.id || 'primary';
        const resolvedVolMon = settings.volumeHudDisplayId === 'primary' ? primaryId : settings.volumeHudDisplayId;
        const resolvedBrMon = settings.brightnessHudDisplayId === 'primary' ? primaryId : settings.brightnessHudDisplayId;
        const stacked = volOn && brOn && resolvedVolMon === resolvedBrMon && settings.volumeHudSide === settings.brightnessHudSide;
        return (
          <>
            {volOn && (
              <EdgeHudControl
                kind="volume"
                side={settings.volumeHudSide}
                value={live.volume}
                muted={live.muted}
                stackedSlot={stacked ? 'top' : 'single'}
                powerSaver={settings.powerSaver}
                onChange={handleVolumeChange}
                onToggleMute={handleToggleMasterMute}
              />
            )}
            {brOn && (
              <EdgeHudControl
                kind="brightness"
                side={settings.brightnessHudSide}
                value={live.brightness}
                stackedSlot={stacked ? 'bottom' : 'single'}
                powerSaver={settings.powerSaver}
                onChange={handleBrightnessChange}
              />
            )}
          </>
        );
      })()}

      {isTucked && (
        <div className="notch-sensor-strip" onMouseEnter={handleEnter} onMouseLeave={handleLeave}>
          <div className="notch-sensor-line" />
        </div>
      )}

      {/* Main Nectar-Inspired Compact Notch */}
      <div className="notch-stage">
        <div
          className="notch-anchor"
          style={{
            marginTop: settings.shape === 'pill' ? 8 : 0,
            marginLeft: settings.offsetX,
            transform: settings.scale !== 1 ? `scale(${settings.scale})` : undefined,
            transformOrigin: 'top center',
          }}
        >
          <AnimatePresence>
            {!isTucked && (
              <motion.div
                key="nectar-shell"
                className={`nectar-shell shape-${settings.shape} texture-${effectiveTexture} ${expanded ? 'expanded' : ''} ${isCompactMediaMode ? 'compact-media-mode' : ''} ${settings.powerSaver ? 'power-saver' : ''}`}
                style={{ '--music-accent': musicAccent } as React.CSSProperties}
                initial={{ opacity: 0, y: -14, width: idleWidth, height: 38 }}
                animate={{ opacity: 1, y: 0, width: target.w, height: target.h }}
                exit={{ opacity: 0, y: -18 }}
                transition={SHELL_SPRING}
                onMouseEnter={handleEnter}
                onMouseLeave={handleLeave}
                onWheel={handleWheel}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setContextMenu({ x: e.clientX, y: e.clientY });
                }}
                onDragOver={(e) => { e.preventDefault(); setDropActive(true); }}
                onDragLeave={() => setDropActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDropActive(false);
                  if (e.dataTransfer.files?.length) {
                    handleAddFiles(e.dataTransfer.files);
                    switchPanel('shelf');
                    setExpanded(true);
                  }
                }}
              >
                <div className="nectar-bg-clip">
                  <div className="notch-ambient-glow" />
                  {!isTucked && !settings.powerSaver && <SeasonalOverlay effect={effectiveSeasonal} />}
                </div>

                <div className="nectar-inner">
                  {dropActive && (
                    <div className="notch-drop-overlay">
                      {settings.language === 'tr' ? 'Dosyayı rafa bırak!' : 'Drop onto shelf!'}
                    </div>
                  )}

                  {/* Persistent Header / Closed Idle Bar — Hidden only in Compact Media Expanded mode so Nectar 3-row player breathes cleanly */}
                  {!isCompactMediaMode && (
                    <div
                      className="nectar-top-row"
                      onClick={() => {
                        if (settings.triggerMode === 'click' || !expanded) setExpanded((v) => !v);
                      }}
                    >
                      <div className="top-side">
                        {!expanded ? (
                          showClosedMedia ? (
                            <AudioVisualizer playing={anyPlaying} />
                          ) : settings.closedBar.showWeather ? (
                            <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--notch-text-dim)' }}>{weather.temp}°</span>
                          ) : (
                            <span className="notch-mini-dot" />
                          )
                        ) : (
                          <span className="panel-label-chip">{PANEL_LABELS[activePanel][settings.language]}</span>
                        )}
                      </div>

                      <div className="top-center">
                        {settings.closedBar.showClock && (
                          <span className="notch-clock">{clockStr}</span>
                        )}
                        {!expanded && settings.closedBar.showDate && (
                          <>
                            {settings.closedBar.showClock && <span className="closed-divider" aria-hidden="true" />}
                            <span className="notch-date-mini">{dateStr}</span>
                          </>
                        )}
                        {settings.buddy.enabled && (expanded ? settings.buddy.showInExpanded : settings.closedBar.showBuddy) && (
                          <NotchBuddy
                            settings={settings.buddy}
                            mood={buddyMood}
                            containerWidth={target.w}
                            isCollapsed={!expanded}
                            language={settings.language}
                            petSignal={petSignal}
                            paused={isTucked || settings.powerSaver}
                            onPet={handlePetBuddy}
                            inline
                          />
                        )}
                      </div>

                      <div className="top-side right">
                        {!expanded ? (
                          showClosedMedia && activeMedia ? (
                            <button
                              type="button"
                              className="closed-art-wrap"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMediaCommand('playpause');
                              }}
                              onDoubleClick={(e) => {
                                e.stopPropagation();
                                handleMediaCommand('next');
                              }}
                              title={
                                settings.language === 'tr'
                                  ? `${activeMedia.title} (Tıkla: Oynat/Duraklat)`
                                  : `${activeMedia.title} (Click: Play/Pause)`
                              }
                            >
                              <span
                                className="closed-art-glow"
                                style={{ background: musicAccent }}
                              />
                              <span
                                className="closed-art-box"
                                style={{
                                  background: activeMedia.thumbnail
                                    ? '#000'
                                    : `linear-gradient(135deg, ${musicAccent}, #181a20)`,
                                }}
                              >
                                {activeMedia.thumbnail ? (
                                  <img src={activeMedia.thumbnail} alt="" draggable={false} />
                                ) : (
                                  <Music2 size={12} color="#fff" />
                                )}
                              </span>
                            </button>
                          ) : (
                            settings.closedBar.showBattery && live.hasBattery && (
                              <BatteryGlyph level={live.batteryPercent} charging={live.batteryCharging} />
                            )
                          )
                        ) : (
                          <>
                            <button
                              type="button"
                              className={`top-icon-btn ${pinned ? 'active' : ''}`}
                              onClick={(e) => { e.stopPropagation(); setPinned((p) => !p); }}
                              title={settings.language === 'tr' ? 'Sabitle' : 'Pin open'}
                            >
                              <Pin size={12} />
                            </button>
                            <button
                              type="button"
                              className="top-icon-btn"
                              onClick={(e) => { e.stopPropagation(); openSettings(); }}
                              title={settings.language === 'tr' ? 'Ayarlar Penceresi' : 'Open Settings Window'}
                            >
                              <Settings size={12} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Expanded Compact Panel Body */}
                  <AnimatePresence mode="wait">
                    {expanded && (
                      <motion.div
                        key={activePanel}
                        className={`nectar-body ${isCompactMediaMode ? 'compact-media' : ''}`}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.14 }}
                      >
                        {activePanel === 'media' && (
                          <MediaControlPanel
                            language={settings.language}
                            sessions={live.mediaSessions}
                            activeIdx={activeMediaIdx}
                            onSelectSession={setActiveMediaIdx}
                            onCommand={handleMediaCommand}
                            onFocusSource={(id) => isElectron && window.novaElectron?.focusMediaApp(id)}
                            volume={live.volume}
                            muted={live.muted}
                            onVolumeChange={handleVolumeChange}
                            onToggleMute={() => {
                              const next = !live.muted;
                              setLive((p) => ({ ...p, muted: next }));
                              if (isElectron && window.novaElectron) window.novaElectron.setMute(next);
                            }}
                            audioSessions={live.audioSessions}
                            outputDevices={live.outputDevices}
                            onAppVolumeChange={handleAppVolumeChange}
                            onAppMuteToggle={handleAppMuteToggle}
                            onSelectOutputDevice={handleSelectOutputDevice}
                            onNextPanel={handleNextPanel}
                            subPanel={mediaSubPanel}
                            onSubPanelChange={setMediaSubPanel}
                            onOpenExternal={(u) => openExternalOrApp(u)}
                            onRefreshMedia={
                              isElectron && window.novaElectron?.refreshMedia
                                ? () => window.novaElectron?.refreshMedia?.()
                                : undefined
                            }
                            paused={!expanded || settings.powerSaver}
                          />
                        )}
                        {activePanel === 'controls' && (
                          <NectarControlsPanel
                            language={settings.language}
                            subView={ccSubView}
                            onSubViewChange={setCcSubView}
                            wifiOn={live.wifiOn}
                            wifiName={live.wifiName}
                            bluetoothOn={live.bluetoothOn}
                            dndOn={dndOn}
                            nightLight={nightLight}
                            keepAwake={keepAwake}
                            micMuted={live.micMuted}
                            volume={live.volume}
                            muted={live.muted}
                            brightness={live.brightness}
                            audioSessions={live.audioSessions}
                            outputDevices={live.outputDevices}
                            notifications={notifications}
                            onMarkAllRead={() =>
                              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                            }
                            onDismissNotification={(id) => {
                              dismissedNotifIds.current.add(id);
                              setNotifications((prev) => prev.filter((n) => n.id !== id));
                            }}
                            onClearNotifications={() => {
                              setNotifications((prev) => {
                                prev.forEach((n) => dismissedNotifIds.current.add(n.id));
                                return [];
                              });
                            }}
                            onTestNotification={() => {
                              const buddyName = settings.buddy.name?.trim() || 'Coco';
                              pushNotification({
                                app: buddyName,
                                title: settings.language === 'tr' ? 'Test Bildirimi' : 'Test Notification',
                                body:
                                  settings.language === 'tr'
                                    ? `${buddyName} merhaba diyor! Bildirim merkezi hazır.`
                                    : `${buddyName} says hi! Notification center is ready.`,
                                category: 'buddy',
                              });
                              showToast(settings.language === 'tr' ? 'Test bildirimi eklendi' : 'Test notification added');
                            }}
                            onToggleWifi={() => {
                              const next = !live.wifiOn;
                              setLive((p) => ({ ...p, wifiOn: next }));
                              if (isElectron && window.novaElectron) window.novaElectron.setWifi(next);
                            }}
                            onToggleBluetooth={() => {
                              const next = !live.bluetoothOn;
                              setLive((p) => ({ ...p, bluetoothOn: next }));
                              if (isElectron && window.novaElectron) window.novaElectron.setBluetooth(next);
                            }}
                            onToggleDnd={() => setDndOn((v) => !v)}
                            onToggleNightLight={() => setNightLight((v) => !v)}
                            onToggleKeepAwake={() => setKeepAwake((v) => !v)}
                            onToggleMicMute={() => {
                              const next = !live.micMuted;
                              setLive((p) => ({ ...p, micMuted: next }));
                              if (isElectron && window.novaElectron) window.novaElectron.setMicMute(next);
                            }}
                            onVolumeChange={handleVolumeChange}
                            onToggleMute={() => {
                              const next = !live.muted;
                              setLive((p) => ({ ...p, muted: next }));
                              if (isElectron && window.novaElectron) window.novaElectron.setMute(next);
                            }}
                            onBrightnessChange={handleBrightnessChange}
                            onAppVolumeChange={handleAppVolumeChange}
                            onAppMuteToggle={handleAppMuteToggle}
                            onSelectOutputDevice={handleSelectOutputDevice}
                            onOpenSettings={openSettings}
                            onOpenWinUri={(uri) => openExternalOrApp(uri)}
                          />
                        )}
                        {activePanel === 'calendar' && (
                          <CompactCalendarTimerPanel
                            language={settings.language}
                            timerSeconds={timerSeconds}
                            timerRunning={timerRunning}
                            onStartPause={() => setTimerRunning((v) => !v)}
                            onReset={(s) => { setTimerRunning(false); setTimerSeconds(s); }}
                            reminders={reminders}
                            onAddReminder={(title, min) => {
                              setReminders((p) => [{ id: `r-${Date.now()}`, title, dueAt: Date.now() + min * 60000, fired: false, done: false }, ...p]);
                              showToast(settings.language === 'tr' ? 'Anımsatıcı eklendi' : 'Reminder added');
                            }}
                          />
                        )}
                        {activePanel === 'shelf' && (
                          <CompactShelfClipPanel
                            language={settings.language}
                            shelf={shelf}
                            onAddFiles={handleAddFiles}
                            onRemoveShelf={(id) => setShelf((p) => p.filter((x) => x.id !== id))}
                            clipboard={clipboard}
                            onCopy={(t) => { copyToClipboard(t); showToast(`Kopyalandı: ${t.slice(0, 22)}`); }}
                            onTogglePinClip={(id) => setClipboard((p) => p.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)))}
                          />
                        )}
                        {activePanel === 'emoji' && (
                          <CompactEmojiPanel
                            language={settings.language}
                            onCopy={(t) => { copyToClipboard(t); showToast(`Kopyalandı: ${t}`); }}
                          />
                        )}
                        {activePanel === 'launcher' && (
                          <CompactLauncherPanel
                            language={settings.language}
                            apps={settings.apps}
                            onLaunch={(path, label) => { openExternalOrApp(path); showToast(label); }}
                            onCopy={(t) => { copyToClipboard(t); showToast(`Kopyalandı: ${t}`); }}
                          />
                        )}
                        {activePanel === 'status' && (
                          <CompactStatusPanel language={settings.language} live={live} />
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Whisper-quiet Micro Footer under Compact Media mode; Full Switcher on other panels */}
                  {expanded && isCompactMediaMode && (
                    <div className="nectar-micro-footer">
                      <div className="micro-footer-side">
                        {settings.buddy.enabled && settings.buddy.showInExpanded && (
                          <NotchBuddy
                            settings={{ ...settings.buddy, size: 17 }}
                            mood={buddyMood}
                            containerWidth={target.w}
                            isCollapsed={false}
                            language={settings.language}
                            petSignal={petSignal}
                            paused={isTucked || settings.powerSaver}
                            onPet={handlePetBuddy}
                            inline
                          />
                        )}
                      </div>

                      <div className="micro-dots">
                        {settings.enabledPanels.length > 1 &&
                          settings.enabledPanels.map((pid) => (
                            <button
                              key={pid}
                              type="button"
                              className={`micro-dot ${activePanel === pid ? 'active' : ''}`}
                              onClick={() => switchPanel(pid)}
                              title={PANEL_LABELS[pid][settings.language]}
                              aria-label={PANEL_LABELS[pid][settings.language]}
                            />
                          ))}
                      </div>

                      <div className="micro-footer-side right">
                        <button
                          type="button"
                          className={`micro-icon-btn ${pinned ? 'active' : ''}`}
                          onClick={(e) => { e.stopPropagation(); setPinned((p) => !p); }}
                          title={settings.language === 'tr' ? 'Sabitle' : 'Pin open'}
                        >
                          <Pin size={10.5} />
                        </button>
                        <button
                          type="button"
                          className="micro-icon-btn"
                          onClick={(e) => { e.stopPropagation(); openSettings(); }}
                          title={settings.language === 'tr' ? 'Ayarlar Penceresi' : 'Open Settings Window'}
                        >
                          <Settings size={10.5} />
                        </button>
                      </div>
                    </div>
                  )}

                  {expanded && !isCompactMediaMode && settings.enabledPanels.length > 1 && (
                    <div className="nectar-switcher">
                      {settings.enabledPanels.map((pid) => {
                        const active = activePanel === pid;
                        return (
                          <button
                            key={pid}
                            type="button"
                            className={`switcher-btn ${active ? 'active' : ''}`}
                            onClick={() => switchPanel(pid)}
                            title={PANEL_LABELS[pid][settings.language]}
                          >
                            {active && (
                              <motion.span
                                layoutId="activePanelPill"
                                className="switcher-active-pill"
                                transition={SHELL_SPRING}
                              />
                            )}
                            {PANEL_ICONS[pid]}
                            {active && <span>{PANEL_LABELS[pid][settings.language]}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Browser Preview Only: Floating Separate Settings Window */}
      {!isElectron && settingsModalOpen && (
        <SettingsWindow
          settings={settings}
          displays={displays}
          onUpdateSettings={updateSettings}
          onPetBuddy={handlePetBuddy}
          floating
          onClose={() => setSettingsModalOpen(false)}
          onToast={showToast}
        />
      )}

      {/* Right-click Quick Menu */}
      {contextMenu && (
        <div
          className="notch-context-menu"
          style={{ left: Math.min(contextMenu.x, window.innerWidth - 196), top: Math.min(contextMenu.y, window.innerHeight - 190) }}
        >
          {(['fixed', 'smart', 'peek'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`context-menu-item ${settings.visibilityMode === m ? 'active' : ''}`}
              onClick={() => { updateSettings({ visibilityMode: m }); setContextMenu(null); }}
            >
              {m === 'fixed' ? 'Sabit' : m === 'smart' ? 'Akıllı Gizleme' : 'Gözetleme (Peek)'}
            </button>
          ))}
          <div className="context-menu-sep" />
          <button type="button" className="context-menu-item" onClick={() => { openSettings(); setContextMenu(null); }}>
            {settings.language === 'tr' ? 'Ayarlar Penceresi...' : 'Open Settings...'}
          </button>
          <button type="button" className="context-menu-item" onClick={() => { setPetSignal((n) => n + 1); setContextMenu(null); }}>
            {settings.language === 'tr'
              ? `${settings.buddy.name?.trim() || 'Coco'}’yu Sev ♥`
              : `Pat ${settings.buddy.name?.trim() || 'Coco'} ♥`}
          </button>
        </div>
      )}

      <AnimatePresence>
        {toast && (
          <motion.div className="notch-toast-pill" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
