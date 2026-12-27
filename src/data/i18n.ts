import type { BuddyAccessory, BuddyPersonality, BuddySkin, Language, PanelId } from '../types/notch';

export const PANEL_LABELS: Record<PanelId, { tr: string; en: string }> = {
  media: { tr: 'Medya', en: 'Media' },
  controls: { tr: 'Kontrol', en: 'Controls' },
  calendar: { tr: 'Takvim', en: 'Calendar' },
  shelf: { tr: 'Raf & Pano', en: 'Shelf & Clip' },
  emoji: { tr: 'Emoji', en: 'Emoji' },
  launcher: { tr: 'Ara & Aç', en: 'Search' },
  status: { tr: 'Sistem', en: 'System' },
};

export const PANEL_DESC: Record<PanelId, { tr: string; en: string }> = {
  media: {
    tr: 'Tarayıcı ve uygulamalardan çalan müzik/video kontrolü + ses karıştırıcısı',
    en: 'Control playing browser/app music & video + mixer',
  },
  controls: {
    tr: 'Özel Kontrol Merkezi: Bildirimler, Wi-Fi, Bluetooth, DND, Gece Işığı, Mikser, Ses Çıkışı',
    en: 'Dedicated Control Center: Notifications, Wi-Fi, Bluetooth, DND, Night Light, Mixer, Output',
  },
  calendar: {
    tr: 'Aylık takvim, sayaç, Pomodoro ve hızlı anımsatıcı',
    en: 'Monthly calendar, countdown timer, Pomodoro & reminder',
  },
  shelf: {
    tr: 'Dosya sürükle-bırak rafı ve Windows pano geçmişi',
    en: 'Drop file shelf and Windows clipboard history',
  },
  emoji: {
    tr: 'Türkçe/İngilizce aramalı Windows emoji ve sembol seçici',
    en: 'Searchable Windows emoji and symbols picker',
  },
  launcher: {
    tr: 'Hızlı uygulama kısayolları, dosya arama ve hesap makinesi',
    en: 'Pinned quick apps, file search & inline calculator',
  },
  status: {
    tr: 'İsteğe bağlı kompakt CPU, RAM, pil ve sağlık özeti',
    en: 'Optional compact CPU, RAM, battery & health summary',
  },
};

export const SKIN_LABELS: Record<BuddySkin, { tr: string; en: string }> = {
  mochi: { tr: 'Coco Top', en: 'Coco Puff' },
  neko: { tr: 'Neko Kedi', en: 'Neko Cat' },
  pufi: { tr: 'Pufi Bulut', en: 'Pufi Cloud' },
  sprout: { tr: 'Filiz', en: 'Sprout' },
  cyberbot: { tr: 'Siber Bot', en: 'CyberBot' },
  slime: { tr: 'Jöle Slime', en: 'Jelly Slime' },
  hoshi: { tr: 'Hoshi Yıldız', en: 'Hoshi Star' },
  panda: { tr: 'Panda', en: 'Panda' },
};

export const ACCESSORY_LABELS: Record<BuddyAccessory, { tr: string; en: string }> = {
  none: { tr: 'Yok', en: 'None' },
  headphones: { tr: 'Kulaklık', en: 'Headphones' },
  glasses: { tr: 'Gözlük', en: 'Glasses' },
  crown: { tr: 'Taç', en: 'Crown' },
  leaf: { tr: 'Yaprak', en: 'Leaf' },
  halo: { tr: 'Hale', en: 'Halo' },
  nightcap: { tr: 'Gece Şapkası', en: 'Nightcap' },
  bow: { tr: 'Fiyonk', en: 'Bow' },
};

export const PERSONALITY_LABELS: Record<BuddyPersonality, { tr: string; en: string }> = {
  cheerful: { tr: 'Neşeli', en: 'Cheerful' },
  chill: { tr: 'Sakin', en: 'Chill' },
  hyper: { tr: 'Enerjik', en: 'Hyper' },
  sleepy: { tr: 'Uykucu', en: 'Sleepy' },
};

export interface AffectionInfo {
  level: number;
  title: string;
  prevTarget: number;
  nextTarget: number | null;
  progress: number;
}

const AFFECTION_TIERS = [
  { level: 1, min: 0, max: 5, tr: 'Yeni Tanışan', en: 'New Friend' },
  { level: 2, min: 5, max: 15, tr: 'Tatlı Dost', en: 'Sweet Buddy' },
  { level: 3, min: 15, max: 35, tr: 'En İyi Arkadaş', en: 'Bestie' },
  { level: 4, min: 35, max: 70, tr: 'Kalp Ortağı', en: 'Heartmate' },
  { level: 5, min: 70, max: null, tr: 'Ruh Eşi ♥', en: 'Soulmate ♥' },
] as const;

