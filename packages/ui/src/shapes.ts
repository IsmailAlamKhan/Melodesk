import type { CSSProperties } from 'react';

/**
 * Material 3 Expressive shapes, as masks. Each is drawn in a 100×100 box and stretched over the
 * element, so it works at any size (and on images, which `clip-path` polygons would leave jagged).
 */
export type ShapeName = 'cookie' | 'clover' | 'flower' | 'arch' | 'sunny' | 'gem';

/** A closed curve whose radius swells `lobes` times around the circle. */
export function polarPath(lobes: number, depth: number, rotation = 0): string {
  const steps = 180;
  let d = '';
  for (let k = 0; k < steps; k += 1) {
    const t = (k / steps) * Math.PI * 2;
    const r = ((1 + depth * Math.cos(lobes * (t + rotation))) / (1 + depth)) * 50;
    const x = (50 + r * Math.cos(t)).toFixed(2);
    const y = (50 + r * Math.sin(t)).toFixed(2);
    d += `${k ? 'L' : 'M'}${x} ${y}`;
  }
  return `${d}Z`;
}

const PATHS: Record<ShapeName, string> = {
  cookie: polarPath(9, 0.075),
  sunny: polarPath(12, 0.055),
  clover: polarPath(4, 0.2, Math.PI / 4),
  flower: polarPath(8, 0.12),
  gem: polarPath(6, 0.05),
  arch: 'M0 50A50 50 0 0 1 100 50V82A18 18 0 0 1 82 100H18A18 18 0 0 1 0 82Z',
};

export const SHAPE_NAMES = Object.keys(PATHS) as ShapeName[];

const MASKS = new Map<ShapeName, CSSProperties>();

/** The style that cuts an element into this shape. */
export function shapeStyle(name: ShapeName): CSSProperties {
  let style = MASKS.get(name);
  if (!style) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='${PATHS[name]}'/></svg>`;
    const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    style = {
      maskImage: url,
      maskSize: '100% 100%',
      maskRepeat: 'no-repeat',
      WebkitMaskImage: url,
      WebkitMaskSize: '100% 100%',
      WebkitMaskRepeat: 'no-repeat',
    };
    MASKS.set(name, style);
  }
  return style;
}

/** The same shape every time for the same song (or any other key). */
export function shapeFor(key: string): ShapeName {
  let h = 0;
  for (let i = 0; i < key.length; i += 1) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return SHAPE_NAMES[h % SHAPE_NAMES.length] ?? 'cookie';
}
