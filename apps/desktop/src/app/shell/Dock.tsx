import * as Popover from '@radix-ui/react-popover';
import { IconButton, cn } from '@melodesk/ui';
import { Ellipsis } from 'lucide-react';
import { useRef, useState } from 'react';
import { Slot } from '../../core';
import { useT } from '../../i18n';
import { useUiStore } from '../uiStore';
import { Cover, Titles } from './Identity';
import { usePanelToggles } from './panels';
import {
  AdNotice,
  DislikeButton,
  LikeButton,
  NextButton,
  PlayToggle,
  PreviousButton,
  RepeatButton,
  SeekBar,
  ShuffleButton,
  TimeLabel,
  VideoButton,
  VolumeControl,
  useAdPlaying,
} from './transport';

/** Everything the dock has no room for: volume, video and what features add to the player. */
function DockMenu() {
  const t = useT();
  const nowPlaying = useUiStore((s) => s.nowPlaying);
  // Remembers which state it was opened in, so opening Now Playing from it puts it away.
  const [openIn, setOpenIn] = useState<boolean | null>(null);
  const content = useRef<HTMLDivElement>(null);
  return (
    <Popover.Root
      open={openIn === nowPlaying}
      onOpenChange={(open) => setOpenIn(open ? nowPlaying : null)}
    >
      <Popover.Trigger asChild>
        <IconButton label={t('player.menu')} size="sm">
          <Ellipsis />
        </IconButton>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          ref={content}
          // Focus the panel, not its first button, which would open that button's tooltip.
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            content.current?.focus();
          }}
          aria-label={t('player.menu')}
          side="top"
          align="end"
          sideOffset={12}
          collisionPadding={8}
          className="menu-surface z-[90] flex w-72 flex-col gap-2 rounded-3xl border border-fg/10 bg-surface-container-high p-3 shadow-2xl"
        >
          <VolumeControl />
          <div className="flex flex-wrap items-center justify-center gap-1">
            <ShuffleButton />
            <RepeatButton />
            <DislikeButton />
            <VideoButton />
            <Slot name="playerBar.end" />
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/**
 * The desktop player: a glass pill floating under the page. When Now Playing opens it grows, moves
 * the seek bar to its own row and takes the controls that view no longer needs to carry. How much
 * it shows depends on its own width (container queries), so an open side panel is accounted for.
 */
export function Dock() {
  const t = useT();
  const expanded = useUiStore((s) => s.nowPlaying);
  const ad = useAdPlaying();
  const panels = usePanelToggles();
  return (
    <div className="pointer-events-none fixed start-(--shell-start) end-(--shell-end) bottom-2.5 z-[35] flex justify-center">
      <footer
        aria-label={t('player.region')}
        data-expanded={expanded || undefined}
        className={cn(
          'glass group/dock @container pointer-events-auto w-full rounded-[28px] transition-[max-width] duration-500 ease-(--ease-spring)',
          expanded ? 'max-w-[64rem]' : 'max-w-[54rem]',
        )}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
          <div
            className={cn(
              'flex min-w-0 items-center gap-3',
              expanded ? 'flex-1 basis-0' : 'flex-[1_1_0] @2xl:flex-[0_1_15rem]',
            )}
          >
            <Cover />
            <Titles />
            {!expanded && (
              <LikeButton className="opacity-0 transition-opacity group-hover/dock:opacity-100 focus-visible:opacity-100 aria-pressed:opacity-100 @max-lg:hidden" />
            )}
          </div>

          <div dir="ltr" className="flex shrink-0 items-center gap-0.5">
            {expanded && <ShuffleButton className="@max-2xl:hidden" />}
            <PreviousButton />
            <PlayToggle />
            <NextButton />
            {expanded && <RepeatButton className="@max-2xl:hidden" />}
          </div>

          <div
            dir="ltr"
            className={cn(
              'flex min-w-0 items-center gap-2',
              expanded
                ? 'order-first basis-full'
                : 'order-last basis-full @2xl:order-none @2xl:flex-[1_1_0] @2xl:basis-0',
            )}
          >
            {ad ? (
              <AdNotice className="flex-1" />
            ) : (
              <>
                <TimeLabel
                  kind="elapsed"
                  className={cn('text-right', !expanded && '@max-2xl:hidden')}
                />
                <SeekBar className="flex-1" />
                <TimeLabel kind="total" className={cn(!expanded && '@max-2xl:hidden')} />
              </>
            )}
          </div>

          <div
            className={cn(
              'flex shrink-0 items-center gap-0.5',
              expanded && 'flex-1 basis-0 justify-end',
            )}
          >
            {expanded && (
              <>
                <LikeButton className="@max-xl:hidden" />
                <DislikeButton className="@max-3xl:hidden" />
                <VideoButton className="@max-3xl:hidden" />
                <VolumeControl className="w-36 @max-3xl:hidden" />
              </>
            )}
            {panels.map((p) => (
              <IconButton
                key={p.key}
                label={t(p.label)}
                size="sm"
                aria-pressed={p.pressed}
                onClick={p.onClick}
                className={cn('@max-md:hidden', p.pressed && 'bg-accent! text-accent-fg!')}
              >
                <p.icon />
              </IconButton>
            ))}
            <DockMenu />
          </div>
        </div>
      </footer>
    </div>
  );
}
