import type {
  AppSettings,
  ClipboardItem,
  DisplayInfo,
  LiveSystemState,
  NotificationItem,
  PanelId,
} from '../types/notch';

export const PREVIEW_DISPLAYS: DisplayInfo[] = [
  {
    id: 'preview-1',
    index: 1,
    label: 'Monitör 1 · 1920×1080 (Ana)',
    name: 'Monitör 1',
    isPrimary: true,
    internal: true,
    bounds: { x: 0, y: 0, width: 1920, height: 1080 },
    workArea: { x: 0, y: 0, width: 1920, height: 1032 },
    scaleFactor: 1,
  },
  {
    id: 'preview-2',
    index: 2,
    label: 'Monitör 2 · 2560×1440',
    name: 'Monitör 2',
    isPrimary: false,
    internal: false,
    bounds: { x: 1920, y: -180, width: 2560, height: 1440 },
    workArea: { x: 1920, y: -180, width: 2560, height: 1392 },
    scaleFactor: 1,
  },
];

export const ALL_PANELS: PanelId[] = [
  'media',
  'controls',
  'calendar',
  'shelf',
  'emoji',
  'launcher',
  'status',
];

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'tr',
  themeId: 'obsidian-oled',
  customTheme: {
    enabled: false,
    bg: '#0c0d11',
    text: '#f5f6f8',
    accent: '#f59e0b',
    opacity: 0.92,
    blur: 24,
    texture: 'clean',
    seasonal: 'none',
  },
  shape: 'notch',
  scale: 1,
  offsetX: 0,
  visibilityMode: 'fixed',
  triggerMode: 'hover',
  hideInFullscreen: true,
  screenCaptureStealth: false,
  powerSaver: false,
  scrollChangesVolume: true,
  edgeVolumeHud: true,
  edgeBrightnessHud: true,
  notchDisplayId: 'primary',
  volumeHudDisplayId: 'primary',
  volumeHudSide: 'left',
  brightnessHudDisplayId: 'primary',
  brightnessHudSide: 'right',
  clock24h: true,
  showSeconds: false,
  // Clean, focused Nectar core set — users toggle extra modules ON in Separate Settings!
  enabledPanels: ['media', 'controls', 'calendar', 'shelf'],
  panelOrder: ALL_PANELS,
  closedBar: {
    showBuddy: true,
    showClock: true,
    showDate: true,
    showBattery: true,
    showMedia: true,
    showWeather: false,
  },
  buddy: {
    enabled: true,
    name: 'Coco',
    personality: 'cheerful',
    petCount: 0,
    skin: 'mochi',
    accessory: 'none',
    autoAccessory: true,
    primaryColor: '#fff7ed',
    cheekColor: '#fb7185',
    accentColor: '#f59e0b',
    size: 22,
    walkSpeed: 0.85,
    showInCollapsed: true,
    showInExpanded: true,
    speechEnabled: true,
    trackMouse: true,
  },
  weatherCity: 'İstanbul',
  weatherLat: 41.0082,
  weatherLon: 28.9784,
  apps: [
    { id: 'app-vscode', name: 'VS Code', path: 'code', kind: 'app', color: '#38bdf8', icon: 'Code2' },
    { id: 'app-terminal', name: 'Terminal', path: 'wt', kind: 'app', color: '#22c55e', icon: 'Terminal' },
    { id: 'app-explorer', name: 'Dosyalar', path: 'explorer', kind: 'app', color: '#f59e0b', icon: 'Folder' },
    { id: 'app-spotify', name: 'Spotify', path: 'spotify:', kind: 'url', color: '#10b981', icon: 'Music' },
    { id: 'app-browser', name: 'YouTube', path: 'https://www.youtube.com', kind: 'url', color: '#ef4444', icon: 'Globe' },
    { id: 'app-settings', name: 'Windows', path: 'ms-settings:', kind: 'url', color: '#64748b', icon: 'SlidersHorizontal' },
  ],
};

const YOUTUBE_PREVIEW_COVER = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#3b1d4a"/>
        <stop offset="48%" stop-color="#b55d86"/>
        <stop offset="100%" stop-color="#f2a68d"/>
      </linearGradient>
      <radialGradient id="glow" cx="72%" cy="28%" r="55%">
        <stop offset="0%" stop-color="#ffd1dc" stop-opacity="0.8"/>
        <stop offset="100%" stop-color="#b55d86" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="120" height="120" fill="url(#bg)"/>
    <rect width="120" height="120" fill="url(#glow)"/>
    <circle cx="82" cy="34" r="22" fill="#fff0f5" fill-opacity="0.18"/>
    <path d="M0 90 Q35 62 66 84 T120 74 L120 120 L0 120 Z" fill="#23122d" fill-opacity="0.58"/>
    <circle cx="52" cy="54" r="14" fill="#1e1226"/>
    <rect x="38" y="68" width="28" height="34" rx="12" fill="#1e1226"/>
    <path d="M38 49 Q52 38 66 49 L62 43 Q52 37 42 43 Z" fill="#120a18"/>
    <rect x="70" y="54" width="4" height="36" rx="2" fill="#f7d6e0" transform="rotate(-14 70 54)"/>
    <circle cx="66" cy="52" r="5" fill="#ffe6ee"/>
  </svg>`
)}`;

