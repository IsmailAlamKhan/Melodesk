import { create } from 'zustand';

interface UiState {
  /** Id of the panel open in the right-hand column (contributed by a feature), or null. */
  rightPanel: string | null;
  toggleRightPanel: (id: string) => void;
  closeRightPanel: () => void;
  /** True while the full Now Playing view is up; the shell makes room for it and grows the dock. */
  nowPlaying: boolean;
  /**
   * The Now Playing tab (lyrics, queue…) chosen last. Kept here so the dock's buttons can pick one,
   * and remembered between runs.
   */
  npTab: string | null;
  /** On a phone the player and the tabs take turns; this says which is up. */
  npView: 'player' | 'side';
  chooseNpTab: (id: string) => void;
  showNpPlayer: () => void;
  /** The rail shows the full list with labels beside the icons. */
  railExpanded: boolean;
  toggleRail: () => void;
}

const TAB_KEY = 'melodesk.nowPlayingTab';
const RAIL_KEY = 'melodesk.rail';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* the choice just is not remembered */
  }
}

/** Dev aid: VITE_DEV_PANEL=queue|lyrics opens that panel on launch. */
function devPanel(): string | null {
  if (!import.meta.env.DEV) return null;
  const v: unknown = import.meta.env.VITE_DEV_PANEL;
  return typeof v === 'string' && v !== '' ? v : null;
}

export const useUiStore = create<UiState>((set) => ({
  rightPanel: devPanel(),
  toggleRightPanel: (id) => {
    set((s) => ({ rightPanel: s.rightPanel === id ? null : id }));
  },
  closeRightPanel: () => {
    set({ rightPanel: null });
  },
  nowPlaying: false,
  npTab: read(TAB_KEY),
  npView: 'player',
  chooseNpTab: (id) => {
    write(TAB_KEY, id);
    set({ npTab: id, npView: 'side' });
  },
  showNpPlayer: () => {
    set({ npView: 'player' });
  },
  railExpanded: read(RAIL_KEY) === 'expanded',
  toggleRail: () => {
    set((s) => {
      write(RAIL_KEY, s.railExpanded ? 'collapsed' : 'expanded');
      return { railExpanded: !s.railExpanded };
    });
  },
}));
