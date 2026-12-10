import { useQuery } from '@tanstack/react-query';
import { infoSources, useSourceActive } from '../../core';
import { usePlayerStore } from '../../player/store';

/** Facts about the playing song. Shared by the tab and by what fetches them ahead of it. */
export function useSongInfo() {
  const track = usePlayerStore((s) => s.track);
  const source = infoSources.useAll()[0];
  const on = useSourceActive(source);
  const key = track ? `${track.videoId ?? ''}|${track.title}|${track.artist}` : '';
  const query = useQuery({
    queryKey: ['song-info', key],
    enabled: on && !!track && !!source,
    staleTime: Infinity,
    queryFn: () =>
      track && source
        ? source.songInfo({
            videoId: track.videoId ?? '',
            title: track.title,
            artist: track.artist,
            album: track.album,
            artworkUrl: track.artworkUrl,
            durationSeconds: null,
          })
        : null,
  });
  return { track, source, on, query };
}
