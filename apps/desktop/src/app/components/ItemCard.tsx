import type { Item } from '@melodesk/adapter';
import { Tooltip, cn } from '@melodesk/ui';
import { Play } from 'lucide-react';
import { useNavigate } from 'react-router';
import { playItem, routeForEndpoint } from '../../player/actions';
import { useAppearance } from '../../appearance/store';
import { useT } from '../../i18n';
import { Artwork } from './Artwork';
import { coverShape } from './coverShape';
import { ItemContextMenu, ItemMenuButton } from './ItemMenu';

/** Square/round tile for carousels and grids. */
const TILE_PX = { compact: 144, comfortable: 168, spacious: 192 } as const;

export function ItemCard({ item, width }: { item: Item; width?: number }) {
  const t = useT();
  const density = useAppearance((s) => s.density);
  const tile = width ?? TILE_PX[density];
  const navigate = useNavigate();
  const route = routeForEndpoint(item.endpoint);
  const playable =
    !!item.playEndpoint ||
    item.endpoint?.type === 'watch' ||
    item.endpoint?.type === 'watchPlaylist';
  const isVideo = item.kind === 'video';
  const round = item.kind === 'artist';
  const shape = coverShape(item.kind);
  const open = (): void => {
    if (route) void navigate(route);
    else void playItem(item);
  };
  if (item.kind === 'category') return <CategoryTile item={item} />;
  if (item.kind === 'action') return <ActionTile item={item} />;
  return (
    <ItemContextMenu item={item}>
      <div
        role="link"
        tabIndex={0}
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === 'Enter') open();
        }}
        className="group box-content flex shrink-0 cursor-pointer flex-col gap-3 rounded-[24px] p-2.5 outline-none transition-[transform,background-color] duration-(--duration-slow) ease-(--ease-spring) hover:-translate-y-1 hover:bg-fg/[0.07] focus-visible:ring-2 focus-visible:ring-accent"
        style={{ width: isVideo ? tile * 1.6 : tile }}
      >
        <div className="relative">
          {/* Only the picture is cut to shape; the buttons over it are not. */}
          <div
            className={cn(
              'overflow-hidden [&_img]:transition-transform [&_img]:duration-500 group-hover:[&_img]:scale-105',
              shape.className,
            )}
            style={shape.style}
          >
            <Artwork
              thumbnails={item.thumbnails}
              size={isVideo ? Math.round(tile * 1.6) : tile}
              round={round}
              fill={isVideo}
              className={cn(shape.className, isVideo && 'aspect-video w-full')}
            />
          </div>
          {playable && (
            <Tooltip label={t('media.playItem', { title: item.title })}>
              <button
                type="button"
                aria-label={t('media.playItem', { title: item.title })}
                onClick={(e) => {
                  e.stopPropagation();
                  void playItem(item);
                }}
                className="absolute end-2.5 bottom-2.5 flex size-11 translate-y-2 items-center justify-center rounded-full bg-accent text-accent-fg opacity-0 shadow-[0_10px_24px_-4px_var(--color-accent)] transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 hover:scale-105 focus-visible:translate-y-0 focus-visible:opacity-100"
              >
                <Play className="size-5 translate-x-px" />
              </button>
            </Tooltip>
          )}
          <ItemMenuButton
            item={item}
            className="absolute top-1 end-1 bg-bg/80 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          />
        </div>
        <div className={cn('min-w-0', round && 'text-center')}>
          <div className="truncate text-sm font-semibold" title={item.title}>
            {item.title}
          </div>
          <div className="truncate text-[13px] text-fg-muted" title={item.subtitle}>
            {item.isExplicit && (
              <span
                title={t('common.explicit')}
                className="me-1 rounded-sm border border-fg-subtle px-1 text-[10px]"
              >
                {t('common.explicitBadge')}
              </span>
            )}
            {subtitleOf(item)}
          </div>
        </div>
      </div>
    </ItemContextMenu>
  );
}

export function subtitleOf(item: Item): string {
  switch (item.kind) {
    case 'song':
    case 'video':
      return item.subtitle || item.artists.map((a) => a.name).join(', ');
    case 'album':
      return (
        [item.albumType, item.artists.map((a) => a.name).join(', '), item.year]
          .filter(Boolean)
          .join(' • ') || item.subtitle
      );
    case 'playlist':
      return item.subtitle || [item.author?.name, item.description].filter(Boolean).join(' • ');
    case 'artist':
      return item.description ?? item.subtitle;
    default:
      return item.subtitle;
  }
}

function CategoryTile({ item }: { item: Extract<Item, { kind: 'category' }> }) {
  const navigate = useNavigate();
  const route = routeForEndpoint(item.endpoint);
  const color = item.color ?? 'var(--color-accent)';
  return (
    <button
      type="button"
      onClick={() => {
        if (route) void navigate(route);
      }}
      className="relative flex h-13 w-44 shrink-0 items-center gap-3 overflow-hidden rounded-2xl border border-fg/[0.08] px-3.5 text-start text-sm font-semibold text-fg shadow-xs transition-all hover:-translate-y-0.5 hover:border-fg/[0.16] hover:shadow-md focus-visible:outline-2 focus-visible:outline-accent"
      style={{
        backgroundImage: `linear-gradient(135deg, color-mix(in srgb, ${color} 22%, var(--color-surface-container-low)), var(--color-surface-container-low) 75%)`,
      }}
    >
      <span className="h-6 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
      <span className="truncate">{item.title}</span>
    </button>
  );
}

function ActionTile({ item }: { item: Extract<Item, { kind: 'action' }> }) {
  return (
    <button
      type="button"
      onClick={() => void playItem(item)}
      className="flex h-12 shrink-0 items-center gap-2 rounded-md border border-dashed border-border px-4 text-sm text-fg-muted hover:bg-accent-soft"
    >
      {item.title}
    </button>
  );
}
