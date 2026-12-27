import React, { useRef, useState } from 'react';
import {
  BatteryCharging,
  Code2,
  Folder,
  Maximize2,
  Minimize2,
  Minus,
  Settings,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import type { Language, LiveSystemState } from '../types/notch';

interface DesktopSimulatorProps {
  language: Language;
  live: LiveSystemState;
  onWindowOverlapChange: (overlaps: boolean) => void;
  onOpenSettings: () => void;
}

interface SimWin {
  id: string;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  maximized: boolean;
  minimized: boolean;
}

export const DesktopSimulator: React.FC<DesktopSimulatorProps> = ({
  language,
  live,
  onWindowOverlapChange,
  onOpenSettings,
}) => {
  const [windows, setWindows] = useState<SimWin[]>([
    { id: 'chrome', title: 'Chrome — YouTube', x: 118, y: 122, w: 390, h: 240, maximized: false, minimized: false },
  ]);
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null);

  const recomputeOverlap = (wins: SimWin[]) => {
    const overlaps = wins.some(
      (w) =>
        !w.minimized &&
        (w.maximized || (w.y < 42 && w.x < window.innerWidth * 0.5 + 170 && w.x + w.w > window.innerWidth * 0.5 - 170))
    );
    onWindowOverlapChange(overlaps);
  };

  const startDrag = (id: string, e: React.PointerEvent) => {
    const win = windows.find((w) => w.id === id);
    if (!win || win.maximized) return;
    dragRef.current = { id, dx: e.clientX - win.x, dy: e.clientY - win.y };
    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      const nx = Math.max(0, Math.min(window.innerWidth - 160, ev.clientX - dragRef.current.dx));
      const ny = Math.max(0, Math.min(window.innerHeight - 100, ev.clientY - dragRef.current.dy));
      setWindows((prev) => {
        const next = prev.map((w) => (w.id === id ? { ...w, x: nx, y: ny } : w));
        recomputeOverlap(next);
        return next;
      });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const toggleMax = (id: string) => {
    setWindows((prev) => {
      const next = prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized } : w));
      recomputeOverlap(next);
      return next;
    });
  };

  const toggleMin = (id: string) => {
    setWindows((prev) => {
      const next = prev.map((w) => (w.id === id ? { ...w, minimized: !w.minimized } : w));
      recomputeOverlap(next);
      return next;
    });
  };

  const clockStr = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const dateStr = new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });

  return (
    <div className="win11-desktop">
      <div className="win11-bloom" />

      <div className="desktop-icons">
        <button type="button" className="desktop-icon" onClick={() => setWindows((p) => p.map((w) => ({ ...w, minimized: false })))}>
          <span className="desktop-icon-glyph"><Code2 size={18} color="#38bdf8" /></span>
          <span>Chrome</span>
        </button>
        <button type="button" className="desktop-icon" onClick={onOpenSettings}>
          <span className="desktop-icon-glyph"><Settings size={18} color="#fbbf24" /></span>
          <span>{language === 'tr' ? 'Ayarlar' : 'Settings'}</span>
        </button>
      </div>

      {windows
        .filter((w) => !w.minimized)
        .map((w) => (
          <div
            key={w.id}
            className={`sim-window ${w.maximized ? 'maximized' : ''}`}
            style={{ left: w.x, top: w.y, width: w.w, height: w.h }}
          >
            <div className="sim-titlebar" onPointerDown={(e) => startDrag(w.id, e)}>
              <div className="sim-title-left">
                <Folder size={13} color="#fbbf24" />
                <span>{w.title}</span>
              </div>
              <div className="sim-win-controls">
                <button type="button" className="sim-win-btn" onClick={() => toggleMin(w.id)}><Minus size={12} /></button>
                <button type="button" className="sim-win-btn" onClick={() => toggleMax(w.id)}>
                  {w.maximized ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
                </button>
                <button type="button" className="sim-win-btn close" onClick={() => toggleMin(w.id)}><X size={12} /></button>
              </div>
            </div>
            <div className="sim-window-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: 13 }}>
                {language === 'tr' ? 'YouTube · Chill Lofi Beats' : 'YouTube · Chill Lofi Beats'}
              </div>
              <div style={{ color: 'rgba(241,245,249,0.72)', fontSize: 11.5 }}>
                {language === 'tr'
                  ? 'Gerçek Windows uygulamasında Chrome/Spotify/VLC gibi tüm uygulamalardan oynattığınız video ve müzikler otomatik olarak üstteki Notch’tan kontrol edilir.'
                  : 'On Windows, any music or video playing in Chrome, Edge, Spotify, or VLC is automatically controlled from the notch.'}
              </div>
              <div style={{ marginTop: 'auto', fontSize: 11, color: '#fbbf24' }}>
                {language === 'tr'
                  ? 'Akıllı Gizleme testi için bu pencereyi tepeye sürükleyin.'
                  : 'Drag this window to the top edge to test Smart Auto-Hide.'}
              </div>
            </div>
          </div>
        ))}

      <div className="win11-taskbar">
        <div className="text-xs" style={{ color: 'rgba(241,245,249,0.65)' }}>
          CocoNotch v1.1 · Nectar Style
        </div>
        <div className="taskbar-center">
          <button type="button" className="taskbar-app-btn" onClick={onOpenSettings} title={language === 'tr' ? 'Ayarlar' : 'Settings'}>
            <Settings size={17} color="#fbbf24" />
          </button>
          <button type="button" className="taskbar-app-btn running" onClick={() => setWindows((p) => p.map((w) => ({ ...w, minimized: !w.minimized })))}>
            <Code2 size={17} color="#38bdf8" />
          </button>
        </div>
        <div className="taskbar-tray tabular-nums">
          <Wifi size={13} />
          <Volume2 size={13} />
          {live.batteryCharging && <BatteryCharging size={13} color="#4ade80" />}
          <span>{live.batteryPercent}%</span>
          <div style={{ textAlign: 'right', lineHeight: 1.15 }}>
            <div style={{ fontWeight: 600 }}>{clockStr}</div>
            <div style={{ fontSize: 10, opacity: 0.7 }}>{dateStr}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
