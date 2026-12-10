import {
  QuantizerCelebi,
  Score,
  argbFromRgb,
  blueFromArgb,
  greenFromArgb,
  redFromArgb,
} from '@material/material-color-utilities';
import { useEffect, useState } from 'react';
import { supportsCors } from '../core/imageHosts';
import type { Rgb } from './color';
import { ART_PICKS } from './store';

const MAX_CACHE = 128;
const CACHE = new Map<string, readonly Rgb[]>();
const NONE: readonly Rgb[] = [];

function remember(url: string, colors: readonly Rgb[]): void {
  if (CACHE.size >= MAX_CACHE) {
    const oldest = CACHE.keys().next().value;
    if (oldest !== undefined) CACHE.delete(oldest);
  }
  CACHE.set(url, colors);
}

/**
 * The most suitable UI seed colours of an RGBA buffer, best first, via Material's Celebi quantizer
 * and chroma/proportion scoring. Empty when the picture is greyscale or empty.
 */
export function extractColors(rgba: Uint8ClampedArray): Rgb[] {
  const pixels: number[] = [];
  for (let i = 0; i < rgba.length; i += 4) {
    if ((rgba[i + 3] ?? 255) < 128) continue;
    pixels.push(argbFromRgb(rgba[i] ?? 0, rgba[i + 1] ?? 0, rgba[i + 2] ?? 0));
  }
  if (!pixels.length) return [];
  const quantized = QuantizerCelebi.quantize(pixels, 128);
  const scored = Score.score(quantized, {
    desired: ART_PICKS,
    fallbackColorARGB: 0,
    filter: true,
  });
  return scored
    .filter((argb) => argb !== 0)
    .map((argb) => [redFromArgb(argb), greenFromArgb(argb), blueFromArgb(argb)] as const);
}

/** The strongest of `extractColors`, or null if there is none. */
export function extractDominantColor(rgba: Uint8ClampedArray): Rgb | null {
  return extractColors(rgba)[0] ?? null;
}

/** The theme-ready colours of an image, best first; empty while loading, grey or unreadable. */
export function useArtworkColors(url: string | null): readonly Rgb[] {
  const [sampled, setSampled] = useState<{ url: string; colors: readonly Rgb[] } | null>(null);
  useEffect(() => {
    // The pixels can only be read from hosts that allow CORS; others keep the app's colours.
    if (!url || !supportsCors(url) || CACHE.has(url)) return;
    let cancelled = false;
    const done = (colors: readonly Rgb[]): void => {
      remember(url, colors);
      if (!cancelled) setSampled({ url, colors });
    };
    // Fetch the bytes and draw them from a local object URL. Reading pixels from a cross-origin
    // <img> taints the canvas unless the browser's cached copy came from a CORS request, and the
    // same cover has usually just been shown by a plain <img>, which is exactly that case.
    let objectUrl: string | null = null;
    const draw = (img: HTMLImageElement): void => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          done(NONE);
          return;
        }
        ctx.drawImage(img, 0, 0, 32, 32);
        done(extractColors(ctx.getImageData(0, 0, 32, 32).data));
      } catch {
        done(NONE);
      }
    };
    void fetch(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(String(res.status)))))
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => draw(img);
        img.onerror = () => done(NONE);
        img.src = objectUrl;
      })
      .catch(() => done(NONE));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);
  if (!url) return NONE;
  return CACHE.get(url) ?? (sampled?.url === url ? sampled.colors : NONE);
}

/** The strongest theme-ready colour of an image, or null. */
export function useArtworkColor(url: string | null): Rgb | null {
  return useArtworkColors(url)[0] ?? null;
}
