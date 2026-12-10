import { afterEach, describe, expect, it, vi } from 'vitest';
import { readTrack } from '../src/inject/controller';
import type { YtPlayerElement } from '../src/inject/player-api';

afterEach(() => {
  vi.unstubAllGlobals();
});

function mockPlayer(data?: {
  video_id?: string;
  title?: string;
  author?: string;
}): YtPlayerElement {
  return {
    getVideoData: () => data,
  } as unknown as YtPlayerElement;
}

function mockQueueStore(queue: Record<string, unknown>): void {
  const store = {
    getState: () => ({ queue }),
    dispatch: () => undefined,
    subscribe: () => () => undefined,
  };
  vi.stubGlobal('document', {
    querySelector: (selector: string) => (selector === 'ytmusic-app' ? { store } : null),
  });
}

describe('readTrack', () => {
  it('falls back to player.getVideoData and ytimg thumbnail when navigator.mediaSession is undefined', () => {
    vi.stubGlobal('navigator', {});

    const track = readTrack(
      mockPlayer({
        video_id: 'dQw4w9WgXcQ',
        title: 'Never Gonna Give You Up',
        author: 'Rick Astley',
      }),
    );

    expect(track).toEqual({
      videoId: 'dQw4w9WgXcQ',
      title: 'Never Gonna Give You Up',
      artist: 'Rick Astley',
      album: null,
      artworkUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    });
  });

  it('prefers the selected Redux queue item over raw player data when MediaSession is missing', () => {
    vi.stubGlobal('navigator', {});
    mockQueueStore({
      selectedItemIndex: 0,
      items: [
        {
          playlistPanelVideoRenderer: {
            videoId: 'abc123XYZ',
            title: { runs: [{ text: 'Midnight City' }] },
            longBylineText: {
              runs: [
                { text: 'M83' },
                { text: ' • ' },
                { text: "Hurry Up, We're Dreaming" },
                { text: ' • ' },
                { text: '2011' },
              ],
            },
            thumbnail: {
              thumbnails: [
                { url: 'https://lh3.googleusercontent.com/small', width: 120 },
                { url: 'https://lh3.googleusercontent.com/large', width: 544 },
              ],
            },
          },
        },
      ],
    });

    const track = readTrack(
      mockPlayer({
        video_id: 'abc123XYZ',
        title: 'Midnight City',
        author: 'M83 - Topic',
      }),
    );

    expect(track).toEqual({
      videoId: 'abc123XYZ',
      title: 'Midnight City',
      artist: 'M83',
      album: "Hurry Up, We're Dreaming",
      artworkUrl: 'https://lh3.googleusercontent.com/large',
    });
  });

  it('prefers MediaSession metadata when present on desktop', () => {
    vi.stubGlobal('navigator', {
      mediaSession: {
        metadata: {
          title: 'MediaSession Title',
          artist: 'MediaSession Artist',
          album: 'MediaSession Album',
          artwork: [
            { src: 'https://example.com/64.png', sizes: '64x64' },
            { src: 'https://example.com/512.png', sizes: '512x512' },
          ],
        },
      },
    });
    mockQueueStore({
      selectedItemIndex: 0,
      items: [
        {
          playlistPanelVideoRenderer: {
            videoId: 'vid999',
            title: { runs: [{ text: 'Queue Title' }] },
            longBylineText: {
              runs: [
                { text: 'Queue Artist' },
                { text: ' • ' },
                { text: 'Queue Album' },
                { text: ' • ' },
                { text: '2024' },
              ],
            },
            thumbnail: {
              thumbnails: [{ url: 'https://example.com/queue.png', width: 544 }],
            },
          },
        },
      ],
    });

    const track = readTrack(
      mockPlayer({
        video_id: 'vid999',
        title: 'Player Title',
        author: 'Player Author',
      }),
    );

    expect(track).toEqual({
      videoId: 'vid999',
      title: 'MediaSession Title',
      artist: 'MediaSession Artist',
      album: 'MediaSession Album',
      artworkUrl: 'https://example.com/512.png',
    });
  });
});
