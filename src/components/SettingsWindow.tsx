import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BatteryCharging,
  Download,
  Heart,
  LayoutGrid,
  Minus,
  Monitor,
  Palette,
  RotateCcw,
  Settings,
  Sliders,
  Smile,
  Sun,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  BuddyAccessory,
  BuddyPersonality,
  BuddySkin,
  DisplayInfo,
  EdgeSide,
  PanelId,
  SeasonalEffect,
  SurfaceTexture,
  ThemeFamily,
  VisibilityMode,
} from '../types/notch';
import { ALL_PANELS, DEFAULT_SETTINGS, PREVIEW_DISPLAYS } from '../data/defaults';
import { NOTCH_THEMES } from '../data/themes';
import {
  ACCESSORY_LABELS,
  getAffectionLevel,
  PANEL_DESC,
  PANEL_LABELS,
  PERSONALITY_LABELS,
  SKIN_LABELS,
} from '../data/i18n';
import { isElectron } from '../services/platformBridge';
import { NotchBuddy } from './NotchBuddy';

export type SettingsTabId = 'modules' | 'general' | 'displays' | 'themes' | 'buddy' | 'backup';

interface SettingsWindowProps {
  settings: AppSettings;
  displays?: DisplayInfo[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onPetBuddy?: (combo: number) => void;
  initialTab?: SettingsTabId;
  floating?: boolean;
  onClose?: () => void;
  onToast?: (msg: string) => void;
}

export const SettingsWindow: React.FC<SettingsWindowProps> = ({
  settings,
  displays = PREVIEW_DISPLAYS,
  onUpdateSettings,
  onPetBuddy,
  initialTab = 'modules',
  floating = false,
  onClose,
  onToast,
}) => {
  const lang = settings.language;
  const [tab, setTab] = useState<SettingsTabId>(initialTab);
  const [themeFamily, setThemeFamily] = useState<'all' | ThemeFamily>('all');
  const importRef = useRef<HTMLInputElement>(null);

  const buddyName = settings.buddy.name?.trim() || 'Coco';
  const affection = getAffectionLevel(settings.buddy.petCount || 0, lang);

  const togglePanel = (pid: PanelId) => {
    const active = settings.enabledPanels.includes(pid);
    if (active && settings.enabledPanels.length <= 1) return;
    const next = active
      ? settings.enabledPanels.filter((x) => x !== pid)
      : [...settings.enabledPanels, pid];
    onUpdateSettings({ enabledPanels: next });
  };

  const toggleClosedItem = (key: keyof AppSettings['closedBar']) => {
    onUpdateSettings({
      closedBar: { ...settings.closedBar, [key]: !settings.closedBar[key] },
    });
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (isElectron && window.novaElectron) window.novaElectron.windowControl('close');
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'coconotch-settings.json';
    a.click();
    URL.revokeObjectURL(url);
    onToast?.(lang === 'tr' ? 'coconotch-settings.json dışa aktarıldı' : 'Exported coconotch-settings.json');
  };

  const importJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppSettings>;
        onUpdateSettings(parsed);
        onToast?.(lang === 'tr' ? 'Ayarlar içe aktarıldı' : 'Settings imported');
      } catch {
        onToast?.(lang === 'tr' ? 'Geçersiz JSON' : 'Invalid JSON');
      }
    };
    reader.readAsText(file);
  };

  const handlePreviewPet = (combo: number) => {
    if (onPetBuddy) {
      onPetBuddy(combo);
    } else {
      onUpdateSettings({
        buddy: { ...settings.buddy, petCount: (settings.buddy.petCount || 0) + 1 },
      });
    }
  };

  const visibleThemes = NOTCH_THEMES.filter((t) => themeFamily === 'all' || t.family === themeFamily);

  return (
    <div
      className={`settings-win-shell ${floating ? 'floating-preview' : ''}`}
      style={floating ? { bottom: 56, top: 'auto', left: '50%', transform: 'translateX(-50%)', height: 456 } : undefined}
    >
      {/* Theme-synchronized Custom Titlebar */}
      <div className="sw-titlebar">
        <div className="sw-title">
          <Settings size={15} style={{ color: 'var(--notch-accent)' }} />
          <span>{lang === 'tr' ? 'CocoNotch Ayarlar' : 'CocoNotch Settings'}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', gap: 3 }}>
            <button type="button" className={`sw-chip ${lang === 'tr' ? 'active' : ''}`} style={{ padding: '3px 8px', fontSize: 10.5 }} onClick={() => onUpdateSettings({ language: 'tr' })}>TR</button>
            <button type="button" className={`sw-chip ${lang === 'en' ? 'active' : ''}`} style={{ padding: '3px 8px', fontSize: 10.5 }} onClick={() => onUpdateSettings({ language: 'en' })}>EN</button>
          </div>
          <div className="sw-win-btns">
            {isElectron && !floating && (
              <button type="button" className="sw-win-btn" onClick={() => window.novaElectron?.windowControl('minimize')}>
                <Minus size={13} />
              </button>
            )}
            <button type="button" className="sw-win-btn close" onClick={handleClose} aria-label="Close settings">
              <X size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="sw-layout">
        <aside className="sw-sidebar">
          <button type="button" className={`sw-nav-btn ${tab === 'modules' ? 'active' : ''}`} onClick={() => setTab('modules')}>
            <LayoutGrid size={15} /> {lang === 'tr' ? 'Modüller & Bar' : 'Modules'}
          </button>
          <button type="button" className={`sw-nav-btn ${tab === 'general' ? 'active' : ''}`} onClick={() => setTab('general')}>
            <Sliders size={15} /> {lang === 'tr' ? 'Davranışlar' : 'Behavior'}
          </button>
          <button type="button" className={`sw-nav-btn ${tab === 'displays' ? 'active' : ''}`} onClick={() => setTab('displays')}>
            <Monitor size={15} /> {lang === 'tr' ? 'Ekranlar' : 'Displays'}
          </button>
          <button type="button" className={`sw-nav-btn ${tab === 'themes' ? 'active' : ''}`} onClick={() => setTab('themes')}>
            <Palette size={15} /> {lang === 'tr' ? 'Temalar (28+)' : 'Themes (28+)'}
          </button>
          <button type="button" className={`sw-nav-btn ${tab === 'buddy' ? 'active' : ''}`} onClick={() => setTab('buddy')}>
            <Smile size={15} /> {buddyName}
          </button>
          <button type="button" className={`sw-nav-btn ${tab === 'backup' ? 'active' : ''}`} onClick={() => setTab('backup')}>
            <Download size={15} /> {lang === 'tr' ? 'Yedek & Sıfırla' : 'Backup'}
          </button>
        </aside>

        <main className="sw-content notch-scroll">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              {tab === 'modules' && (
                <>
                  <div className="sw-section">
                    <div className="sw-section-title">
                      {lang === 'tr' ? 'Açık Notch Panelleri (Sadece İstediğini Göster)' : 'Visible Notch Panels'}
                    </div>
                    {ALL_PANELS.map((pid) => {
                      const on = settings.enabledPanels.includes(pid);
                      return (
                        <div key={pid} className="sw-row">
                          <div className="sw-row-text">
                            <span className="sw-label">{PANEL_LABELS[pid][lang]}</span>
                            <span className="sw-desc">{PANEL_DESC[pid][lang]}</span>
                          </div>
                          <button type="button" className={`sw-toggle ${on ? 'on' : ''}`} onClick={() => togglePanel(pid)} />
                        </div>
                      );
                    })}
                  </div>

                  <div className="sw-section">
                    <div className="sw-section-title">
                      {lang === 'tr' ? 'Hazırda Beklerken (Kapalı Notch)' : 'Idle Notch Bar Items'}
                    </div>
                    {(
                      [
                        ['showBuddy', lang === 'tr' ? `Mini Kafa Karakteri (${buddyName})` : `Mini Head Buddy (${buddyName})`, lang === 'tr' ? 'Hazırda beklerken saatin yanında gözüksün' : 'Show right beside the clock while waiting'],
                        ['showClock', lang === 'tr' ? 'Saat' : 'Clock', lang === 'tr' ? 'Kapalı çubukta saati göster' : 'Show current time on closed bar'],
                        ['showDate', lang === 'tr' ? 'Tarih' : 'Date', lang === 'tr' ? 'Saatin yanında kısa tarih' : 'Show short date next to time'],
                        ['showBattery', lang === 'tr' ? 'Pil Göstergesi' : 'Battery Icon', lang === 'tr' ? 'Sağda pil seviyesi ve şarj ikonu' : 'Battery level icon on the right'],
                        ['showMedia', lang === 'tr' ? 'Aktif Medya & Dalga' : 'Active Media Indicator', lang === 'tr' ? 'Şarkı/video çalarken kapak ve ekolayzır' : 'Show cover & EQ bars while media plays'],
                        ['showWeather', lang === 'tr' ? 'Hava Durumu Sıcaklığı' : 'Weather Temp', lang === 'tr' ? 'Sol tarafta anlık derece' : 'Show current temperature on closed bar'],
                      ] as Array<[keyof AppSettings['closedBar'], string, string]>
                    ).map(([key, label, desc]) => (
                      <div key={key} className="sw-row">
                        <div className="sw-row-text">
                          <span className="sw-label">{label}</span>
                          <span className="sw-desc">{desc}</span>
                        </div>
                        <button type="button" className={`sw-toggle ${settings.closedBar[key] ? 'on' : ''}`} onClick={() => toggleClosedItem(key)} />
                      </div>
                    ))}
                  </div>
                </>
              )}

              {tab === 'general' && (
                <>
                  <div className="sw-section">
                    <div className="sw-section-title">{lang === 'tr' ? 'Görünürlük Modu' : 'Visibility Mode'}</div>
                    <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                      {(
                        [
                          ['fixed', lang === 'tr' ? 'Sabit (Hep Görünür)' : 'Fixed'],
                          ['smart', lang === 'tr' ? 'Akıllı (Pencere Gelince Gizle)' : 'Smart Auto-Hide'],
                          ['peek', lang === 'tr' ? 'Gözetleme (Kenara Gelince)' : 'Peek'],
                        ] as Array<[VisibilityMode, string]>
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          className={`sw-chip ${settings.visibilityMode === mode ? 'active' : ''}`}
                          onClick={() => onUpdateSettings({ visibilityMode: mode })}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sw-section">
                    <div className="sw-section-title">{lang === 'tr' ? 'Etkileşim & Güç Yönetimi' : 'Interaction & Power'}</div>
                    <div className="sw-row">
                      <div className="sw-row-text">
                        <span className="sw-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <BatteryCharging size={14} style={{ color: 'var(--notch-accent)' }} />
                          {lang === 'tr' ? 'Güç Tasarrufu Modu' : 'Power Saver Mode'}
                        </span>
                        <span className="sw-desc">
                          {lang === 'tr'
                            ? 'Boştayken parçacık ve göz takibi animasyonlarını durdurur, CPU/pil kullanımını azaltır'
                            : 'Pauses ambient particles and eye tracking to minimize CPU and battery usage'}
                        </span>
                      </div>
                      <button
                        type="button"
                        className={`sw-toggle ${settings.powerSaver ? 'on' : ''}`}
                        onClick={() => onUpdateSettings({ powerSaver: !settings.powerSaver })}
                      />
                    </div>
                    <div className="sw-row">
                      <div className="sw-row-text">
                        <span className="sw-label">{lang === 'tr' ? 'Açılma Şekli' : 'Open Trigger'}</span>
                        <span className="sw-desc">{lang === 'tr' ? 'Üzerine gelince veya tıklayınca' : 'Open on hover or click'}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button type="button" className={`sw-chip ${settings.triggerMode === 'hover' ? 'active' : ''}`} onClick={() => onUpdateSettings({ triggerMode: 'hover' })}>Hover</button>
                        <button type="button" className={`sw-chip ${settings.triggerMode === 'click' ? 'active' : ''}`} onClick={() => onUpdateSettings({ triggerMode: 'click' })}>Click</button>
                      </div>
                    </div>
                    <div className="sw-row">
                      <div className="sw-row-text">
                        <span className="sw-label">{lang === 'tr' ? 'Tam Ekran Oyunlarda Gizle' : 'Hide in Fullscreen Apps'}</span>
                      </div>
                      <button type="button" className={`sw-toggle ${settings.hideInFullscreen ? 'on' : ''}`} onClick={() => onUpdateSettings({ hideInFullscreen: !settings.hideInFullscreen })} />
                    </div>
                    <div className="sw-row">
                      <div className="sw-row-text">
                        <span className="sw-label">{lang === 'tr' ? 'Fare Tekerleği = Ses Seviyesi' : 'Scroll Closed Pill = Volume'}</span>
                      </div>
                      <button type="button" className={`sw-toggle ${settings.scrollChangesVolume ? 'on' : ''}`} onClick={() => onUpdateSettings({ scrollChangesVolume: !settings.scrollChangesVolume })} />
                    </div>
                    <div className="sw-row">
                      <div className="sw-row-text">
                        <span className="sw-label">{lang === 'tr' ? 'Çoklu Monitör & Kenar HUD' : 'Multi-Monitor & Edge HUDs'}</span>
                        <span className="sw-desc">
                          {lang === 'tr'
                            ? 'Notch, ses ve parlaklık çubuklarının monitör ve Sol/Sağ kenar yerleşimini ayarlayın'
                            : 'Assign monitor and Left/Right edge placement for Notch, Volume & Brightness'}
                        </span>
                      </div>
                      <button type="button" className="sw-chip primary" onClick={() => setTab('displays')}>
                        {lang === 'tr' ? 'Ekranları Yönet' : 'Manage Displays'}
                      </button>
                    </div>
                    <div className="sw-row">
                      <div className="sw-row-text">
                        <span className="sw-label">{lang === 'tr' ? 'Yayın Gizliliği (OBS / Zoom)' : 'Hide from Screen Capture'}</span>
                      </div>
                      <button type="button" className={`sw-toggle ${settings.screenCaptureStealth ? 'on' : ''}`} onClick={() => onUpdateSettings({ screenCaptureStealth: !settings.screenCaptureStealth })} />
                    </div>
                  </div>
                </>
              )}

              {tab === 'displays' && (() => {
                const list = displays.length > 0 ? displays : PREVIEW_DISPLAYS;
                const primaryId = list.find((d) => d.isPrimary)?.id || list[0].id;
                const resolveId = (val: string) => (!val || val === 'primary' || !list.some((d) => d.id === val) ? primaryId : val);
                const notchId = resolveId(settings.notchDisplayId);
                const volId = resolveId(settings.volumeHudDisplayId);
                const brId = resolveId(settings.brightnessHudDisplayId);
                const sameEdgeStacked =
                  settings.edgeVolumeHud &&
                  settings.edgeBrightnessHud &&
                  volId === brId &&
                  settings.volumeHudSide === settings.brightnessHudSide;

                const minX = Math.min(...list.map((d) => d.bounds.x));
                const minY = Math.min(...list.map((d) => d.bounds.y));
                const maxX = Math.max(...list.map((d) => d.bounds.x + d.bounds.width));
                const maxY = Math.max(...list.map((d) => d.bounds.y + d.bounds.height));
                const totalW = Math.max(1, maxX - minX);
                const totalH = Math.max(1, maxY - minY);
                const stageW = 476;
                const stageH = 128;
                const scale = Math.min(stageW / totalW, stageH / totalH);
                const drawnW = totalW * scale;
                const drawnH = totalH * scale;
                const offsetLeft = (stageW - drawnW) / 2;
                const offsetTop = (stageH - drawnH) / 2;

                const renderSideChips = (current: EdgeSide, onPick: (s: EdgeSide) => void) => (
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button
                      type="button"
                      className={`sw-chip ${current === 'left' ? 'active' : ''}`}
                      onClick={() => onPick('left')}
                    >
                      {lang === 'tr' ? 'Sol Kenar' : 'Left Edge'}
                    </button>
                    <button
                      type="button"
                      className={`sw-chip ${current === 'right' ? 'active' : ''}`}
                      onClick={() => onPick('right')}
                    >
                      {lang === 'tr' ? 'Sağ Kenar' : 'Right Edge'}
                    </button>
                  </div>
                );

                return (
                  <>
                    <div className="sw-section">
                      <div className="sw-section-title">
                        {lang === 'tr' ? 'Ekran Yerleşim Önizlemesi (Notch için monitöre tıklayın)' : 'Display Layout Preview (Click a monitor for Notch)'}
                      </div>
                      <div className="sw-monitor-stage">
                        <div style={{ position: 'relative', width: stageW, height: stageH, maxWidth: '100%' }}>
                          {list.map((d) => {
                            const hasNotch = d.id === notchId;
                            const hasVol = settings.edgeVolumeHud && d.id === volId;
                            const hasBr = settings.edgeBrightnessHud && d.id === brId;
                            const boxStyle: React.CSSProperties = {
                              left: offsetLeft + (d.bounds.x - minX) * scale + 3,
                              top: offsetTop + (d.bounds.y - minY) * scale + 3,
                              width: Math.max(72, d.bounds.width * scale - 6),
                              height: Math.max(52, d.bounds.height * scale - 6),
                            };
                            return (
                              <button
                                key={d.id}
                                type="button"
                                className={`sw-monitor-box ${hasNotch ? 'has-notch' : ''}`}
                                style={boxStyle}
                                onClick={() => onUpdateSettings({ notchDisplayId: d.isPrimary ? 'primary' : d.id })}
                                title={d.label}
                              >
                                {hasNotch && <span className="sw-mon-notch" />}
                                {hasVol && (
                                  <span
                                    className={`sw-mon-edge-bar volume ${settings.volumeHudSide} ${sameEdgeStacked ? 'slot-top' : ''}`}
                                    title={lang === 'tr' ? 'Ses HUD' : 'Volume HUD'}
                                  />
                                )}
                                {hasBr && (
                                  <span
                                    className={`sw-mon-edge-bar brightness ${settings.brightnessHudSide} ${sameEdgeStacked ? 'slot-bottom' : ''}`}
                                    title={lang === 'tr' ? 'Parlaklık HUD' : 'Brightness HUD'}
                                  />
                                )}
                                <span className="sw-mon-title">{d.name}</span>
                                <span className="sw-mon-res">
                                  {d.bounds.width}×{d.bounds.height}
                                </span>
                                {d.isPrimary && (
                                  <span className="sw-mon-primary">{lang === 'tr' ? 'Ana' : 'Primary'}</span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="sw-mon-legend">
                        <span>
                          <span className="sw-legend-dot" style={{ background: 'var(--notch-accent)' }} />
                          Notch
                        </span>
                        <span>
                          <span className="sw-legend-dot" style={{ background: '#38bdf8' }} />
                          {lang === 'tr' ? 'Ses HUD' : 'Volume HUD'}
                        </span>
                        <span>
                          <span className="sw-legend-dot" style={{ background: '#f59e0b' }} />
                          {lang === 'tr' ? 'Parlaklık HUD' : 'Brightness HUD'}
                        </span>
                      </div>
                    </div>

                    <div className="sw-section">
                      <div className="sw-section-title">{lang === 'tr' ? 'Notch Konumu' : 'Notch Placement'}</div>
                      <div className="sw-row">
                        <div className="sw-row-text">
                          <span className="sw-label">{lang === 'tr' ? 'Notch Monitörü' : 'Notch Monitor'}</span>
                          <span className="sw-desc">
                            {lang === 'tr'
                              ? 'Üstteki çentiğin hangi monitörde görüneceğini seçin'
                              : 'Choose which monitor hosts the top notch bar'}
                          </span>
                        </div>
                        <select
                          className="sw-select"
                          value={settings.notchDisplayId || 'primary'}
                          onChange={(e) => onUpdateSettings({ notchDisplayId: e.target.value })}
                        >
                          <option value="primary">{lang === 'tr' ? 'Ana Monitör (Otomatik)' : 'Primary Monitor (Auto)'}</option>
                          {list.map((d) => (
                            <option key={d.id} value={d.id}>{d.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="sw-section">
                      <div className="sw-section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Volume2 size={13} style={{ color: '#38bdf8' }} />
                        {lang === 'tr' ? 'Kenar Ses Ayarı (Volume HUD)' : 'Edge Volume HUD'}
                      </div>
                      <div className="sw-row">
                        <div className="sw-row-text">
                          <span className="sw-label">{lang === 'tr' ? 'Ses Kenar Çubuğunu Göster' : 'Enable Volume Edge HUD'}</span>
                          <span className="sw-desc">
                            {lang === 'tr'
                              ? 'Fareyi seçili monitör kenarına getirdiğinizde kenara yapışık açılır'
                              : 'Slides out flush from the selected monitor edge on hover'}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={`sw-toggle ${settings.edgeVolumeHud ? 'on' : ''}`}
                          onClick={() => onUpdateSettings({ edgeVolumeHud: !settings.edgeVolumeHud })}
                        />
                      </div>
                      <div className="sw-hud-controls">
                        <select
                          className="sw-select"
                          value={settings.volumeHudDisplayId || 'primary'}
                          disabled={!settings.edgeVolumeHud}
                          onChange={(e) => onUpdateSettings({ volumeHudDisplayId: e.target.value })}
                        >
                          <option value="primary">{lang === 'tr' ? 'Ana Monitör (Otomatik)' : 'Primary Monitor (Auto)'}</option>
                          {list.map((d) => (
                            <option key={d.id} value={d.id}>{d.label}</option>
                          ))}
                        </select>
                        {renderSideChips(settings.volumeHudSide, (side) => onUpdateSettings({ volumeHudSide: side }))}
                      </div>
                    </div>

                    <div className="sw-section">
                      <div className="sw-section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Sun size={13} style={{ color: '#f59e0b' }} />
                        {lang === 'tr' ? 'Kenar Parlaklık Ayarı (Brightness HUD)' : 'Edge Brightness HUD'}
                      </div>
                      <div className="sw-row">
                        <div className="sw-row-text">
                          <span className="sw-label">{lang === 'tr' ? 'Parlaklık Kenar Çubuğunu Göster' : 'Enable Brightness Edge HUD'}</span>
                          <span className="sw-desc">
                            {lang === 'tr'
                              ? 'Harici monitörlerde DDC/CI, dizüstünde WMI ile hedef ekran parlaklığını ayarlar'
                              : 'Controls target monitor brightness via DDC/CI (external) or WMI (internal)'}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={`sw-toggle ${settings.edgeBrightnessHud ? 'on' : ''}`}
                          onClick={() => onUpdateSettings({ edgeBrightnessHud: !settings.edgeBrightnessHud })}
                        />
                      </div>
                      <div className="sw-hud-controls">
                        <select
                          className="sw-select"
                          value={settings.brightnessHudDisplayId || 'primary'}
                          disabled={!settings.edgeBrightnessHud}
                          onChange={(e) => onUpdateSettings({ brightnessHudDisplayId: e.target.value })}
                        >
                          <option value="primary">{lang === 'tr' ? 'Ana Monitör (Otomatik)' : 'Primary Monitor (Auto)'}</option>
                          {list.map((d) => (
                            <option key={d.id} value={d.id}>{d.label}</option>
                          ))}
                        </select>
                        {renderSideChips(settings.brightnessHudSide, (side) => onUpdateSettings({ brightnessHudSide: side }))}
                      </div>
                    </div>
                  </>
                );
              })()}

              {tab === 'themes' && (
                <>
                  <div className="sw-section">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        {(['all', 'signature', 'developer', 'nature', 'special'] as const).map((fam) => (
                          <button key={fam} type="button" className={`sw-chip ${themeFamily === fam ? 'active' : ''}`} onClick={() => setThemeFamily(fam)}>
                            {fam === 'all' ? (lang === 'tr' ? 'Tümü (28)' : 'All (28)') : fam}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className={`sw-chip ${settings.customTheme.enabled ? 'active' : ''}`}
                        onClick={() => onUpdateSettings({ customTheme: { ...settings.customTheme, enabled: !settings.customTheme.enabled } })}
                      >
                        {lang === 'tr' ? 'Özel Renkler' : 'Custom'}
                      </button>
                    </div>

                    {settings.customTheme.enabled && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, paddingTop: 6 }}>
                        <label style={{ fontSize: 11, display: 'flex', flexDirection: 'column', gap: 3 }}>
                          BG
                          <input type="color" value={settings.customTheme.bg} onChange={(e) => onUpdateSettings({ customTheme: { ...settings.customTheme, bg: e.target.value } })} />
                        </label>
                        <label style={{ fontSize: 11, display: 'flex', flexDirection: 'column', gap: 3 }}>
                          Accent
                          <input type="color" value={settings.customTheme.accent} onChange={(e) => onUpdateSettings({ customTheme: { ...settings.customTheme, accent: e.target.value } })} />
                        </label>
                        <label style={{ fontSize: 11, display: 'flex', flexDirection: 'column', gap: 3 }}>
                          Doku
                          <select
                            className="mini-input"
                            value={settings.customTheme.texture}
                            onChange={(e) => onUpdateSettings({ customTheme: { ...settings.customTheme, texture: e.target.value as SurfaceTexture } })}
                          >
                            <option value="clean">Temiz</option>
                            <option value="frost">Frost</option>
                            <option value="grain">Grain</option>
                            <option value="brushed">Metal</option>
                          </select>
                        </label>
                        <label style={{ fontSize: 11, display: 'flex', flexDirection: 'column', gap: 3 }}>
                          Mevsim
                          <select
                            className="mini-input"
                            value={settings.customTheme.seasonal}
                            onChange={(e) => onUpdateSettings({ customTheme: { ...settings.customTheme, seasonal: e.target.value as SeasonalEffect } })}
                          >
                            <option value="none">Yok</option>
                            <option value="snow">Kar</option>
                            <option value="sakura">Sakura</option>
                            <option value="stars">Yıldız</option>
                            <option value="autumn">Sonbahar</option>
                            <option value="fireworks">Fişek</option>
                          </select>
                        </label>
                      </div>
                    )}

                    <div className="sw-theme-grid">
                      {visibleThemes.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className={`sw-theme-card ${settings.themeId === t.id && !settings.customTheme.enabled ? 'active' : ''}`}
                          onClick={() => onUpdateSettings({ themeId: t.id, customTheme: { ...settings.customTheme, enabled: false } })}
                        >
                          <div className="sw-swatch" style={{ background: t.tokens.bg }}>
                            <span className="sw-dot" style={{ background: t.tokens.text }} />
                            <span className="sw-dot" style={{ background: t.tokens.accent }} />
                          </div>
                          <span style={{ fontSize: 10.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {lang === 'tr' ? t.name : t.nameEn}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sw-section">
                    <div className="sw-row">
                      <span className="sw-label">{lang === 'tr' ? 'Notch Şekli' : 'Notch Shape'}</span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className={`sw-chip ${settings.shape === 'notch' ? 'active' : ''}`} onClick={() => onUpdateSettings({ shape: 'notch' })}>
                          {lang === 'tr' ? 'Ekran Çentiği' : 'Screen Notch'}
                        </button>
                        <button type="button" className={`sw-chip ${settings.shape === 'pill' ? 'active' : ''}`} onClick={() => onUpdateSettings({ shape: 'pill' })}>
                          {lang === 'tr' ? 'Yüzen Ada' : 'Floating Pill'}
                        </button>
                      </div>
                    </div>
                    <div className="sw-row">
                      <span className="sw-label">{lang === 'tr' ? 'Ölçek' : 'Scale'} ({Math.round(settings.scale * 100)}%)</span>
                      <input type="range" className="sw-range" min={0.85} max={1.15} step={0.05} value={settings.scale} onChange={(e) => onUpdateSettings({ scale: Number(e.target.value) })} />
                    </div>
                  </div>
                </>
              )}

              {tab === 'buddy' && (
                <>
                  {/* Interactive Live Coco Preview & Affection Meter */}
                  <div className="sw-coco-hero">
                    <div className="sw-coco-stage">
                      <NotchBuddy
                        settings={{ ...settings.buddy, enabled: true, showInCollapsed: true, showInExpanded: true, size: 42 }}
                        mood="happy"
                        containerWidth={72}
                        isCollapsed={false}
                        language={lang}
                        onPet={handlePreviewPet}
                        inline
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <span style={{ fontSize: 15, fontWeight: 800 }}>{buddyName}</span>
                        <span className="sw-chip active" style={{ padding: '2px 8px', fontSize: 10.5 }}>
                          <Heart size={10} fill="currentColor" />
                          {lang === 'tr' ? `Sv.${affection.level} · ${affection.title}` : `Lv.${affection.level} · ${affection.title}`}
                        </span>
                      </div>
                      <div className="sw-desc" style={{ marginTop: 3 }}>
                        {lang === 'tr'
                          ? `${settings.buddy.petCount || 0} kez sevildi · Üzerine tıkla (3+ hızlı tıkla kalp yağmuru!)`
                          : `${settings.buddy.petCount || 0} pats · Click to send hearts (3+ rapid clicks = heart storm!)`}
                      </div>
                      <div className="sw-affection-bar">
                        <div className="sw-affection-fill" style={{ width: `${affection.progress}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="sw-section">
                    <div className="sw-row">
                      <div className="sw-row-text">
                        <span className="sw-label">{lang === 'tr' ? 'Karakter Aktif' : 'Buddy Enabled'}</span>
                        <span className="sw-desc">{lang === 'tr' ? 'Hazırda beklerken ve açıkken gözükür' : 'Visible while idle and expanded'}</span>
                      </div>
                      <button
                        type="button"
                        className={`sw-toggle ${settings.buddy.enabled ? 'on' : ''}`}
                        onClick={() => onUpdateSettings({ buddy: { ...settings.buddy, enabled: !settings.buddy.enabled } })}
                      />
                    </div>

                    <div className="sw-row">
                      <span className="sw-label">{lang === 'tr' ? 'Karakter İsmi' : 'Buddy Name'}</span>
                      <input
                        type="text"
                        className="sw-input"
                        maxLength={18}
                        value={settings.buddy.name}
                        placeholder="Coco"
                        onChange={(e) => onUpdateSettings({ buddy: { ...settings.buddy, name: e.target.value } })}
                      />
                    </div>

                    <div className="sw-section-title" style={{ marginTop: 4 }}>{lang === 'tr' ? 'Kişilik' : 'Personality'}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {(Object.keys(PERSONALITY_LABELS) as BuddyPersonality[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          className={`sw-chip ${settings.buddy.personality === p ? 'active' : ''}`}
                          onClick={() => onUpdateSettings({ buddy: { ...settings.buddy, personality: p } })}
                        >
                          {PERSONALITY_LABELS[p][lang]}
                        </button>
                      ))}
                    </div>

                    <div className="sw-section-title" style={{ marginTop: 4 }}>{lang === 'tr' ? 'Kafa Görünümü' : 'Head Skin'}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {(Object.keys(SKIN_LABELS) as BuddySkin[]).map((sk) => (
                        <button
                          key={sk}
                          type="button"
                          className={`sw-chip ${settings.buddy.skin === sk ? 'active' : ''}`}
                          onClick={() => onUpdateSettings({ buddy: { ...settings.buddy, skin: sk } })}
                        >
                          {SKIN_LABELS[sk][lang]}
                        </button>
                      ))}
                    </div>

                    <div className="sw-section-title" style={{ marginTop: 4 }}>{lang === 'tr' ? 'Aksesuar' : 'Accessory'}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {(Object.keys(ACCESSORY_LABELS) as BuddyAccessory[]).map((ac) => (
                        <button
                          key={ac}
                          type="button"
                          className={`sw-chip ${settings.buddy.accessory === ac ? 'active' : ''}`}
                          onClick={() => onUpdateSettings({ buddy: { ...settings.buddy, accessory: ac } })}
                        >
                          {ACCESSORY_LABELS[ac][lang]}
                        </button>
                      ))}
                    </div>

                    <div className="sw-row" style={{ marginTop: 4 }}>
                      <span className="sw-label">{lang === 'tr' ? 'Boyut' : 'Size'} ({settings.buddy.size}px)</span>
                      <input
                        type="range"
                        className="sw-range"
                        min={18}
                        max={28}
                        value={settings.buddy.size}
                        onChange={(e) => onUpdateSettings({ buddy: { ...settings.buddy, size: Number(e.target.value) } })}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: 18 }}>
                      <label style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 6 }}>
                        {lang === 'tr' ? 'Ten' : 'Base'} <input type="color" value={settings.buddy.primaryColor} onChange={(e) => onUpdateSettings({ buddy: { ...settings.buddy, primaryColor: e.target.value } })} />
                      </label>
                      <label style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 6 }}>
                        {lang === 'tr' ? 'Yanak' : 'Blush'} <input type="color" value={settings.buddy.cheekColor} onChange={(e) => onUpdateSettings({ buddy: { ...settings.buddy, cheekColor: e.target.value } })} />
                      </label>
                      <label style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 6 }}>
                        {lang === 'tr' ? 'Vurgu' : 'Accent'} <input type="color" value={settings.buddy.accentColor} onChange={(e) => onUpdateSettings({ buddy: { ...settings.buddy, accentColor: e.target.value } })} />
                      </label>
                    </div>
                  </div>
                </>
              )}

              {tab === 'backup' && (
                <div className="sw-section">
                  <div className="sw-section-title">{lang === 'tr' ? 'Ayar Yedeği' : 'Settings Backup'}</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="sw-chip primary" onClick={exportJson}>
                      <Download size={12} /> {lang === 'tr' ? 'settings.json İndir' : 'Export JSON'}
                    </button>
                    <input ref={importRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
                    <button type="button" className="sw-chip" onClick={() => importRef.current?.click()}>
                      <Upload size={12} /> {lang === 'tr' ? 'İçe Aktar' : 'Import JSON'}
                    </button>
                    <button type="button" className="sw-chip" onClick={() => { onUpdateSettings(DEFAULT_SETTINGS); onToast?.(lang === 'tr' ? 'Varsayılanlara sıfırlandı' : 'Reset to defaults'); }}>
                      <RotateCcw size={12} /> {lang === 'tr' ? 'Sıfırla' : 'Reset'}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};
