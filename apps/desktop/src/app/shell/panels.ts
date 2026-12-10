import { useContribution, useSlot } from '../../core';
import { useUiStore } from '../uiStore';

/**
 * The right-hand panels as toggle buttons. While Now Playing is up its tabs show the same things, so
 * the buttons choose the tab instead of opening a panel behind it.
 */
export function usePanelToggles() {
  const panels = useContribution('panels');
  const tabs = useSlot('nowPlaying.side');
  const rightPanel = useUiStore((s) => s.rightPanel);
  const toggle = useUiStore((s) => s.toggleRightPanel);
  const nowPlaying = useUiStore((s) => s.nowPlaying);
  const npTab = useUiStore((s) => s.npTab);
  const choose = useUiStore((s) => s.chooseNpTab);
  const shownTab = tabs.find((x) => x.id === npTab)?.id ?? tabs[0]?.id;
  return panels.map((p) => {
    const inView = nowPlaying && tabs.some((x) => x.id === p.id);
    return {
      key: `${p.featureId}:${p.id}`,
      label: p.label,
      icon: p.icon,
      pressed: inView ? shownTab === p.id : rightPanel === p.id,
      onClick: () => (inView ? choose(p.id) : toggle(p.id)),
    };
  });
}
