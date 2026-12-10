import type { Item } from '@melodesk/adapter';
import { shapeStyle } from '@melodesk/ui';
import type { CSSProperties } from 'react';

/**
 * Each kind of thing keeps its own cover shape, so it can be told apart at a glance: songs are
 * squircles, albums rounded squares, artists circles and playlists arches. `style` goes on a wrapper
 * that holds only the picture (it is a mask, and would cut off buttons put inside).
 */
export function coverShape(kind: Item['kind']): { className: string; style?: CSSProperties } {
  switch (kind) {
    case 'artist':
      return { className: 'rounded-full' };
    case 'playlist':
      return { className: 'rounded-none', style: shapeStyle('arch') };
    case 'song':
    case 'episode':
      return { className: 'rounded-[30%]' };
    default:
      return { className: 'rounded-2xl' };
  }
}
