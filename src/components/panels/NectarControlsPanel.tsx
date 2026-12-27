import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  BellOff,
  Bluetooth,
  Camera,
  Check,
  CheckCheck,
  ChevronRight,
  Clock,
  Headphones,
  Heart,
  Mic,
  MicOff,
  Moon,
  Plus,
  Settings,
  Sliders,
  Sparkles,
  Sun,
  Sunset,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import type {
  AudioMixerApp,
  AudioOutputDevice,
  Language,
  NotificationItem,
} from '../../types/notch';

export type ControlSubView = 'main' | 'notifications' | 'mixer' | 'audio';

interface NectarControlsPanelProps {
  language: Language;
  subView: ControlSubView;
  onSubViewChange: (v: ControlSubView) => void;
  wifiOn: boolean;
  wifiName: string;
  bluetoothOn: boolean;
  dndOn: boolean;
  nightLight: boolean;
  keepAwake: boolean;
  micMuted: boolean;
  volume: number;
  muted: boolean;
  brightness: number;
  audioSessions: AudioMixerApp[];
  outputDevices: AudioOutputDevice[];
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onDismissNotification: (id: string) => void;
  onClearNotifications: () => void;
  onTestNotification: () => void;
  onToggleWifi: () => void;
  onToggleBluetooth: () => void;
  onToggleDnd: () => void;
  onToggleNightLight: () => void;
  onToggleKeepAwake: () => void;
  onToggleMicMute: () => void;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
  onBrightnessChange: (v: number) => void;
  onAppVolumeChange: (pid: number, v: number) => void;
  onAppMuteToggle: (pid: number, muted: boolean) => void;
  onSelectOutputDevice: (id: string) => void;
  onOpenSettings: () => void;
  onOpenWinUri: (uri: string) => void;
}

function fmtRelative(ts: number, lang: Language): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return lang === 'tr' ? 'şimdi' : 'now';
  if (diffMin < 60) return lang === 'tr' ? `${diffMin} dk` : `${diffMin}m`;
  const h = Math.floor(diffMin / 60);
  if (h < 24) return lang === 'tr' ? `${h} sa` : `${h}h`;
  return lang === 'tr' ? `${Math.floor(h / 24)} g` : `${Math.floor(h / 24)}d`;
}

function notifIcon(cat?: NotificationItem['category']) {
  if (cat === 'buddy') return <Heart size={12} fill="currentColor" style={{ color: '#fb7185' }} />;
  if (cat === 'reminder') return <Clock size={12} style={{ color: 'var(--notch-accent)' }} />;
  if (cat === 'system') return <Sparkles size={12} style={{ color: 'var(--notch-accent)' }} />;
  return <Bell size={12} style={{ color: 'var(--notch-text-dim)' }} />;
}