export function getAffectionLevel(petCount: number, lang: Language): AffectionInfo {
  const safeCount = Math.max(0, petCount || 0);
  let tier: (typeof AFFECTION_TIERS)[number] = AFFECTION_TIERS[0];
  for (const t of AFFECTION_TIERS) {
    if (safeCount >= t.min) tier = t;
  }
  if (tier.max === null) {
    return {
      level: tier.level,
      title: tier[lang],
      prevTarget: tier.min,
      nextTarget: null,
      progress: 100,
    };
  }
  const span = tier.max - tier.min;
  return {
    level: tier.level,
    title: tier[lang],
    prevTarget: tier.min,
    nextTarget: tier.max,
    progress: Math.min(100, Math.round(((safeCount - tier.min) / span) * 100)),
  };
}

export const PERSONALITY_PET_PHRASES: Record<BuddyPersonality, { tr: string[]; en: string[] }> = {
  cheerful: {
    tr: ['Hihi çok tatlısın! ♥', 'Beni sevdin ya! ✨', 'Seni çok seviyorum! 💕', 'Bugün harika geçiyor! ♥'],
    en: ['Hehe you’re so sweet! ♥', 'Yay headpats! ✨', 'Love you tons! 💕', 'Best day ever! ♥'],
  },
  chill: {
    tr: ['Oh, huzur verdi… ♥', 'Sakin sakin keyif… ♪', 'Purrr~ ♪', 'İyi geldi dostum ♥'],
    en: ['So cozy… ♥', 'Chill vibes… ♪', 'Purrr~ ♪', 'Thanks friend ♥'],
  },
  hyper: {
    tr: ['YAŞASIN! DAHA DAHA! 💖', 'ENERJİM TAVAN! ✨', 'Zıp zıp kalpler! ♥♥', 'Süpersin süper!!'],
    en: ['YAY MORE MORE! 💖', 'MAX ENERGY! ✨', 'Bouncy hearts! ♥♥', 'You rock!!'],
  },
  sleepy: {
    tr: ['Mmmm… uykum geldi ♥', 'Biraz daha sev… zZz', 'Sıcacık oldu… 💕', 'Hımm… tatlısın…'],
    en: ['Mmmm… sleepy pets ♥', 'One more pat… zZz', 'So warm… 💕', 'Hmm… cozy…'],
  },
};

export const BUDDY_PHRASES: Record<string, { tr: string[]; en: string[] }> = {
  pet: {
    tr: ['Hihi çok tatlısın! ♥', 'Purrr~ ♪', 'Enerjim doldu ✨', 'Beni sevdin!'],
    en: ['Hehe thanks! ♥', 'Purrr~ ♪', 'So sparkly ✨', 'Yay headpats!'],
  },
  superLove: {
    tr: ['Sana aşığım!! 💖💖', 'Kalp yağmuru!! 💕✨', 'En sevdiğim insansın! ♥', 'Aşırı mutlu oldum! 💖'],
    en: ['Sending all my love!! 💖💖', 'Heart storm!! 💕✨', 'Favorite human! ♥', 'Sooo happy! 💖'],
  },
  spin: {
    tr: ['Vuhuuu! Dönüş! 💫', 'Hoppa! ⭐', 'Akrobasi modu! ✨'],
    en: ['Wheee! Spin! 💫', 'Ta-da! ⭐', 'Flip trick! ✨'],
  },
  morning: {
    tr: ['Günaydın! Harika bir gün olsun ☀️', 'Kahveni aldın mı? ✨'],
    en: ['Good morning! Have a great day ☀️', 'Ready for today? ✨'],
  },
  evening: {
    tr: ['İyi akşamlar! Dinlenmeyi unutma 🌙', 'Bugün harika iş çıkardın ✨'],
    en: ['Good evening! Take it easy 🌙', 'Great work today ✨'],
  },
  notif: {
    tr: ['Yeni bildirim geldi! 🔔', 'Bir göz atalım mı? ✨'],
    en: ['New notification! 🔔', 'Check it out? ✨'],
  },
  vibing: {
    tr: ['Ritim süper ♪', 'Harika çalıyor!', 'Kulaklığım hazır'],
    en: ['Great beat ♪', 'Vibing!', 'Good tunes'],
  },
  focus: {
    tr: ['Odaklanıyoruz!', 'Devam!'],
    en: ['Focus mode!', 'Keep going!'],
  },
  sweating: {
    tr: ['CPU biraz sıcak!', 'Yoğun çalışıyor'],
    en: ['CPU is warm!', 'Heavy load'],
  },
  dizzy: {
    tr: ['Pil azalıyor...'],
    en: ['Low battery...'],
  },
  charging: {
    tr: ['Şarj doluyor ⚡'],
    en: ['Charging ⚡'],
  },
  sleeping: {
    tr: ['zZz...'],
    en: ['zZz...'],
  },
  greet: {
    tr: ['Merhaba!', 'Buradayım ✨', 'Nasıl gidiyor?'],
    en: ['Hi there!', 'Right here ✨', 'How is it going?'],
  },
};

export function trText(lang: Language, tr: string, en: string): string {
  return lang === 'tr' ? tr : en;
}
