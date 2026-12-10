import { cn } from '@melodesk/ui';
import { Disc3, LayoutGrid } from 'lucide-react';
import { useEffect, useState } from 'react';
import { matchPath, NavLink, useLocation } from 'react-router';
import { Slot, useContribution, type NavItem } from '../core';
import { useT } from '../i18n';

const PRIMARY_MOBILE_IDS = ['home', 'explore', 'library'] as const;
const MAX_DIRECT_TABS = 5;

function partitionMobileTabs<T extends NavItem>(
  allTabs: readonly T[],
): {
  leading: T[];
  overflow: T[];
  trailing: T | null;
} {
  if (allTabs.length <= MAX_DIRECT_TABS) {
    return { leading: [...allTabs], overflow: [], trailing: null };
  }
  const trailing =
    allTabs.find((n) => n.id === 'settings') ??
    allTabs.find((n) => n.placement === 'bottom') ??
    null;
  const leading: T[] = [];
  for (const id of PRIMARY_MOBILE_IDS) {
    const match = allTabs.find((n) => n.id === id && n !== trailing);
    if (match) leading.push(match);
  }
  for (const item of allTabs) {
    if (leading.length >= 3) break;
    if (item !== trailing && !leading.includes(item)) leading.push(item);
  }
  const overflow = allTabs.filter((item) => item !== trailing && !leading.includes(item));
  return { leading, overflow, trailing };
}

/**
 * One navigation entry in three shapes, after Material's window size classes. Below `rail` it is a
 * tab in the bottom bar and from `rail` to `wide` an item of the navigation rail: icon in a pill that
 * lights up when current, label underneath. From `wide` it is a row in the full sidebar.
 * `tab` forces the first shape (the bottom bar is always that).
 */
function NavEntry({ item, tab = false }: { item: NavItem; tab?: boolean }) {
  const t = useT();
  return (
    <NavLink
      to={item.to}
      end={item.end ?? false}
      className={({ isActive }) =>
        cn(
          'flex min-w-0 flex-col items-center transition-colors duration-(--duration-fast)',
          tab ? 'gap-0.5 text-[11px] leading-tight' : 'gap-1 text-[11px]',
          tab
            ? isActive
              ? 'font-semibold text-fg'
              : 'text-fg-muted hover:text-fg'
            : isActive
              ? 'font-medium text-fg'
              : 'text-fg-muted hover:text-fg',
          !tab &&
            'rounded-xl py-1 wide:h-(--nav-h) wide:flex-row wide:gap-3 wide:px-3 wide:py-0 wide:text-sm',
          !tab &&
            (isActive
              ? 'wide:bg-accent wide:font-semibold wide:text-accent-fg wide:shadow-[0_8px_20px_-8px_var(--color-accent)]'
              : 'wide:hover:bg-surface-container-high/80 wide:hover:text-fg'),
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              'grid place-items-center rounded-full transition-colors duration-(--duration-fast)',
              tab ? 'h-7 w-12' : 'h-8 w-14',
              isActive
                ? 'bg-accent text-accent-fg shadow-xs'
                : 'hover:bg-surface-container-high/80',
              !tab &&
                'wide:h-auto wide:w-auto wide:bg-transparent wide:text-current wide:shadow-none wide:hover:bg-transparent',
            )}
          >
            <item.icon className="size-5" />
          </span>
          <span className="max-w-full truncate">{t(item.label)}</span>
        </>
      )}
    </NavLink>
  );
}