const SPOTIFY_PREVIEW_COVER = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="sb" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#062c30"/>
        <stop offset="55%" stop-color="#0f766e"/>
        <stop offset="100%" stop-color="#34d399"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#sb)"/>
    <circle cx="86" cy="28" r="18" fill="#a7f3d0" fill-opacity="0.35"/>
    <path d="M0 78 Q30 68 60 76 T120 70 L120 120 L0 120 Z" fill="#042f2e" fill-opacity="0.72"/>
    <rect x="18" y="58" width="12" height="24" rx="2" fill="#064e3b"/>
    <rect x="36" y="48" width="14" height="34" rx="2" fill="#065f46"/>
    <rect x="58" y="54" width="10" height="28" rx="2" fill="#047857"/>
    <path d="M10 92 Q60 85 110 94" stroke="#6ee7b7" stroke-width="2" fill="none" stroke-opacity="0.55"/>
    <path d="M22 104 Q64 98 104 106" stroke="#a7f3d0" stroke-width="1.6" fill="none" stroke-opacity="0.4"/>
  </svg>`
)}`;

// Realistic initial preview state when running outside Windows Electron
export const PREVIEW_LIVE_STATE: LiveSystemState = {
  volume: 68,
  muted: false,
  micMuted: false,
  brightness: 82,
  wifiOn: true,
  wifiName: 'FiberNet_5G',
  bluetoothOn: true,
  cpu: 18,
  ramPercent: 46,
  ramUsedGb: 7.4,
  ramTotalGb: 16,
  uptimeHours: 3.5,
  batteryPercent: 86,
  batteryCharging: true,
  hasBattery: true,
  overlapTop: false,
  fullscreen: false,
  activeWindowTitle: '',
  audioSessions: [
    { pid: 101, name: 'Chrome', volume: 80, muted: false, peak: 0.58 },
    { pid: 102, name: 'Spotify', volume: 65, muted: false, peak: 0.14 },
    { pid: 103, name: 'Discord', volume: 90, muted: false, peak: 0.08 },
  ],
  outputDevices: [
    { id: 'dev-headphones', name: 'Kulaklık (AirPods Pro Stereo)', isDefault: true },
    { id: 'dev-speakers', name: 'Realtek High Definition Audio', isDefault: false },
    { id: 'dev-hdmi', name: 'LG UltraGear (NVIDIA Audio)', isDefault: false },
  ],
  mediaSessions: [
    {
      id: 'Chrome.exe',
      appName: 'Chrome',
      title: 'İK KONSTELASYON — Live Acoustic Session',
      artist: 'Aşk Müzik Yapım',
      isPlaying: true,
      isVideo: true,
      positionSec: 270,
      durationSec: 391,
      lastUpdatedMs: Date.now(),
      seekEnabled: true,
      thumbnail: YOUTUBE_PREVIEW_COVER,
      accent: '#d88ba8',
    },
    {
      id: 'Spotify.exe',
      appName: 'Spotify',
      title: 'Gece Boğazı',
      artist: 'Kıyı & Synth',
      isPlaying: false,
      isVideo: false,
      positionSec: 48,
      durationSec: 215,
      lastUpdatedMs: Date.now(),
      seekEnabled: true,
      thumbnail: SPOTIFY_PREVIEW_COVER,
      accent: '#34d399',
    },
  ],
};

export const INITIAL_CLIPBOARD: ClipboardItem[] = [
  { id: 'c1', text: 'https://github.com/sonder-studio/Nectar', type: 'url', pinned: true, timestamp: Date.now() - 120000 },
  { id: 'c2', text: '#f59e0b', type: 'color', pinned: false, timestamp: Date.now() - 600000 },
  { id: 'c3', text: 'Toplantı bağlantısını birazdan paylaşacağım.', type: 'text', pinned: false, timestamp: Date.now() - 1200000 },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-coco-welcome',
    app: 'Coco',
    title: 'Merhaba! Ben Coco ♥',
    body: 'Üzerime tıklayıp seversen sana kalpler gönderirim! Çift tıkla dönüş yaparım.',
    timestamp: Date.now() - 90_000,
    read: false,
    category: 'buddy',
  },
  {
    id: 'n-system-ready',
    app: 'CocoNotch',
    title: 'Güç Tasarrufu & Akıllı Mod hazır',
    body: 'Boştayken uyarlanabilir düşük güç yoklaması devrede.',
    timestamp: Date.now() - 360_000,
    read: false,
    category: 'system',
  },
  {
    id: 'n-focus-tip',
    app: 'Takvim',
    title: 'Odak seansı önerisi',
    body: '25 dakikalık Pomodoro sayacını başlatmak için Takvim sekmesini aç.',
    timestamp: Date.now() - 1_200_000,
    read: true,
    category: 'reminder',
  },
];
