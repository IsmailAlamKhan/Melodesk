import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../cn';

export interface SegmentedProps<T extends string> {
  /** Names the group: the segments only say their own value. */
  label: string;
  value: T;
  options: { id: T; text: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
  className?: string;
}

/**
 * Material 3 Expressive connected buttons: one choice out of a few. The ends of the row are round,
 * the inner corners tight, and the chosen segment swells into a pill. Behaves as a radio group:
 * one tab stop, arrow keys move the choice.
 */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: SegmentedProps<T>) {
  const group = useRef<HTMLDivElement>(null);
  const move = (e: KeyboardEvent): void => {
    const rtl = group.current?.closest('[dir]')?.getAttribute('dir') === 'rtl';
    const step =
      e.key === 'ArrowDown' || e.key === (rtl ? 'ArrowLeft' : 'ArrowRight')
        ? 1
        : e.key === 'ArrowUp' || e.key === (rtl ? 'ArrowRight' : 'ArrowLeft')
          ? -1
          : 0;
    if (!step) return;
    e.preventDefault();
    e.stopPropagation();
    const at = options.findIndex((o) => o.id === value);
    const next = (at + step + options.length) % options.length;
    const chosen = options[next];
    if (!chosen) return;
    onChange(chosen.id);
    group.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };
  const hasValue = options.some((o) => o.id === value);
  return (
    <div
      ref={group}
      role="radiogroup"
      aria-label={label}
      onKeyDown={move}
      className={cn('flex flex-wrap gap-[3px]', className)}
    >
      {options.map((o, i) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on || (!hasValue && i === 0) ? 0 : -1}
            onClick={() => onChange(o.id)}
            className={cn(
              'flex min-h-10 min-w-0 flex-auto items-center justify-center gap-1.5 px-4 text-sm font-semibold whitespace-nowrap select-none',
              'transition-[border-radius,background-color,color] duration-(--duration-slow) ease-(--ease-spring)',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
              '[&>svg]:size-4',
              on
                ? 'rounded-3xl bg-accent text-accent-fg'
                : cn(
                    'rounded-lg bg-fg/10 text-fg hover:bg-fg/15',
                    i === 0 && 'rounded-s-3xl',
                    i === options.length - 1 && 'rounded-e-3xl',
                  ),
            )}
          >
            {o.icon}
            {o.text}
          </button>
        );
      })}
    </div>
  );
}
