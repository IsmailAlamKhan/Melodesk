import type { Chip } from '@melodesk/adapter';
import { cn } from '@melodesk/ui';

export function ChipBar({
  chips,
  selected,
  onSelect,
}: {
  chips: Chip[];
  selected?: string | null;
  onSelect: (chip: Chip | null) => void;
}) {
  if (!chips.length) return null;
  return (
    <div role="tablist" className="flex gap-2 overflow-x-auto px-2 pb-1 [scrollbar-width:none]">
      {chips.map((c) => {
        const active = selected !== undefined ? selected === c.text : c.isSelected;
        return (
          <button
            key={c.text}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(active ? null : c)}
            className={cn(
              'h-9 shrink-0 rounded-full px-4 text-xs font-semibold transition-all duration-(--duration-fast)',
              active
                ? 'border border-transparent bg-accent text-accent-fg shadow-[0_6px_16px_-6px_var(--color-accent)]'
                : 'border border-fg/[0.09] bg-surface-container/85 text-fg hover:border-fg/[0.16] hover:bg-surface-container-high',
            )}
          >
            {c.text}
          </button>
        );
      })}
    </div>
  );
}
