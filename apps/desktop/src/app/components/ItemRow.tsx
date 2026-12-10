import type { Item } from '@melodesk/adapter';
import { Tooltip, cn } from '@melodesk/ui';
import { Play } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useT } from '../../i18n';
import { playItem, routeForEndpoint } from '../../player/actions';
import { usePlayerStore } from '../../player/store';
import { Artwork } from './Artwork';
import { LiveBars } from './LiveBars';
import { Marquee } from './Marquee';
import { ItemContextMenu, ItemMenuButton } from './ItemMenu';
import { subtitleOf } from './ItemCard';

function fmt(seconds: number | null): string {
  if (seconds === null) return '';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m)}:${String(s).padStart(2, '0')}`;
}

export interface ItemRowProps {
  item: Item;
  index?: number | undefined;
  showIndex?: boolean | undefined;
  showAlbum?: boolean | undefined;
  /** Override play (e.g. play within a playlist context at this index). */
  onPlay?: (() => void) | undefined;
  dense?: boolean | undefined;
}

/** List row for tracks, library entries, search results. */
export function ItemRow({ item, index, showIndex, showAlbum = true, onPlay, dense }: ItemRowProps) {
  const t = useT();
  const navigate = useNavigate();
  const currentId = usePlayerStore((s) => s.track?.videoId ?? null);
  const playing = usePlayerStore((s) => s.state?.playing ?? false);
  const videoId =
    item.kind === 'song' || item.kind === 'video' || item.kind === 'episode' ? item.videoId : null;
  const isCurrent = videoId !== null && videoId === currentId;
  const route = routeForEndpoint(item.endpoint);
  const playable =
    !!item.playEndpoint ||
    item.endpoint?.type === 'watch' ||
    item.endpoint?.type === 'watchPlaylist';
  const play = (): void => {
    if (onPlay) onPlay();
    else if (playable) void playItem(item);
  };
  // Clicking a song plays it. Clicking an artist, album or playlist opens its page (its play
  // button, shown on hover, plays or shuffles it); only a result with no page falls back to play.
  const isTrack = item.kind === 'song' || item.kind === 'video' || item.kind === 'episode';
  const activate = (): void => {
    if (!isTrack && route) void navigate(route);
    else play();
  };
  if (item.kind === 'action') {
    return (
      <button
        type="button"
        onClick={() => void playItem(item)}
        className="flex h-12 items-center gap-3 rounded-md px-3 text-sm text-fg-muted hover:bg-accent-soft"
      >
        {item.title}
      </button>
    );
  }
  const duration =
    item.kind === 'song' || item.kind === 'video' || item.kind === 'episode'
      ? item.durationSeconds
      : null;
  const artists = item.kind === 'song' || item.kind === 'video' ? item.artists : [];
  const album = item.kind === 'song' || item.kind === 'video' ? item.album : null;
  return (
    <ItemContextMenu item={item}>
      <div
        role="row"
        tabIndex={0}
        // The whole row is the target: one click plays a song or opens an album, artist or playlist.
        // Links and buttons inside it keep their own action.
        onClick={(e) => {
          if (!isInteractive(e.target)) activate();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') activate();
        }}
        className={cn(
          'group grid cursor-pointer items-center gap-3 rounded-2xl px-3 outline-none transition-colors duration-150 hover:bg-surface-container-high/75 focus-visible:ring-2 focus-visible:ring-accent',
          dense ? 'h-[calc(var(--row-h)-0.5rem)]' : 'h-(--row-h)',
          // Narrow windows drop the index/play column and the album column.
          showAlbum
            ? 'grid-cols-[auto_minmax(0,1fr)_auto_2.5rem] rail:grid-cols-[2rem_auto_minmax(0,3fr)_minmax(0,2fr)_auto_2.5rem]'
            : 'grid-cols-[auto_minmax(0,1fr)_auto_2.5rem] rail:grid-cols-[2rem_auto_minmax(0,1fr)_auto_2.5rem]',
          isCurrent && 'bg-accent-soft text-accent ring-1 ring-accent/25',
        )}
      >
        <div
          role="cell"
          className="flex w-8 items-center justify-center text-xs tabular-nums text-fg-subtle max-rail:hidden"
        >
          {playable ? (
            <>
              <span className={cn('group-hover:hidden', isCurrent && playing && 'hidden')}>
                {showIndex && index !== undefined ? index + 1 : ''}
              </span>
              <Tooltip label={t('media.playItem', { title: item.title })}>
                <button
                  type="button"
                  aria-label={t('media.playItem', { title: item.title })}
                  onClick={play}
                  className={cn(
                    'hidden size-8 items-center justify-center rounded-full text-fg group-hover:flex',
                    isCurrent && playing && 'flex',
                  )}
                >
                  {isCurrent && playing ? (
                    <LiveBars bars={3} className="text-accent" />
                  ) : (
                    <Play className="size-4 translate-x-px" />
                  )}
                </button>
              </Tooltip>
            </>
          ) : (
            <span>{showIndex && index !== undefined ? index + 1 : ''}</span>
          )}
        </div>
        <div role="cell">
          <Artwork
            thumbnails={item.thumbnails}
            size={dense ? 36 : 40}
            round={item.kind === 'artist'}
            className={cn(
              item.kind === 'song' || item.kind === 'episode' ? 'rounded-[30%]' : '',
              item.kind !== 'song' && item.kind !== 'episode' && item.kind !== 'artist'
                ? 'rounded-[10px]'
                : '',
            )}
          />
        </div>
        <div role="cell" className="min-w-0">
          <Marquee
            label={item.title}
            className={cn('text-sm font-medium', !isCurrent && 'text-fg')}
          >
            {route ? (
              <Link to={route} className="hover:underline" onClick={(e) => e.stopPropagation()}>
                {item.title}
              </Link>
            ) : (
              item.title
            )}
          </Marquee>
          <div className="truncate text-xs text-fg-muted">
            {item.isExplicit && (
              <span
                title={t('common.explicit')}
                className="me-1 rounded-sm border border-fg-subtle px-1 text-[10px]"
              >
                {t('common.explicitBadge')}
              </span>
            )}
            {artists.length
              ? artists.map((a, i) => (
                  <LinkRun
                    key={`${a.name}-${String(i)}`}
                    name={a.name}
                    route={routeForEndpoint(a.endpoint)}
                    last={i === artists.length - 1}
                  />
                ))
              : subtitleOf(item)}
          </div>
        </div>
        {showAlbum && (
          <div role="cell" className="truncate text-xs text-fg-muted max-rail:hidden">
            {album ? (
              <LinkRun name={album.name} route={routeForEndpoint(album.endpoint)} last />
            ) : item.kind === 'song' || item.kind === 'video' ? (
              (item.stat ?? '')
            ) : (
              ''
            )}
          </div>
        )}
        <div role="cell" className="text-xs tabular-nums text-fg-subtle">
          {fmt(duration)}
        </div>
        <div role="cell">
          <ItemMenuButton
            item={item}
            className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-rail:opacity-100"
          />
        </div>
      </div>
    </ItemContextMenu>
  );
}

/** Whether the click landed on something with its own action (a link, the menu button…). */
function isInteractive(target: EventTarget): boolean {
  return target instanceof Element && target.closest('a, button, input') !== null;
}

function LinkRun({ name, route, last }: { name: string; route: string | null; last: boolean }) {
  return (
    <>
      {route ? (
        <Link to={route} className="hover:underline" onClick={(e) => e.stopPropagation()}>
          {name}
        </Link>
      ) : (
        name
      )}
      {!last && ', '}
    </>
  );
}
