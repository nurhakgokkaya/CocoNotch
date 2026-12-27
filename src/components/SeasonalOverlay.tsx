import React, { useMemo } from 'react';
import type { SeasonalEffect } from '../types/notch';

interface SeasonalOverlayProps {
  effect: SeasonalEffect;
}

export const SeasonalOverlay: React.FC<SeasonalOverlayProps> = ({ effect }) => {
  const items = useMemo(() => {
    return Array.from({ length: effect === 'stars' ? 18 : 14 }, (_, i) => ({
      id: i,
      left: (i * 7.3 + (i % 3) * 4) % 98,
      top: (i * 11.7) % 92,
      delay: (i * 0.45) % 4.5,
      duration: 4.5 + (i % 5) * 1.1,
      size: effect === 'sakura' ? 6 + (i % 4) : 2.5 + (i % 3) * 1.2,
    }));
  }, [effect]);

  if (effect === 'none') return null;

  if (effect === 'stars') {
    return (
      <div className="seasonal-layer" aria-hidden="true">
        {items.map((it) => (
          <span
            key={it.id}
            className="seasonal-star"
            style={{
              left: `${it.left}%`,
              top: `${it.top}%`,
              width: `${it.size}px`,
              height: `${it.size}px`,
              animationDelay: `${it.delay}s`,
              animationDuration: `${1.8 + (it.id % 3) * 0.7}s`,
            }}
          />
        ))}
      </div>
    );
  }

  const colorForEffect = (idx: number) => {
    if (effect === 'snow') return 'rgba(255,255,255,0.82)';
    if (effect === 'sakura') return idx % 2 === 0 ? '#fda4af' : '#fbcfe8';
    if (effect === 'autumn') return idx % 2 === 0 ? '#fb923c' : '#f59e0b';
    if (effect === 'fireworks') return ['#facc15', '#38bdf8', '#fb7185', '#4ade80'][idx % 4];
    return '#fff';
  };

  return (
    <div className="seasonal-layer" aria-hidden="true">
      {items.map((it) => (
        <span
          key={it.id}
          className="seasonal-particle"
          style={{
            left: `${it.left}%`,
            width: `${it.size}px`,
            height: effect === 'sakura' || effect === 'autumn' ? `${it.size * 0.65}px` : `${it.size}px`,
            borderRadius: effect === 'sakura' || effect === 'autumn' ? '60% 20% 60% 20%' : '999px',
            background: colorForEffect(it.id),
            animationDelay: `${it.delay}s`,
            animationDuration: `${it.duration}s`,
          }}
        />
      ))}
    </div>
  );
};
