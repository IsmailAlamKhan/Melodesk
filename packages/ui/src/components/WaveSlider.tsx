import * as RadixSlider from '@radix-ui/react-slider';
import { useState, type CSSProperties } from 'react';
import { cn } from '../cn';
import { Tooltip } from './Tooltip';

export interface WaveSliderProps {
  label: string;
  value: number;
  max: number;
  step?: number;
  disabled?: boolean;
  /** The wave moves while the song plays and lies flat while it does not. */
  playing: boolean;
  /** A position as text, e.g. "1:23". Shown in the tooltip and in the bubble while dragging. */
  format: (value: number) => string;
  /** What a screen reader says for a position; defaults to `format`. */
  valueText?: (value: number) => string;
  className?: string;
  onChange?: (value: number) => void;
  /** Fired when the thumb is released; seek then, not on every movement. */
  onCommit?: (value: number) => void;
}

const THUMB_W = 4;

/**
 * Material 3 Expressive's wavy progress as a seek bar: the played part is a wave that travels while
 * the song plays, and flattens when paused or while you drag, when a bubble with the time follows
 * your finger. The wave is one tiled mask moved by a CSS animation, so playing costs no JavaScript.
 */
export function WaveSlider({
  label,
  value,
  max,
  step = 1,
  disabled,
  playing,
  format,
  valueText,
  className,
  onChange,
  onCommit,
}: WaveSliderProps) {
  const [dragging, setDragging] = useState(false);
  const fraction = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  // Where Radix puts the middle of the thumb: kept inside the track at both ends.
  const at = `calc(${String(fraction * 100)}% + ${String(THUMB_W / 2 - fraction * THUMB_W)}px)`;
  const wavy = playing && !dragging && !disabled;
  const release = (): void => setDragging(false);
  return (
    <Tooltip label={`${label} · ${format(value)}`}>
      <RadixSlider.Root
        data-slider-root=""
        data-wave={wavy ? 'moving' : 'flat'}
        dir="ltr"
        className={cn(
          'group relative flex h-7 w-full touch-none items-center select-none',
          disabled && 'opacity-50',
          className,
        )}
        value={[Math.min(value, max)]}
        max={Math.max(max, step)}
        step={step}
        disabled={disabled ?? false}
        onPointerDown={() => {
          if (!disabled) setDragging(true);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onValueChange={(v) => {
          if (v[0] !== undefined) onChange?.(v[0]);
        }}
        onValueCommit={(v) => {
          release();
          if (v[0] !== undefined) onCommit?.(v[0]);
        }}
      >
        <RadixSlider.Track className="relative h-full grow" style={{ '--at': at } as CSSProperties}>
          {/* The part still to come, and the dot that marks its end. */}
          <span
            aria-hidden
            className="absolute top-1/2 right-0 left-[min(100%,calc(var(--at)+7px))] h-1 -translate-y-1/2 rounded-full bg-fg/20"
          />
          <span
            aria-hidden
            className="absolute top-1/2 right-0 size-1 -translate-y-1/2 rounded-full bg-accent"
          />
          {/* The part played: a travelling wave over a flat line, one or the other showing. */}
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-[max(0px,calc(var(--at)-6px))] overflow-hidden"
          >
            <span className="wave-amp absolute inset-0">
              <span className="wave-run" />
            </span>
            <span className="wave-flat absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-accent" />
          </span>
        </RadixSlider.Track>
        <RadixSlider.Thumb
          aria-label={label}
          aria-valuetext={(valueText ?? format)(value)}
          className={cn(
            'block w-1 rounded-full bg-accent transition-[height] duration-(--duration-slow) ease-(--ease-spring)',
            'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent',
            dragging ? 'h-7' : 'h-5',
          )}
        />
        <span
          aria-hidden
          className={cn(
            'wave-bubble pointer-events-none absolute bottom-full z-10 mb-1 rounded-2xl bg-accent px-2.5 py-1 text-xs font-bold whitespace-nowrap text-accent-fg tabular-nums shadow-lg',
            dragging ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
          )}
          style={{ left: `clamp(2rem, ${at}, calc(100% - 2rem))` }}
        >
          {format(value)} / {format(max)}
        </span>
      </RadixSlider.Root>
    </Tooltip>
  );
}
