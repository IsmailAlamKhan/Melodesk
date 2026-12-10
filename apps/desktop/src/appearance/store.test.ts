import { describe, expect, it } from 'vitest';
import { DEFAULT_APPEARANCE, sanitize } from './store';

describe('saved appearance preferences', () => {
  it('load what older versions saved', () => {
    const old = sanitize({ theme: 'dark', accent: { kind: 'art' }, contrast: 'high' });
    expect(old.accent).toEqual({ kind: 'art' });
    expect(old.variant).toBe('auto');
    expect(old.reduceEffects).toBe(DEFAULT_APPEARANCE.reduceEffects);
  });

  it('keep the new colour sources and styles', () => {
    expect(sanitize({ accent: { kind: 'system' } }).accent).toEqual({ kind: 'system' });
    expect(sanitize({ accent: { kind: 'art', pick: 3 } }).accent).toEqual({ kind: 'art', pick: 3 });
    expect(sanitize({ variant: 'tonalSpot', reduceEffects: true })).toMatchObject({
      variant: 'tonalSpot',
      reduceEffects: true,
    });
  });

  it('drop what is out of range', () => {
    for (const pick of [0, 4, -1, 1.5, '2'])
      expect(sanitize({ accent: { kind: 'art', pick } }).accent).toEqual({ kind: 'art' });
    expect(sanitize({ variant: 'rainbow' }).variant).toBe('auto');
  });
});
