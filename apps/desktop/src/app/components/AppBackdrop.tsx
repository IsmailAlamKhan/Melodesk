import { usePlayerStore } from '../../player/store';
import { useUiStore } from '../uiStore';

/**
 * Soft colour behind the whole shell, taken from the scheme's three accent palettes, so the glass
 * surfaces over it have something to bend. It drifts slowly while a song plays; the styles stop it
 * when the window is hidden, under reduced motion and under "Reduce effects".
 */
export function AppBackdrop() {
  const playing = usePlayerStore((s) => s.state?.playing ?? false);
  // Now Playing covers nearly all of it, so it holds still then.
  const covered = useUiStore((s) => s.nowPlaying);
  return (
    <div aria-hidden className="app-backdrop" data-playing={(playing && !covered) || undefined}>
      <span />
      <span />
      <span />
    </div>
  );
}
