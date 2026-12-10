import { IconButton, cn, shapeFor, shapeStyle } from '@melodesk/ui';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ListMusic } from 'lucide-react';
import { createElement, useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { useT } from '../../i18n/index';
import { sendCommand } from '../../player/ipc';
import { usePlayerStore } from '../../player/store';
import { ArtistLinks } from '../../app/components/ArtistLinks';
import { Marquee } from '../../app/components/Marquee';
import {
  AdNotice,
  LikeButton,
  NextButton,
  PlayToggle,
  PreviousButton,
  RepeatButton,
  SeekBar,
  ShuffleButton,
  TimeLabel,
  VideoButton,
  useAdPlaying,
} from '../../app/shell/transport';
import { useUiStore } from '../../app/uiStore';
import { useIsPhone } from '../../app/useMediaQuery';
import { useNowPlaying } from './store';
import { FeatureBoundary, Img, Slot, useLevelVars, useSlot } from '../../core';

/** The tabs, as connected pills with a highlight that slides to the chosen one. */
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
    <div className={cn('no-scrollbar w-full overflow-x-auto', fadeEdge && 'edge-fade-x')}>
      <div role="tablist" className="glass mx-auto flex w-fit items-center gap-1 rounded-full p-1">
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
                  className="absolute inset-0 rounded-full bg-accent"
                  transition={{ type: 'spring', stiffness: 500, damping: 34 }}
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

/** The cover in the song's shape, turning slowly while it plays. */
function Cover() {
  const art = usePlayerStore((s) => s.track?.artworkUrl ?? null);
  const videoId = usePlayerStore((s) => s.track?.videoId ?? '');
  const playing = usePlayerStore((s) => s.state?.playing ?? false);
  const shape = shapeFor(videoId);
  return (
    // The artwork takes all the height the text leaves and stays square.
    <div className="flex min-h-32 flex-1 items-center justify-center [container-type:size]">
      <motion.div
        key={videoId || 'none'}
        initial={{ opacity: 0, scale: 0.8, rotate: -12 }}
        animate={{ opacity: 1, scale: playing ? 1 : 0.92, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="relative aspect-square w-[min(92cqw,92cqh)] max-w-[460px]"
      >
        {art && <AmbientGlow src={art} />}
        <div
          // The arch has corners the turning picture would not reach, so it stays still.
          className={cn('relative size-full bg-bg-overlay', shape !== 'arch' && 'np-spin')}
          data-playing={playing || undefined}
          style={shapeStyle(shape)}
        >
          {art && <Img src={art} alt="" className="size-full object-cover" />}
        </div>
      </motion.div>
    </div>
  );
}

/** Title, artists and the like button. */
function Heading({ phone }: { phone: boolean }) {
  const t = useT();
  const title = usePlayerStore((s) => s.track?.title ?? null);
  const artist = usePlayerStore((s) => s.track?.artist ?? '');
  const close = useNowPlaying((s) => s.setOpen);
  return (
    <div className="flex w-full shrink-0 items-center gap-2">
      <div className="min-w-0 flex-1">
        <h1 className="font-display text-2xl font-extrabold tracking-tight md:text-[32px]">
          <Marquee label={title ?? t('player.nothingPlaying')}>
            {title ?? t('player.nothingPlaying')}
          </Marquee>
        </h1>
        <ArtistLinks
          byline={artist}
          className="block truncate text-base text-fg-muted md:text-lg"
          onNavigate={() => close(false)}
        />
      </div>
      <LikeButton className="glass size-11" />
      {phone && <VideoButton className="glass size-11" />}
    </div>
  );
}

/** On a phone the dock is not there, so the transport sits in a card at the bottom. */
function PhoneControls({ onQueue, queueShown }: { onQueue?: () => void; queueShown: boolean }) {
  const t = useT();
  const ad = useAdPlaying();
  return (
    <div className="glass shrink-0 rounded-[32px] px-4 pt-2 pb-3">
      <div dir="ltr">
        {ad ? <AdNotice className="h-12" /> : <SeekBar className="h-8" />}
        <div className="-mt-1 flex justify-between">
          <TimeLabel kind="elapsed" />
          <TimeLabel kind="total" className="text-right" />
        </div>
      </div>
      <div dir="ltr" className="mt-1 flex items-center justify-between">
        <ShuffleButton />
        <PreviousButton size="lg" />
        <PlayToggle size="xl" />
        <NextButton size="lg" />
        <RepeatButton />
        {onQueue && (
          <IconButton
            label={t('nav.queue')}
            size="sm"
            aria-pressed={queueShown}
            className={cn(queueShown && 'bg-accent! text-accent-fg!')}
            onClick={onQueue}
          >
            <ListMusic />
          </IconButton>
        )}
      </div>
    </div>
  );
}

/**
 * Now Playing, over the page (on a phone, the whole window). On a desktop the cover and title are on
 * the left, the tabs features offer there (lyrics, queue…) on the right with no card around them,
 * and the dock below carries the controls. On a phone the cover and the tabs take turns above a card
 * of controls. Escape, the chevron or going anywhere else closes it.
 */
export function NowPlayingView() {
  const t = useT();
  const open = useNowPlaying((s) => s.open);
  const close = useNowPlaying((s) => s.setOpen);
  const track = usePlayerStore((s) => s.track);
  const queueTitle = usePlayerStore((s) => s.queue?.title ?? null);
  const tabs = useSlot('nowPlaying.side');
  const phone = useIsPhone();
  const npTab = useUiStore((s) => s.npTab);
  const npView = useUiStore((s) => s.npView);
  const choose = useUiStore((s) => s.chooseNpTab);
  const showPlayer = useUiStore((s) => s.showNpPlayer);
  const activeSide = tabs.find((x) => x.id === npTab) ?? tabs[0];
  const showSide = activeSide !== undefined && (!phone || npView === 'side');

  // The shell makes room (and the dock grows) while this is up.
  useEffect(() => {
    useUiStore.setState({ nowPlaying: open });
    return () => useUiStore.setState({ nowPlaying: false });
  }, [open]);

  // Going to another page (a rail or dock link) puts it away, or the page would change unseen.
  const location = useLocation();
  const seen = useRef(location.key);
  useEffect(() => {
    if (seen.current === location.key) return;
    seen.current = location.key;
    close(false);
  }, [location.key, close]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      // A menu or dialog on top takes its own Escape first.
      if (e.key === 'Escape' && !e.defaultPrevented) close(false);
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

  const tabItems = tabs.map((x) => ({ id: x.id, label: x.label ? t(x.label) : x.id }));
  const hasQueue = tabs.some((x) => x.id === 'queue');
  return (
    <AnimatePresence>
      {open && (
        <motion.section
          aria-label={t('nowPlaying.region')}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ type: 'spring', stiffness: 380, damping: 36 }}
          className="fixed inset-y-0 start-(--shell-start) end-0 z-30 overflow-clip"
        >
          <div className="relative size-full overflow-clip bg-bg text-fg">
            {track?.artworkUrl && (
              <Img
                src={track.artworkUrl}
                alt=""
                aria-hidden
                className="np-blur pointer-events-none absolute inset-0 size-full scale-125 object-cover opacity-40 blur-3xl saturate-[1.7]"
              />
            )}
            <BackdropPulse />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,color-mix(in_oklch,var(--color-accent)_32%,transparent),transparent_60%),linear-gradient(to_bottom,color-mix(in_oklch,var(--color-bg)_36%,transparent),color-mix(in_oklch,var(--color-bg)_80%,transparent)_65%,var(--color-bg))]" />
            <div
              data-tauri-drag-region
              className="topbar-inset absolute inset-x-0 top-0 z-10 grid h-16 grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-2 px-3 pt-2.5 md:px-5"
            >
              <IconButton
                label={t('nowPlaying.close')}
                onClick={() => close(false)}
                className="glass"
              >
                <ChevronDown />
              </IconButton>
              <div className="flex min-w-0 justify-center">
                {queueTitle && (
                  <div className="glass inline-flex max-w-full flex-col items-center rounded-full px-4 py-1 text-center">
                    <span className="text-[10px] font-semibold tracking-widest text-fg-muted uppercase">
                      {t('nowPlaying.playingFrom')}
                    </span>
                    <span className="max-w-full truncate text-xs font-semibold text-fg sm:text-sm">
                      {queueTitle}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex min-w-11 items-center justify-end gap-1">
                <Slot name="nowPlaying.header" />
              </div>
            </div>
            <div className="relative mx-auto flex h-full max-w-[92rem] flex-col gap-3 px-3 pt-17 pb-3 rail:grid rail:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] rail:grid-rows-[minmax(0,1fr)] rail:gap-6 rail:px-6 rail:pt-20 rail:pb-32 wide:gap-12 wide:px-10">
              {phone && tabs.length > 0 && (
                <div className="shrink-0">
                  <Tabs
                    name="narrow"
                    fadeEdge
                    tabs={[{ id: 'player', label: t('nowPlaying.region') }, ...tabItems]}
                    active={showSide ? activeSide.id : 'player'}
                    onChange={(id) => (id === 'player' ? showPlayer() : choose(id))}
                  />
                </div>
              )}
              {(!phone || !showSide) && (
                <div className="flex min-h-0 flex-1 flex-col gap-4">
                  <Cover />
                  <Heading phone={phone} />
                </div>
              )}
              {showSide && (
                <div className="flex min-h-0 flex-1 flex-col gap-3">
                  {!phone && (
                    <div className="shrink-0">
                      <Tabs name="wide" tabs={tabItems} active={activeSide.id} onChange={choose} />
                    </div>
                  )}
                  <div className="np-side relative min-h-0 flex-1">
                    <FeatureBoundary featureId={activeSide.featureId}>
                      {createElement(activeSide.component)}
                    </FeatureBoundary>
                  </div>
                </div>
              )}
              {phone && (
                <PhoneControls
                  queueShown={showSide && activeSide.id === 'queue'}
                  {...(hasQueue
                    ? {
                        onQueue: () =>
                          showSide && activeSide.id === 'queue' ? showPlayer() : choose('queue'),
                      }
                    : {})}
                />
              )}
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
