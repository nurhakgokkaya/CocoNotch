export type Language = 'tr' | 'en';

export type NotchShape = 'notch' | 'pill';
export type VisibilityMode = 'smart' | 'fixed' | 'peek';
export type TriggerMode = 'hover' | 'click';

export type PanelId =
  | 'media'
  | 'controls'
  | 'calendar'
  | 'shelf'
  | 'emoji'
  | 'launcher'
  | 'status';

export type ThemeFamily = 'signature' | 'developer' | 'nature' | 'special';
export type SurfaceTexture = 'clean' | 'grain' | 'brushed' | 'frost';
export type SeasonalEffect = 'none' | 'snow' | 'sakura' | 'stars' | 'autumn' | 'fireworks';

export type BuddySkin =
  | 'mochi'
  | 'neko'
  | 'pufi'
  | 'sprout'
  | 'cyberbot'
  | 'slime'
  | 'hoshi'
  | 'panda';

export type BuddyAccessory =
  | 'none'
  | 'headphones'
  | 'glasses'
  | 'crown'
  | 'leaf'
  | 'halo'
  | 'nightcap'
  | 'bow';

export type BuddyPersonality = 'cheerful' | 'chill' | 'hyper' | 'sleepy';

export type BuddyMood =
  | 'happy'
  | 'vibing'
  | 'focus'
  | 'sweating'
  | 'dizzy'
  | 'charging'
  | 'sleeping'
  | 'blush';

export interface NotificationItem {
  id: string;
  app: string;
  title: string;
  body: string;
  timestamp: number;
  read: boolean;
  category?: 'system' | 'app' | 'reminder' | 'buddy';
}

export interface ThemeTokens {
  bg: string;
  surface: string;
  card: string;
  hover: string;
  text: string;
  textDim: string;
  muted: string;
  accent: string;
  accentSoft: string;
  border: string;
  rim: string;
  opacity: number;
  blur: number;
  glow: number;
  isLight?: boolean;
}

export interface NotchTheme {
  id: string;
  name: string;
  nameEn: string;
  family: ThemeFamily;
  tokens: ThemeTokens;
  texture?: SurfaceTexture;
  seasonal?: SeasonalEffect;
  isAdaptive?: boolean;
}

export interface CustomThemeOverrides {
  enabled: boolean;
  bg: string;
  text: string;
  accent: string;
  opacity: number;
  blur: number;
  texture: SurfaceTexture;
  seasonal: SeasonalEffect;
}

export interface ClosedBarItems {
  showBuddy: boolean;
  showClock: boolean;
  showDate: boolean;
  showBattery: boolean;
  showMedia: boolean;
  showWeather: boolean;
}

export interface BuddySettings {
  enabled: boolean;
  name: string;
  personality: BuddyPersonality;
  petCount: number;
  skin: BuddySkin;
  accessory: BuddyAccessory;
  autoAccessory: boolean;
  primaryColor: string;
  cheekColor: string;
  accentColor: string;
  size: number;
  walkSpeed: number;
  showInCollapsed: boolean;
  showInExpanded: boolean;
  speechEnabled: boolean;
  trackMouse: boolean;
}

export interface QuickAppItem {
  id: string;
  name: string;
  path: string;
  kind: 'app' | 'url';
  color: string;
  icon: string;
}

export interface ClipboardItem {
  id: string;
  text: string;
  type: 'text' | 'url' | 'color' | 'email';
  pinned: boolean;
  timestamp: number;
}

export interface ShelfItem {
  id: string;
  name: string;
  size: number;
  kind: 'file' | 'image' | 'text';
  dataUrl?: string;
  textContent?: string;
  timestamp: number;
}

export interface ReminderItem {
  id: string;
  title: string;
  dueAt: number;
  fired: boolean;
  done: boolean;
}

export interface MediaSessionItem {
  id: string;
  appName: string;
  title: string;
  artist: string;
  isPlaying: boolean;
  isVideo: boolean;
  positionSec: number;
  durationSec: number;
  lastUpdatedMs?: number;
  seekEnabled?: boolean;
  thumbnail?: string | null;
  accent?: string;
}

export interface AudioMixerApp {
  pid: number;
  name: string;
  volume: number;
  muted: boolean;
  peak: number;
}

export interface AudioOutputDevice {
  id: string;
  name: string;
  isDefault: boolean;
}