/** Narrow windows: 4 core tabs plus a More overflow sheet when extra destinations exist. */
export function BottomNav() {
  const t = useT();
  const { pathname } = useLocation();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const moreOpen = openPath === pathname;

  const nav = useContribution('nav');
  const allTabs = [
    ...nav.filter((n) => (n.placement ?? 'main') === 'main'),
    ...nav.filter((n) => n.placement === 'bottom'),
  ];
  const { leading, overflow, trailing } = partitionMobileTabs(allTabs);
  const overflowActive = overflow.some(
    (n) => matchPath({ path: n.to, end: n.end ?? false }, pathname) !== null,
  );

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setOpenPath(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moreOpen]);

  return (
    <nav
      aria-label={t('nav.primary')}
      className="bento-card relative mx-2.5 mt-1 mb-2.5 flex items-center rounded-[22px] border border-fg/[0.09] px-1.5 py-1.5 shadow-[0_10px_28px_-10px_rgb(0_0_0/0.3)] rail:hidden"
    >
      {moreOpen && overflow.length > 0 && (
        <>
          <div
            aria-hidden
            onClick={() => setOpenPath(null)}
            className="fixed inset-0 z-30 bg-black/30"
          />
          <div className="bento-card absolute right-0 bottom-full left-0 z-40 mb-2.5 rounded-3xl border border-fg/[0.1] p-3 shadow-2xl">
            <div className="mx-auto mb-2.5 h-1 w-9 rounded-full bg-fg/20" />
            <div className="grid grid-cols-2 gap-2">
              {overflow.map((item) => (
                <NavLink
                  key={`${item.featureId}:${item.id}`}
                  to={item.to}
                  end={item.end ?? false}
                  onClick={() => setOpenPath(null)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'border-accent/40 bg-accent-soft text-accent'
                        : 'border-fg/[0.06] bg-surface-container/70 text-fg hover:bg-surface-container-high/80',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors',
                          isActive ? 'bg-accent text-accent-fg' : 'bg-accent-soft text-accent',
                        )}
                      >
                        <item.icon className="size-4" />
                      </span>
                      <span className="truncate">{t(item.label)}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        </>
      )}

      {leading.map((n) => (
        <div key={`${n.featureId}:${n.id}`} className="flex min-w-0 flex-1 justify-center">
          <NavEntry item={n} tab />
        </div>
      ))}

      {overflow.length > 0 && (
        <div className="flex min-w-0 flex-1 justify-center">
          <button
            type="button"
            aria-expanded={moreOpen}
            aria-label={t('common.more')}
            onClick={() => setOpenPath(moreOpen ? null : pathname)}
            className={cn(
              'flex min-w-0 flex-col items-center gap-0.5 text-[11px] leading-tight transition-colors duration-(--duration-fast)',
              moreOpen || overflowActive ? 'font-semibold text-fg' : 'text-fg-muted hover:text-fg',
            )}
          >
            <span
              className={cn(
                'grid h-7 w-12 place-items-center rounded-full transition-colors duration-(--duration-fast)',
                moreOpen || overflowActive
                  ? 'bg-accent text-accent-fg shadow-xs'
                  : 'hover:bg-surface-container-high/80',
              )}
            >
              <LayoutGrid className="size-5" />
            </span>
            <span className="max-w-full truncate">{t('common.more')}</span>
          </button>
        </div>
      )}

      {trailing && (
        <div className="flex min-w-0 flex-1 justify-center">
          <NavEntry item={trailing} tab />
        </div>
      )}
    </nav>
  );
}

/** The side navigation: a floating Bento rail that expands into the full branded sidebar. */
export function Sidebar() {
  const t = useT();
  const nav = useContribution('nav');
  const main = nav.filter((n) => (n.placement ?? 'main') === 'main');
  const bottom = nav.filter((n) => n.placement === 'bottom');
  const coreMain = main.filter((n) => (PRIMARY_MOBILE_IDS as readonly string[]).includes(n.id));
  const extraMain = main.filter((n) => !(PRIMARY_MOBILE_IDS as readonly string[]).includes(n.id));
  return (
    <nav
      aria-label={t('nav.primary')}
      className="bento-pane hidden h-full min-h-0 flex-col overflow-hidden bg-[image:linear-gradient(180deg,color-mix(in_oklch,var(--color-accent)_14%,transparent)_0%,transparent_26%)] rail:flex rail:rounded-2xl rail:border rail:border-fg/[0.08] rail:shadow-[0_1px_0_rgb(255_255_255/0.05)_inset]"
    >
      <div data-tauri-drag-region className="h-10 shrink-0 wide:h-8" />
      <div className="hidden items-center gap-2.5 px-4 pt-1 pb-3 wide:flex">
        <span className="flex size-8 items-center justify-center rounded-xl bg-accent text-accent-fg shadow-[0_6px_18px_-4px_var(--color-accent)]">
          <Disc3 className="size-4.5" />
        </span>
        <span className="font-display text-[17px] font-extrabold tracking-tight text-fg">
          Melodesk
        </span>
      </div>
      <div className="no-scrollbar flex flex-col gap-2 overflow-y-auto px-2 wide:gap-1 wide:px-3">
        {coreMain.map((n) => (
          <NavEntry key={`${n.featureId}:${n.id}`} item={n} />
        ))}
        {coreMain.length > 0 && extraMain.length > 0 && (
          <div className="my-1.5 border-t border-fg/[0.07]" />
        )}
        {extraMain.map((n) => (
          <NavEntry key={`${n.featureId}:${n.id}`} item={n} />
        ))}
      </div>
      <div className="flex min-h-0 flex-1 flex-col max-wide:hidden">
        <Slot name="sidebar.sections" />
      </div>
      <div className="flex-1 wide:hidden" />
      {bottom.length > 0 && (
        <div className="flex shrink-0 flex-col gap-2 border-t border-fg/[0.08] p-2 wide:gap-1 wide:p-3">
          {bottom.map((n) => (
            <NavEntry key={`${n.featureId}:${n.id}`} item={n} />
          ))}
        </div>
      )}
    </nav>
  );
}
