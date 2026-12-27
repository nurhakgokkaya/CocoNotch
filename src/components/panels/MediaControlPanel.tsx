import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Headphones,
  Music2,
  RefreshCw,
  Sliders,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AudioMixerApp,
  AudioOutputDevice,
  Language,
  MediaSessionItem,
} from '../../types/notch';

export type MediaSubPanel = 'none' | 'volume' | 'mixer' | 'devices';

interface MediaControlPanelProps {
  language: Language;
  sessions: MediaSessionItem[];
  activeIdx: number;
  onSelectSession: (idx: number) => void;
  onCommand: (action: 'playpause' | 'next' | 'prev' | 'seek', positionSec?: number) => void;
  onFocusSource: (sessionId: string) => void;
  volume: number;
  muted: boolean;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
  audioSessions: AudioMixerApp[];
  outputDevices: AudioOutputDevice[];
  onAppVolumeChange: (pid: number, v: number) => void;
  onAppMuteToggle: (pid: number, muted: boolean) => void;
  onSelectOutputDevice: (id: string) => void;
  onNextPanel: () => void;
  subPanel: MediaSubPanel;
  onSubPanelChange: (panel: MediaSubPanel) => void;
  onOpenExternal: (url: string) => void;
  onRefreshMedia?: () => void;
  paused?: boolean;
}

function fmtSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const AudioVisualizer: React.FC<{ playing: boolean; compact?: boolean }> = ({
  playing,
  compact = false,
}) => (
  <div
    className={`nectar-viz ${playing ? 'playing' : 'paused'} ${compact ? 'compact' : ''}`}
    aria-hidden="true"
  >
    <span className="nectar-viz-bar b1" />
    <span className="nectar-viz-bar b2" />
    <span className="nectar-viz-bar b3" />
    <span className="nectar-viz-bar b4" />
    <span className="nectar-viz-bar b5" />
  </div>
);

const TitleMarquee: React.FC<{
  text: string;
  onClick: () => void;
  titleHint: string;
}> = ({ text, onClick, titleHint }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [overflowPx, setOverflowPx] = useState(0);

  useEffect(() => {
    const check = () => {
      if (!containerRef.current || !measureRef.current) return;
      const diff = measureRef.current.scrollWidth - containerRef.current.clientWidth;
      setOverflowPx(diff > 4 ? Math.ceil(diff) : 0);
    };
    check();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(check) : null;
    if (ro && containerRef.current) ro.observe(containerRef.current);
    return () => ro?.disconnect();
  }, [text]);

  const shouldScroll = overflowPx > 0;
  const duration = Math.max(6, Math.min(18, overflowPx / 18 + 4.5));

  return (
    <div
      ref={containerRef}
      className={`mp-nectar-marquee ${shouldScroll ? 'overflowing' : ''}`}
    >
      <button
        type="button"
        className={`mp-nectar-title-btn ${shouldScroll ? 'scrolling' : ''}`}
        style={
          shouldScroll
            ? ({
                '--marquee-dist': `-${overflowPx + 14}px`,
                '--marquee-dur': `${duration}s`,
              } as React.CSSProperties)
            : undefined
        }
        onClick={onClick}
        title={titleHint}
      >
        <span ref={measureRef}>{text}</span>
      </button>
    </div>
  );
};

// Crisp Nectar double-triangle rewind/forward & bold pause/play glyphs
const RewindIcon = () => (
  <svg width="20" height="14" viewBox="0 0 22 14" fill="currentColor" aria-hidden="true">
    <path d="M10.4 1.2a1 1 0 0 1 1.6.8v10a1 1 0 0 1-1.6.8L2.6 7.8a1 1 0 0 1 0-1.6l7.8-5z" />
    <path d="M19.8 1.2a1 1 0 0 1 1.6.8v10a1 1 0 0 1-1.6.8L12 7.8a1 1 0 0 1 0-1.6l7.8-5z" />
  </svg>
);

