import { Tooltip, cn, shapeFor, shapeStyle } from '@melodesk/ui';
import { Music2 } from 'lucide-react';
import { Img, runAction, useHasAction } from '../../core';
import { useT } from '../../i18n';
import { usePlayerStore } from '../../player/store';
import { ArtistLinks } from '../components/ArtistLinks';
import { BeatGlow } from '../components/BeatGlow';
import { LiveBars } from '../components/LiveBars';
import { Marquee } from '../components/Marquee';
import { useUiStore } from '../uiStore';

/** The cover, cut into the song's own shape. Pressing it opens (or closes) Now Playing. */
export function Cover({ className }: { className?: string }) {
  const t = useT();
  const art = usePlayerStore((s) => s.track?.artworkUrl ?? null);
  const videoId = usePlayerStore((s) => s.track?.videoId ?? '');
  const open = useUiStore((s) => s.nowPlaying);
  const canOpen = useHasAction('nowPlaying.open');
  const hasTrack = usePlayerStore((s) => s.track !== null);
  const size = cn('size-12 shrink-0', className);
  const image = art ? (
    <Img
      src={art}
      alt=""
      className="size-full object-cover"
      style={shapeStyle(shapeFor(videoId))}
    />
  ) : (
    <span
      className="flex size-full items-center justify-center bg-surface-container-highest text-fg-subtle"
      style={shapeStyle('cookie')}
    >
      <Music2 className="size-5" />
    </span>
  );
  if (!canOpen || !hasTrack) return <div className={cn(size, 'relative')}>{image}</div>;
  const label = open ? t('player.hideNowPlaying') : t('player.openNowPlaying');
  return (
    <div className={cn(size, 'relative isolate')}>
      {art && <BeatGlow />}
      <Tooltip label={label}>
        <button
          type="button"
          aria-label={label}
          onClick={() => runAction(open ? 'nowPlaying.close' : 'nowPlaying.open')}
          className="relative z-10 block size-full rounded-2xl transition-transform duration-(--duration-slow) ease-(--ease-spring) hover:scale-110 hover:rotate-6 focus-visible:outline-2 focus-visible:outline-accent"
        >
          {image}
        </button>
      </Tooltip>
    </div>
  );
}

/** Title and artists. `onPick` is for a phone, where pressing them opens Now Playing. */
export function Titles({ onPick }: { onPick?: () => void }) {
  const t = useT();
  const title = usePlayerStore((s) => s.track?.title ?? null);
  const artist = usePlayerStore((s) => s.track?.artist ?? '');
  const playing = usePlayerStore((s) => s.state?.playing ?? false);
  return (
    <div
      className="min-w-0 flex-1"
      onClick={
        onPick
          ? (e) => {
              if (!(e.target instanceof Element && e.target.closest('a, button'))) onPick();
            }
          : undefined
      }
    >
      <div className="flex items-center gap-2">
        <Marquee
          label={title ?? t('player.nothingPlaying')}
          className="min-w-0 text-sm leading-tight font-semibold"
        >
          {title ?? t('player.nothingPlaying')}
        </Marquee>
        {playing && <LiveBars bars={4} className="shrink-0 text-accent" />}
      </div>
      <ArtistLinks
        byline={artist}
        className="mt-0.5 block max-w-full truncate text-xs text-fg-muted"
      />
    </div>
  );
}
