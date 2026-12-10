import { readFileSync } from 'node:fs';
import { parseBrowsePage, type Shelf } from '@melodesk/adapter';
import { describe, expect, it } from 'vitest';
import { arrangeHome } from './arrange';

const shelves = (name: string): Shelf[] =>
  parseBrowsePage(
    JSON.parse(
      readFileSync(
        new URL(`../../../../../packages/adapter/tests/fixtures/${name}`, import.meta.url),
        'utf8',
      ),
    ),
  ).shelves;

describe('arrangeHome', () => {
  it('takes the first shelf of songs, albums and artists, and keeps the rest in order', () => {
    const feed = shelves('browse-artist.logged-out.json');
    const bento = arrangeHome(feed);
    expect(bento.quickPicks?.title).toBe('Top songs');
    expect(bento.albums?.title).toBe('Albums');
    expect(bento.artists?.title).toBe('Fans might also like');
    expect(bento.rest.map((s) => s.title)).toEqual([
      'Singles & EPs',
      'Videos',
      'Live performances',
      'Featured on',
      'Playlists by Daft Punk',
    ]);
  });

  it('leaves a feed of playlists as it is', () => {
    const feed = shelves('browse-home.logged-out.json');
    const bento = arrangeHome(feed);
    expect([bento.quickPicks, bento.albums, bento.artists]).toEqual([null, null, null]);
    expect(bento.rest).toEqual(feed);
  });
});
