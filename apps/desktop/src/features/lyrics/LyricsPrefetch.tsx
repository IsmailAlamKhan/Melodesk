import { useSettledSong } from '../../player/useSettledSong';
import { useTrackLyrics } from './useTrackLyrics';

function Warm() {
  useTrackLyrics();
  return null;
}

/** Looks the lyrics up as a song starts, so they are there when the listener opens them. */
export function LyricsPrefetch() {
  return useSettledSong() === null ? null : <Warm />;
}
