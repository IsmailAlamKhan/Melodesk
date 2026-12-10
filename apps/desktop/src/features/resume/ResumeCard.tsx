import { Button, IconButton, shapeFor, shapeStyle } from '@melodesk/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Play, X } from 'lucide-react';
import { Img } from '../../core';
import { useT } from '../../i18n/index';
import { sendCommand } from '../../player/ipc';
import { usePlayerStore } from '../../player/store';
import { endpointVideoId, forget, loadSaved, type SavedListen } from './saved';

const SEEK_WAIT_MS = 20_000;
/** How long the saved song has to start before it is asked for again, plainly. */
const START_WAIT_MS = 7_000;

/**
 * Play the saved song through the page's own endpoint (so it carries on inside the same playlist or
 * radio), then jump to where it was. An endpoint that is for a different song is not used, and if
 * the wrong song comes up anyway the song itself is asked for.
 */
export async function resume(saved: SavedListen): Promise<void> {
  const plain = { watchEndpoint: { videoId: saved.videoId } };
  const own = endpointVideoId(saved.endpoint) === saved.videoId ? saved.endpoint : null;
  await sendCommand({ type: 'endpoint', endpoint: own ?? plain, mode: 'navigate' });
  if (own)
    window.setTimeout(() => {
      if (usePlayerStore.getState().track?.videoId !== saved.videoId)
        void sendCommand({ type: 'endpoint', endpoint: plain, mode: 'navigate' });
    }, START_WAIT_MS);
  if (saved.position < 5) return;
  // The player needs a moment to load the song before it can be moved.
  const stop = usePlayerStore.subscribe((s) => {
    if (s.track?.videoId === saved.videoId && (s.state?.duration ?? 0) > 0) {
      stop();
      void sendCommand({ type: 'seek', seconds: saved.position });
    }
  });
  window.setTimeout(stop, SEEK_WAIT_MS);
}

const clock = (s: number): string =>
  `${String(Math.floor(s / 60))}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** "Continue listening": the song you were in the middle of when Melodesk last ran. */
export function ResumeCard() {
  const t = useT();
  const qc = useQueryClient();
  const ready = usePlayerStore((s) => s.ready);
  const playing = usePlayerStore((s) => s.track !== null);
  const { data } = useQuery({ queryKey: ['resume'], queryFn: loadSaved, staleTime: Infinity });
  // Once something is playing there is nothing to resume.
  if (!data || playing) return null;
  return (
    <section
      aria-label={t('resume.title')}
      className="flex items-center gap-4 rounded-[28px] bg-accent-soft p-4"
    >
      {data.artworkUrl ? (
        <Img
          src={data.artworkUrl}
          alt=""
          className="size-24 shrink-0 object-cover"
          style={shapeStyle(shapeFor(data.videoId))}
        />
      ) : (
        <div className="size-24 shrink-0 bg-bg-overlay" style={shapeStyle('cookie')} />
      )}
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <div className="flex w-full items-start gap-2">
          <div className="min-w-0 flex-1 text-xs font-semibold tracking-wide text-accent uppercase">
            {t('resume.title')}
          </div>
          <IconButton
            label={t('resume.dismiss')}
            size="sm"
            className="-me-2 -mt-2"
            onClick={() => {
              void forget();
              qc.setQueryData(['resume'], null);
            }}
          >
            <X />
          </IconButton>
        </div>
        <div className="w-full truncate font-display text-lg font-extrabold">{data.title}</div>
        <div className="w-full truncate text-xs text-fg-muted">
          {data.artist.split(' • ')[0]} · {t('resume.at', { time: clock(data.position) })}
        </div>
        <Button
          variant="primary"
          className="mt-1"
          disabled={!ready}
          onClick={() => void resume(data)}
        >
          <Play className="size-4" />
          {t('resume.play')}
        </Button>
      </div>
    </section>
  );
}
