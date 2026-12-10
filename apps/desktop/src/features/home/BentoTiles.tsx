import type { Item, Shelf } from '@melodesk/adapter';
import { cn } from '@melodesk/ui';
import { Link, useNavigate } from 'react-router';
import { Artwork } from '../../app/components/Artwork';
import { subtitleOf } from '../../app/components/ItemCard';
import { ItemContextMenu } from '../../app/components/ItemMenu';
import { LiveBars } from '../../app/components/LiveBars';
import { coverShape } from '../../app/components/coverShape';
import { useT } from '../../i18n';
import { playItem, routeForEndpoint } from '../../player/actions';
import { usePlayerStore } from '../../player/store';

function Tile({
  shelf,
  className,
  children,
}: {
  shelf: Shelf;
  className?: string;
  children: React.ReactNode;
}) {
  const t = useT();
  const more = routeForEndpoint(shelf.moreEndpoint);
  return (
    <section
      aria-label={shelf.title || undefined}
      className={cn(
        'flex min-w-0 flex-col gap-3 rounded-[28px] border border-fg/[0.07] bg-surface-container/70 p-4',
        className,
      )}
    >
      <header className="flex items-center justify-between gap-2">
        <h2 className="truncate font-display text-lg font-extrabold tracking-tight">
          {shelf.title}
        </h2>
        {more && (
          <Link
            to={more}
            className="shrink-0 rounded-full bg-fg/[0.08] px-3 py-1 text-xs font-semibold text-fg-muted hover:bg-accent hover:text-accent-fg"
          >
            {t('common.more')}
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

/** One quick pick: a compact row that plays on click and lights up while it is the current song. */
function QuickPick({ item }: { item: Item }) {
  const current = usePlayerStore((s) => 'videoId' in item && s.track?.videoId === item.videoId);
  const playing = usePlayerStore((s) => s.state?.playing ?? false);
  return (
    <ItemContextMenu item={item}>
      <button
        type="button"
        onClick={() => void playItem(item)}
        className={cn(
          'group flex min-w-0 snap-start items-center gap-3 rounded-2xl p-1.5 pe-3 text-start transition-[background-color,transform] duration-(--duration-slow) ease-(--ease-spring) active:scale-95',
          current ? 'bg-accent text-accent-fg' : 'hover:bg-fg/[0.08]',
        )}
      >
        <Artwork
          thumbnails={item.thumbnails}
          size={48}
          className={cn(coverShape(item.kind).className, 'group-hover:scale-105')}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{item.title}</span>
          <span className={cn('block truncate text-xs', !current && 'text-fg-muted')}>
            {subtitleOf(item)}
          </span>
        </span>
        {current && playing && <LiveBars bars={4} className="shrink-0" />}
      </button>
    </ItemContextMenu>
  );
}

/** The first shelf of songs: four rows deep, two across, scrolling sideways for the rest. */
export function QuickPicks({ shelf, className }: { shelf: Shelf; className?: string }) {
  return (
    <Tile shelf={shelf} {...(className ? { className } : {})}>
      <div className="grid snap-x auto-cols-[100%] grid-flow-col grid-rows-4 gap-x-2 gap-y-1 overflow-x-auto [scrollbar-width:none] @xl/quick:auto-cols-[calc(50%-0.25rem)]">
        {shelf.items
          .filter((i) => i.kind !== 'action')
          .map((item) => (
            <QuickPick key={item.key} item={item} />
          ))}
      </div>
    </Tile>
  );
}

/** A small row of albums or artists. */
export function CompactShelf({ shelf }: { shelf: Shelf }) {
  const navigate = useNavigate();
  return (
    <Tile shelf={shelf}>
      <div className="flex snap-x gap-3 overflow-x-auto p-0.5 [scrollbar-width:none]">
        {shelf.items
          .filter((i) => i.kind !== 'action')
          .map((item) => {
            const route = routeForEndpoint(item.endpoint);
            const shape = coverShape(item.kind);
            return (
              <ItemContextMenu key={item.key} item={item}>
                <button
                  type="button"
                  onClick={() => {
                    if (route) void navigate(route);
                    else void playItem(item);
                  }}
                  className="group flex w-[5.5rem] shrink-0 snap-start flex-col gap-1.5 rounded-2xl text-start focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span
                    className="block transition-transform duration-(--duration-slow) ease-(--ease-spring) group-hover:-translate-y-0.5 group-hover:scale-105"
                    style={shape.style}
                  >
                    <Artwork thumbnails={item.thumbnails} size={88} className={shape.className} />
                  </span>
                  <span
                    className={cn(
                      'block w-full truncate text-xs font-semibold',
                      item.kind === 'artist' && 'text-center',
                    )}
                  >
                    {item.title}
                  </span>
                </button>
              </ItemContextMenu>
            );
          })}
      </div>
    </Tile>
  );
}
