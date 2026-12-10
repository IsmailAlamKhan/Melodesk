import { Button, IconButton } from '@melodesk/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Disc3, X } from 'lucide-react';
import { useNavigate } from 'react-router';
import { infoSources, useSourceActive } from '../../core';
import { useT } from '../../i18n/index';
import { dismiss, isDismissed, releases } from './radar';

/** "New from artists you play": recent albums, EPs and singles, once the user allows the lookup. */
export function RadarCard() {
  const t = useT();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const source = infoSources.useAll()[0];
  const on = useSourceActive(source);
  const hidden = useQuery({
    queryKey: ['radar-dismissed'],
    queryFn: isDismissed,
    staleTime: Infinity,
  });
  const list = useQuery({
    queryKey: ['radar'],
    enabled: on && !!source,
    staleTime: 60 * 60_000,
    queryFn: () => (source ? releases(source.newReleases) : []),
  });
  if (!source) return null;
  if (!on) {
    if (hidden.data !== false) return null;
    return (
      <div className="bento-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-fg/[0.08] px-4 py-3">
        <div className="flex min-w-60 flex-1 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Disc3 className="size-5" />
          </span>
          <div className="min-w-0 flex-1 text-sm">
            <div className="font-semibold">{t('radar.title')}</div>
            <p className="line-clamp-2 text-xs text-fg-muted">
              {t('radar.optIn', { name: source.label })}
            </p>
          </div>
        </div>
        <div className="ms-auto flex shrink-0 items-center gap-1.5">
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              source.activate();
            }}
          >
            {t('songInfo.enable', { name: source.label })}
          </Button>
          <IconButton
            label={t('radar.dismiss')}
            size="sm"
            onClick={() => {
              void dismiss().then(() => qc.setQueryData(['radar-dismissed'], true));
            }}
          >
            <X className="size-4" />
          </IconButton>
        </div>
      </div>
    );
  }
  const items = (list.data ?? []).slice(0, 6);
  if (list.isLoading)
    return (
      <div className="bento-card rounded-2xl border border-fg/[0.08] p-3 text-xs text-fg-muted">
        {t('radar.loading')}
      </div>
    );
  if (items.length === 0) return null;
  return (
    <div className="bento-card rounded-2xl border border-fg/[0.08] p-4">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Disc3 className="size-4 text-accent" />
        {t('radar.title')}
      </div>
      <ul className="mt-2 flex flex-col">
        {items.map((r) => (
          <li key={r.url}>
            <button
              type="button"
              className="flex w-full items-baseline gap-2 rounded-md px-2 py-1.5 text-start text-sm hover:bg-bg-overlay"
              onClick={() => {
                void navigate(`/search?q=${encodeURIComponent(`${r.artist} ${r.title}`)}`);
              }}
            >
              <span className="min-w-0 flex-1 truncate">
                <span className="font-medium">{r.title}</span>
                <span className="text-fg-muted"> · {r.artist}</span>
              </span>
              <span className="shrink-0 text-xs text-fg-subtle">
                {r.kind} · {r.date}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
