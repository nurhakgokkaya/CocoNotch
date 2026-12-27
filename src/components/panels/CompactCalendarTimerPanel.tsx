import React, { useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, AlarmClock, Plus } from 'lucide-react';
import type { Language, ReminderItem } from '../../types/notch';

interface CompactCalendarTimerPanelProps {
  language: Language;
  timerSeconds: number;
  timerRunning: boolean;
  onStartPause: () => void;
  onReset: (sec: number) => void;
  reminders: ReminderItem[];
  onAddReminder: (title: string, mins: number) => void;
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const CompactCalendarTimerPanel: React.FC<CompactCalendarTimerPanelProps> = ({
  language,
  timerSeconds,
  timerRunning,
  onStartPause,
  onReset,
  reminders,
  onAddReminder,
}) => {
  const [remText, setRemText] = useState('');
  const now = new Date();
  const calDays = useMemo(() => {
    const y = now.getFullYear();
    const m = now.getMonth();
    const offset = (new Date(y, m, 1).getDay() + 6) % 7;
    const total = new Date(y, m + 1, 0).getDate();
    const list: Array<number | null> = Array(offset).fill(null);
    for (let d = 1; d <= total; d++) list.push(d);
    return list;
  }, [now.getMonth(), now.getFullYear()]);

  return (
    <div className="cal-timer-grid">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--notch-text-dim)' }}>
          {now.toLocaleDateString(language === 'tr' ? 'tr-TR' : 'en-US', { month: 'long', year: 'numeric' })}
        </div>
        <div className="cal-grid">
          {(language === 'tr' ? ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'] : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']).map((d) => (
            <div key={d} className="cal-head">{d}</div>
          ))}
          {calDays.map((d, i) => (
            <div key={i} className={`cal-day ${d === now.getDate() ? 'today' : ''}`}>
              {d || ''}
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, justifyContent: 'space-between', borderLeft: '1px solid var(--notch-border)', paddingLeft: 10 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--notch-muted)', letterSpacing: '0.06em' }}>
            {language === 'tr' ? 'ODAK / SAYAÇ' : 'FOCUS TIMER'}
          </span>
          <div style={{ fontSize: 24, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
            {fmt(timerSeconds)}
          </div>
          <div style={{ display: 'flex', gap: 5 }}>
            <button type="button" className="mini-pill-btn primary" onClick={onStartPause}>
              {timerRunning ? <Pause size={11} /> : <Play size={11} />}
            </button>
            <button type="button" className="mini-pill-btn" onClick={() => onReset(25 * 60)}>25m</button>
            <button type="button" className="mini-pill-btn" onClick={() => onReset(5 * 60)}>5m</button>
            <button type="button" className="mini-pill-btn" onClick={() => onReset(25 * 60)}>
              <RotateCcw size={11} />
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', gap: 4 }}>
            <input
              className="mini-input"
              placeholder={language === 'tr' ? 'Anımsatıcı...' : 'Remind...'}
              value={remText}
              onChange={(e) => setRemText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && remText.trim()) {
                  onAddReminder(remText.trim(), 10);
                  setRemText('');
                }
              }}
            />
            <button
              type="button"
              className="mini-pill-btn"
              onClick={() => {
                if (remText.trim()) {
                  onAddReminder(remText.trim(), 10);
                  setRemText('');
                }
              }}
            >
              <Plus size={11} />
            </button>
          </div>
          {reminders[0] && (
            <div style={{ fontSize: 10, color: 'var(--notch-text-dim)', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              <AlarmClock size={10} /> {reminders[0].title}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
