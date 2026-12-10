import { describe, expect, it } from 'vitest';
import { SHAPE_NAMES, polarPath, shapeFor, shapeStyle } from './shapes';

describe('shapes', () => {
  it('stay inside their box', () => {
    for (const d of [polarPath(9, 0.075), polarPath(4, 0.2, Math.PI / 4)]) {
      const numbers = d.replaceAll(/[MLZ]/gu, ' ').trim().split(/\s+/u).map(Number);
      expect(numbers.every((n) => n >= 0 && n <= 100)).toBe(true);
    }
  });

  it('give a song the same shape every time, and different songs a variety', () => {
    expect(shapeFor('dQw4w9WgXcQ')).toBe(shapeFor('dQw4w9WgXcQ'));
    const seen = new Set(Array.from({ length: 60 }, (_, i) => shapeFor(`song-${String(i)}`)));
    expect(seen.size).toBeGreaterThan(3);
  });

  it('are masks', () => {
    for (const name of SHAPE_NAMES)
      expect(String(shapeStyle(name).maskImage)).toContain('data:image/svg+xml');
  });
});
