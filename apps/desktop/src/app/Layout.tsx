import { IconButton, cn } from '@melodesk/ui';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useRef, type CSSProperties } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { AppProviders, FeatureBoundary, Slot, useContribution } from '../core';
import { useT } from '../i18n';
import { HealthBanner } from './HealthBanner';
import { OfflineBanner } from './OfflineBanner';
import { PageCrashed } from './PageCrashed';
import { PlayerBar } from './PlayerBar';
import { DialogHost } from './dialogs/DialogHost';
import { AppBackdrop } from './components/AppBackdrop';
import { Toaster } from './components/Toaster';
import { BottomNav } from './shell/BottomNav';
import { usePanelToggles } from './shell/panels';
import { Rail } from './shell/Rail';
import { useUiStore } from './uiStore';
import { useIsPhone, useMediaQuery } from './useMediaQuery';

/**
 * The fixed shell: rail, top bar, page, right-hand panel, player. Everything that varies
 * comes from features: nav entries, the search field and top-bar buttons, panels, full-screen
 * overlays and app-wide providers.
 */
export function Layout() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const panels = useContribution('panels');
  const overlays = useContribution('overlays');
  const openPanel = useUiStore((s) => s.rightPanel);
  const closePanel = useUiStore((s) => s.closeRightPanel);
  const toggles = usePanelToggles();
  const nowPlaying = useUiStore((s) => s.nowPlaying);
  const railExpanded = useUiStore((s) => s.railExpanded);
  const phone = useIsPhone();
  const wide = useMediaQuery('(min-width: 52.5rem)');
  const active = panels.find((p) => p.id === openPanel) ?? null;
  // Where the page column starts and ends, for what floats over it (the dock, Now Playing).
  const shell = {
    '--shell-start': phone ? '0px' : railExpanded ? '268px' : '96px',
    '--shell-end': active && wide && !nowPlaying ? '360px' : '10px',
  } as CSSProperties;
  // Now Playing covers the page (on a phone, everything): what is under it takes no focus.
  const page = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    page.current?.toggleAttribute('inert', nowPlaying);
    bottom.current?.toggleAttribute('inert', nowPlaying && phone);
  }, [nowPlaying, phone]);
  return (
    <AppProviders>
      <div
        style={shell}
        className={cn(
          // Desktop: rail | page | optional panel, with the dock floating under the page.
          // Phone (< 600px): the page, then the mini player and tab bar; panels open full screen.
          'app-shell relative isolate grid h-full grid-cols-1 grid-rows-[minmax(0,1fr)_auto_auto] rail:grid-rows-[minmax(0,1fr)] rail:gap-2.5 rail:p-2.5',
          active
            ? 'rail:grid-cols-[auto_minmax(0,1fr)] wide:grid-cols-[auto_minmax(0,1fr)_340px]'
            : 'rail:grid-cols-[auto_minmax(0,1fr)]',
        )}
      >
        <AppBackdrop />
        <Rail />
        <div ref={page} data-content className="flex min-h-0 min-w-0 flex-col overflow-hidden">
          <div
            data-tauri-drag-region
            className="topbar-inset flex h-14 shrink-0 items-center gap-1.5 px-2.5 pt-1.5 rail:gap-2 rail:pt-0 md:px-3"
          >
            <div className="glass flex shrink-0 items-center rounded-full p-0.5">
              <IconButton label={t('nav.back')} size="sm" onClick={() => navigate(-1)}>
                <ChevronLeft className="rtl:-scale-x-100" />
              </IconButton>
              <IconButton
                label={t('nav.forward')}
                size="sm"
                className="max-rail:hidden"
                onClick={() => navigate(1)}
              >
                <ChevronRight className="rtl:-scale-x-100" />
              </IconButton>
            </div>
            <div className="flex min-w-0 flex-1 justify-center">
              <Slot name="topBar.center" />
            </div>
            {/* On a desktop window these are in the dock. */}
            {phone && toggles.length > 0 && (
              <div className="glass flex shrink-0 items-center gap-0.5 rounded-full p-0.5">
                {toggles.map((p) => (
                  <IconButton
                    key={p.key}
                    label={t(p.label)}
                    size="sm"
                    aria-pressed={p.pressed}
                    onClick={p.onClick}
                    className={cn(p.pressed && 'bg-accent! text-accent-fg!')}
                  >
                    <p.icon />
                  </IconButton>
                ))}
              </div>
            )}
            <Slot name="topBar.end" />
          </div>
          <OfflineBanner />
          <HealthBanner />
          <main className="isolate min-h-0 flex-1 overflow-y-auto [contain:layout_paint] rail:rounded-t-3xl rail:pb-[var(--dock-space)]">
            {/* A page that throws shows an apology and a way out instead of a blank window; the
                key gives the next page a fresh start. */}
            <FeatureBoundary key={location.pathname} featureId="page" fallback={<PageCrashed />}>
              <Outlet />
            </FeatureBoundary>
          </main>
        </div>
        {active && (
          <aside
            aria-label={t(active.label)}
            className="flex min-h-0 flex-col max-wide:fixed max-wide:inset-0 max-wide:z-40 max-wide:bg-bg wide:glass wide:overflow-hidden wide:rounded-[28px]"
          >
            <div data-tauri-drag-region className="h-4 shrink-0 max-wide:hidden" />
            <div className="panel-inset flex h-14 shrink-0 items-center justify-between px-3 pt-2 wide:hidden">
              <span className="font-semibold">{t(active.label)}</span>
              <IconButton label={t('common.close')} size="sm" onClick={closePanel}>
                <X />
              </IconButton>
            </div>
            <div className="min-h-0 flex-1">
              <FeatureBoundary featureId={active.featureId}>
                <active.component />
              </FeatureBoundary>
            </div>
          </aside>
        )}
        <div ref={bottom} className="contents">
          <PlayerBar />
          <BottomNav />
        </div>
        {overlays.map((o) => (
          <FeatureBoundary key={`${o.featureId}:${o.id}`} featureId={o.featureId}>
            <o.component />
          </FeatureBoundary>
        ))}
        <Toaster />
        <DialogHost />
      </div>
    </AppProviders>
  );
}