export interface LiveSystemState {
  volume: number;
  muted: boolean;
  micMuted: boolean;
  brightness: number;
  wifiOn: boolean;
  wifiName: string;
  bluetoothOn: boolean;
  cpu: number;
  ramPercent: number;
  ramUsedGb: number;
  ramTotalGb: number;
  uptimeHours: number;
  batteryPercent: number;
  batteryCharging: boolean;
  hasBattery: boolean;
  overlapTop: boolean;
  fullscreen: boolean;
  activeWindowTitle: string;
  audioSessions: AudioMixerApp[];
  outputDevices: AudioOutputDevice[];
  mediaSessions: MediaSessionItem[];
  notifications?: Array<{ id: string; app: string; title: string; body: string; timestamp: number }>;
}

export interface WeatherData {
  city: string;
  temp: number;
  code: number;
  conditionTr: string;
  conditionEn: string;
  high: number;
  low: number;
  forecast: Array<{ day: string; code: number; high: number; low: number }>;
  offline?: boolean;
}

export type EdgeSide = 'left' | 'right';

export interface DisplayInfo {
  id: string;
  index: number;
  label: string;
  name: string;
  isPrimary: boolean;
  internal?: boolean;
  bounds: { x: number; y: number; width: number; height: number };
  workArea: { x: number; y: number; width: number; height: number };
  scaleFactor: number;
}

export interface AppSettings {
  language: Language;
  themeId: string;
  customTheme: CustomThemeOverrides;
  shape: NotchShape;
  scale: number;
  offsetX: number;
  visibilityMode: VisibilityMode;
  triggerMode: TriggerMode;
  hideInFullscreen: boolean;
  screenCaptureStealth: boolean;
  powerSaver: boolean;
  scrollChangesVolume: boolean;
  edgeVolumeHud: boolean;
  edgeBrightnessHud: boolean;
  notchDisplayId: string;
  volumeHudDisplayId: string;
  volumeHudSide: EdgeSide;
  brightnessHudDisplayId: string;
  brightnessHudSide: EdgeSide;
  clock24h: boolean;
  showSeconds: boolean;
  enabledPanels: PanelId[];
  panelOrder: PanelId[];
  closedBar: ClosedBarItems;
  buddy: BuddySettings;
  weatherCity: string;
  weatherLat: number;
  weatherLon: number;
  apps: QuickAppItem[];
}

export interface NovaElectronAPI {
  isElectron: true;
  platform: string;
  setIgnoreMouseEvents: (ignore: boolean) => void;
  setContentProtection: (enabled: boolean) => void;
  setKeepAwake: (enabled: boolean) => void;
  setVisibilityMode: (mode: VisibilityMode) => void;
  setFocusable?: (focusable: boolean) => void;
  setUiActive?: (active: boolean) => void;
  syncSettingsTheme?: (bgHex: string) => void;
  setVolume: (value: number) => void;
  setMute: (muted: boolean) => void;
  setAppVolume: (pid: number, value: number) => void;
  setAppMute: (pid: number, muted: boolean) => void;
  setAudioDevice: (id: string) => void;
  setMicMute: (muted: boolean) => void;
  setBrightness: (value: number, displayId?: string) => void;
  setWifi: (enabled: boolean) => void;
  setBluetooth: (enabled: boolean) => void;
  mediaCommand: (action: 'playpause' | 'next' | 'prev' | 'seek', opts?: { sessionId?: string; positionSec?: number }) => void;
  focusMediaApp: (sessionId: string) => void;
  refreshMedia?: () => void;
  openSettingsWindow: (tab?: string) => void;
  windowControl: (action: 'minimize' | 'maximize' | 'close') => void;
  minimizeOrQuit: (action: 'quit' | 'relaunch') => void;
  openPath: (target: string) => Promise<boolean>;
  searchFilesAndApps: (query: string) => Promise<Array<{ name: string; path: string; kind: 'app' | 'file' }>>;
  readSettings: () => Promise<Partial<AppSettings> | null>;
  saveSettings: (settings: AppSettings) => Promise<boolean>;
  getSystemSnapshot: () => Promise<Partial<LiveSystemState>>;
  getDisplays?: () => Promise<DisplayInfo[]>;
  readClipboardText: () => Promise<string>;
  writeClipboardText: (text: string) => Promise<void>;
  onLiveState: (cb: (state: Partial<LiveSystemState>) => void) => () => void;
  onSettingsUpdated: (cb: (settings: AppSettings) => void) => () => void;
  onSettingsNavigate: (cb: (tab: string) => void) => () => void;
  onGlobalShortcut: (cb: (action: string) => void) => () => void;
  onClipboardChange: (cb: (text: string) => void) => () => void;
  onTrayModeChange: (cb: (mode: VisibilityMode) => void) => () => void;
  onDisplaysUpdated?: (cb: (displays: DisplayInfo[]) => void) => () => void;
}

declare global {
  interface Window {
    novaElectron?: NovaElectronAPI;
  }
}
