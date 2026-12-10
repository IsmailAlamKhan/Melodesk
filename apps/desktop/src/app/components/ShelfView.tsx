import type { Shelf } from '@melodesk/adapter';
import { IconButton } from '@melodesk/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router';
import { useT } from '../../i18n';
import { routeForEndpoint } from '../../player/actions';
import { ItemCard } from './ItemCard';
import { ItemRow } from './ItemRow';

/** Renders one YouTube shelf in its own layout (carousel / list / grid). */
export function ShelfView({ shelf }: { shelf: Shelf }) {
  const more = routeForEndpoint(shelf.moreEndpoint);
  const t = useT();
  const scroller = useRef<HTMLDivElement>(null);
  if (!shelf.items.length) return null;
  const scrollBy = (dir: 1 | -1): void => {
    scroller.current?.scrollBy({
      // In RTL, scrollLeft counts leftwards from the right edge, so "forward" is negative.
      left: dir * (document.dir === 'rtl' ? -1 : 1) * (scroller.current.clientWidth - 160),
      behavior: 'smooth',
    });
  };
  return (
    <section aria-label={shelf.title || undefined} className="flex flex-col gap-2">
      {(shelf.title || more) && (
        <header className="flex items-end justify-between px-2 pb-1">
          <div className="min-w-0">
            {shelf.subtitle && (
              <div className="text-[11px] font-semibold tracking-wider text-accent uppercase">
                {shelf.subtitle}
              </div>
            )}
            <h2 className="truncate font-display text-[22px] leading-8 font-extrabold tracking-tight md:text-2xl">
              {more ? (
                <Link to={more} className="hover:underline">
                  {shelf.title}
                </Link>
              ) : (
                shelf.title
              )}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {more && (
              <Link
                to={more}
                className="me-1 rounded-full border border-fg/[0.08] bg-surface-container/80 px-3.5 py-1 text-xs font-semibold text-fg-muted transition-colors hover:border-accent/40 hover:text-fg"
              >
                {t('common.more')}
              </Link>
            )}
            {shelf.layout === 'carousel' && (
              <div className="flex items-center rounded-full border border-fg/[0.08] bg-surface-container/80 p-0.5 max-rail:hidden">
                <IconButton label={t('shelf.previous')} size="sm" onClick={() => scrollBy(-1)}>
                  <ChevronLeft className="rtl:-scale-x-100" />
                </IconButton>
                <IconButton label={t('shelf.next')} size="sm" onClick={() => scrollBy(1)}>
                  <ChevronRight className="rtl:-scale-x-100" />
                </IconButton>
              </div>
            )}
          </div>
        </header>
      )}
      {shelf.layout === 'carousel' && (
        <div
          ref={scroller}
          className="flex gap-1 overflow-x-auto scroll-smooth px-1 pt-1 pb-2 [scrollbar-width:none]"
        >
          {shelf.items.map((item) => (
            <ItemCard key={item.key} item={item} />
          ))}
        </div>
      )}
      {shelf.layout === 'grid' && (
        <div className="flex flex-wrap gap-1 px-1">
          {shelf.items.map((item) => (
            <ItemCard key={item.key} item={item} />
          ))}
        </div>
      )}
      {(shelf.layout === 'list' || shelf.layout === 'ranked') && (
        <div role="table" className="flex flex-col">
          {shelf.items.map((item, i) => (
            <ItemRow
              key={item.key}
              item={item}
              index={i}
              showIndex={shelf.layout === 'ranked'}
              showAlbum={shelf.items.length > 8}
            />
          ))}
        </div>
      )}
    </section>
  );
}
