import { useEffect, useRef, useState } from 'react';
import { BROWSE_IDS } from '@melodesk/adapter';
import { useInfiniteBrowse } from '../../data/hooks';
import { useAccount } from '../../data/hooks';
import { ChipBar } from '../../app/components/ChipBar';
import { ErrorState } from '../../app/components/ErrorState';
import { PageSkeleton, ShelfSkeleton } from '../../app/components/PageSkeleton';
import { ShelfView } from '../../app/components/ShelfView';
import { Slot } from '../../core';
import { useT, type MessageKey } from '../../i18n';
import { arrangeHome } from './arrange';
import { CompactShelf, QuickPicks } from './BentoTiles';
import { usePlayerStore } from '../../player/store';
import { Welcome } from '../../app/Welcome';

function greeting(hour: number): MessageKey {
  if (hour >= 5 && hour < 12) return 'home.morning';
  if (hour >= 12 && hour < 18) return 'home.afternoon';
  return 'home.evening';
}

/**
 * The signed-in user's own home feed: a bento made of its first song, album and artist shelves,
 * then the rest in YouTube's order, with infinite continuation.
 */
export function HomePage() {
  const t = useT();
  const [chipParams, setChipParams] = useState<string | undefined>(undefined);
  const [chip, setChip] = useState<string | null>(null);
  const q = useInfiniteBrowse(BROWSE_IDS.home, chipParams);
  const sentinel = useRef<HTMLDivElement>(null);
  const account = useAccount();
  const loggedIn = usePlayerStore((s) => s.loggedIn);
  const ready = usePlayerStore((s) => s.ready);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting) && q.hasNextPage && !q.isFetchingNextPage)
        void q.fetchNextPage();
    });
    io.observe(el);
    return () => {
      io.disconnect();
    };
  }, [q]);

  if (!ready || (!loggedIn && !account.data?.signedIn)) return <Welcome />;
  if (q.isPending) return <PageSkeleton />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  const first = q.data.pages[0]?.page;
  const bento = arrangeHome(q.data.pages[0]?.shelves ?? []);
  const shelves = [...bento.rest, ...q.data.pages.slice(1).flatMap((p) => p.shelves)];
  return (
    <div className="flex flex-col gap-6 pb-8">
      <div className="sticky top-0 z-10 flex flex-col gap-2 px-4 pt-3 pb-2 backdrop-blur-xl md:flex-row md:items-center md:gap-4">
        <h1 className="shrink-0 font-display text-2xl font-extrabold tracking-tight">
          {t(greeting(new Date().getHours()))}
        </h1>
        <div className="min-w-0 md:flex-1">
          <ChipBar
            chips={first?.chips ?? []}
            selected={chip}
            onSelect={(c) => {
              setChip(c?.text ?? null);
              setChipParams(c?.endpoint?.type === 'browse' ? c.endpoint.params : undefined);
            }}
          />
        </div>
      </div>
      <div className="flex flex-col gap-3 px-4 empty:hidden">
        <Slot name="home.top" />
      </div>
      {/* Two columns while there is room for both; a column with nothing in it goes away. */}
      <div className="flex flex-wrap items-start gap-3 px-4 empty:hidden">
        {bento.quickPicks && (
          <div className="@container/quick min-w-0 flex-[1.7_1_24rem]">
            <QuickPicks shelf={bento.quickPicks} />
          </div>
        )}
        <div className="flex min-w-0 flex-[1_1_18rem] flex-col gap-3 empty:hidden">
          <Slot name="home.bento" />
          {bento.albums && <CompactShelf shelf={bento.albums} />}
          {bento.artists && <CompactShelf shelf={bento.artists} />}
        </div>
      </div>
      <div className="flex flex-col gap-8 px-2">
        {shelves.map((s) => (
          <ShelfView key={s.id} shelf={s} />
        ))}
        {q.isFetchingNextPage && <ShelfSkeleton />}
        <div ref={sentinel} className="h-px" />
      </div>
    </div>
  );
}
