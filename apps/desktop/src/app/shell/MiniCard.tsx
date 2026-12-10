import { motion, type PanInfo } from 'framer-motion';
import { useRef } from 'react';
import { runAction, useHasAction } from '../../core';
import { useT } from '../../i18n';
import { sendCommand } from '../../player/ipc';
import { Cover, Titles } from './Identity';
import { AdNotice, NextButton, PlayToggle, SeekBar, useAdPlaying } from './transport';

/** How far, in pixels, a swipe has to go to skip. */
const SWIPE = 64;

/**
 * The player on a phone: a card above the tab bar whose whole bottom edge seeks. Pressing the cover
 * or the title opens Now Playing, where the rest of the controls are; swiping them skips.
 */
export function MiniCard() {
  const t = useT();
  const ad = useAdPlaying();
  const canOpen = useHasAction('nowPlaying.open');
  // A swipe that ends on the title or cover must not also count as a press of it.
  const swiped = useRef(false);

  const onDragEnd = (_: unknown, { offset }: PanInfo): void => {
    window.setTimeout(() => {
      swiped.current = false;
    });
    if (Math.abs(offset.x) < SWIPE) return;
    // Towards the start of the line is "next", as turning a page is.
    const forward = offset.x < 0 !== (document.documentElement.dir === 'rtl');
    // A short tick where the device has a motor (the Android app).
    if ('vibrate' in navigator) navigator.vibrate(12);
    void sendCommand({ type: forward ? 'next' : 'previous' });
  };

  return (
    <footer
      aria-label={t('player.region')}
      className="glass relative mx-2.5 mt-1.5 flex flex-col rounded-[28px] px-3 pt-2.5 pb-0.5"
    >
      <div className="flex items-center gap-3">
        <motion.div
          className="flex min-w-0 flex-1 items-center gap-3"
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.45}
          dragSnapToOrigin
          onDragStart={() => {
            swiped.current = true;
          }}
          onDragEnd={onDragEnd}
          onClickCapture={(e) => {
            if (!swiped.current) return;
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <Cover />
          <Titles {...(canOpen ? { onPick: () => runAction('nowPlaying.open') } : {})} />
        </motion.div>
        <div dir="ltr" className="flex shrink-0 items-center gap-1">
          <PlayToggle />
          <NextButton />
        </div>
      </div>
      {ad ? <AdNotice className="my-1" /> : <SeekBar className="h-8 px-1" />}
    </footer>
  );
}