const ForwardIcon = () => (
  <svg width="20" height="14" viewBox="0 0 22 14" fill="currentColor" aria-hidden="true">
    <path d="M2.2 1.2A1 1 0 0 0 .6 2v10a1 1 0 0 0 1.6.8l7.8-5a1 1 0 0 0 0-1.6l-7.8-5z" />
    <path d="M11.6 1.2A1 1 0 0 0 10 2v10a1 1 0 0 0 1.6.8l7.8-5a1 1 0 0 0 0-1.6l-7.8-5z" />
  </svg>
);

const PauseBarsIcon = () => (
  <svg width="20" height="22" viewBox="0 0 20 22" fill="currentColor" aria-hidden="true">
    <rect x="2" y="1" width="6" height="20" rx="2" />
    <rect x="12" y="1" width="6" height="20" rx="2" />
  </svg>
);

const PlaySolidIcon = () => (
  <svg width="20" height="22" viewBox="0 0 20 22" fill="currentColor" aria-hidden="true">
    <path d="M3.5 2.1a1.5 1.5 0 0 1 2.25-1.3l13 8.1a1.5 1.5 0 0 1 0 2.55l-13 8.1a1.5 1.5 0 0 1-2.25-1.3V2.1z" />
  </svg>
);

export const MediaControlPanel: React.FC<MediaControlPanelProps> = ({
  language,
  sessions,
  activeIdx,
  onSelectSession,
  onCommand,
  onFocusSource,
  volume,
  muted,
  onVolumeChange,
  onToggleMute,
  audioSessions,
  outputDevices,
  onAppVolumeChange,
  onAppMuteToggle,
  onSelectOutputDevice,
  onNextPanel,
  subPanel,
  onSubPanelChange,
  onOpenExternal,
  onRefreshMedia,
  paused = false,
}) => {
  const [skipDir, setSkipDir] = useState<'prev' | 'next' | null>(null);
  const [localPos, setLocalPos] = useState(0);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const anchorRef = useRef<{ sessionId: string; basePos: number; anchorMs: number }>({
    sessionId: '',
    basePos: 0,
    anchorMs: Date.now(),
  });

  const current = sessions[activeIdx] || sessions[0] || null;
  const displayVol = muted ? 0 : volume;

  // Reset local interpolation anchor when SMTC updates position/track
  useEffect(() => {
    if (!current || isScrubbing) return;
    anchorRef.current = {
      sessionId: current.id,
      basePos: current.positionSec,
      anchorMs: Date.now(),
    };
    setLocalPos(current.positionSec);
  }, [current?.id, current?.positionSec, current?.isPlaying, isScrubbing]);

  // Smooth 250ms playback progression while playing (paused when Power Saver or collapsed)
  useEffect(() => {
    if (paused || !current || !current.isPlaying || current.durationSec <= 0 || isScrubbing) return;
    const id = window.setInterval(() => {
      const elapsed = (Date.now() - anchorRef.current.anchorMs) / 1000;
      const next = Math.min(current.durationSec, Math.max(0, anchorRef.current.basePos + elapsed));
      setLocalPos(next);
    }, 250);
    return () => window.clearInterval(id);
  }, [paused, current?.id, current?.isPlaying, current?.durationSec, isScrubbing]);

  const triggerSkip = (dir: 'prev' | 'next') => {
    setSkipDir(dir);
    onCommand(dir);
    window.setTimeout(() => setSkipDir(null), 220);
  };

  if (!current) {
    return (
      <div className="mp-empty">
        <Music2 size={22} style={{ opacity: 0.48 }} />
        <div className="mp-empty-title">
          {language === 'tr' ? 'Aktif medya yok' : 'No active media'}
        </div>
        <div className="mp-empty-desc">
          {language === 'tr'
            ? 'YouTube, Spotify veya VLC’den bir medya oynattığınızda burada otomatik görünür.'
            : 'Play a video or song in YouTube, Spotify, or VLC to control it here.'}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          {onRefreshMedia && (
            <button type="button" className="mini-pill-btn" onClick={onRefreshMedia}>
              <RefreshCw size={10} /> {language === 'tr' ? 'Yenile' : 'Refresh'}
            </button>
          )}
          <button
            type="button"
            className="mini-pill-btn"
            onClick={() => onOpenExternal('https://www.youtube.com')}
          >
            YouTube <ExternalLink size={10} />
          </button>
          <button
            type="button"
            className="mini-pill-btn"
            onClick={() => onOpenExternal('spotify:')}
          >
            Spotify <ExternalLink size={10} />
          </button>
        </div>
      </div>
    );
  }

  const hasDuration = current.durationSec > 0;
  const clampedPos = hasDuration ? Math.min(current.durationSec, Math.max(0, localPos)) : 0;
  const pct = hasDuration ? (clampedPos / current.durationSec) * 100 : 100;
  const remaining = hasDuration ? Math.max(0, current.durationSec - clampedPos) : 0;

  return (
    <div className="mp-nectar-wrap">
      {/* Row 1: 50x50 Artwork (3D flip on change) + Marquee Title/Artist + Next Chevron + 5-bar Visualizer */}
      <div className="mp-nectar-top">
        <button
          type="button"
          className="mp-nectar-art-wrap"
          onClick={() => onFocusSource(current.id)}
          title={language === 'tr' ? `${current.appName} penceresine git` : `Focus ${current.appName}`}
        >
          <span
            className="mp-nectar-art-glow"
            style={{ background: 'var(--music-accent, var(--notch-accent))', transition: 'background 0.45s ease' }}
          />
          <AnimatePresence mode="wait">
            <motion.span
              key={`${current.id}:${current.title}`}
              className="mp-nectar-art"
              initial={{ opacity: 0, rotateY: -22, scale: 0.9 }}
              animate={{ opacity: 1, rotateY: 0, scale: 1 }}
              exit={{ opacity: 0, rotateY: 22, scale: 0.9 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background: current.thumbnail
                  ? '#000'
                  : `linear-gradient(135deg, var(--music-accent, var(--notch-accent)), #181a20)`,
              }}
            >
              {current.thumbnail ? (
                <img src={current.thumbnail} alt="" draggable={false} />
              ) : (
                <Music2 size={20} color="#fff" />
              )}
            </motion.span>
          </AnimatePresence>
        </button>

        <div className="mp-nectar-meta">
          <TitleMarquee
            text={current.title}
            onClick={() => onFocusSource(current.id)}
            titleHint={language === 'tr' ? 'Uygulamayı öne getir' : 'Focus playing app'}
          />
          <div className="mp-nectar-subrow">
            <span className="mp-nectar-artist">{current.artist || current.appName}</span>
            {sessions.length > 1 && (
              <button
                type="button"
                className="mp-nectar-src-chip"
                onClick={() => onSelectSession((activeIdx + 1) % sessions.length)}
                title={language === 'tr' ? 'Medya kaynağı değiştir' : 'Switch source'}
              >
                {current.appName} · {activeIdx + 1}/{sessions.length}
              </button>
            )}
          </div>
        </div>

        <div className="mp-nectar-right">
          <button
            type="button"
            className="mp-nectar-chevron"
            onClick={onNextPanel}
            title={language === 'tr' ? 'Sonraki panel' : 'Next panel'}
          >
            <ChevronRight size={17} />
          </button>
          <AudioVisualizer playing={current.isPlaying} />
        </div>
      </div>

      {/* Row 2: Elapsed | Dynamic Accent Seek Bar | -Remaining */}
      <div className="mp-nectar-progress">
        <span className="mp-nectar-time">{hasDuration ? fmtSec(clampedPos) : '0:00'}</span>
        <div className={`mp-nectar-track ${hasDuration ? '' : 'live'}`}>
          <div className="mp-nectar-track-fill" style={{ width: `${pct}%` }} />
          {hasDuration && current.seekEnabled !== false && (
            <input
              type="range"
              className="nectar-track-input"
              min={0}
              max={current.durationSec}
              step={1}
              value={Math.round(clampedPos)}
              onPointerDown={() => setIsScrubbing(true)}
              onPointerUp={() => setIsScrubbing(false)}
              onBlur={() => setIsScrubbing(false)}
              onChange={(e) => {
                const v = Number(e.target.value);
                setLocalPos(v);
                anchorRef.current = {
                  sessionId: current.id,
                  basePos: v,
                  anchorMs: Date.now(),
                };
                onCommand('seek', v);
              }}
            />
          )}
        </div>
        <span className="mp-nectar-time right">
          {hasDuration ? `-${fmtSec(remaining)}` : language === 'tr' ? 'CANLI' : 'LIVE'}
        </span>
      </div>

      {/* Row 3: Speaker (left) | Prev / Pause-Play / Next (center) | Headphones (right) */}
      <div className="mp-nectar-controls">
        <button
          type="button"
          className={`mp-nectar-icon-btn ${subPanel === 'volume' || subPanel === 'mixer' ? 'active' : ''}`}
          onClick={() => onSubPanelChange(subPanel === 'volume' ? 'none' : 'volume')}
          onWheel={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onVolumeChange(displayVol + (e.deltaY < 0 ? 4 : -4));
          }}
          title={language === 'tr' ? 'Ses & Karıştırıcı (kaydırarak değiştir)' : 'Volume & Mixer (scroll to adjust)'}
        >
          {muted || volume === 0 ? (
            <VolumeX size={19} />
          ) : volume < 50 ? (
            <Volume1 size={19} />
          ) : (
            <Volume2 size={19} />
          )}
        </button>

        <div className="mp-nectar-transport">
          <motion.button
            type="button"
            className="mp-nectar-skip-btn"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            animate={skipDir === 'prev' ? { x: -4 } : { x: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => triggerSkip('prev')}
            title={language === 'tr' ? 'Önceki' : 'Previous'}
          >
            <RewindIcon />
          </motion.button>

          <motion.button
            type="button"
            className="mp-nectar-play-btn"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => onCommand('playpause')}
            title={current.isPlaying ? (language === 'tr' ? 'Duraklat' : 'Pause') : language === 'tr' ? 'Oynat' : 'Play'}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={current.isPlaying ? 'pause' : 'play'}
                initial={{ opacity: 0, scale: 0.72 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.72 }}
                transition={{ duration: 0.12 }}
                style={{ display: 'grid', placeItems: 'center' }}
              >
                {current.isPlaying ? <PauseBarsIcon /> : <PlaySolidIcon />}
              </motion.span>
            </AnimatePresence>
          </motion.button>

          <motion.button
            type="button"
            className="mp-nectar-skip-btn"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            animate={skipDir === 'next' ? { x: 4 } : { x: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => triggerSkip('next')}
            title={language === 'tr' ? 'Sonraki' : 'Next'}
          >
            <ForwardIcon />
          </motion.button>
        </div>

        <button
          type="button"
          className={`mp-nectar-icon-btn ${subPanel === 'devices' ? 'active' : ''}`}
          onClick={() => onSubPanelChange(subPanel === 'devices' ? 'none' : 'devices')}
          title={language === 'tr' ? 'Ses Çıkış Cihazı' : 'Audio Output Device'}
        >
          <Headphones size={19} />
        </button>
      </div>

      {/* Expandable Inline Sub-Panels */}
      <AnimatePresence initial={false}>
        {subPanel !== 'none' && (
          <motion.div
            key={subPanel}
            className="mp-nectar-subpanel"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
          >
            {subPanel === 'volume' && (
              <div className="mp-inline-vol-row">
                <button
                  type="button"
                  className="top-icon-btn"
                  onClick={onToggleMute}
                  title={language === 'tr' ? 'Sesi kapat / aç' : 'Mute / Unmute'}
                >
                  {muted || volume === 0 ? <VolumeX size={13} /> : <Volume2 size={13} />}
                </button>
                <div className="mp-nectar-track vol">
                  <div className="mp-nectar-track-fill" style={{ width: `${displayVol}%` }} />
                  <input
                    type="range"
                    className="nectar-track-input"
                    min={0}
                    max={100}
                    value={displayVol}
                    onChange={(e) => onVolumeChange(Number(e.target.value))}
                  />
                </div>
                <span className="cc-pct">{displayVol}%</span>
                <button
                  type="button"
                  className="mini-pill-btn"
                  style={{ padding: '3px 7px', fontSize: 10 }}
                  onClick={() => onSubPanelChange('mixer')}
                  title={language === 'tr' ? 'Windows Ses Karıştırıcısı' : 'Windows Volume Mixer'}
                >
                  <Sliders size={10} /> {language === 'tr' ? 'Karıştırıcı' : 'Mixer'}
                </button>
              </div>
            )}

            {subPanel === 'mixer' && (
              <div className="mp-sub-body">
                <div className="subview-head">
                  <button
                    type="button"
                    className="mini-pill-btn"
                    style={{ padding: '2px 6px', fontSize: 10 }}
                    onClick={() => onSubPanelChange('volume')}
                  >
                    <ChevronLeft size={11} /> {language === 'tr' ? 'Geri' : 'Back'}
                  </button>
                  <span style={{ fontSize: 11, fontWeight: 600 }}>
                    {language === 'tr' ? 'Ses Karıştırıcısı' : 'Volume Mixer'}
                  </span>
                </div>
                <div className="mixer-list notch-scroll">
                  {audioSessions.length === 0 ? (
                    <div style={{ fontSize: 10.5, color: 'var(--notch-muted)', textAlign: 'center', padding: 12 }}>
                      {language === 'tr' ? 'Aktif ses oturumu yok.' : 'No active audio sessions.'}
                    </div>
                  ) : (
                    audioSessions.map((s) => (
                      <div key={s.pid} className="mixer-item">
                        <button
                          type="button"
                          className="top-icon-btn"
                          onClick={() => onAppMuteToggle(s.pid, !s.muted)}
                        >
                          {s.muted || s.volume === 0 ? <VolumeX size={12} /> : <Volume2 size={12} />}
                        </button>
                        <div className="mixer-name-wrap">
                          <div className="mixer-name">{s.name}</div>
                          <div className="mixer-peak-bar">
                            <div
                              className="mixer-peak-fill"
                              style={{ width: `${Math.min(100, Math.round(s.peak * 100))}%` }}
                            />
                          </div>
                        </div>
                        <div className="mp-nectar-track vol">
                          <div
                            className="mp-nectar-track-fill"
                            style={{ width: `${s.muted ? 0 : s.volume}%` }}
                          />
                          <input
                            type="range"
                            className="nectar-track-input"
                            min={0}
                            max={100}
                            value={s.muted ? 0 : s.volume}
                            onChange={(e) => onAppVolumeChange(s.pid, Number(e.target.value))}
                          />
                        </div>
                        <span className="cc-pct">{s.muted ? '0%' : `${s.volume}%`}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {subPanel === 'devices' && (
              <div className="mp-sub-body">
                <div className="subview-head">
                  <button
                    type="button"
                    className="mini-pill-btn"
                    style={{ padding: '2px 6px', fontSize: 10 }}
                    onClick={() => onSubPanelChange('none')}
                  >
                    <ChevronLeft size={11} /> {language === 'tr' ? 'Kapat' : 'Close'}
                  </button>
                  <span style={{ fontSize: 11, fontWeight: 600 }}>
                    {language === 'tr' ? 'Ses Çıkışı' : 'Audio Output'}
                  </span>
                  <button
                    type="button"
                    className="mini-pill-btn"
                    style={{ padding: '2px 6px', fontSize: 10 }}
                    onClick={() => onSubPanelChange('mixer')}
                  >
                    <Sliders size={10} /> {language === 'tr' ? 'Karıştırıcı' : 'Mixer'}
                  </button>
                </div>
                <div className="mixer-list notch-scroll">
                  {outputDevices.length === 0 ? (
                    <div style={{ fontSize: 10.5, color: 'var(--notch-muted)', textAlign: 'center', padding: 12 }}>
                      {language === 'tr' ? 'Ses cihazı bulunamadı.' : 'No audio devices found.'}
                    </div>
                  ) : (
                    outputDevices.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        className={`device-row ${d.isDefault ? 'active' : ''}`}
                        onClick={() => onSelectOutputDevice(d.id)}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {d.name}
                        </span>
                        {d.isDefault && <Check size={13} />}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
