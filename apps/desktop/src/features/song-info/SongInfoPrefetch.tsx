import { useSettledSong } from '../../player/useSettledSong';
import { useSongInfo } from './useSongInfo';

function Warm() {
  useSongInfo();
  return null;
}

/** Fetches the facts as a song starts (only from a source the listener has turned on). */
export function SongInfoPrefetch() {
  return useSettledSong() === null ? null : <Warm />;
}
