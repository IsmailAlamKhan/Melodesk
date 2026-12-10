import { runAction, useHasAction } from '../../core';
import { useT } from '../../i18n';
import { Cover, Titles } from './Identity';
import { AdNotice, NextButton, PlayToggle, SeekBar, useAdPlaying } from './transport';

/**
 * The player on a phone: a card above the tab bar whose whole bottom edge seeks. Pressing the cover
 * or the title opens Now Playing, where the rest of the controls are.
 */
export function MiniCard() {
  const t = useT();
  const ad = useAdPlaying();
  const canOpen = useHasAction('nowPlaying.open');
  return (
    <footer
      aria-label={t('player.region')}
      className="glass relative mx-2.5 mt-1.5 flex flex-col rounded-[28px] px-3 pt-2.5 pb-0.5"
    >
      <div className="flex items-center gap-3">
        <Cover />
        <Titles {...(canOpen ? { onPick: () => runAction('nowPlaying.open') } : {})} />
        <div dir="ltr" className="flex shrink-0 items-center gap-1">
          <PlayToggle />
          <NextButton />
        </div>
      </div>
      {ad ? <AdNotice className="my-1" /> : <SeekBar className="h-8 px-1" />}
    </footer>
  );
}
