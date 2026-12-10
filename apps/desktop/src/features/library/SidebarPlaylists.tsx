import { BROWSE_IDS, type Item } from '@melodesk/adapter';
import { Tooltip, cn } from '@melodesk/ui';
import { ListMusic, Plus } from 'lucide-react';
import { NavLink } from 'react-router';
import { Artwork } from '../../app/components/Artwork';
import { openDialog } from '../../app/dialogs/store';
import { useBrowse } from '../../data/hooks';
import { useT } from '../../i18n';
import { routeForEndpoint } from '../../player/actions';
import { usePlayerStore } from '../../player/store';

/** The narrow rail has room for covers only; each says its name in a tooltip. */
function PinnedCovers({ items, canAdd }: { items: Item[]; canAdd: boolean }) {
  const t = useT();
  if (!items.length && !canAdd) return null;
  return (
    <div className="mt-2 flex shrink-0 flex-col items-center gap-2 pb-2">
      <div className="h-px w-8 bg-fg/10" />
      {items.map((p) => (
        <Tooltip key={p.key} label={p.title}>
          <NavLink
            to={routeForEndpoint(p.endpoint) ?? '#'}
            aria-label={p.title}
            className={({ isActive }) =>
              cn(
                'rounded-2xl p-0.5 transition-transform duration-(--duration-slow) ease-(--ease-spring) hover:scale-110',
                isActive && 'ring-2 ring-accent',
              )
            }
          >
            <Artwork thumbnails={p.thumbnails} size={40} className="rounded-[14px]" />
          </NavLink>
        </Tooltip>
      ))}
      {canAdd && (
        <Tooltip label={t('nav.newPlaylist')}>
          <button
            type="button"
            aria-label={t('nav.newPlaylist')}
            className="flex size-10 items-center justify-center rounded-[14px] bg-fg/[0.08] text-fg-muted transition-colors hover:bg-accent hover:text-accent-fg"
            onClick={() => openDialog({ type: 'createPlaylist' })}
          >
            <Plus className="size-4" />
          </button>
        </Tooltip>
      )}
    </div>
  );
}

/** The account's playlists in the sidebar, with a button to make a new one. */
export function SidebarPlaylists({ compact }: { compact: boolean }) {
  const t = useT();
  const loggedIn = usePlayerStore((s) => s.loggedIn);
  const playlists = useBrowse(BROWSE_IDS.libraryPlaylists, undefined);
  const items = loggedIn
    ? (playlists.data?.shelves.flatMap((s) => s.items).filter((i) => i.kind === 'playlist') ?? [])
    : [];
  if (compact) return <PinnedCovers items={items} canAdd={loggedIn} />;
  return (
    <>
      <div className="mt-4 flex items-center justify-between px-4 text-[11px] font-semibold tracking-wider text-fg-subtle uppercase">
        <span>{t('nav.playlists')}</span>
        {loggedIn && (
          <Tooltip label={t('nav.newPlaylist')}>
            <button
              type="button"
              aria-label={t('nav.newPlaylist')}
              className="flex size-6 items-center justify-center rounded-full bg-surface-container-high/80 text-fg-muted transition-colors hover:bg-accent hover:text-accent-fg"
              onClick={() => openDialog({ type: 'createPlaylist' })}
            >
              <Plus className="size-3.5" />
            </button>
          </Tooltip>
        )}
      </div>
      <div className="mt-1.5 px-3 pb-2">
        {items.map((p) => (
          <NavLink
            key={p.key}
            to={routeForEndpoint(p.endpoint) ?? '#'}
            className={({ isActive }) =>
              cn(
                'flex h-[calc(var(--nav-h)+0.25rem)] items-center gap-2.5 rounded-xl px-2.5 text-sm transition-colors',
                isActive
                  ? 'bg-accent-soft font-semibold text-accent'
                  : 'text-fg-muted hover:bg-surface-container-high/80 hover:text-fg',
              )
            }
          >
            <Artwork thumbnails={p.thumbnails} size={30} className="rounded-[8px]" />
            <span className="truncate">{p.title}</span>
          </NavLink>
        ))}
        {loggedIn && !items.length && !playlists.isPending && (
          <div className="px-2 text-xs text-fg-subtle">{t('nav.noPlaylists')}</div>
        )}
        {!loggedIn && (
          <div className="px-2 text-xs text-fg-subtle">
            <ListMusic className="mb-1 size-4" />
            {t('nav.signInForPlaylists')}
          </div>
        )}
      </div>
    </>
  );
}
