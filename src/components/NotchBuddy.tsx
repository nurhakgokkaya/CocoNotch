import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BuddyAccessory, BuddyMood, BuddySettings, BuddySkin, Language } from '../types/notch';
import { BUDDY_PHRASES, PERSONALITY_PET_PHRASES } from '../data/i18n';

interface NotchBuddyProps {
  settings: BuddySettings;
  mood: BuddyMood;
  containerWidth: number;
  isCollapsed: boolean;
  language: Language;
  petSignal?: number;
  leftPad?: number;
  rightPad?: number;
  inline?: boolean;
  paused?: boolean;
  onPet?: (combo: number) => void;
}

interface FloatingParticle {
  id: number;
  symbol: string;
  dx: number;
  dy: number;
  size: number;
  delay: number;
  duration: number;
  rot: number;
  color: string;
}

function renderSkinShape(
  skin: BuddySkin,
  primary: string,
  accent: string,
  isBlinking: boolean,
  mood: BuddyMood,
  eyeOffset: { x: number; y: number },
  cheekColor: string,
  isBlushing: boolean,
  isSuperLove: boolean
) {
  const ex = eyeOffset.x;
  const ey = eyeOffset.y;

  const drawEyes = () => {
    if (isSuperLove) {
      return (
        <>
          <path d="M14 21.8 C11.2 19.6 9.8 18 9.8 16.5 C9.8 15.1 11 14.2 12.2 14.2 C13 14.2 13.7 14.7 14 15.4 C14.3 14.7 15 14.2 15.8 14.2 C17 14.2 18.2 15.1 18.2 16.5 C18.2 18 16.8 19.6 14 21.8 Z" fill="#f43f5e" />
          <path d="M26 21.8 C23.2 19.6 21.8 18 21.8 16.5 C21.8 15.1 23 14.2 24.2 14.2 C25 14.2 25.7 14.7 26 15.4 C26.3 14.7 27 14.2 27.8 14.2 C29 14.2 30.2 15.1 30.2 16.5 C30.2 18 28.8 19.6 26 21.8 Z" fill="#f43f5e" />
        </>
      );
    }
    if (mood === 'sleeping') {
      return (
        <>
          <path d="M11 19 Q14 21 17 19" stroke="#221f26" strokeWidth="2.1" strokeLinecap="round" fill="none" />
          <path d="M23 19 Q26 21 29 19" stroke="#221f26" strokeWidth="2.1" strokeLinecap="round" fill="none" />
        </>
      );
    }
    if (mood === 'blush' || isBlushing) {
      return (
        <>
          <path d="M11 19 Q14 15.5 17 19" stroke="#221f26" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M23 19 Q26 15.5 29 19" stroke="#221f26" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </>
      );
    }
    if (mood === 'charging') {
      return (
        <>
          <path d="M14 15 L15.1 17.6 L17.8 17.8 L15.7 19.5 L16.3 22.1 L14 20.6 L11.7 22.1 L12.3 19.5 L10.2 17.8 L12.9 17.6 Z" fill={accent} />
          <path d="M26 15 L27.1 17.6 L29.8 17.8 L27.7 19.5 L28.3 22.1 L26 20.6 L23.7 22.1 L24.3 19.5 L22.2 17.8 L24.9 17.6 Z" fill={accent} />
        </>
      );
    }
    if (mood === 'dizzy') {
      return (
        <>
          <path d="M11.5 16.5 L16.5 21.5 M16.5 16.5 L11.5 21.5" stroke="#221f26" strokeWidth="2" strokeLinecap="round" />
          <path d="M23.5 16.5 L28.5 21.5 M28.5 16.5 L23.5 21.5" stroke="#221f26" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    }
    if (isBlinking) {
      return (
        <>
          <line x1="11.5" y1="19" x2="16.5" y2="19" stroke="#221f26" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="23.5" y1="19" x2="28.5" y2="19" stroke="#221f26" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    }
    if (skin === 'cyberbot') {
      return (
        <>
          <rect x={11.5 + ex} y={16 + ey} width="5" height="6" rx="1.8" fill="#38bdf8" />
          <rect x={23.5 + ex} y={16 + ey} width="5" height="6" rx="1.8" fill="#38bdf8" />
          <rect x={12.8 + ex} y={17 + ey} width="1.6" height="1.6" rx="0.5" fill="#fff" />
          <rect x={24.8 + ex} y={17 + ey} width="1.6" height="1.6" rx="0.5" fill="#fff" />
        </>
      );
    }
    return (
      <>
        <circle cx={14 + ex} cy={19 + ey} r="2.7" fill="#1e1b24" />
        <circle cx={26 + ex} cy={19 + ey} r="2.7" fill="#1e1b24" />
        <circle cx={13.1 + ex} cy={17.9 + ey} r="1" fill="#ffffff" />
        <circle cx={25.1 + ex} cy={17.9 + ey} r="1" fill="#ffffff" />
      </>
    );
  };

  const drawMouth = () => {
    if (isSuperLove) {
      return <path d="M15.5 23.4 Q20 28.8 24.5 23.4 Z" fill="#f43f5e" stroke="#221f26" strokeWidth="1.2" />;
    }
    if (mood === 'sweating' || mood === 'dizzy') {
      return <path d="M16 25 Q20 22.5 24 25" stroke="#221f26" strokeWidth="1.9" strokeLinecap="round" fill="none" />;
    }
    if (mood === 'sleeping') {
      return <circle cx="20" cy="24.5" r="1.4" fill="#221f26" opacity="0.65" />;
    }
    if (mood === 'vibing') {
      return <path d="M16 23.5 Q20 28.2 24 23.5 Z" fill="#fb7185" stroke="#221f26" strokeWidth="1.2" />;
    }
    if (skin === 'neko' || skin === 'panda') {
      return (
        <path
          d="M16.2 23.4 Q18.1 25.8 20 23.6 Q21.9 25.8 23.8 23.4"
          stroke="#221f26"
          strokeWidth="1.7"
          strokeLinecap="round"
          fill="none"
        />
      );
    }
    if (skin === 'cyberbot') {
      return <rect x="16.5" y="23.5" width="7" height="2" rx="1" fill="#38bdf8" opacity="0.9" />;
    }
    return <path d="M17 23.8 Q20 26.8 23 23.8" stroke="#221f26" strokeWidth="1.9" strokeLinecap="round" fill="none" />;
  };

  const cheeksOpacity = isSuperLove ? 0.96 : isBlushing || mood === 'blush' ? 0.88 : mood === 'vibing' ? 0.65 : 0.42;

  return (
    <g>
      {skin === 'neko' && (
        <>
          <path d="M8 14 L10.5 4 L18 10 Z" fill={primary} stroke="#1f1b24" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M32 14 L29.5 4 L22 10 Z" fill={primary} stroke="#1f1b24" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M10.4 11.4 L11.6 6.8 L15.4 10 Z" fill={cheekColor} opacity="0.7" />
          <path d="M29.6 11.4 L28.4 6.8 L24.6 10 Z" fill={cheekColor} opacity="0.7" />
          <ellipse cx="20" cy="20.5" rx="14.5" ry="12.2" fill={primary} stroke="#1f1b24" strokeWidth="1.3" />
        </>
      )}

      {skin === 'panda' && (
        <>
          <circle cx="9.5" cy="10" r="5.1" fill="#232329" />
          <circle cx="30.5" cy="10" r="5.1" fill="#232329" />
          <ellipse cx="20" cy="20.8" rx="14.6" ry="12.2" fill={primary} stroke="#232329" strokeWidth="1.3" />
          <ellipse cx="13.8" cy="19" rx="4.7" ry="4.2" fill="#232329" opacity="0.88" transform="rotate(-14 13.8 19)" />
          <ellipse cx="26.2" cy="19" rx="4.7" ry="4.2" fill="#232329" opacity="0.88" transform="rotate(14 26.2 19)" />
        </>
      )}

      {skin === 'pufi' && (
        <>
          <circle cx="11.5" cy="19.5" r="8.2" fill={primary} />
          <circle cx="28.5" cy="19.5" r="8.2" fill={primary} />
          <circle cx="15.5" cy="13.5" r="7.5" fill={primary} />
          <circle cx="24.5" cy="13.5" r="7.5" fill={primary} />
          <ellipse cx="20" cy="22.5" rx="13.5" ry="9.5" fill={primary} />
        </>
      )}

      {skin === 'sprout' && (
        <>
          <path d="M20 9 Q19 4 21 3" stroke="#15803d" strokeWidth="2" strokeLinecap="round" fill="none" />
          <ellipse cx="16.5" cy="5.2" rx="4.2" ry="2.2" transform="rotate(-24 16.5 5.2)" fill="#4ade80" stroke="#166534" strokeWidth="0.9" />
          <ellipse cx="24" cy="4.8" rx="4.2" ry="2.2" transform="rotate(20 24 4.8)" fill="#22c55e" stroke="#166534" strokeWidth="0.9" />
          <ellipse cx="20" cy="20.8" rx="14.2" ry="12.2" fill={primary} stroke="#1f1b24" strokeWidth="1.2" />
        </>
      )}

      {skin === 'cyberbot' && (
        <>
          <line x1="20" y1="3" x2="20" y2="9" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="3" r="2.2" fill={accent} />
          <rect x="5.5" y="9" width="29" height="23" rx="10" fill={primary} stroke="#1e293b" strokeWidth="1.4" />
          <rect x="8.5" y="13" width="23" height="14" rx="6" fill="#0f172a" />
        </>
      )}

      {skin === 'slime' && (
        <>
          <path
            d="M20 7.2 C29.5 7.2 34.8 14.2 34.8 22.8 C34.8 29.8 28.8 32.5 20 32.5 C11.2 32.5 5.2 29.8 5.2 22.8 C5.2 14.2 10.5 7.2 20 7.2 Z"
            fill={primary}
            fillOpacity="0.9"
            stroke="#0e7490"
            strokeWidth="1.2"
          />
          <ellipse cx="14.2" cy="12.6" rx="4" ry="1.9" transform="rotate(-20 14.2 12.6)" fill="#ffffff" opacity="0.65" />
        </>
      )}

      {skin === 'hoshi' && (
        <path
          d="M20 4.5 L24.8 12.4 L33.8 14.5 L27.8 21.4 L28.8 30.8 L20 27.2 L11.2 30.8 L12.2 21.4 L6.2 14.5 L15.2 12.4 Z"
          fill={primary}
          stroke="#b45309"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}

      {skin === 'mochi' && (
        <>
          <ellipse cx="20" cy="20.6" rx="14.8" ry="12.4" fill={primary} stroke="#1f1b24" strokeWidth="1.25" />
          <ellipse cx="14.5" cy="12.5" rx="4.2" ry="1.8" transform="rotate(-16 14.5 12.5)" fill="#ffffff" opacity="0.6" />
        </>
      )}

      {skin !== 'cyberbot' && (
        <>
          <ellipse cx="10.2" cy="22.8" rx={isSuperLove ? 3.5 : 3} ry={isSuperLove ? 2.1 : 1.7} fill={cheekColor} opacity={cheeksOpacity} />
          <ellipse cx="29.8" cy="22.8" rx={isSuperLove ? 3.5 : 3} ry={isSuperLove ? 2.1 : 1.7} fill={cheekColor} opacity={cheeksOpacity} />
        </>
      )}

      {skin === 'panda' && !isSuperLove && !isBlinking && mood !== 'sleeping' && mood !== 'blush' && !isBlushing && mood !== 'charging' && mood !== 'dizzy' ? (
        <>
          <circle cx={14 + ex} cy={19 + ey} r="2.2" fill="#f8fafc" />
          <circle cx={26 + ex} cy={19 + ey} r="2.2" fill="#f8fafc" />
          <circle cx={14.3 + ex} cy={19 + ey} r="1.1" fill="#0f172a" />
          <circle cx={26.3 + ex} cy={19 + ey} r="1.1" fill="#0f172a" />
        </>
      ) : (
        drawEyes()
      )}

      {drawMouth()}
    </g>
  );
}

function renderAccessory(accessory: BuddyAccessory, accent: string) {
  switch (accessory) {
    case 'headphones':
      return (
        <g>
          <path d="M5.5 19 C5.5 6.8 34.5 6.8 34.5 19" fill="none" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
          <rect x="2.8" y="15.5" width="5.2" height="9.5" rx="2.6" fill="#1e293b" stroke={accent} strokeWidth="1.4" />
          <rect x="32" y="15.5" width="5.2" height="9.5" rx="2.6" fill="#1e293b" stroke={accent} strokeWidth="1.4" />
        </g>
      );
    case 'glasses':
      return (
        <g>
          <circle cx="14" cy="19" r="4.9" fill="rgba(255,255,255,0.12)" stroke="#1e293b" strokeWidth="1.8" />
          <circle cx="26" cy="19" r="4.9" fill="rgba(255,255,255,0.12)" stroke="#1e293b" strokeWidth="1.8" />
          <line x1="18.9" y1="19" x2="21.1" y2="19" stroke="#1e293b" strokeWidth="1.8" />
        </g>
      );
    case 'crown':
      return (
        <path
          d="M12.5 9.5 L13.8 2.8 L17.6 7 L20 2 L22.4 7 L26.2 2.8 L27.5 9.5 Z"
          fill="#facc15"
          stroke="#b45309"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      );
    case 'leaf':
      return (
        <g>
          <path d="M20 9.5 Q22 5.5 25.5 4.8" stroke="#166534" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <ellipse cx="26.5" cy="4.4" rx="4.2" ry="2.2" transform="rotate(-18 26.5 4.4)" fill="#22c55e" stroke="#166534" strokeWidth="0.9" />
        </g>
      );
    case 'halo':
      return <ellipse cx="20" cy="4.2" rx="8.5" ry="2.2" fill="none" stroke="#fde047" strokeWidth="2" />;
    case 'nightcap':
      return (
        <g>
          <path d="M9 11 Q20 -1 31 11 Z" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.1" />
          <path d="M25 6 Q33 5 35 12" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="35.2" cy="12.5" r="2.7" fill="#f8fafc" />
        </g>
      );
    case 'bow':
      return (
        <g>
          <path d="M25 7.5 L20.5 10.5 L25 12.8 Z" fill="#fb7185" />
          <path d="M29.8 7.5 L34.3 10.5 L29.8 12.8 Z" fill="#fb7185" />
          <circle cx="27.4" cy="10.2" r="2.2" fill="#e11d48" />
        </g>
      );
    default:
      return null;
  }
}

export const NotchBuddy: React.FC<NotchBuddyProps> = ({
  settings,
  mood,
  containerWidth,
  isCollapsed,
  language,
  petSignal = 0,
  leftPad,
  rightPad,
  inline = false,
  paused = false,
  onPet,
}) => {
  const buddyName = settings.name?.trim() || 'Coco';
  const size = isCollapsed ? Math.min(settings.size, 26) : Math.min(settings.size + 4, 46);
  const minX = leftPad ?? (isCollapsed ? 76 : 165);
  const maxX = Math.max(minX + 16, containerWidth - size - (rightPad ?? (isCollapsed ? 96 : 115)));

  const [posX, setPosX] = useState<number>(minX + (maxX - minX) * 0.5);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [isMoving, setIsMoving] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [isBlushing, setIsBlushing] = useState(false);
  const [isSuperLove, setIsSuperLove] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [speech, setSpeech] = useState<string | null>(null);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [particles, setParticles] = useState<FloatingParticle[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const actorRef = useRef<HTMLDivElement>(null);
  const targetXRef = useRef<number>(minX + (maxX - minX) * 0.5);
  const posXRef = useRef<number>(posX);
  const particleIdRef = useRef(0);
  const pauseUntilRef = useRef(0);
  const speechTimerRef = useRef<number | null>(null);
  const blushTimerRef = useRef<number | null>(null);
  const loveTimerRef = useRef<number | null>(null);
  const comboRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });

  posXRef.current = posX;

  const activeAccessory: BuddyAccessory = useMemo(() => {
    if (settings.accessory !== 'none') return settings.accessory;
    if (!settings.autoAccessory) return 'none';
    if (mood === 'vibing') return 'headphones';
    if (mood === 'focus') return 'glasses';
    if (mood === 'sleeping') return 'nightcap';
    return 'none';
  }, [settings.accessory, settings.autoAccessory, mood]);

  const spawnHeartBurst = useCallback((symbols: string[], color: string, count = 5, superBurst = false) => {
    const newItems: FloatingParticle[] = Array.from({ length: count }, (_, idx) => {
      particleIdRef.current += 1;
      const spread = count === 1 ? 0 : (idx / (count - 1) - 0.5) * 2;
      const dx = Math.round(spread * (superBurst ? 64 : 42) + (Math.random() - 0.5) * 14);
      const dy = Math.round((superBurst ? 42 : 30) + Math.random() * (superBurst ? 34 : 20));
      return {
        id: particleIdRef.current,
        symbol: symbols[idx % symbols.length],
        dx,
        dy,
        size: superBurst ? 12 + Math.round(Math.random() * 8) : 11 + Math.round(Math.random() * 5),
        delay: Number((idx * 0.055).toFixed(3)),
        duration: Number((0.95 + Math.random() * 0.35).toFixed(2)),
        rot: Math.round((Math.random() - 0.5) * 32),
        color: idx % 3 === 0 ? '#f43f5e' : idx % 3 === 1 ? '#fb7185' : color,
      };
    });
    setParticles((prev) => [...prev.slice(-14), ...newItems]);
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !newItems.some((n) => n.id === p.id)));
    }, 1550);
  }, []);

  const say = useCallback(
    (category: string, force = false) => {
      if (!settings.speechEnabled && !force) return;
      let pool = BUDDY_PHRASES[category]?.[language] || BUDDY_PHRASES.greet[language];
      if (category === 'pet') {
        const personalityPool = PERSONALITY_PET_PHRASES[settings.personality || 'cheerful']?.[language];
        if (personalityPool?.length) pool = personalityPool;
      }
      const phrase = pool[Math.floor(Math.random() * pool.length)];
      setSpeech(phrase);
      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
      speechTimerRef.current = window.setTimeout(() => setSpeech(null), 2600);
    },
    [language, settings.speechEnabled, settings.personality]
  );

  const triggerPetReaction = useCallback(
    (forcedSuper = false) => {
      const now = Date.now();
      if (now - comboRef.current.lastAt < 1250) {
        comboRef.current.count += 1;
      } else {
        comboRef.current.count = 1;
      }
      comboRef.current.lastAt = now;
      const combo = comboRef.current.count;
      const superMode = forcedSuper || combo >= 3;

      setIsBlushing(true);
      if (blushTimerRef.current) window.clearTimeout(blushTimerRef.current);
      blushTimerRef.current = window.setTimeout(() => setIsBlushing(false), superMode ? 2400 : 1600);

      if (superMode) {
        setIsSuperLove(true);
        if (loveTimerRef.current) window.clearTimeout(loveTimerRef.current);
        loveTimerRef.current = window.setTimeout(() => setIsSuperLove(false), 2300);
        spawnHeartBurst(['♥', '💖', '💕', '💗', '✨'], settings.cheekColor, 9, true);
        say('superLove', true);
      } else {
        spawnHeartBurst(['♥', '💕', '✨', '♥', '♪'], settings.cheekColor, 5, false);
        say('pet', true);
      }

      onPet?.(combo);
    },
    [onPet, say, settings.cheekColor, spawnHeartBurst]
  );

  useEffect(() => {
    setPosX((prev) => Math.max(minX, Math.min(maxX, prev)));
    targetXRef.current = Math.max(minX, Math.min(maxX, targetXRef.current));
  }, [minX, maxX]);

  useEffect(() => {
    if (paused) return;
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        setIsBlinking(true);
        window.setTimeout(() => setIsBlinking(false), 140);
        schedule();
      }, 2600 + Math.random() * 3400);
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [paused]);

  useEffect(() => {
    if (paused || !settings.trackMouse) {
      setEyeOffset({ x: 0, y: 0 });
      return;
    }
    let raf = 0;
    let latest: { x: number; y: number } | null = null;
    const handleMove = (e: MouseEvent) => {
      latest = { x: e.clientX, y: e.clientY };
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!latest || !actorRef.current) return;
        const rect = actorRef.current.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = latest.x - cx;
        const dy = latest.y - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const maxShift = 1.9;
        setEyeOffset({
          x: (dx / dist) * Math.min(maxShift, dist / 65),
          y: (dy / dist) * Math.min(maxShift, dist / 65),
        });
      });
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [paused, settings.trackMouse]);

  useEffect(() => {
    if (paused || inline || !settings.enabled || mood === 'sleeping' || isDragging || settings.walkSpeed <= 0) {
      setIsMoving(false);
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (now < pauseUntilRef.current) {
        setIsMoving(false);
        rafId = requestAnimationFrame(step);
        return;
      }

      const cur = posXRef.current;
      const target = targetXRef.current;
      const diff = target - cur;
      const speedPx = (30 + (isCollapsed ? 8 : 22)) * settings.walkSpeed;

      if (Math.abs(diff) < 3) {
        setIsMoving(false);
        pauseUntilRef.current = now + (1200 + Math.random() * 2400) / Math.max(0.4, settings.walkSpeed);
        targetXRef.current = minX + Math.random() * Math.max(4, maxX - minX);
      } else {
        setIsMoving(true);
        const dir = diff > 0 ? 1 : -1;
        setFacing(dir);
        const next = cur + dir * Math.min(Math.abs(diff), speedPx * dt);
        setPosX(Math.max(minX, Math.min(maxX, next)));
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [paused, inline, settings.enabled, settings.walkSpeed, mood, isDragging, isCollapsed, minX, maxX]);

  useEffect(() => {
    if (paused || !settings.enabled || !settings.speechEnabled || isCollapsed) return;
    const id = window.setInterval(() => {
      if (mood === 'vibing') say('vibing');
      else if (mood === 'focus') say('focus');
      else if (mood === 'sweating') say('sweating');
      else if (mood === 'dizzy') say('dizzy');
      else if (mood === 'charging') say('charging');
      else if (mood === 'sleeping') return;
      else if (Math.random() < 0.35) {
        const hr = new Date().getHours();
        if (hr >= 6 && hr < 11) say('morning');
        else if (hr >= 19 || hr < 2) say('evening');
        else say('greet');
      }
    }, 28000);
    return () => window.clearInterval(id);
  }, [paused, settings.enabled, settings.speechEnabled, isCollapsed, mood, say]);

  useEffect(() => {
    if (petSignal > 0) {
      triggerPetReaction(true);
    }
  }, [petSignal, triggerPetReaction]);

  const handlePet = (e: React.MouseEvent) => {
    e.stopPropagation();
    triggerPetReaction(false);
  };

  const handleSpinTrick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsSpinning(true);
    spawnHeartBurst(['⭐', '✨', '💫', '♥', '💖'], '#facc15', 7, true);
    say('spin', true);
    window.setTimeout(() => setIsSpinning(false), 720);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    const startClientX = e.clientX;
    const startPos = posXRef.current;
    let moved = false;
    setIsDragging(true);

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startClientX;
      if (Math.abs(dx) > 4) moved = true;
      const next = Math.max(minX, Math.min(maxX, startPos + dx));
      setPosX(next);
      targetXRef.current = next;
    };

    const onUp = () => {
      setIsDragging(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (!moved) triggerPetReaction(false);
      else pauseUntilRef.current = performance.now() + 900;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  if (!settings.enabled) return null;
  if (isCollapsed && !settings.showInCollapsed) return null;
  if (!isCollapsed && !settings.showInExpanded) return null;

  const animClass = isSpinning
    ? 'spin-pop'
    : isSuperLove
      ? 'super-love'
      : isBlushing
        ? 'blush-pop'
        : mood === 'vibing'
          ? 'vibing'
          : mood === 'sweating'
            ? 'sweating'
            : mood === 'sleeping'
              ? 'sleeping'
              : isMoving
                ? 'hopping'
                : '';

  const buddySvg = (
    <>
      {speech && <div className="buddy-speech below">{speech}</div>}
      {isSuperLove && <span className="buddy-love-halo" aria-hidden="true" />}
      {particles.map((p) => (
        <span
          key={p.id}
          className="buddy-heart-particle"
          style={
            {
              color: p.color,
              '--dx': `${p.dx}px`,
              '--dy': `${p.dy}px`,
              '--p-size': `${p.size}px`,
              '--p-delay': `${p.delay}s`,
              '--p-dur': `${p.duration}s`,
              '--rot': `${p.rot}deg`,
            } as React.CSSProperties
          }
        >
          {p.symbol}
        </span>
      ))}
      {mood === 'sleeping' && !paused && <span className="buddy-zzz">zZz</span>}
      {mood === 'vibing' && !paused && <span className="buddy-note-float">♪</span>}
      {mood === 'sweating' && <span className="buddy-sweat-drop" />}
      <div
        className={`buddy-head-wrap ${animClass}`}
        style={{ transform: facing === -1 ? 'scaleX(0.99)' : undefined }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 40 36"
          overflow="visible"
          role="img"
          aria-label={buddyName}
        >
          {renderSkinShape(
            settings.skin,
            settings.primaryColor,
            settings.accentColor,
            isBlinking,
            mood,
            eyeOffset,
            settings.cheekColor,
            isBlushing,
            isSuperLove
          )}
          {renderAccessory(activeAccessory, settings.accentColor)}
        </svg>
      </div>
    </>
  );

  if (inline) {
    return (
      <div
        ref={actorRef}
        className={`buddy-inline-slot ${paused ? 'paused-anim' : ''}`}
        style={{ width: `${size}px`, height: `${size}px` }}
        onClick={handlePet}
        onDoubleClick={handleSpinTrick}
        title={language === 'tr' ? `${buddyName} — sev: tıkla, dönüş: çift tıkla!` : `${buddyName} — pet: click, spin: double-click!`}
      >
        {buddySvg}
      </div>
    );
  }

  return (
    <div className={`buddy-track ${paused ? 'paused-anim' : ''}`} aria-label={buddyName}>
      <div
        ref={actorRef}
        className={`buddy-actor ${isCollapsed ? 'in-collapsed' : ''}`}
        style={{
          transform: `translateX(${posX}px)`,
          width: `${size}px`,
          height: `${size}px`,
        }}
        onPointerDown={handlePointerDown}
        onDoubleClick={handleSpinTrick}
        title={language === 'tr' ? `${buddyName} — sevmek için tıkla veya sürükle!` : `${buddyName} — click to pet or drag!`}
      >
        {buddySvg}
      </div>
    </div>
  );
};
