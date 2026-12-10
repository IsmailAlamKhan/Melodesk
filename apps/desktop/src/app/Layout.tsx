import { IconButton, cn } from '@melodesk/ui';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { AppProviders, FeatureBoundary, Slot, useContribution } from '../core';
import { useT } from '../i18n';
import { HealthBanner } from './HealthBanner';
import { OfflineBanner } from './OfflineBanner';
import { PageCrashed } from './PageCrashed';
import { PlayerBar } from './PlayerBar';
import { DialogHost } from './dialogs/DialogHost';
import { BottomNav, Sidebar } from './Sidebar';
import { Toaster } from './components/Toaster';
import { useUiStore } from './uiStore';

/**
 * The fixed shell: sidebar, top bar, page, right-hand panel, player bar. Everything that varies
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
  const togglePanel = useUiStore((s) => s.toggleRightPanel);
  const active = panels.find((p) => p.id === openPanel) ?? null;
  return (
    <AppProviders>
      <div
        className={cn(
          // Wide: sidebar | page | optional panel, player bar underneath as floating Bento cards.
          // Narrow (< 600px): page alone with floating mini-player and dock; panels open full screen.
          'app-canvas grid h-full grid-cols-1 grid-rows-[minmax(0,1fr)_auto_auto] rail:gap-2.5 rail:p-2.5 rail:grid-rows-[minmax(0,1fr)_auto]',
          active
            ? 'rail:grid-cols-[76px_1fr] wide:grid-cols-[248px_1fr_340px]'
            : 'rail:grid-cols-[76px_1fr] wide:grid-cols-[248px_1fr]',
        )}
      >
        <Sidebar />
        <div
          data-content
          className="bento-pane flex min-h-0 min-w-0 flex-col overflow-hidden rail:rounded-2xl rail:border rail:border-fg/[0.08] rail:shadow-[0_1px_0_rgb(255_255_255/0.05)_inset,0_12px_32px_-16px_rgb(0_0_0/0.35)]"
        >
          <div
            data-tauri-drag-region
            className="topbar-inset flex h-14 shrink-0 items-center gap-1.5 px-2.5 pt-1.5 rail:gap-2 md:h-15 md:px-5"
          >
            <div className="flex shrink-0 items-center rounded-full border border-fg/[0.08] bg-surface-container/80 p-0.5 shadow-xs">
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
            {panels.length > 0 && (
              <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-fg/[0.08] bg-surface-container/80 p-0.5 shadow-xs">
                {panels.map((p) => (
                  <IconButton
                    key={`${p.featureId}:${p.id}`}
                    label={t(p.label)}
                    size="sm"
                    aria-pressed={openPanel === p.id}
                    onClick={() => togglePanel(p.id)}
                    className={cn(
                      'shrink-0',
                      openPanel === p.id &&
                        'bg-accent text-accent-fg hover:bg-accent hover:text-accent-fg',
                    )}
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
          <main className="isolate min-h-0 flex-1 overflow-y-auto [contain:layout_paint]">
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
            className="bento-pane flex min-h-0 flex-col border-s border-border max-wide:fixed max-wide:inset-0 max-wide:z-40 max-wide:rounded-none max-wide:border-0 max-wide:bg-bg wide:overflow-hidden wide:rounded-2xl wide:border wide:border-fg/[0.08] wide:shadow-lg"
          >
            <div data-tauri-drag-region className="h-10 shrink-0 max-wide:hidden" />
            <div className="panel-inset flex h-14 shrink-0 items-center justify-between px-3 pt-2 wide:hidden">
              <span className="font-semibold">{t(active.label)}</span>
              <IconButton
                label={t('common.close')}
                size="sm"
                onClick={() => togglePanel(active.id)}
              >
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
        <div
          className={cn(
            'max-rail:px-2.5 max-rail:pb-1.5',
            active ? 'rail:col-span-2 wide:col-span-3' : 'rail:col-span-2',
          )}
        >
          <PlayerBar />
        </div>
        <BottomNav />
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
