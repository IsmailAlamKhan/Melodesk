import { Pause, Play } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '../cn';
import { Tooltip } from './Tooltip';

export interface PlayButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  playing: boolean;
  /** "Play" or "Pause": the button has no visible text. */
  label: string;
  size?: 'md' | 'lg' | 'xl';
}

/**
 * The main transport button. It is a circle while paused and turns into a rounded square while
 * playing, with a little overshoot, as Material 3 Expressive's does.
 */
export const PlayButton = forwardRef<HTMLButtonElement, PlayButtonProps>(function PlayButton(
  { playing, label, size = 'md', className, type = 'button', ...props },
  ref,
) {
  const button = (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center bg-accent text-accent-fg select-none',
        'transition-[border-radius,transform,filter] duration-(--duration-slow) ease-(--ease-spring) hover:brightness-110 active:scale-90',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        'disabled:pointer-events-none disabled:opacity-40',
        playing ? 'rounded-[32%]' : 'rounded-[50%]',
        size === 'md' && 'size-12 [&>svg]:size-5',
        size === 'lg' && 'size-14 [&>svg]:size-6',
        size === 'xl' && 'size-18 [&>svg]:size-8',
        className,
      )}
      {...props}
    >
      {playing ? (
        <Pause className="fill-current" />
      ) : (
        <Play className="translate-x-px fill-current" />
      )}
    </button>
  );
  return props.disabled ? (
    <Tooltip label={label}>
      <span className="inline-flex shrink-0 rounded-full">{button}</span>
    </Tooltip>
  ) : (
    <Tooltip label={label}>{button}</Tooltip>
  );
});
