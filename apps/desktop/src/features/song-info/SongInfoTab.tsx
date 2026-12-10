import { useQuery } from '@tanstack/react-query';
import { openUrl } from '@tauri-apps/plugin-opener';
import { infoSources, useSourceActive } from '../../core';
import { useT } from '../../i18n/index';
import { usePlayerStore } from '../../player/store';

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="flex gap-3 py-1.5 text-sm">
      <dt className="w-28 shrink-0 text-fg-subtle">{label}</dt>
      <dd className="min-w-0 flex-1 text-fg">{value}</dd>
    </div>
  );
}

/** Facts about the playing song and its artist, from an open database, once the user allows it. */
export function SongInfoTab() {
  const t = useT();
  const track = usePlayerStore((s) => s.track);
  const source = infoSources.useAll()[0];
  const on = useSourceActive(source);
  const key = track ? `${track.videoId ?? ''}|${track.title}|${track.artist}` : '';
  const q = useQuery({
    queryKey: ['song-info', key],
    enabled: on && !!track && !!source,
    staleTime: Infinity,
    queryFn: () =>
      track && source
        ? source.songInfo({
            videoId: track.videoId ?? '',
            title: track.title,
            artist: track.artist,
            album: track.album,
            artworkUrl: track.artworkUrl,
            durationSeconds: null,
          })
        : null,
  });
  if (!track)
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-fg-muted">
        <p>{t('songInfo.nothing')}</p>
      </div>
    );
  if (!source) return null;
  if (!on)
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="flex max-w-md flex-col gap-3.5 rounded-2xl border border-fg/[0.08] bg-fg/[0.03] p-5 text-sm text-fg-muted backdrop-blur-md">
          <p className="leading-relaxed">{t('songInfo.optIn', { name: source.label })}</p>
          <button
            type="button"
            onClick={() => {
              source.activate();
            }}
            className="h-9 self-start rounded-full bg-accent px-5 text-sm font-semibold text-accent-fg shadow-[0_6px_18px_-6px_var(--color-accent)] transition-all hover:brightness-110"
          >
            {t('songInfo.enable', { name: source.label })}
          </button>
        </div>
      </div>
    );
  if (q.isLoading)
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-fg-muted">
        <p>{t('songInfo.loading')}</p>
      </div>
    );
  const info = q.data;
  if (!info)
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-fg-muted">
        <p>{t('songInfo.none')}</p>
      </div>
    );
  const a = info.artistDetails;
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-5">
      <section className="rounded-2xl border border-fg/[0.07] bg-fg/[0.03] p-4">
        <h3 className="font-display text-lg font-bold">{info.title}</h3>
        <dl className="mt-2">
          <Row label={t('songInfo.artist')} value={info.artist} />
          <Row label={t('songInfo.album')} value={info.album} />
          <Row label={t('songInfo.released')} value={info.released} />
          <Row label={t('songInfo.genres')} value={info.genres.join(', ')} />
        </dl>
      </section>
      {a && (
        <section className="rounded-2xl border border-fg/[0.07] bg-fg/[0.03] p-4">
          <h3 className="font-display text-lg font-bold">{info.artist}</h3>
          <dl className="mt-2">
            <Row label={t('songInfo.kind')} value={a.kind} />
            <Row label={t('songInfo.country')} value={a.country} />
            <Row label={t('songInfo.active')} value={a.active} />
            <Row label={t('songInfo.genres')} value={a.genres.join(', ')} />
            <Row label={t('songInfo.note')} value={a.note} />
          </dl>
        </section>
      )}
      {info.links.length > 0 && (
        <ul className="flex flex-wrap gap-2 px-1">
          {info.links.map((l) => (
            <li key={l.url}>
              <button
                type="button"
                className="rounded-full border border-fg/[0.09] bg-fg/[0.04] px-3 py-1 text-xs font-medium text-accent transition-colors hover:bg-fg/[0.08]"
                onClick={() => void openUrl(l.url)}
              >
                {l.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="px-1 text-xs text-fg-subtle">{t('songInfo.credit', { name: source.label })}</p>
    </div>
  );
}
