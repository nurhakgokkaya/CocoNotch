import React, { useRef, useState } from 'react';
import { Clipboard, Copy, FolderUp, Pin, Trash2 } from 'lucide-react';
import type { ClipboardItem, Language, ShelfItem } from '../../types/notch';

interface CompactShelfClipPanelProps {
  language: Language;
  shelf: ShelfItem[];
  onAddFiles: (files: FileList) => void;
  onRemoveShelf: (id: string) => void;
  clipboard: ClipboardItem[];
  onCopy: (text: string) => void;
  onTogglePinClip: (id: string) => void;
}

export const CompactShelfClipPanel: React.FC<CompactShelfClipPanelProps> = ({
  language,
  shelf,
  onAddFiles,
  onRemoveShelf,
  clipboard,
  onCopy,
  onTogglePinClip,
}) => {
  const [tab, setTab] = useState<'shelf' | 'clip'>('shelf');
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="cc-wrap" style={{ gap: 7 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 4 }}>
          <button type="button" className={`mini-pill-btn ${tab === 'shelf' ? 'active' : ''}`} onClick={() => setTab('shelf')}>
            <FolderUp size={11} /> {language === 'tr' ? 'Dosya Rafı' : 'Shelf'} ({shelf.length})
          </button>
          <button type="button" className={`mini-pill-btn ${tab === 'clip' ? 'active' : ''}`} onClick={() => setTab('clip')}>
            <Clipboard size={11} /> {language === 'tr' ? 'Pano' : 'Clipboard'} ({clipboard.length})
          </button>
        </div>
        {tab === 'shelf' && (
          <>
            <input ref={fileRef} type="file" multiple hidden onChange={(e) => e.target.files && onAddFiles(e.target.files)} />
            <button type="button" className="mini-pill-btn primary" onClick={() => fileRef.current?.click()}>
              + {language === 'tr' ? 'Ekle' : 'Add'}
            </button>
          </>
        )}
      </div>

      {tab === 'shelf' ? (
        <div className="mixer-list notch-scroll">
          {shelf.length === 0 ? (
            <div style={{ flex: 1, display: 'grid', placeItems: 'center', border: '1px dashed var(--notch-border)', borderRadius: 11, fontSize: 11, color: 'var(--notch-muted)', padding: 18 }}>
              {language === 'tr' ? 'Dosyaları notch üzerine sürükleyip bırakın' : 'Drop files or text onto the notch'}
            </div>
          ) : (
            shelf.map((item) => (
              <div key={item.id} className="mixer-item" style={{ justifyContent: 'space-between' }}>
                <span style={{ fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.name}
                </span>
                <div style={{ display: 'flex', gap: 4 }}>
                  {item.textContent && (
                    <button type="button" className="top-icon-btn" onClick={() => onCopy(item.textContent!)}>
                      <Copy size={11} />
                    </button>
                  )}
                  <button type="button" className="top-icon-btn" onClick={() => onRemoveShelf(item.id)}>
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="mixer-list notch-scroll">
          {[...clipboard]
            .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.timestamp - a.timestamp)
            .slice(0, 6)
            .map((c) => (
              <div key={c.id} className="mixer-item" style={{ justifyContent: 'space-between', cursor: 'pointer' }} onClick={() => onCopy(c.text)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                  {c.type === 'color' && (
                    <span style={{ width: 11, height: 11, borderRadius: 3, background: c.text, flexShrink: 0, border: '1px solid rgba(255,255,255,0.25)' }} />
                  )}
                  <span style={{ fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.text}</span>
                </div>
                <button
                  type="button"
                  className={`top-icon-btn ${c.pinned ? 'active' : ''}`}
                  onClick={(e) => { e.stopPropagation(); onTogglePinClip(c.id); }}
                >
                  <Pin size={11} />
                </button>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};
