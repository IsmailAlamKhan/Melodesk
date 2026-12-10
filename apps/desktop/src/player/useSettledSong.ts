import { useEffect, useState } from 'react';
import { usePlayerStore } from './store';

/**
 * Which song has been playing for a moment, for work that gets ready ahead of being asked (lyrics,
 * song info). Null right after a change, so skipping through a queue looks nothing up and the
 * player has had time to report the new song's length, and during an ad, whose length is not the
 * song's.
 */
export function useSettledSong(delayMs = 1500): string | null {
  const song = usePlayerStore((s) =>
    s.track ? `${s.track.videoId ?? ''}|${s.track.title}|${s.track.artist}` : null,
  );
  const ad = usePlayerStore((s) => s.source === 'youtube' && Boolean(s.flags?.adPlaying));
  const [settled, setSettled] = useState<string | null>(null);
  useEffect(() => {
    if (song === null || ad) return;
    const timer = setTimeout(() => setSettled(song), delayMs);
    return () => clearTimeout(timer);
  }, [song, ad, delayMs]);
  return !ad && settled === song ? song : null;
}
