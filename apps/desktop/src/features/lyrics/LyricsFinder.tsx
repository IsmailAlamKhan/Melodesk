import { Button } from '@melodesk/ui';
import { Search } from 'lucide-react';
import { useState } from 'react';
import type { LyricsOverride } from '../../data/lyricsOverride';
import { useT } from '../../i18n/index';
import { usePlayerStore } from '../../player/store';

const input =
  'h-9 w-full rounded-xl border border-fg/[0.1] bg-bg/75 px-3 text-sm text-fg outline-none transition-colors focus:border-accent';

/**
 * "Which song is this?": for covers and uploads whose title says little, the listener types the
 * real song and artist and the lyrics are looked up for that instead. Remembered for the track.
 */
export function LyricsFinder({
  override,
  onSave,
  startOpen = false,
  onClose,
}: {
  override: LyricsOverride | null;
  onSave: (value: LyricsOverride | null) => void;
  startOpen?: boolean;
  onClose?: () => void;
}) {
  const t = useT();
  const track = usePlayerStore((s) => s.track);
  const [open, setOpen] = useState(startOpen);
  const [title, setTitle] = useState(override?.title ?? '');
  const [artist, setArtist] = useState(override?.artist ?? '');
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 self-start rounded-full border border-fg/[0.09] bg-fg/[0.04] px-3 py-1 text-xs font-medium text-fg-muted transition-colors hover:border-fg/20 hover:bg-fg/[0.08] hover:text-fg"
      >
        <Search className="size-3.5" />
        {override ? t('lyrics.finder.change') : t('lyrics.finder.wrong')}
      </button>
    );
  return (
    <form
      className="flex flex-col gap-3 rounded-2xl border border-fg/[0.1] bg-bg-elevated/85 p-4 text-xs text-fg-muted shadow-lg backdrop-blur-xl"
      onSubmit={(e) => {
        e.preventDefault();
        if (title.trim()) onSave({ title: title.trim(), artist: artist.trim() });
      }}
    >
      <div className="leading-relaxed">{t('lyrics.finder.hint')}</div>
      <label className="flex flex-col gap-1">
        {t('lyrics.finder.title')}
        <input
          className={input}
          value={title}
          placeholder={track?.title ?? ''}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1">
        {t('lyrics.finder.artist')}
        <input
          className={input}
          value={artist}
          placeholder={t('lyrics.finder.artistHint')}
          onChange={(e) => setArtist(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" disabled={!title.trim()}>
          {t('lyrics.finder.search')}
        </Button>
        {override && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              onSave(null);
              setTitle('');
              setArtist('');
            }}
          >
            {t('lyrics.finder.reset')}
          </Button>
        )}
        {onClose && (
          <Button type="button" variant="ghost" className="ms-auto" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        )}
      </div>
    </form>
  );
}
