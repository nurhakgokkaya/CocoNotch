import React, { useMemo, useState } from 'react';
import {
  Battery,
  BatteryCharging,
  Code2,
  Cpu,
  Folder,
  Globe,
  Music,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import type { Language, LiveSystemState, QuickAppItem } from '../../types/notch';
import { EMOJI_LIST } from '../../data/emojis';
import { computeHealthScore } from '../../services/platformBridge';

export const CompactEmojiPanel: React.FC<{ language: Language; onCopy: (text: string) => void }> = ({
  language,
  onCopy,
}) => {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return EMOJI_LIST.slice(0, 64);
    return EMOJI_LIST.filter((e) => e.name.includes(t) || e.keywords.toLowerCase().includes(t) || e.char.includes(t));
  }, [q]);

  return (
    <div className="cc-wrap" style={{ gap: 6 }}>
      <input
        className="mini-input"
        placeholder={language === 'tr' ? 'Emoji ara (kalp, ateş, kedi)...' : 'Search emojis...'}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="emoji-grid-compact notch-scroll">
        {list.map((e, i) => (
          <button key={`${e.name}-${i}`} type="button" className="emoji-cell-compact" title={e.name} onClick={() => onCopy(e.char)}>
            {e.char}
          </button>
        ))}
      </div>
    </div>
  );
};

const ICON_MAP: Record<string, React.ReactNode> = {
  Code2: <Code2 size={14} />,
  Terminal: <Terminal size={14} />,
  Folder: <Folder size={14} />,
  Music: <Music size={14} />,
  Globe: <Globe size={14} />,
  SlidersHorizontal: <SlidersHorizontal size={14} />,
};

export const CompactLauncherPanel: React.FC<{
  language: Language;
  apps: QuickAppItem[];
  onLaunch: (target: string, label: string) => void;
  onCopy: (text: string) => void;
}> = ({ language, apps, onLaunch, onCopy }) => {
  const [q, setQ] = useState('');
  const mathVal = useMemo(() => {
    const raw = q.trim();
    if (/^[0-9+\-*/().\s]+$/.test(raw) && /[+\-*/]/.test(raw)) {
      try {
        const res = Function(`"use strict"; return (${raw});`)();
        if (typeof res === 'number' && Number.isFinite(res)) return String(res);
      } catch {}
    }
    return null;
  }, [q]);

  const filtered = apps.filter((a) => !q.trim() || a.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="cc-wrap" style={{ gap: 7 }}>
      <input
        className="mini-input"
        placeholder={language === 'tr' ? 'Uygulama ara veya hesapla (125*8)...' : 'Search apps or calculate...'}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && mathVal) onCopy(mathVal);
        }}
      />
      {mathVal && (
        <button type="button" className="device-row active" onClick={() => onCopy(mathVal)}>
          <span>= {mathVal}</span>
          <span style={{ fontSize: 10 }}>{language === 'tr' ? 'Kopyala' : 'Copy'}</span>
        </button>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
        {filtered.slice(0, 6).map((a) => (
          <button
            key={a.id}
            type="button"
            className="device-row"
            style={{ justifyContent: 'flex-start', padding: '7px 8px' }}
            onClick={() => onLaunch(a.path, a.name)}
          >
            <span style={{ color: a.color, display: 'grid', placeItems: 'center' }}>{ICON_MAP[a.icon] || <Globe size={13} />}</span>
            <span style={{ fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export const CompactStatusPanel: React.FC<{
  language: Language;
  live: LiveSystemState;
}> = ({ language, live }) => {
  const score = computeHealthScore(live);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 7, alignItems: 'stretch' }}>
      <div className="mixer-item" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px 10px', gap: 3 }}>
        <span style={{ fontSize: 10, color: 'var(--notch-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
          <Cpu size={11} /> CPU
        </span>
        <span style={{ fontSize: 18, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>%{live.cpu}</span>
        <span style={{ fontSize: 10, color: 'var(--notch-text-dim)' }}>RAM %{live.ramPercent}</span>
      </div>
      <div className="mixer-item" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px 10px', gap: 3 }}>
        <span style={{ fontSize: 10, color: 'var(--notch-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
          {live.batteryCharging ? <BatteryCharging size={11} color="#4ade80" /> : <Battery size={11} />}
          {language === 'tr' ? 'Pil' : 'Battery'}
        </span>
        <span style={{ fontSize: 18, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>%{live.batteryPercent}</span>
        <span style={{ fontSize: 10, color: 'var(--notch-text-dim)' }}>
          {live.batteryCharging ? (language === 'tr' ? 'Şarjda' : 'Charging') : (language === 'tr' ? 'Pilde' : 'Battery')}
        </span>
      </div>
      <div className="mixer-item" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px 10px', gap: 3 }}>
        <span style={{ fontSize: 10, color: 'var(--notch-muted)' }}>
          {language === 'tr' ? 'Sağlık' : 'Health'}
        </span>
        <span style={{ fontSize: 18, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: score >= 75 ? '#4ade80' : '#fbbf24' }}>
          {score}
        </span>
        <span style={{ fontSize: 10, color: 'var(--notch-text-dim)' }}>/ 100</span>
      </div>
    </div>
  );
};
