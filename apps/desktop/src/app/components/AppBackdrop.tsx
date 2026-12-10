import { usePlayerStore } from '../../player/store';

/**
 * Soft colour behind the whole shell, taken from the scheme's three accent palettes, so the glass
 * surfaces over it have something to bend. It drifts slowly while a song plays; the styles stop it
 * when the window is hidden, under reduced motion and under "Reduce effects".
 */
export function AppBackdrop() {
  const playing = usePlayerStore((s) => s.state?.playing ?? false);
  return (
    <div aria-hidden className="app-backdrop" data-playing={playing || undefined}>
      <span />
      <span />
      <span />
    </div>
  );
}
