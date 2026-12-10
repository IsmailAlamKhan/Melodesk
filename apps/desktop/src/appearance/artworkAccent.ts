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

const MAX_CACHE = 128;
const CACHE = new Map<string, Rgb | null>();

function remember(url: string, rgb: Rgb | null): void {
  if (CACHE.size >= MAX_CACHE) {
    const oldest = CACHE.keys().next().value;
    if (oldest !== undefined) CACHE.delete(oldest);
  }
  CACHE.set(url, rgb);
}

/**
 * Extract the most suitable UI seed colour from an RGBA buffer via Material's Celebi quantizer
 * and chromatic/proportion scoring, returning null when the cover is greyscale or empty.
 */
export function extractDominantColor(rgba: Uint8ClampedArray): Rgb | null {
  const pixels: number[] = [];
  for (let i = 0; i < rgba.length; i += 4) {
    if ((rgba[i + 3] ?? 255) < 128) continue;
    pixels.push(argbFromRgb(rgba[i] ?? 0, rgba[i + 1] ?? 0, rgba[i + 2] ?? 0));
  }
  if (!pixels.length) return null;
  const quantized = QuantizerCelebi.quantize(pixels, 128);
  const scored = Score.score(quantized, {
    desired: 1,
    fallbackColorARGB: 0,
    filter: true,
  });
  const best = scored[0] ?? 0;
  if (best === 0) return null;
  return [redFromArgb(best), greenFromArgb(best), blueFromArgb(best)];
}

/** Dominant theme-ready colour of an image, or null if greyscale / unreadable. */
export function useArtworkColor(url: string | null): Rgb | null {
  const [sampled, setSampled] = useState<{ url: string; rgb: Rgb | null } | null>(() =>
    url && CACHE.has(url) ? { url, rgb: CACHE.get(url) ?? null } : null,
  );
  useEffect(() => {
    // The pixels can only be read from hosts that allow CORS; others keep the app's colours.
    if (!url || !supportsCors(url) || CACHE.has(url)) return;
    let cancelled = false;
    const done = (rgb: Rgb | null): void => {
      remember(url, rgb);
      if (!cancelled) setSampled({ url, rgb });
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
          done(null);
          return;
        }
        ctx.drawImage(img, 0, 0, 32, 32);
        done(extractDominantColor(ctx.getImageData(0, 0, 32, 32).data));
      } catch {
        done(null);
      }
    };
    void fetch(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(String(res.status)))))
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => draw(img);
        img.onerror = () => done(null);
        img.src = objectUrl;
      })
      .catch(() => done(null));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);
  if (!url) return null;
  if (CACHE.has(url)) return CACHE.get(url) ?? null;
  return sampled?.url === url ? sampled.rgb : null;
}
