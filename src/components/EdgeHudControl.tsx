import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sun, Volume1, Volume2, VolumeX } from 'lucide-react';
import type { EdgeSide } from '../types/notch';

interface EdgeHudControlProps {
  kind: 'volume' | 'brightness';
  side: EdgeSide;
  value: number;
  muted?: boolean;
  min?: number;
  max?: number;
  stackedSlot?: 'single' | 'top' | 'bottom';
  powerSaver?: boolean;
  onChange: (value: number) => void;
  onToggleMute?: () => void;
  onMouseIgnoreChange?: (ignore: boolean) => void;
}

export const EdgeHudControl: React.FC<EdgeHudControlProps> = ({
  kind,
  side,
  value,
  muted = false,
  min = kind === 'brightness' ? 5 : 0,
  max = 100,
  stackedSlot = 'single',
  powerSaver = false,
  onChange,
  onToggleMute,
  onMouseIgnoreChange,
}) => {
  const [open, setOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const displayVal = kind === 'volume' && muted ? 0 : Math.max(min, Math.min(max, Math.round(value)));
  const fillPct = Math.max(0, Math.min(100, ((displayVal - min) / (max - min)) * 100));
  const slotClass = stackedSlot === 'single' ? '' : `slot-${stackedSlot}`;

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openHud = useCallback(() => {
    clearCloseTimer();
    setOpen(true);
    onMouseIgnoreChange?.(false);
  }, [clearCloseTimer, onMouseIgnoreChange]);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    if (draggingRef.current) return;
    closeTimerRef.current = window.setTimeout(() => {
      if (draggingRef.current) return;
      setOpen(false);
      onMouseIgnoreChange?.(true);
    }, 260);
  }, [clearCloseTimer, onMouseIgnoreChange]);

  useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  const updateFromClientY = useCallback(
    (clientY: number) => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) return;
      const ratio = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const next = Math.round(min + ratio * (max - min));
      onChange(next);
    },
    [min, max, onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    clearCloseTimer();
    draggingRef.current = true;
    setDragging(true);
    setOpen(true);
    onMouseIgnoreChange?.(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientY(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    e.preventDefault();
    updateFromClientY(e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!e.currentTarget.matches(':hover')) {
      scheduleClose();
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const delta = e.deltaY < 0 ? 4 : -4;
    const base = kind === 'volume' && muted ? 0 : value;
    onChange(Math.max(min, Math.min(max, Math.round(base + delta))));
  };

  const renderIcon = () => {
    if (kind === 'brightness') return <Sun size={15} color="var(--notch-accent)" />;
    if (muted || displayVal === 0) return <VolumeX size={15} color="var(--notch-muted)" />;
    if (displayVal < 50) return <Volume1 size={15} color="var(--notch-accent)" />;
    return <Volume2 size={15} color="var(--notch-accent)" />;
  };

  const slideOffset = side === 'left' ? -14 : 14;

  return (
    <>
      <div
        className={`edge-hud-trigger ${side} ${slotClass}`}
        onMouseEnter={openHud}
        onMouseLeave={scheduleClose}
        onWheel={handleWheel}
        aria-label={kind === 'volume' ? 'Ses kenar kontrolü' : 'Parlaklık kenar kontrolü'}
      >
        <span className={`edge-hud-handle ${side} ${open ? 'hidden' : ''}`} />
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            key={`edge-hud-${kind}-${side}`}
            className={`edge-hud-pill ${side} ${slotClass} ${powerSaver ? 'power-saver' : ''} ${dragging ? 'dragging' : ''}`}
            initial={{ opacity: 0, x: slideOffset }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: slideOffset }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            onMouseEnter={openHud}
            onMouseLeave={scheduleClose}
            onWheel={handleWheel}
          >
            <button
              type="button"
              className="edge-icon-btn"
              onClick={(e) => {
                e.stopPropagation();
                if (kind === 'volume') onToggleMute?.();
              }}
              title={kind === 'volume' ? (muted ? 'Sesi Aç' : 'Sessize Al') : 'Parlaklık'}
              aria-label={kind === 'volume' ? (muted ? 'Sesi Aç' : 'Sessize Al') : 'Parlaklık'}
              style={{ cursor: kind === 'volume' ? 'pointer' : 'default' }}
            >
              {renderIcon()}
            </button>

            <div
              className="edge-slider-hit"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              role="slider"
              aria-label={kind === 'volume' ? 'Ses seviyesi' : 'Ekran parlaklığı'}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={displayVal}
              tabIndex={0}
            >
              <div ref={trackRef} className="edge-slider-track">
                <div className="edge-slider-fill" style={{ height: `${fillPct}%` }} />
              </div>
            </div>

            <span className="edge-hud-val">{displayVal}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
