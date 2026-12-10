import { invoke } from '@tauri-apps/api/core';
import { useEffect } from 'react';
import { create } from 'zustand';

/**
 * The operating system's accent colour (on Android, the wallpaper colour), read by the
 * `system_accent` command. Null where the system has none to give. There is no change event that
 * works on every platform, so it is read again whenever the window comes back into view: that is
 * where the user returns after changing it in the system settings.
 */
interface SystemAccent {
  hex: string | null;
  /** False until the first answer, so the settings do not hide the choice and then show it. */
  loaded: boolean;
  refresh: () => Promise<void>;
}

export const useSystemAccent = create<SystemAccent>((set) => ({
  hex: null,
  loaded: false,
  refresh: async () => {
    let hex: string | null = null;
    try {
      const raw = await invoke<unknown>('system_accent');
      if (typeof raw === 'string' && /^#[0-9a-f]{6}$/iu.test(raw)) hex = raw.toLowerCase();
    } catch {
      /* not available in this build */
    }
    set({ hex, loaded: true });
  },
}));

/** The system colour, kept up to date while `active`. */
export function useSystemAccentColor(active: boolean): string | null {
  const hex = useSystemAccent((s) => s.hex);
  useEffect(() => {
    if (!active) return;
    const read = (): void => {
      if (document.visibilityState === 'visible') void useSystemAccent.getState().refresh();
    };
    read();
    window.addEventListener('focus', read);
    document.addEventListener('visibilitychange', read);
    return () => {
      window.removeEventListener('focus', read);
      document.removeEventListener('visibilitychange', read);
    };
  }, [active]);
  return hex;
}