export const NectarControlsPanel: React.FC<NectarControlsPanelProps> = ({
  language,
  subView,
  onSubViewChange,
  wifiOn,
  wifiName,
  bluetoothOn,
  dndOn,
  nightLight,
  keepAwake,
  micMuted,
  volume,
  muted,
  brightness,
  audioSessions,
  outputDevices,
  notifications,
  onMarkAllRead,
  onDismissNotification,
  onClearNotifications,
  onTestNotification,
  onToggleWifi,
  onToggleBluetooth,
  onToggleDnd,
  onToggleNightLight,
  onToggleKeepAwake,
  onToggleMicMute,
  onVolumeChange,
  onToggleMute,
  onBrightnessChange,
  onAppVolumeChange,
  onAppMuteToggle,
  onSelectOutputDevice,
  onOpenSettings,
  onOpenWinUri,
}) => {
  const displayVol = muted ? 0 : volume;
  const unreadCount = notifications.filter((n) => !n.read).length;
  const latestUnread = notifications.find((n) => !n.read) || notifications[0] || null;

  const tabs: Array<{ id: ControlSubView; label: string; badge?: number }> = [
    { id: 'main', label: language === 'tr' ? 'Hızlı' : 'Quick' },
    { id: 'notifications', label: language === 'tr' ? 'Bildirimler' : 'Alerts', badge: unreadCount },
    { id: 'mixer', label: language === 'tr' ? 'Mikser' : 'Mixer' },
    { id: 'audio', label: language === 'tr' ? 'Çıkış' : 'Output' },
  ];

  return (
    <div className="cc-wrap">
      {/* Dedicated Signature Segmented Control Header */}
      <div className="cc-seg-bar" role="tablist">
        {tabs.map((t) => {
          const active = subView === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`cc-seg-btn ${active ? 'active' : ''}`}
              onClick={() => onSubViewChange(t.id)}
            >
              {active && (
                <motion.span
                  layoutId="ccSegPill"
                  className="cc-seg-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                />
              )}
              <span>{t.label}</span>
              {typeof t.badge === 'number' && t.badge > 0 && (
                <span className="cc-badge-pill">{t.badge > 9 ? '9+' : t.badge}</span>
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {subView === 'main' && (
          <motion.div
            key="cc-main"
            className="cc-view-body"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ duration: 0.15 }}
          >
            {/* 2x2 Tactile Glass Tiles */}
            <div className="cc-tiles-grid">
              <motion.div
                className={`cc-pill-tile ${wifiOn ? 'on' : ''}`}
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
              >
                <button type="button" className="cc-pill-left" onClick={onToggleWifi}>
                  <span className="cc-pill-icon"><Wifi size={13} /></span>
                  <div style={{ minWidth: 0 }}>
                    <div className="cc-pill-title">Wi-Fi</div>
                    <div className="cc-pill-sub">{wifiOn ? wifiName : language === 'tr' ? 'Kapalı' : 'Off'}</div>
                  </div>
                </button>
                <button type="button" className="top-icon-btn" onClick={() => onOpenWinUri('ms-availablenetworks:')} title="Wi-Fi">
                  <ChevronRight size={13} />
                </button>
              </motion.div>

              <motion.div
                className={`cc-pill-tile ${bluetoothOn ? 'on' : ''}`}
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
              >
                <button type="button" className="cc-pill-left" onClick={onToggleBluetooth}>
                  <span className="cc-pill-icon"><Bluetooth size={13} /></span>
                  <div style={{ minWidth: 0 }}>
                    <div className="cc-pill-title">Bluetooth</div>
                    <div className="cc-pill-sub">{bluetoothOn ? (language === 'tr' ? 'Açık' : 'On') : language === 'tr' ? 'Kapalı' : 'Off'}</div>
                  </div>
                </button>
                <button type="button" className="top-icon-btn" onClick={() => onOpenWinUri('ms-settings:bluetooth')} title="Bluetooth">
                  <ChevronRight size={13} />
                </button>
              </motion.div>

              <motion.div
                className={`cc-pill-tile ${dndOn ? 'on' : ''}`}
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
              >
                <button type="button" className="cc-pill-left" onClick={onToggleDnd}>
                  <span className="cc-pill-icon"><Moon size={13} /></span>
                  <div style={{ minWidth: 0 }}>
                    <div className="cc-pill-title">{language === 'tr' ? 'Rahatsız Etme' : 'Do Not Disturb'}</div>
                    <div className="cc-pill-sub">{dndOn ? (language === 'tr' ? 'Sessiz' : 'Quiet') : language === 'tr' ? 'Kapalı' : 'Off'}</div>
                  </div>
                </button>
              </motion.div>

              <motion.div
                className={`cc-pill-tile ${nightLight ? 'on' : ''}`}
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
              >
                <button type="button" className="cc-pill-left" onClick={() => { onToggleNightLight(); onOpenWinUri('ms-settings:nightlight'); }}>
                  <span className="cc-pill-icon"><Sunset size={13} /></span>
                  <div style={{ minWidth: 0 }}>
                    <div className="cc-pill-title">{language === 'tr' ? 'Gece Işığı' : 'Night Light'}</div>
                    <div className="cc-pill-sub">{nightLight ? (language === 'tr' ? 'Sıcak' : 'Warm') : language === 'tr' ? 'Standart' : 'Standard'}</div>
                  </div>
                </button>
              </motion.div>
            </div>

            {/* Quick Action Circle Row */}
            <div className="cc-circle-row">
              <motion.button whileTap={{ scale: 0.9 }} type="button" className={`cc-circle-btn ${micMuted ? 'on' : ''}`} onClick={onToggleMicMute} title={language === 'tr' ? 'Mikrofon Sustur' : 'Mute Mic'}>
                {micMuted ? <MicOff size={15} /> : <Mic size={15} />}
              </motion.button>
              <motion.button whileTap={{ scale: 0.9 }} type="button" className={`cc-circle-btn ${keepAwake ? 'on' : ''}`} onClick={onToggleKeepAwake} title={language === 'tr' ? 'Uyanık Tut' : 'Keep Awake'}>
                <Zap size={15} />
              </motion.button>
              <motion.button whileTap={{ scale: 0.9 }} type="button" className="cc-circle-btn" onClick={() => onOpenWinUri('ms-screenclip:')} title={language === 'tr' ? 'Ekran Görüntüsü' : 'Screenshot'}>
                <Camera size={15} />
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.9 }}
                type="button"
                className={`cc-circle-btn ${unreadCount > 0 ? 'has-badge' : ''}`}
                onClick={() => onSubViewChange('notifications')}
                title={language === 'tr' ? 'Bildirimler' : 'Notifications'}
              >
                <Bell size={15} />
                {unreadCount > 0 && <span className="cc-unread-dot" />}
              </motion.button>
              <motion.button whileTap={{ scale: 0.9 }} type="button" className="cc-circle-btn" onClick={onOpenSettings} title={language === 'tr' ? 'Ayarlar Penceresi' : 'Open Settings'}>
                <Settings size={15} />
              </motion.button>
            </div>

            {/* Zero-Latency Sliders */}
            <div className="cc-sliders">
              <div className="cc-slider-row" onWheel={(e) => { e.stopPropagation(); onVolumeChange(Math.max(0, Math.min(100, displayVol + (e.deltaY < 0 ? 4 : -4)))); }}>
                <button type="button" className="cc-slider-label clickable" onClick={onToggleMute}>
                  {muted || displayVol === 0 ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  <span>{language === 'tr' ? 'Ses' : 'Volume'}</span>
                </button>
                <div className="nectar-track">
                  <div className="nectar-track-fill" style={{ width: `${displayVol}%` }} />
                  <input type="range" className="nectar-track-input" min={0} max={100} value={displayVol} onChange={(e) => onVolumeChange(Number(e.target.value))} />
                </div>
                <span className="cc-pct">{displayVol}%</span>
              </div>

              <div className="cc-slider-row" onWheel={(e) => { e.stopPropagation(); onBrightnessChange(Math.max(5, Math.min(100, brightness + (e.deltaY < 0 ? 5 : -5)))); }}>
                <div className="cc-slider-label">
                  <Sun size={13} />
                  <span>{language === 'tr' ? 'Parlaklık' : 'Brightness'}</span>
                </div>
                <div className="nectar-track">
                  <div className="nectar-track-fill" style={{ width: `${brightness}%` }} />
                  <input type="range" className="nectar-track-input" min={5} max={100} value={brightness} onChange={(e) => onBrightnessChange(Number(e.target.value))} />
                </div>
                <span className="cc-pct">{brightness}%</span>
              </div>
            </div>

            {/* Live Latest Notification Mini-Banner */}
            {latestUnread && (
              <button
                type="button"
                className="cc-notif-preview"
                onClick={() => onSubViewChange('notifications')}
              >
                <span className="cc-notif-preview-icon">{notifIcon(latestUnread.category)}</span>
                <span className="cc-notif-preview-text">
                  <strong>{latestUnread.app}:</strong> {latestUnread.title}
                </span>
                <ChevronRight size={12} style={{ opacity: 0.65, flexShrink: 0 }} />
              </button>
            )}
          </motion.div>
        )}

        {subView === 'notifications' && (
          <motion.div
            key="cc-notifs"
            className="cc-view-body"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.15 }}
          >
            <div className="cc-notif-toolbar">
              <div style={{ display: 'flex', gap: 5 }}>
                <button type="button" className="mini-pill-btn" onClick={onMarkAllRead}>
                  <CheckCheck size={11} /> {language === 'tr' ? 'Okundu' : 'Read all'}
                </button>
                <button type="button" className="mini-pill-btn" onClick={onClearNotifications}>
                  <Trash2 size={11} /> {language === 'tr' ? 'Temizle' : 'Clear'}
                </button>
              </div>
              <button type="button" className="mini-pill-btn" onClick={() => onOpenWinUri('ms-actioncenter:')}>
                Windows
              </button>
            </div>

            {dndOn && (
              <div className="cc-dnd-banner">
                <BellOff size={12} />
                <span>{language === 'tr' ? 'Rahatsız Etme açık — bildirimler sessiz' : 'Do Not Disturb active — alerts muted'}</span>
              </div>
            )}

            <div className="cc-notif-list notch-scroll">
              {notifications.length === 0 ? (
                <div className="cc-notif-empty">
                  <Bell size={20} style={{ opacity: 0.42 }} />
                  <span>{language === 'tr' ? 'Yeni bildirim yok' : 'No notifications'}</span>
                  <button type="button" className="mini-pill-btn" onClick={onTestNotification}>
                    <Plus size={11} /> {language === 'tr' ? 'Test Bildirimi' : 'Send Test'}
                  </button>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {notifications.map((n, i) => (
                    <motion.div
                      key={n.id}
                      className={`cc-notif-card ${n.read ? 'read' : ''}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 40, scale: 0.94 }}
                      transition={{ duration: 0.16, delay: Math.min(i * 0.03, 0.12) }}
                    >
                      <div className="cc-notif-card-icon">{notifIcon(n.category)}</div>
                      <div className="cc-notif-card-body">
                        <div className="cc-notif-card-meta">
                          <span className="cc-notif-app">{n.app}</span>
                          <span className="cc-notif-time">{fmtRelative(n.timestamp, language)}</span>
                        </div>
                        <div className="cc-notif-title">{n.title}</div>
                        {n.body && <div className="cc-notif-desc">{n.body}</div>}
                      </div>
                      <button
                        type="button"
                        className="top-icon-btn"
                        style={{ flexShrink: 0 }}
                        onClick={() => onDismissNotification(n.id)}
                        title={language === 'tr' ? 'Kapat' : 'Dismiss'}
                      >
                        <X size={11} />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>
          </motion.div>
        )}

        {subView === 'mixer' && (
          <motion.div
            key="cc-mixer"
            className="cc-view-body"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.15 }}
          >
            <div className="cc-notif-toolbar">
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--notch-text-dim)', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Sliders size={11} /> {language === 'tr' ? 'Uygulama Sesleri' : 'App Volumes'}
              </span>
              <button type="button" className="mini-pill-btn" onClick={() => onOpenWinUri('ms-settings:apps-volume')}>
                Windows
              </button>
            </div>
            <div className="mixer-list notch-scroll">
              {audioSessions.length === 0 ? (
                <div style={{ fontSize: 11, color: 'var(--notch-muted)', textAlign: 'center', padding: 24 }}>
                  {language === 'tr' ? 'Ses çalan aktif uygulama bulunamadı.' : 'No active audio apps.'}
                </div>
              ) : (
                audioSessions.map((s) => (
                  <div key={s.pid} className="mixer-item">
                    <button type="button" className="top-icon-btn" onClick={() => onAppMuteToggle(s.pid, !s.muted)}>
                      {s.muted || s.volume === 0 ? <VolumeX size={13} /> : <Volume2 size={13} />}
                    </button>
                    <div className="mixer-name-wrap">
                      <div className="mixer-name">{s.name}</div>
                      <div className="mixer-peak-bar">
                        <div className="mixer-peak-fill" style={{ width: `${Math.min(100, Math.round(s.peak * 100))}%` }} />
                      </div>
                    </div>
                    <div className="nectar-track">
                      <div className="nectar-track-fill" style={{ width: `${s.muted ? 0 : s.volume}%` }} />
                      <input type="range" className="nectar-track-input" min={0} max={100} value={s.muted ? 0 : s.volume} onChange={(e) => onAppVolumeChange(s.pid, Number(e.target.value))} />
                    </div>
                    <span className="cc-pct">{s.muted ? '0%' : `${s.volume}%`}</span>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}

        {subView === 'audio' && (
          <motion.div
            key="cc-audio"
            className="cc-view-body"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.15 }}
          >
            <div className="cc-notif-toolbar">
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--notch-text-dim)', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Headphones size={11} /> {language === 'tr' ? 'Ses Çıkış Cihazı' : 'Output Device'}
              </span>
              <button type="button" className="mini-pill-btn" onClick={() => onOpenWinUri('ms-settings:sound')}>
                Windows
              </button>
            </div>
            <div className="mixer-list notch-scroll">
              {outputDevices.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={`device-row ${d.isDefault ? 'active' : ''}`}
                  onClick={() => onSelectOutputDevice(d.id)}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                    <Headphones size={13} />
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.name}</span>
                  </span>
                  {d.isDefault && <Check size={13} />}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
