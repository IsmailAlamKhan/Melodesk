import { MicVocal } from 'lucide-react';
import { useUiStore } from '../../app/uiStore';
import { defineFeature } from '../../core';
import { t } from '../../i18n';
import { LyricsPanel } from './LyricsPanel';
import { useLyricsPrefs } from './prefs';
import { LyricsPrefetch } from './LyricsPrefetch';

const toggle = (): void => useUiStore.getState().toggleRightPanel('lyrics');

/** The lyrics column beside the artwork in full-screen Now Playing. */
function NowPlayingLyrics() {
  return <LyricsPanel large />;
}

export default defineFeature({
  id: 'lyrics',
  name: 'feature.lyrics.name',
  description: 'feature.lyrics.description',
  icon: MicVocal,
  contributes: {
    overlays: [{ id: 'prefetch', component: LyricsPrefetch }],
    panels: [
      { id: 'lyrics', label: 'nav.lyrics', icon: MicVocal, order: 10, component: LyricsPanel },
    ],
    slots: {
      'nowPlaying.side': [
        {
          id: 'lyrics',
          order: 10,
          label: 'nav.lyrics',
          icon: MicVocal,
          component: NowPlayingLyrics,
        },
      ],
    },
    commands: () => [
      {
        id: 'lyrics',
        label: t('palette.cmd.lyrics'),
        icon: <MicVocal className="size-4" />,
        run: toggle,
      },
    ],
    menus: [
      {
        menu: 'view',
        order: 20,
        entries: () => [{ key: 'lyrics', label: t('nav.lyrics'), icon: <MicVocal />, run: toggle }],
      },
    ],
  },
  // Lyrics settings (romanize/translate choices) load when the feature turns on.
  start: () => {
    void useLyricsPrefs.getState().load();
  },
});
