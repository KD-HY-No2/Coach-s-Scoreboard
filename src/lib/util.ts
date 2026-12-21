export const uid = () => Math.random().toString(36).slice(2, 10);

/** Pick black or white text for a background color so it's always readable. */
export function textOn(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return L > 0.36 ? '#0b0d12' : '#ffffff';
}

export function hexToRgb(hex: string) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16) || 0;
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/** Darken (amount < 0) or lighten (amount > 0) a hex color. */
export function shade(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const f = (c: number) =>
    Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount)
      .toString(16)
      .padStart(2, '0');
  return `#${f(r)}${f(g)}${f(b)}`;
}

export function formatClock(ms: number): string {
  const total = Math.max(0, ms);
  if (total < 60_000) {
    // under a minute: show tenths, like real scoreboards
    const s = Math.floor(total / 1000);
    const tenths = Math.floor((total % 1000) / 100);
    return `${s}.${tenths}`;
  }
  const secs = Math.ceil(total / 1000);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
