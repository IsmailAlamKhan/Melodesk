import { Button, cn } from '@melodesk/ui';
import { ExternalLink, Link, Music2 } from 'lucide-react';
import { useState } from 'react';
import { sendCommand, setPlayerVisible } from '../player/ipc';
import { toPlayerPath } from '../player/links';
import { useT } from '../i18n';
import { usePlayerStore } from '../player/store';

/** Shown on Home while signed out: Melodesk shows only your own account's data once you sign in. */
export function Welcome() {
  const t = useT();
  const ready = usePlayerStore((s) => s.ready);
  const bridgeVersion = usePlayerStore((s) => s.bridgeVersion);
  const [link, setLink] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const openLink = (): void => {
    const path = toPlayerPath(link);
    if (!path) {
      setLinkError(t('welcome.linkError'));
      return;
    }
    setLinkError(null);
    setLink('');
    void sendCommand({ type: 'navigate', path });
  };
  return (
    <section className="relative mx-auto flex min-h-full w-full max-w-xl flex-col justify-center px-4 py-6 md:px-8">
      <div className="bento-card relative flex flex-col gap-6 overflow-hidden rounded-[28px] border border-fg/[0.09] p-6 shadow-[0_24px_64px_-24px_rgb(0_0_0/0.32)] md:p-9">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-[linear-gradient(90deg,transparent,var(--color-accent),transparent)]"
        />
        <header className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-3">
            <span className="flex size-13 items-center justify-center rounded-2xl bg-accent text-accent-fg shadow-[0_12px_28px_-8px_var(--color-accent)]">
              <Music2 className="size-6" />
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-fg/[0.08] bg-surface-container-high/80 px-3 py-1 text-xs font-medium text-fg-muted">
              <span
                className={cn(
                  'size-2 rounded-full',
                  ready ? 'bg-success' : 'animate-pulse bg-warning',
                )}
              />
              {ready
                ? t('welcome.bridgeConnected', { version: bridgeVersion ?? '?' })
                : t('welcome.connecting')}
            </span>
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight md:text-[34px]">
            {t('welcome.title')}
          </h1>
          <p className="text-sm leading-relaxed text-fg-muted md:text-base">{t('welcome.intro')}</p>
        </header>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            disabled={!ready}
            onClick={() => void setPlayerVisible(true)}
            className="h-11 shrink-0 px-6 whitespace-nowrap shadow-[0_10px_24px_-8px_var(--color-accent)] max-sm:w-full"
          >
            <ExternalLink className="size-4 shrink-0" />
            {t('welcome.openPlayer')}
          </Button>
        </div>
        <form
          className="flex flex-col gap-2.5 rounded-2xl border border-fg/[0.07] bg-surface-container/60 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            openLink();
          }}
        >
          <label htmlFor="open-link" className="text-xs font-semibold tracking-wide text-fg-muted">
            {t('welcome.orOpenLink')}
          </label>
          <div className="flex gap-2">
            <input
              id="open-link"
              type="url"
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
              }}
              placeholder="https://music.youtube.com/watch?v=…"
              aria-invalid={linkError !== null}
              className="h-10 min-w-0 flex-1 rounded-full border border-fg/[0.1] bg-bg px-4 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
            <Button type="submit" disabled={!ready} className="shrink-0 whitespace-nowrap">
              <Link className="size-4" />
              {t('common.open')}
            </Button>
          </div>
          {linkError && (
            <p role="alert" className="text-xs text-danger">
              {linkError}
            </p>
          )}
        </form>
        <p className="text-xs leading-relaxed text-fg-subtle">{t('welcome.disclaimer')}</p>
      </div>
    </section>
  );
}
