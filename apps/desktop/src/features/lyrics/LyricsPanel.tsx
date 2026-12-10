import { cn } from '@melodesk/ui';
import { AlignLeft, MicVocal, Search, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { lineProgress, type LyricsRow } from './rows';
import { describeTranslateError } from './describeError';
import { useTrackLyrics } from './useTrackLyrics';
import { useT } from '../../i18n/index';
import { sendCommand } from '../../player/ipc';
import { usePlayerStore } from '../../player/store';
import { usePositionMs } from '../../player/usePositionMs';
import { lyricsSources } from '../../core';
import { useExplanations } from './explanations';
import { ExplanationNote, LineActions } from './LineActions';
import { LyricsFinder } from './LyricsFinder';
import { LyricsProgress } from './LyricsProgress';
import { LyricsToolbar } from './LyricsToolbar';

/** Fills the active line left to right in step with the song, without re-rendering the list. */
function KaraokeText({
  row,
  shiftMs,
  children,
}: {
  row: LyricsRow;
  shiftMs: number;
  children: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = (): void => {
      const st = usePlayerStore.getState().state;
      if (st && ref.current) {
        const pos =
          (st.playing ? st.position + (Date.now() - st.sampledAt) / 1000 : st.position) * 1000;
        const pct = (lineProgress(row, pos, shiftMs) * 100).toFixed(1);
        ref.current.style.backgroundImage = `linear-gradient(to right, var(--color-fg) ${pct}%, color-mix(in oklch, var(--color-fg) 48%, transparent) ${pct}%)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [row, shiftMs]);
  return (
    <span
      ref={ref}
      className="bg-clip-text text-transparent"
      style={{ WebkitBackgroundClip: 'text' }}
    >
      {children}
    </span>
  );
}

/** Lyrics for the current track: timed when available, click a line to seek, optional romanization and translation. */
export function LyricsPanel({ large = false }: { large?: boolean } = {}) {
  const t = useT();
  const title = usePlayerStore((s) => s.track?.title ?? null);
  const positionMs = usePositionMs();
  const listRef = useRef<HTMLDivElement>(null);
  const [finderTrack, setFinderTrack] = useState<string | null>(null);
  const {
    videoId,
    lyrics,
    rows,
    hasTimed,
    offsetMs,
    setOffset,
    lrclibOn,
    override,
    setOverride,
    prefs,
    romanized,
    translated,
    caveat,
    activeAt,
  } = useTrackLyrics();
  const data = lyrics.data;
  const active = activeAt(positionMs);
  const finderOpen = !!videoId && finderTrack === videoId;
  const setFinderOpen = (next: boolean): void => setFinderTrack(next ? videoId : null);
  const explanations = useExplanations(
    videoId,
    rows.map((r) => r.text),
  );

  useEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-line="${String(active)}"]`);
    if (!list || !el) return;
    // Scroll the list itself. scrollIntoView would also scroll every ancestor, and the full-screen
    // view (overflow hidden, with an oversized blurred backdrop) slid sideways with each line.
    const delta =
      el.getBoundingClientRect().top -
      list.getBoundingClientRect().top -
      (list.clientHeight - el.offsetHeight) / 2;
    list.scrollBy({
      top: delta,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }, [active]);

  if (!videoId)
    return (
      <div className="flex h-full min-h-0 flex-col items-center justify-center p-6 text-center">
        <div className="flex max-w-xs flex-col items-center gap-3 rounded-2xl border border-fg/[0.08] bg-fg/[0.03] px-6 py-7 backdrop-blur-md">
          <div className="flex size-12 items-center justify-center rounded-2xl border border-fg/[0.1] bg-fg/[0.05] text-fg-muted">
            <MicVocal className="size-5" />
          </div>
          <p className="text-sm text-fg-muted">{t('lyrics.playToSee')}</p>
        </div>
      </div>
    );
  if (lyrics.isPending)
    return (
      <div className="flex h-full min-h-0 flex-col items-center justify-center p-6">
        <div className="w-full max-w-md">
          <LyricsProgress videoId={videoId} />
        </div>
      </div>
    );
  if (lyrics.isError)
    return (
      <div className="flex h-full min-h-0 flex-col items-center justify-center p-6 text-center">
        <div className="max-w-sm rounded-2xl border border-danger/20 bg-danger/10 px-5 py-4 text-sm text-danger backdrop-blur-md">
          {t('lyrics.loadFailed')}
        </div>
      </div>
    );
  if (!data?.text && !data?.synced)
    return (
      <div className="flex h-full min-h-0 flex-col items-center justify-center overflow-y-auto p-6">
        <div className="flex w-full max-w-md flex-col gap-4">
          {lyrics.isFetching ? (
            <LyricsProgress videoId={videoId} />
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-fg/[0.08] bg-fg/[0.03] px-6 py-6 text-center backdrop-blur-md">
              <div className="flex size-12 items-center justify-center rounded-2xl border border-fg/[0.1] bg-fg/[0.05] text-fg-muted">
                <MicVocal className="size-5" />
              </div>
              <div className="text-sm font-medium text-fg-muted">
                {data?.source ?? t('lyrics.none')}
              </div>
            </div>
          )}
          {!lrclibOn && <TimedBanner />}
          <LyricsFinder override={override} onSave={setOverride} startOpen />
        </div>
      </div>
    );

  const showRoman = prefs.romanize && romanized.data;
  const showTrans = prefs.translate && translated.data;
  const sizeActive = large
    ? 'font-display text-[26px] leading-[1.28] font-extrabold tracking-[-0.02em] sm:text-[32px]'
    : 'font-display text-xl leading-snug font-bold';
  const sizeInactive = large
    ? 'font-display text-[22px] leading-[1.35] font-bold tracking-[-0.015em] sm:text-[26px]'
    : 'font-display text-lg leading-snug font-semibold';
  const sizePlain = large
    ? 'font-display text-[24px] leading-[1.42] font-bold tracking-[-0.015em] sm:text-[28px]'
    : 'font-display text-lg leading-snug font-semibold';
  const sizeRoman = large
    ? 'mt-1 block font-sans text-base font-medium italic text-fg-subtle'
    : 'mt-1 block font-sans text-xs font-medium italic text-fg-subtle';
  const sizeTrans = large
    ? 'mt-1 block font-sans text-base font-normal text-fg-muted'
    : 'mt-1 block font-sans text-sm font-normal text-fg-muted';

  return (
    <div className="flex h-full min-h-0 flex-col">
      {!large && (
        <div className="lyrics-bar z-10 flex shrink-0 items-center justify-between gap-2 border-b border-fg/[0.07] bg-bg-elevated/75 px-4 py-2.5 backdrop-blur-md">
          <div className="min-w-0 truncate text-xs font-medium text-fg-subtle">{title}</div>
          <LyricsToolbar
            hasTimedLines={hasTimed}
            offsetMs={offsetMs}
            onOffset={setOffset}
            caveat={prefs.romanize ? caveat : null}
          />
        </div>
      )}
      {/* The lines fade out at the top and bottom edges instead of being cut off. */}
      <div
        ref={listRef}
        className={cn(
          'min-h-0 flex-1 overflow-y-auto [mask-image:linear-gradient(to_bottom,transparent,black_2rem,black_calc(100%-3.25rem),transparent)]',
          large ? 'px-6 pt-7 pb-14 sm:px-9 sm:pt-9' : 'px-4 pt-6 pb-16',
        )}
      >
        {!hasTimed && !lrclibOn && <TimedBanner />}
        {!hasTimed && lrclibOn && (
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-fg/[0.09] bg-fg/[0.04] px-3.5 py-1.5 text-xs font-medium text-fg-muted">
            <AlignLeft className="size-3.5 shrink-0 text-fg-subtle" />
            <span>{t('lyrics.noTimed')}</span>
          </div>
        )}
        {prefs.translate && translated.isPending && translated.fetchStatus !== 'idle' && (
          <div className="mb-3 text-xs text-fg-subtle">{t('lyrics.translating')}</div>
        )}
        {prefs.translate && translated.isError && (
          <div
            role="alert"
            className="mb-3 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-2.5 text-xs text-danger"
          >
            {describeTranslateError(translated.error, t)}
          </div>
        )}
        <ol className={cn('flex flex-col py-2', large ? 'gap-2.5' : 'gap-1.5')}>
          {rows.map((row, i) => {
            const roman = showRoman ? romanized.data[i] : undefined;
            const trans = showTrans ? translated.data[i] : undefined;
            const explained = explanations.get(i);
            if (!row.text.trim()) return <li key={i} aria-hidden className="h-4" />;
            const timed = row.startMs !== undefined;
            const isActive = timed && i === active;
            const lineClass = timed ? (isActive ? sizeActive : sizeInactive) : sizePlain;
            const content = (
              <>
                <span className={lineClass}>
                  {isActive ? (
                    <KaraokeText row={row} shiftMs={offsetMs}>
                      {row.text}
                    </KaraokeText>
                  ) : (
                    row.text
                  )}
                </span>
                {roman && roman !== row.text && <span className={sizeRoman}>{roman}</span>}
                {trans && trans !== row.text && <span className={sizeTrans}>{trans}</span>}
              </>
            );
            return (
              <li key={`${String(row.startMs ?? '')}-${String(i)}`} data-line={i}>
                <LineActions line={row.text} onExplain={() => explanations.explain(i)}>
                  {timed ? (
                    <button
                      type="button"
                      dir="auto"
                      onClick={() =>
                        void sendCommand({
                          type: 'seek',
                          seconds: Math.max(0, ((row.startMs ?? 0) + offsetMs) / 1000),
                        })
                      }
                      className={cn(
                        'w-full rounded-2xl text-start transition-all duration-300 ease-out',
                        isActive
                          ? 'relative bg-fg/[0.06] px-4 py-3 text-fg ring-1 ring-fg/[0.08] shadow-[0_14px_34px_-18px_color-mix(in_oklch,var(--color-accent)_55%,transparent)] before:absolute before:inset-y-3 before:start-0 before:w-1 before:rounded-full before:bg-accent before:shadow-[0_0_12px_var(--color-accent)]'
                          : cn(
                              'px-4 py-2 hover:bg-fg/[0.04]',
                              i < active
                                ? 'text-fg-subtle hover:text-fg-muted'
                                : 'text-fg-muted hover:text-fg',
                            ),
                      )}
                    >
                      {content}
                    </button>
                  ) : (
                    <p
                      dir="auto"
                      className="rounded-2xl px-3.5 py-2 text-fg transition-colors hover:bg-fg/[0.04]"
                    >
                      {content}
                    </p>
                  )}
                </LineActions>
                {explained && <ExplanationNote value={explained} />}
              </li>
            );
          })}
        </ol>
        {!large && (
          <div className="mt-6 flex flex-col gap-2.5 border-t border-fg/[0.07] pt-4">
            {data.source && <div className="text-xs text-fg-subtle">{data.source}</div>}
            <LyricsFinder override={override} onSave={setOverride} />
          </div>
        )}
      </div>
      {large && finderOpen && (
        <div className="shrink-0 border-t border-fg/[0.07] bg-bg-elevated/85 px-5 py-4 backdrop-blur-xl">
          <LyricsFinder
            override={override}
            onSave={(value) => {
              setOverride(value);
              setFinderOpen(false);
            }}
            startOpen
            onClose={() => setFinderOpen(false)}
          />
        </div>
      )}
      {large && (
        <footer className="lyrics-bar z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-fg/[0.07] bg-bg-elevated/45 px-5 py-2.5 backdrop-blur-xl">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {data.source && (
              <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-fg-subtle">
                <span
                  aria-hidden
                  className={cn(
                    'size-1.5 shrink-0 rounded-full',
                    hasTimed ? 'bg-accent' : 'bg-fg-subtle',
                  )}
                />
                <span className="truncate">{data.source}</span>
              </span>
            )}
            {!finderOpen && (
              <button
                type="button"
                onClick={() => setFinderOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-fg/[0.09] bg-fg/[0.04] px-3 py-1 text-[11px] font-medium text-fg-muted transition-colors hover:border-fg/20 hover:bg-fg/[0.08] hover:text-fg"
              >
                <Search className="size-3 shrink-0" />
                <span>{override ? t('lyrics.finder.change') : t('lyrics.finder.wrong')}</span>
              </button>
            )}
          </div>
          <div className="max-w-full rounded-full border border-fg/[0.09] bg-bg/45 px-1.5 py-0.5 backdrop-blur-md">
            <LyricsToolbar
              hasTimedLines={hasTimed}
              offsetMs={offsetMs}
              onOffset={setOffset}
              caveat={prefs.romanize ? caveat : null}
            />
          </div>
        </footer>
      )}
    </div>
  );
}

/** Offer timed lyrics from a source the user can switch on (LRCLIB; it receives the song's title, artist and length). */
export function TimedBanner() {
  const t = useT();
  const source = lyricsSources.useAll().find((s) => s.id === 'lrclib');
  if (!source) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/25 bg-[linear-gradient(135deg,color-mix(in_oklch,var(--color-accent)_14%,var(--color-bg-elevated)),color-mix(in_oklch,var(--color-bg-elevated)_85%,transparent))] px-4 py-3 text-xs text-fg-muted shadow-sm">
      <div className="flex min-w-0 items-center gap-2.5">
        <Sparkles className="size-4 shrink-0 text-accent" />
        <span className="leading-relaxed">{t('lyrics.timedBanner')}</span>
      </div>
      <button
        type="button"
        onClick={() => source.activate()}
        className="h-8 shrink-0 rounded-full bg-accent px-4 text-xs font-semibold text-accent-fg shadow-[0_6px_18px_-6px_var(--color-accent)] transition-all hover:brightness-110"
      >
        {t('lyrics.getTimed')}
      </button>
    </div>
  );
}
