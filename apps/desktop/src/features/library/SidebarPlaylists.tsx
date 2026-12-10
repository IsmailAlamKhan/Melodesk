import { BROWSE_IDS } from '@melodesk/adapter';
import { Tooltip, cn } from '@melodesk/ui';
import { ListMusic, Plus } from 'lucide-react';
import { NavLink } from 'react-router';
import { Artwork } from '../../app/components/Artwork';
import { openDialog } from '../../app/dialogs/store';
import { useBrowse } from '../../data/hooks';
import { useT } from '../../i18n';
import { routeForEndpoint } from '../../player/actions';
import { usePlayerStore } from '../../player/store';

/** The account's playlists in the sidebar, with a button to make a new one. */
export function SidebarPlaylists() {
  const t = useT();
  const loggedIn = usePlayerStore((s) => s.loggedIn);
  const playlists = useBrowse(BROWSE_IDS.libraryPlaylists, undefined);
  const items = loggedIn
    ? (playlists.data?.shelves.flatMap((s) => s.items).filter((i) => i.kind === 'playlist') ?? [])
    : [];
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
      <div className="no-scrollbar mt-1.5 min-h-0 flex-1 overflow-y-auto px-3 pb-2">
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
