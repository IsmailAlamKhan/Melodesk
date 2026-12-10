import { IconButton, Slider, Tooltip, cn } from '@melodesk/ui';
import { Img, Slot, runAction, useHasAction } from '../core';
import {
  Heart,
  MonitorPlay,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  ThumbsDown,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { create } from 'zustand';
import { useEffect, useState, type CSSProperties } from 'react';
import { useT } from '../i18n';
import { setLikeStatus } from '../player/like';
import { sendCommand, setPlayerVisible } from '../player/ipc';
import { usePlayerStore } from '../player/store';
import { useVolume } from '../player/useVolume';
import { ArtistLinks } from './components/ArtistLinks';
import { BeatGlow } from './components/BeatGlow';
import { BeatRing } from './components/BeatRing';
import { LiveBars } from './components/LiveBars';
import { Marquee } from './components/Marquee';
import { useArtworkColor } from '../appearance/artworkAccent';
import { usePositionMs } from '../player/usePositionMs';

function fmt(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${String(h)}:${String(m).padStart(2, '0')}:${sec}` : `${String(m)}:${sec}`;
}

function useIsWide(): boolean {
  const [wide, setWide] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 52.5rem)').matches
      : true,
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 52.5rem)');
    const onChange = (): void => setWide(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return wide;
}

export function PlayerBar() {
  const t = useT();
  const isWide = useIsWide();
  const ready = usePlayerStore((s) => s.ready);
  const state = usePlayerStore((s) => s.state);
  const track = usePlayerStore((s) => s.track);
  const queue = usePlayerStore((s) => s.queue);
  const flags = usePlayerStore((s) => s.flags);
  // Liking and the video picture belong to YouTube Music songs.
  const fromYouTube = usePlayerStore((s) => s.source === 'youtube');
  const artRgb = useArtworkColor(track?.artworkUrl ?? null);
  const canOpenNowPlaying = useHasAction('nowPlaying.open');

  // A local song plays without the web player, so its controls do not wait for it.
  const disabled = (!ready && fromYouTube) || !state || !track;
  const playing = state?.playing ?? false;
  const volume = state?.volume ?? 1;
  const muted = state?.muted ?? false;
  const volumeProps = useVolume();
  const like = flags?.likeStatus ?? null;
  const showAd = fromYouTube && Boolean(flags?.adPlaying);

  const setLike = setLikeStatus;

  const dot =
    'relative after:absolute after:bottom-0.5 after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-accent';
  const tint = {
    '--bar-tint': artRgb
      ? `rgb(${artRgb.map((c) => String(Math.round(c))).join(' ')})`
      : 'var(--color-accent)',
  } as CSSProperties;

  return (
    <footer
      aria-label={t('player.region')}
      style={tint}
      className="bento-card player-bar group/bar relative isolate flex flex-col overflow-hidden rounded-[20px] border border-fg/[0.09] bg-[image:linear-gradient(108deg,color-mix(in_srgb,var(--bar-tint)_24%,transparent),transparent_50%)] shadow-[0_10px_30px_-12px_rgb(0_0_0/0.35)] rail:rounded-2xl"
    >
      <div className="grid min-h-[64px] grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 px-3 py-2 rail:min-h-[72px] wide:min-h-[86px] wide:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)_minmax(0,1fr)] wide:gap-6 wide:px-5 wide:py-2">
        <div className="flex min-w-0 items-center gap-3 wide:gap-3.5">
          <div className="relative isolate shrink-0">
            {track?.artworkUrl && <BeatGlow />}
            {track?.artworkUrl && canOpenNowPlaying ? (
              <Tooltip label={t('player.openNowPlaying')}>
                <button
                  type="button"
                  aria-label={t('player.openNowPlaying')}
                  onClick={() => runAction('nowPlaying.open')}
                  className="relative z-10 block shrink-0 rounded-[10px] shadow-md ring-1 ring-fg/10 transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-accent wide:rounded-[12px]"
                >
                  <Img
                    src={track.artworkUrl}
                    alt=""
                    className="size-11 rounded-[10px] bg-bg-overlay object-cover wide:size-14 wide:rounded-[12px]"
                  />
                </button>
              </Tooltip>
            ) : track?.artworkUrl ? (
              <Img
                src={track.artworkUrl}
                alt=""
                className="relative z-10 size-11 shrink-0 rounded-[10px] bg-bg-overlay object-cover shadow-md ring-1 ring-fg/10 wide:size-14 wide:rounded-[12px]"
              />
            ) : (
              <div className="relative z-10 size-11 shrink-0 rounded-[10px] bg-bg-overlay ring-1 ring-fg/8 wide:size-14 wide:rounded-[12px]" />
            )}
          </div>
          <div
            className="min-w-0"
            onClick={(e) => {
              // On a narrow window the player is a card: tapping it opens Now Playing.
              if (
                canOpenNowPlaying &&
                window.matchMedia('(max-width: 599px)').matches &&
                !(e.target instanceof Element && e.target.closest('a, button'))
              )
                runAction('nowPlaying.open');
            }}
          >
            <div className="flex items-center gap-2">
              <Marquee
                label={track?.title ?? t('player.nothingPlaying')}
                className="min-w-0 text-[15px] leading-tight font-semibold"
              >
                {track?.title ?? t('player.nothingPlaying')}
              </Marquee>
              {playing && <LiveBars bars={4} className="shrink-0 text-accent" />}
            </div>
            <ArtistLinks
              byline={track?.artist ?? ''}
              className="mt-0.5 block max-w-full truncate text-[13px] text-fg-muted"
            />
            {showAd && isWide && <AdNotice skippable={flags?.adSkippable ?? false} inline />}
          </div>
          {track && fromYouTube && (
            <div className="ms-1 flex shrink-0 items-center max-rail:hidden">
              <IconButton
                label={like === 'LIKE' ? t('player.removeLike') : t('player.like')}
                size="sm"
                onClick={() => void setLike(like === 'LIKE' ? 'INDIFFERENT' : 'LIKE')}
              >
                <Heart className={cn(like === 'LIKE' && 'fill-current text-accent')} />
              </IconButton>
              <IconButton
                label={like === 'DISLIKE' ? t('player.removeDislike') : t('player.dislike')}
                size="sm"
                className={cn(
                  'transition-opacity max-wide:hidden',
                  like !== 'DISLIKE' &&
                    'opacity-0 group-hover/bar:opacity-100 focus-visible:opacity-100',
                )}
                onClick={() => void setLike(like === 'DISLIKE' ? 'INDIFFERENT' : 'DISLIKE')}
              >
                <ThumbsDown className={cn(like === 'DISLIKE' && 'fill-current')} />
              </IconButton>
            </div>
          )}
        </div>

        <div dir="ltr" className="flex flex-col items-center justify-center gap-1">
          <div className="flex items-center gap-0.5 rail:gap-1 wide:gap-2">
            <IconButton
              label={queue?.shuffle ? t('player.shuffleOn') : t('player.shuffle')}
              size="sm"
              disabled={disabled}
              aria-pressed={queue?.shuffle ?? false}
              className={cn('max-wide:hidden', queue?.shuffle && ['text-accent', dot])}
              onClick={() =>
                void sendCommand({ type: 'setShuffle', enabled: !(queue?.shuffle ?? false) })
              }
            >
              <Shuffle />
            </IconButton>
            <IconButton
              label={t('player.previous')}
              disabled={disabled}
              onClick={() => void sendCommand({ type: 'previous' })}
            >
              <SkipBack />
            </IconButton>
            <span className="relative mx-0.5 rail:mx-1">
              <BeatRing />
              <IconButton
                label={playing ? t('player.pause') : t('player.play')}
                variant="solid"
                size="md"
                className="shadow-[0_6px_20px_-4px_var(--color-accent)] hover:scale-105"
                disabled={disabled}
                onClick={() => void sendCommand({ type: 'toggle' })}
              >
                {playing ? <Pause /> : <Play className="translate-x-px" />}
              </IconButton>
            </span>
            <IconButton
              label={t('player.next')}
              disabled={disabled}
              onClick={() => void sendCommand({ type: 'next' })}
            >
              <SkipForward />
            </IconButton>
            <IconButton
              label={
                queue?.repeat === 'one'
                  ? t('player.repeatOne')
                  : queue?.repeat === 'all'
                    ? t('player.repeatAll')
                    : t('player.repeat')
              }
              size="sm"
              disabled={disabled}
              aria-pressed={(queue?.repeat ?? 'off') !== 'off'}
              className={cn(
                'max-wide:hidden',
                queue?.repeat && queue.repeat !== 'off' && ['text-accent', dot],
              )}
              onClick={() =>
                void sendCommand({
                  type: 'setRepeat',
                  mode:
                    queue?.repeat === 'off' || !queue
                      ? 'all'
                      : queue.repeat === 'all'
                        ? 'one'
                        : 'off',
                })
              }
            >
              {queue?.repeat === 'one' ? <Repeat1 /> : <Repeat />}
            </IconButton>
          </div>
          {isWide && (
            <div className="flex w-full max-w-lg items-center gap-2.5">
              <TimeLabel kind="elapsed" className="w-10 text-right" />
              <SeekBar variant="default" disabled={disabled} className="flex-1" />
              <TimeLabel kind="total" className="w-10" />
            </div>
          )}
        </div>

        <div className="hidden items-center justify-end wide:flex">
          <div className="flex items-center gap-1 rounded-full border border-fg/[0.07] bg-surface-container-high/75 ps-1.5 pe-3 py-1">
            {track && fromYouTube && (
              <IconButton
                label={
                  flags?.videoAvailable === false
                    ? t('player.noVideo')
                    : flags?.isVideo
                      ? t('player.switchToSong')
                      : t('player.switchToVideo')
                }
                size="sm"
                aria-pressed={flags?.isVideo ?? false}
                disabled={flags?.videoAvailable === false}
                className={cn(flags?.isVideo && 'text-accent')}
                onClick={() => {
                  const video = !(flags?.isVideo ?? false);
                  void sendCommand({ type: 'setVideoMode', video });
                  // The picture only exists in the player window, so bring it up (and put it away
                  // again when going back to audio).
                  void setPlayerVisible(video);
                }}
              >
                <MonitorPlay />
              </IconButton>
            )}
            <Slot name="playerBar.end" />
            <IconButton
              label={muted ? t('player.unmute') : t('player.mute')}
              size="sm"
              disabled={disabled}
              onClick={() => void sendCommand({ type: 'setMuted', muted: !muted })}
            >
              {muted || volume === 0 ? <VolumeX /> : <Volume2 />}
            </IconButton>
            <Slider
              label={t('player.volume')}
              valueLabel={(v) => `${String(Math.round(v * 100))}%`}
              className="w-24"
              {...volumeProps}
              max={1}
              step={0.01}
              disabled={disabled}
            />
          </div>
        </div>
      </div>

      {showAd && !isWide && <AdNotice skippable={flags?.adSkippable ?? false} />}
      {!isWide && (
        <div className="-mt-1.5 px-3 pb-0.5">
          <SeekBar variant="line" disabled={disabled} />
        </div>
      )}
    </footer>
  );
}

/** Shared pre-roll ad badge rendered inline on desktop or cleanly docked below on mobile. */
function AdNotice({ skippable, inline = false }: { skippable: boolean; inline?: boolean }) {
  const t = useT();
  return (
    <div
      className={cn(
        'flex items-center gap-2 text-xs text-fg-muted',
        inline
          ? 'mt-1'
          : 'justify-between border-t border-fg/[0.08] bg-surface-container-high/75 px-3 py-1.5',
      )}
    >
      <span>{t('player.adPlaying')}</span>
      {/* The page's own Skip button, pressed when asked; the ad is never hidden or blocked. */}
      <button
        type="button"
        disabled={!skippable}
        title={skippable ? undefined : t('player.adNotSkippable')}
        onClick={() => void sendCommand({ type: 'skipAd' })}
        className="rounded-full bg-accent-soft px-2.5 py-0.5 font-semibold text-accent hover:bg-accent hover:text-accent-fg disabled:pointer-events-none disabled:opacity-50"
      >
        {t('player.skipAd')}
      </button>
    </div>
  );
}

/** The value being dragged on the seek line, shared so the time labels follow it. */
const useScrub = create<{ value: number | null }>(() => ({ value: null }));

/** Progress track for either the compact mobile card (`line`) or the desktop studio dock. */
function SeekBar({
  disabled,
  variant,
  className,
}: {
  disabled: boolean;
  variant: 'default' | 'line';
  className?: string;
}) {
  const t = useT();
  const duration = usePlayerStore((s) => s.state?.duration ?? 0);
  const positionS = usePositionMs(120) / 1000;
  const scrub = useScrub((s) => s.value);
  return (
    <Slider
      variant={variant}
      label={t('player.seek')}
      valueLabel={fmt}
      value={scrub ?? (duration ? Math.min(positionS, duration) : 0)}
      max={duration}
      step={0.5}
      disabled={disabled || duration === 0}
      {...(className ? { className } : {})}
      onChange={(v) => useScrub.setState({ value: v })}
      onCommit={(v) => {
        useScrub.setState({ value: null });
        void sendCommand({ type: 'seek', seconds: v });
      }}
    />
  );
}

/** Elapsed or total time. Only this re-renders as the song plays, not the whole bar. */
function TimeLabel({ kind, className }: { kind: 'elapsed' | 'total'; className?: string }) {
  const duration = usePlayerStore((s) => s.state?.duration ?? 0);
  const positionS = usePositionMs(250) / 1000;
  const scrub = useScrub((s) => s.value);
  const seconds =
    kind === 'total' ? duration : (scrub ?? Math.min(positionS, duration || positionS));
  return (
    <span className={cn('w-11 text-xs tabular-nums text-fg-subtle', className)}>
      {fmt(seconds)}
    </span>
  );
}
