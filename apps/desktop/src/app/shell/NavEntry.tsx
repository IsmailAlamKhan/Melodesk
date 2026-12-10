import { cn } from '@melodesk/ui';
import { NavLink } from 'react-router';
import type { NavItem } from '../../core';
import { useT } from '../../i18n';

/**
 * One navigation entry. `tab` is the bottom bar of a phone and `rail` the collapsed rail: an icon in
 * a pill that fills and widens when current, with the name underneath. `row` is a line of the
 * expanded rail.
 */
export function NavEntry({ item, shape }: { item: NavItem; shape: 'tab' | 'rail' | 'row' }) {
  const t = useT();
  const row = shape === 'row';
  return (
    <NavLink
      to={item.to}
      end={item.end ?? false}
      className={({ isActive }) =>
        cn(
          'group/nav flex min-w-0 items-center transition-colors duration-(--duration-fast)',
          row
            ? 'h-(--nav-h) shrink-0 gap-3 rounded-full px-4 text-sm'
            : 'flex-col gap-0.5 rounded-2xl text-[11px] leading-tight',
          isActive ? 'font-semibold' : 'font-medium',
          row
            ? isActive
              ? 'bg-accent text-accent-fg'
              : 'text-fg-muted hover:bg-fg/[0.08] hover:text-fg'
            : isActive
              ? 'text-fg'
              : 'text-fg-muted hover:text-fg',
        )
      }
    >
      {({ isActive }) => (
        <>
          {row ? (
            <item.icon className="size-5 shrink-0" />
          ) : (
            <span
              className={cn(
                'grid h-8 place-items-center rounded-full transition-[width,background-color] duration-(--duration-slow) ease-(--ease-spring)',
                isActive ? 'w-14 bg-accent text-accent-fg' : 'w-11 group-hover/nav:bg-fg/[0.1]',
              )}
            >
              <item.icon className="size-5" />
            </span>
          )}
          <span className="max-w-full truncate">{t(item.label)}</span>
        </>
      )}
    </NavLink>
  );
}
