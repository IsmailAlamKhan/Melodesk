import { Dock } from './shell/Dock';
import { MiniCard } from './shell/MiniCard';
import { useIsPhone } from './useMediaQuery';

/** The player: a floating dock on a desktop window, a card above the tab bar on a phone. */
export function PlayerBar() {
  return useIsPhone() ? <MiniCard /> : <Dock />;
}
