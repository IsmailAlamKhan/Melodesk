import { IconButton, Slider, Tooltip, cn } from '@melodesk/ui';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Heart,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { createElement, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { toHex } from '../../appearance/color';
import { useArtworkColor } from '../../appearance/artworkAccent';
import { colorVars } from '../../appearance/material';
import { useAppearance } from '../../appearance/store';
import { useResolvedTheme } from '../../appearance/useResolvedTheme';
import { useT } from '../../i18n/index';
import { sendCommand } from '../../player/ipc';
import { usePlayerStore } from '../../player/store';
import { useVolume } from '../../player/useVolume';
import { ArtistLinks } from '../../app/components/ArtistLinks';
import { BeatRing } from '../../app/components/BeatRing';
import { Marquee } from '../../app/components/Marquee';
import { setLikeStatus } from '../../player/like';
import { isLocalId } from '../../player/sourceIds';
import { useNowPlaying } from './store';
import { FeatureBoundary, Img, Slot, useLevelVars, useSlot } from '../../core';

function fmt(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${String(h)}:${String(m).padStart(2, '0')}:${sec}` : `${String(m)}:${sec}`;
}

function usePosition(): number {
  const state = usePlayerStore((s) => s.state);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!state?.playing) return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [state?.playing]);
  if (!state) return 0;
  return state.playing
    ? Math.min(
        state.duration || Infinity,
        state.position + Math.max(0, now - state.sampledAt) / 1000,
      )
    : state.position;
}

const TAB_KEY = 'melodesk.nowPlayingTab';

function readTab(): string | null {
  try {
    return localStorage.getItem(TAB_KEY);
  } catch {
    return null;
  }
}

/** Pill-shaped tabs with a highlight that slides to the chosen one. */
function Tabs({
  tabs,
  active,
  onChange,
  name,
  fadeEdge = false,
}: {
  tabs: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
  name: string;
  fadeEdge?: boolean;
}) {
  const activeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    activeRef.current?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [active]);

  return (
    <div className={cn('no-scrollbar w-full overflow-x-auto px-2', fadeEdge && 'edge-fade-x')}>
      <div
        role="tablist"
        className="mx-auto flex w-fit items-center gap-1 rounded-full border border-fg/[0.09] bg-bg/45 p-1 shadow-sm backdrop-blur-xl"
      >
        {tabs.map((tab) => {
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              ref={isActive ? activeRef : undefined}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.id)}
              className={cn(
                'relative flex h-8 shrink-0 items-center justify-center rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-accent sm:h-9 sm:px-4 sm:text-sm',
                isActive ? 'text-accent-fg' : 'text-fg-muted hover:text-fg',
              )}
            >
              {isActive && (
                <motion.span
                  layoutId={`np-tab-${name}`}
                  className="absolute inset-0 rounded-full bg-accent shadow-[0_4px_16px_-3px_var(--color-accent)]"
                  transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                />
              )}
              <span className="relative">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The backdrop breathes: a wash of the cover's colour that brightens with the loudness. */
function BackdropPulse() {
  const ref = useRef<HTMLDivElement>(null);
  useLevelVars(ref);
  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_60%,color-mix(in_oklch,var(--np-accent)_45%,transparent),transparent_55%)] opacity-[calc(0.1+var(--energy,0)*0.7)] will-change-[opacity]"
    />
  );
}

/** The blurred copy of the cover behind it: it swells with the bass and brightens with the music. */
function AmbientGlow({ src }: { src: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLevelVars(ref);
  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-[calc(0.45+var(--energy,0.3)*0.5)] will-change-[transform,opacity] [transform:translateY(0.75rem)_scale(calc(0.93+var(--bass,0)*0.12))]"
    >
      <Img src={src} alt="" className="size-full rounded-3xl object-cover blur-2xl saturate-150" />
    </div>
  );
}

/**
 * Full-screen Now Playing. Left: the artwork (it settles back a little when paused), title, artist,
 * seek bar and controls. Right: a glass panel with tabs for whatever features offer there (the
 * queue, the lyrics). On a narrow window the player and those tabs take turns. The backdrop is the
 * blurred artwork with a glow in its colour. Escape or the chevron closes it.
 */
export function NowPlayingView() {
  const t = useT();
  const open = useNowPlaying((s) => s.open);
  const close = useNowPlaying((s) => s.setOpen);
  const track = usePlayerStore((s) => s.track);
  const state = usePlayerStore((s) => s.state);
  const queue = usePlayerStore((s) => s.queue);
  const flags = usePlayerStore((s) => s.flags);
  const position = usePosition();
  const [scrub, setScrub] = useState<number | null>(null);
  const artRgb = useArtworkColor(track?.artworkUrl ?? null);
  const accent = artRgb ? toHex(artRgb) : null;
  const theme = useResolvedTheme();
  const contrast = useAppearance((s) => s.contrast);
  const artVars = useMemo(
    () => (artRgb ? colorVars(toHex(artRgb), theme, contrast, 'content') : null),
    [artRgb, theme, contrast],
  );
  const tabs = useSlot('nowPlaying.side');
  // `side` is the tab shown in the panel; `view` only matters on a narrow window, where the player
  // and the panel are separate screens.
  const [side, setSide] = useState<string | null>(readTab);
  const [view, setView] = useState<'player' | 'side'>('player');
  const activeSide = tabs.find((x) => x.id === side) ?? tabs[0];
  const choose = (id: string): void => {
    setSide(id);
    setView('side');
    try {
      localStorage.setItem(TAB_KEY, id);
    } catch {
      /* the choice just is not remembered */
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') close(false);
      if (e.key === ' ' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        void sendCommand({ type: 'toggle' });
      }
    };
    // On the document, which hears a key before the window does, so the app-wide keys (Space…) see
    // that this already handled the press. Karaoke's capture-phase handler still comes first.
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  const playing = state?.playing ?? false;
  const duration = state?.duration ?? 0;
  const volume = state?.volume ?? 1;
  const muted = state?.muted ?? false;
  const volumeProps = useVolume();
  const liked = flags?.likeStatus === 'LIKE';
  const tabItems = tabs.map((x) => ({ id: x.id, label: x.label ? t(x.label) : x.id }));
  const showPlayer = view === 'player' || !activeSide;
  return (
    <AnimatePresence>
      {open && (
        <motion.section
          aria-label={t('nowPlaying.region')}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-30 overflow-clip"
        >
          <div
            className="themed-scope relative size-full overflow-clip bg-bg text-fg"
            style={
              {
                ...artVars,
                '--np-accent': accent ?? 'var(--color-accent)',
              } as CSSProperties
            }
          >
            {track?.artworkUrl && (
              <Img
                src={track.artworkUrl}
                alt=""
                aria-hidden
                className="pointer-events-none absolute inset-0 size-full scale-125 object-cover opacity-40 blur-3xl saturate-[1.7]"
              />
            )}
            <BackdropPulse />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,color-mix(in_oklch,var(--np-accent)_40%,transparent),transparent_60%),radial-gradient(ellipse_at_bottom_right,color-mix(in_oklch,var(--np-accent)_26%,transparent),transparent_55%),linear-gradient(to_bottom,color-mix(in_oklch,var(--color-bg)_32%,transparent),color-mix(in_oklch,var(--color-bg)_78%,transparent)_65%,var(--color-bg))]" />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-1.5 z-10 flex justify-center md:hidden"
            >
              <span className="h-1 w-10 rounded-full bg-fg/20" />
            </div>
            <div
              data-tauri-drag-region
              className="absolute inset-x-0 top-0 z-10 grid h-16 grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-2 px-3 pt-2.5 md:px-6"
            >
              <IconButton
                label={t('nowPlaying.close')}
                onClick={() => close(false)}
                className="border border-fg/10 bg-bg-elevated/65 backdrop-blur-xl"
              >
                <ChevronDown />
              </IconButton>
              <div className="flex min-w-0 justify-center">
                {queue?.title && (
                  <div className="inline-flex max-w-full flex-col items-center rounded-full border border-fg/10 bg-bg-elevated/75 px-4 py-1 text-center backdrop-blur-xl">
                    <span className="text-[10px] font-semibold tracking-widest text-fg-muted uppercase">
                      {t('nowPlaying.playingFrom')}
                    </span>
                    <span className="max-w-full truncate text-xs font-semibold text-fg sm:text-sm">
                      {queue.title}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex min-w-11 items-center justify-end gap-1">
                <Slot name="nowPlaying.header" />
              </div>
            </div>
            <div className="relative mx-auto flex h-full max-w-[92rem] flex-col gap-3 px-4 pt-17 pb-5 md:grid md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:gap-8 md:px-10 md:pt-20 md:pb-8 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[minmax(0,32rem)_minmax(0,1fr)]">
              {tabs.length > 0 && (
                <div className="shrink-0 md:hidden">
                  <Tabs
                    name="narrow"
                    fadeEdge
                    tabs={[{ id: 'player', label: t('nowPlaying.region') }, ...tabItems]}
                    active={view === 'player' ? 'player' : (activeSide?.id ?? 'player')}
                    onChange={(id) => (id === 'player' ? setView('player') : choose(id))}
                  />
                </div>
              )}
              <div
                className={cn(
                  'min-h-0 flex-1 flex-col gap-5 md:flex',
                  showPlayer ? 'flex' : 'hidden',
                )}
              >
                {/* The artwork takes all the height the controls leave and stays square. */}
                <div className="flex min-h-32 flex-1 items-center justify-center [container-type:size]">
                  <motion.div
                    key={track?.videoId ?? 'none'}
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: playing ? 1 : 0.92 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="relative aspect-square w-[min(100cqw,100cqh)] max-w-[360px] md:max-w-[440px]"
                  >
                    {/* Ambient light: a blurred copy of the cover behind it, not a box shadow, so it
                      has no hard edge and nothing clips it. */}
                    {track?.artworkUrl && <AmbientGlow src={track.artworkUrl} />}
                    <div className="relative size-full overflow-hidden rounded-[24px] bg-bg-overlay shadow-[0_28px_72px_-16px_rgb(0_0_0/0.6)] ring-1 ring-white/15 md:rounded-[28px]">
                      {track?.artworkUrl && (
                        <Img src={track.artworkUrl} alt="" className="size-full object-cover" />
                      )}
                    </div>
                  </motion.div>
                </div>
                <div className="w-full shrink-0">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <h1 className="font-display text-2xl font-extrabold tracking-tight md:text-[32px]">
                        <Marquee label={track?.title ?? t('player.nothingPlaying')}>
                          {track?.title ?? t('player.nothingPlaying')}
                        </Marquee>
                      </h1>
                      <ArtistLinks
                        byline={track?.artist ?? ''}
                        className="block truncate text-base text-fg-muted md:text-lg"
                        onNavigate={() => close(false)}
                      />
                    </div>
                    {track?.videoId && !isLocalId(track.videoId) && (
                      <IconButton
                        label={liked ? t('player.removeLike') : t('player.like')}
                        aria-pressed={liked}
                        onClick={() => void setLikeStatus(liked ? 'INDIFFERENT' : 'LIKE')}
                        className="border border-fg/10 bg-bg-elevated/65 backdrop-blur-xl"
                      >
                        <Heart className={cn(liked && 'fill-current text-accent')} />
                      </IconButton>
                    )}
                  </div>
                  <div dir="ltr" className="mt-5">
                    <Slider
                      label={t('player.seek')}
                      valueLabel={fmt}
                      value={scrub ?? position}
                      max={duration}
                      step={0.5}
                      disabled={!duration}
                      onChange={setScrub}
                      onCommit={(v) => {
                        setScrub(null);
                        void sendCommand({ type: 'seek', seconds: v });
                      }}
                    />
                    <div className="mt-1.5 flex items-center justify-between text-xs font-medium tabular-nums text-fg-muted">
                      <span>{fmt(scrub ?? position)}</span>
                      <span>{fmt(duration)}</span>
                    </div>
                  </div>
                  <div dir="ltr" className="mt-3 flex items-center justify-center gap-3">
                    <IconButton
                      label={t('player.shuffle')}
                      aria-pressed={queue?.shuffle ?? false}
                      className={cn(queue?.shuffle && 'text-accent')}
                      onClick={() =>
                        void sendCommand({
                          type: 'setShuffle',
                          enabled: !(queue?.shuffle ?? false),
                        })
                      }
                    >
                      <Shuffle />
                    </IconButton>
                    <IconButton
                      label={t('player.previous')}
                      size="lg"
                      onClick={() => void sendCommand({ type: 'previous' })}
                    >
                      <SkipBack />
                    </IconButton>
                    <span className="relative">
                      <BeatRing />
                      <Tooltip label={playing ? t('player.pause') : t('player.play')}>
                        <button
                          type="button"
                          aria-label={playing ? t('player.pause') : t('player.play')}
                          onClick={() => void sendCommand({ type: 'toggle' })}
                          className="flex size-16 items-center justify-center rounded-full bg-accent text-accent-fg shadow-[0_12px_34px_-6px_var(--color-accent)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          {playing ? (
                            <Pause className="size-7" />
                          ) : (
                            <Play className="size-7 translate-x-0.5" />
                          )}
                        </button>
                      </Tooltip>
                    </span>
                    <IconButton
                      label={t('player.next')}
                      size="lg"
                      onClick={() => void sendCommand({ type: 'next' })}
                    >
                      <SkipForward />
                    </IconButton>
                    <IconButton
                      label={t('player.repeat')}
                      aria-pressed={(queue?.repeat ?? 'off') !== 'off'}
                      className={cn(queue?.repeat && queue.repeat !== 'off' && 'text-accent')}
                      onClick={() =>
                        void sendCommand({
                          type: 'setRepeat',
                          mode:
                            !queue || queue.repeat === 'off'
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
                  <div className="mt-3 hidden justify-center md:flex">
                    <div
                      dir="ltr"
                      className="inline-flex items-center gap-2 rounded-full border border-fg/10 bg-bg-elevated/60 px-3 py-1 backdrop-blur-xl"
                    >
                      <IconButton
                        label={muted ? t('player.unmute') : t('player.mute')}
                        size="sm"
                        onClick={() => void sendCommand({ type: 'setMuted', muted: !muted })}
                      >
                        {muted || volume === 0 ? <VolumeX /> : <Volume2 />}
                      </IconButton>
                      <Slider
                        label={t('player.volume')}
                        valueLabel={(v) => `${String(Math.round(v * 100))}%`}
                        className="w-40"
                        {...volumeProps}
                        max={1}
                        step={0.01}
                      />
                    </div>
                  </div>
                </div>
              </div>
              {activeSide && (
                <div
                  className={cn(
                    'relative min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-fg/[0.11] bg-bg-elevated/68 shadow-[0_32px_80px_-24px_rgb(0_0_0/0.55),inset_0_1px_0_color-mix(in_oklch,var(--color-fg)_14%,transparent)] backdrop-blur-2xl md:flex md:rounded-[28px]',
                    showPlayer ? 'hidden' : 'flex',
                  )}
                >
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-x-10 top-0 z-10 h-px bg-[linear-gradient(90deg,transparent,color-mix(in_oklch,var(--np-accent)_65%,var(--color-fg)),transparent)] opacity-60"
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -top-24 -end-24 size-72 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--np-accent)_16%,transparent),transparent_70%)]"
                  />
                  <div className="relative z-10 hidden shrink-0 border-b border-fg/[0.06] bg-fg/[0.02] px-5 py-3.5 md:block">
                    <Tabs name="wide" tabs={tabItems} active={activeSide.id} onChange={choose} />
                  </div>
                  <div className="relative min-h-0 flex-1">
                    <FeatureBoundary featureId={activeSide.featureId}>
                      {createElement(activeSide.component)}
                    </FeatureBoundary>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
