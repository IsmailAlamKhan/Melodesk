import { cn } from '@melodesk/ui';
import { LayoutGrid } from 'lucide-react';
import { useEffect, useState } from 'react';
import { matchPath, NavLink, useLocation } from 'react-router';
import { useContribution, type NavItem } from '../../core';
import { useT } from '../../i18n';
import { NavEntry } from './NavEntry';

const PRIMARY_MOBILE_IDS = ['home', 'explore', 'library'] as const;
const MAX_DIRECT_TABS = 5;

function partitionMobileTabs<T extends NavItem>(
  allTabs: readonly T[],
): { leading: T[]; overflow: T[]; trailing: T | null } {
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
      className="glass nav-inset relative mx-2.5 mt-1.5 flex h-16 shrink-0 items-center rounded-[32px] px-1.5 rail:hidden"
    >
      {moreOpen && overflow.length > 0 && (
        <>
          <div
            aria-hidden
            onClick={() => setOpenPath(null)}
            className="fixed inset-0 z-30 bg-black/30"
          />
          <div className="absolute right-0 bottom-full left-0 z-40 mb-2.5 rounded-3xl border border-fg/10 bg-surface-container p-3 shadow-2xl">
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
                      'flex items-center gap-2.5 rounded-full px-2 py-2 text-sm font-semibold transition-colors',
                      isActive
                        ? 'bg-accent text-accent-fg'
                        : 'bg-surface-container-high text-fg hover:bg-surface-container-highest',
                    )
                  }
                >
                  <span className="flex size-8 shrink-0 items-center justify-center">
                    <item.icon className="size-4.5" />
                  </span>
                  <span className="truncate">{t(item.label)}</span>
                </NavLink>
              ))}
            </div>
          </div>
        </>
      )}

      {leading.map((n) => (
        <div key={`${n.featureId}:${n.id}`} className="flex min-w-0 flex-1 justify-center">
          <NavEntry item={n} shape="tab" />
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
              moreOpen || overflowActive ? 'font-semibold text-fg' : 'font-medium text-fg-muted',
            )}
          >
            <span
              className={cn(
                'grid h-8 place-items-center rounded-full transition-[width,background-color] duration-(--duration-slow) ease-(--ease-spring)',
                moreOpen || overflowActive ? 'w-14 bg-accent text-accent-fg' : 'w-11',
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
          <NavEntry item={trailing} shape="tab" />
        </div>
      )}
    </nav>
  );
}
