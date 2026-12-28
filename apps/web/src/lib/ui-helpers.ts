import type { AccentPaletteId } from '@/types/portfolio';

export const PALETTES: Record<
  AccentPaletteId,
  { light: [string, string]; dark: [string, string]; swatch: string; label: string }
> = {
  blue: { light: ['#0071e3', '#4ea8ff'], dark: ['#2997ff', '#6cc2ff'], swatch: '#2997ff', label: 'Apple Blue' },
  cobalt: { light: ['#4f46e5', '#818cf8'], dark: ['#6e6bf5', '#a5b4fc'], swatch: '#5e5ce6', label: 'Indigo' },
  teal: { light: ['#0d9488', '#2dd4bf'], dark: ['#14b8a6', '#5eead4'], swatch: '#0d9488', label: 'Teal' },
  rose: { light: ['#e11d48', '#fb7185'], dark: ['#f43f5e', '#fda4af'], swatch: '#e11d48', label: 'Rose' },
  amber: { light: ['#d95308', '#fb923c'], dark: ['#f97316', '#fdba74'], swatch: '#e8590c', label: 'Sunset' },
};

export function hexToRgb(hex: string): [number, number, number] {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

let audioCtx: AudioContext | null = null;

export function playTick(freq = 560, enabled = true): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) audioCtx = new AudioCtor();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.025, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.045);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.05);
  } catch {
    // Audio playback may be blocked prior to gesture
  }
}

export function normalizeAssetUrl(assetPath: string): string {
  if (!assetPath) return '/';
  if (assetPath.startsWith('http://') || assetPath.startsWith('https://') || assetPath.startsWith('/')) {
    return assetPath;
  }
  return `/${assetPath}`;
}
