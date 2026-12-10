import { describe, expect, it } from 'vitest';
import { extractColors, extractDominantColor } from './artworkAccent';

function fillRgba(pixels: [number, number, number, number][]): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(pixels.length * 4);
  pixels.forEach(([r, g, b, a], idx) => {
    buf[idx * 4] = r;
    buf[idx * 4 + 1] = g;
    buf[idx * 4 + 2] = b;
    buf[idx * 4 + 3] = a;
  });
  return buf;
}

describe('extractDominantColor', () => {
  it('picks a vibrant chromatic seed rather than averaging opposing hues into brown', () => {
    const pixels: [number, number, number, number][] = [];
    // Mix dominant vibrant crimson red with neutral dark background and minor gold accents.
    for (let i = 0; i < 60; i += 1) pixels.push([210, 30, 50, 255]);
    for (let i = 0; i < 30; i += 1) pixels.push([22, 22, 26, 255]);
    for (let i = 0; i < 10; i += 1) pixels.push([230, 185, 65, 255]);

    const rgb = extractDominantColor(fillRgba(pixels));
    expect(rgb).not.toBeNull();
    const [r, g, b] = rgb ?? [0, 0, 0];
    expect(r).toBeGreaterThan(160);
    expect(r - g).toBeGreaterThan(100);
    expect(r - b).toBeGreaterThan(100);
  });

  it('returns null when all pixels are pure greyscale', () => {
    const pixels: [number, number, number, number][] = [];
    for (let i = 0; i < 40; i += 1) pixels.push([40, 40, 40, 255]);
    for (let i = 0; i < 40; i += 1) pixels.push([200, 200, 200, 255]);

    expect(extractDominantColor(fillRgba(pixels))).toBeNull();
  });
});

describe('extractColors', () => {
  it('offers the strongest colours of a cover, best first', () => {
    const pixels: [number, number, number, number][] = [];
    for (let i = 0; i < 50; i += 1) pixels.push([210, 30, 50, 255]);
    for (let i = 0; i < 30; i += 1) pixels.push([30, 90, 210, 255]);
    for (let i = 0; i < 20; i += 1) pixels.push([40, 170, 80, 255]);

    const colors = extractColors(fillRgba(pixels));
    expect(colors.length).toBeGreaterThan(1);
    expect(colors.length).toBeLessThanOrEqual(4);
    expect(colors[0]).toEqual(extractDominantColor(fillRgba(pixels)));
  });

  it('is empty for a picture without pixels', () => {
    expect(extractColors(new Uint8ClampedArray())).toEqual([]);
  });
});
