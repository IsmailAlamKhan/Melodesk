import { IconButton, cn } from '@melodesk/ui';
import { Disc3, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Slot, useContribution } from '../../core';
import { useT } from '../../i18n';
import { useUiStore } from '../uiStore';
import { NavEntry } from './NavEntry';

const CORE = new Set(['home', 'explore', 'library']);

/**
 * The side navigation of a desktop window: a narrow glass rail with the destinations and the pinned
 * playlists as covers, which opens into a full list with names and stays how you left it.
 */
export function Rail() {
  const t = useT();
  const nav = useContribution('nav');
  const expanded = useUiStore((s) => s.railExpanded);
  const toggle = useUiStore((s) => s.toggleRail);
  const main = nav.filter((n) => (n.placement ?? 'main') === 'main');
  const bottom = nav.filter((n) => n.placement === 'bottom');
  const first = main.filter((n) => CORE.has(n.id));
  const rest = main.filter((n) => !CORE.has(n.id));
  const shape = expanded ? 'row' : 'rail';
  const list = cn('flex shrink-0 flex-col', expanded ? 'gap-1 px-3' : 'gap-2 px-1.5');
  return (
    <>
      {/* macOS: the window buttons sit above the rail, and the strip they are in drags the window. */}
      <div data-tauri-drag-region aria-hidden className="rail-drag" />
      <nav
        aria-label={t('nav.primary')}
        className={cn(
          'rail glass hidden min-h-0 flex-col overflow-hidden rounded-[28px] transition-[width] duration-(--duration-slow) ease-(--ease-out) rail:flex',
          expanded ? 'w-62' : 'w-19',
        )}
      >
        <div data-tauri-drag-region className="rail-head h-4 shrink-0" />
        <div
          className={cn(
            'flex shrink-0 items-center gap-2.5 pb-3',
            expanded ? 'px-4' : 'justify-center',
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[40%] bg-accent text-accent-fg">
            <Disc3 className="size-5" />
          </span>
          {expanded && (
            <span className="font-display truncate text-lg font-extrabold tracking-tight">
              Melodesk
            </span>
          )}
        </div>
        {/* The destinations stay put; the playlists under them scroll. On a window too short for
          both, the destinations scroll too and the playlists keep a little room. */}
        <div className="no-scrollbar flex min-h-0 shrink flex-col overflow-y-auto">
          <div className={list}>
            {first.map((n) => (
              <NavEntry key={`${n.featureId}:${n.id}`} item={n} shape={shape} />
            ))}
            {first.length > 0 && rest.length > 0 && <div className="mx-3 my-1 h-px bg-fg/10" />}
            {rest.map((n) => (
              <NavEntry key={`${n.featureId}:${n.id}`} item={n} shape={shape} />
            ))}
          </div>
        </div>
        <div className="no-scrollbar flex min-h-20 flex-1 basis-0 flex-col overflow-y-auto">
          <Slot name="sidebar.sections" compact={!expanded} />
        </div>
        <div className="flex shrink-0 flex-col gap-2 border-t border-fg/10 py-2">
          {bottom.length > 0 && (
            <div className={list}>
              {bottom.map((n) => (
                <NavEntry key={`${n.featureId}:${n.id}`} item={n} shape={shape} />
              ))}
            </div>
          )}
          <IconButton
            label={expanded ? t('nav.collapseSidebar') : t('nav.expandSidebar')}
            size="sm"
            aria-expanded={expanded}
            onClick={toggle}
            className={expanded ? 'ms-4' : 'self-center'}
          >
            {expanded ? (
              <PanelLeftClose className="rtl:-scale-x-100" />
            ) : (
              <PanelLeftOpen className="rtl:-scale-x-100" />
            )}
          </IconButton>
        </div>
      </nav>
    </>
  );
}
