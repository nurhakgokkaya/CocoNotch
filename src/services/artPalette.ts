const paletteCache = new Map<string, string>();
const MAX_CACHE = 32;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = l - c / 2;
  let rn = 0;
  let gn = 0;
  let bn = 0;
  if (hn < 60) [rn, gn, bn] = [c, x, 0];
  else if (hn < 120) [rn, gn, bn] = [x, c, 0];
  else if (hn < 180) [rn, gn, bn] = [0, c, x];
  else if (hn < 240) [rn, gn, bn] = [0, x, c];
  else if (hn < 300) [rn, gn, bn] = [x, 0, c];
  else [rn, gn, bn] = [c, 0, x];
  const toHex = (n: number) =>
    Math.round(clamp((n + m) * 255, 0, 255))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(rn)}${toHex(gn)}${toHex(bn)}`;
}

/**
 * Extracts a legible, vibrant dominant accent hex color from an album/video cover image.
 * Normalizes lightness to match dark or light notch themes (Nectar-style pastel/warm tint).
 */
export async function extractDominantAccent(
  src: string | null | undefined,
  fallback: string,
  isLightTheme = false
): Promise<string> {
  if (!src) return fallback;
  const cacheKey = `${isLightTheme ? 'L' : 'D'}:${src.slice(0, 120)}:${src.length}`;
  const cached = paletteCache.get(cacheKey);
  if (cached) return cached;

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(fallback);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const buckets = new Array<{ weight: number; hSum: number; sSum: number }>(18);
        for (let i = 0; i < 18; i++) buckets[i] = { weight: 0, hSum: 0, sSum: 0 };

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 180) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const [h, s, l] = rgbToHsl(r, g, b);
          // Skip near-black, near-white, and flat gray pixels
          if (l < 0.12 || l > 0.9 || s < 0.14) continue;
          const idx = Math.floor(h / 20) % 18;
          const weight = s * (1 - Math.abs(l - 0.52) * 1.15);
          buckets[idx].weight += weight;
          // Handle wrap-around near 0/360 carefully via circular bias isn't needed for 20-deg bins
          buckets[idx].hSum += h * weight;
          buckets[idx].sSum += s * weight;
        }

        let best = buckets[0];
        for (let i = 1; i < buckets.length; i++) {
          if (buckets[i].weight > best.weight) best = buckets[i];
        }

        if (best.weight <= 0.2) {
          resolve(fallback);
          return;
        }

        const avgH = best.hSum / best.weight;
        const avgS = best.sSum / best.weight;
        const normalizedS = clamp(avgS, 0.42, 0.68);
        const normalizedL = isLightTheme ? 0.44 : 0.68;
        const hex = hslToHex(avgH, normalizedS, normalizedL);

        if (paletteCache.size >= MAX_CACHE) {
          const firstKey = paletteCache.keys().next().value;
          if (firstKey) paletteCache.delete(firstKey);
        }
        paletteCache.set(cacheKey, hex);
        resolve(hex);
      } catch {
        resolve(fallback);
      }
    };
    img.onerror = () => resolve(fallback);
    img.src = src;
  });
}
