import { IconButton, PlayButton, Slider, WaveSlider, cn } from '@melodesk/ui';
import {
  Heart,
  MonitorPlay,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  ThumbsDown,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { create } from 'zustand';
import { useT } from '../../i18n';
import { sendCommand, setPlayerVisible } from '../../player/ipc';
import { setLikeStatus } from '../../player/like';
import { usePlayerStore } from '../../player/store';
import { usePositionMs } from '../../player/usePositionMs';
import { useVolume } from '../../player/useVolume';
import { BeatRing } from '../components/BeatRing';
import { formatTime } from './time';

/*
 * The transport controls, each reading the player for itself, so the dock, the mini player and Now
 * Playing can arrange them as they like.
 */

/** Whether there is nothing to control. A local song does not wait for the web player. */
export function useControlsDisabled(): boolean {
  return usePlayerStore(
    (s) => (!s.ready && s.source === 'youtube') || s.state === null || s.track === null,
  );
}

export function PlayToggle({ size = 'md' }: { size?: 'md' | 'lg' | 'xl' }) {
  const t = useT();
  const playing = usePlayerStore((s) => s.state?.playing ?? false);
  const disabled = useControlsDisabled();
  return (
    <span className="relative inline-flex shrink-0">
      <BeatRing />
      <PlayButton
        playing={playing}
        size={size}
        label={playing ? t('player.pause') : t('player.play')}
        disabled={disabled}
        onClick={() => void sendCommand({ type: 'toggle' })}
      />
    </span>
  );
}

export function PreviousButton({ size }: { size?: 'sm' | 'md' | 'lg' }) {
  const t = useT();
  const disabled = useControlsDisabled();
  return (
    <IconButton
      label={t('player.previous')}
      {...(size ? { size } : {})}
      disabled={disabled}
      onClick={() => void sendCommand({ type: 'previous' })}
    >
      <SkipBack className="fill-current rtl:-scale-x-100" />
    </IconButton>
  );
}

export function NextButton({ size }: { size?: 'sm' | 'md' | 'lg' }) {
  const t = useT();
  const disabled = useControlsDisabled();
  return (
    <IconButton
      label={t('player.next')}
      {...(size ? { size } : {})}
      disabled={disabled}
      onClick={() => void sendCommand({ type: 'next' })}
    >
      <SkipForward className="fill-current rtl:-scale-x-100" />
    </IconButton>
  );
}

const ON = 'bg-accent-soft! text-accent!';

export function ShuffleButton({ className }: { className?: string }) {
  const t = useT();
  const on = usePlayerStore((s) => s.queue?.shuffle ?? false);
  const disabled = useControlsDisabled();
  return (
    <IconButton
      label={on ? t('player.shuffleOn') : t('player.shuffle')}
      size="sm"
      disabled={disabled}
      aria-pressed={on}
      className={cn(on && ON, className)}
      onClick={() => void sendCommand({ type: 'setShuffle', enabled: !on })}
    >
      <Shuffle />
    </IconButton>
  );
}

export function RepeatButton({ className }: { className?: string }) {
  const t = useT();
  const mode = usePlayerStore((s) => s.queue?.repeat ?? 'off');
  const disabled = useControlsDisabled();
  return (
    <IconButton
      label={
        mode === 'one'
          ? t('player.repeatOne')
          : mode === 'all'
            ? t('player.repeatAll')
            : t('player.repeat')
      }
      size="sm"
      disabled={disabled}
      aria-pressed={mode !== 'off'}
      className={cn(mode !== 'off' && ON, className)}
      onClick={() =>
        void sendCommand({
          type: 'setRepeat',
          mode: mode === 'off' ? 'all' : mode === 'all' ? 'one' : 'off',
        })
      }
    >
      {mode === 'one' ? <Repeat1 /> : <Repeat />}
    </IconButton>
  );
}

/** Whether the current song can be liked: that belongs to YouTube Music songs. */
export function useCanLike(): boolean {
  return usePlayerStore((s) => s.track !== null && s.source === 'youtube');
}

export function LikeButton({ className }: { className?: string }) {
  const t = useT();
  const can = useCanLike();
  const liked = usePlayerStore((s) => s.flags?.likeStatus === 'LIKE');
  if (!can) return null;
  return (
    <IconButton
      label={liked ? t('player.removeLike') : t('player.like')}
      size="sm"
      aria-pressed={liked}
      className={className}
      onClick={() => void setLikeStatus(liked ? 'INDIFFERENT' : 'LIKE')}
    >
      <Heart className={cn(liked && 'fill-current text-accent')} />
    </IconButton>
  );
}

export function DislikeButton({ className }: { className?: string }) {
  const t = useT();
  const can = useCanLike();
  const disliked = usePlayerStore((s) => s.flags?.likeStatus === 'DISLIKE');
  if (!can) return null;
  return (
    <IconButton
      label={disliked ? t('player.removeDislike') : t('player.dislike')}
      size="sm"
      aria-pressed={disliked}
      className={className}
      onClick={() => void setLikeStatus(disliked ? 'INDIFFERENT' : 'DISLIKE')}
    >
      <ThumbsDown className={cn(disliked && 'fill-current')} />
    </IconButton>
  );
}

export function VideoButton({ className }: { className?: string }) {
  const t = useT();
  const can = useCanLike();
  const isVideo = usePlayerStore((s) => s.flags?.isVideo ?? false);
  const available = usePlayerStore((s) => s.flags?.videoAvailable);
  if (!can) return null;
  return (
    <IconButton
      label={
        available === false
          ? t('player.noVideo')
          : isVideo
            ? t('player.switchToSong')
            : t('player.switchToVideo')
      }
      size="sm"
      aria-pressed={isVideo}
      disabled={available === false}
      className={cn(isVideo && ON, className)}
      onClick={() => {
        void sendCommand({ type: 'setVideoMode', video: !isVideo });
        // The picture only exists in the player window, so bring it up (and put it away again when
        // going back to audio).
        void setPlayerVisible(!isVideo);
      }}
    >
      <MonitorPlay />
    </IconButton>
  );
}

export function VolumeControl({ className }: { className?: string }) {
  const t = useT();
  const muted = usePlayerStore((s) => s.state?.muted ?? false);
  const silent = usePlayerStore((s) => (s.state?.volume ?? 1) === 0);
  const disabled = useControlsDisabled();
  const volumeProps = useVolume();
  return (
    <div dir="ltr" className={cn('flex items-center gap-1', className)}>
      <IconButton
        label={muted ? t('player.unmute') : t('player.mute')}
        size="sm"
        disabled={disabled}
        onClick={() => void sendCommand({ type: 'setMuted', muted: !muted })}
      >
        {muted || silent ? <VolumeX /> : <Volume2 />}
      </IconButton>
      <Slider
        label={t('player.volume')}
        valueLabel={(v) => `${String(Math.round(v * 100))}%`}
        className="w-24 flex-1"
        {...volumeProps}
        max={1}
        step={0.01}
        disabled={disabled}
      />
    </div>
  );
}

/** The position being dragged to, shared so the time labels follow it. */
const useScrub = create<{ value: number | null }>(() => ({ value: null }));

export function SeekBar({ className }: { className?: string }) {
  const t = useT();
  const duration = usePlayerStore((s) => s.state?.duration ?? 0);
  const playing = usePlayerStore((s) => s.state?.playing ?? false);
  const disabled = useControlsDisabled();
  const positionS = usePositionMs(250) / 1000;
  const scrub = useScrub((s) => s.value);
  return (
    <WaveSlider
      label={t('player.seek')}
      format={formatTime}
      value={scrub ?? (duration ? Math.min(positionS, duration) : 0)}
      max={duration}
      step={0.5}
      playing={playing}
      disabled={disabled || duration === 0}
      {...(className ? { className } : {})}
      onChange={(v) => useScrub.setState({ value: v })}
      onCommit={(v) => {
        useScrub.setState({ value: null });
        void sendCommand({ type: 'seek', seconds: v });
      }}
    />
  );
}

/** Elapsed or total time. Only this re-renders as the song plays. */
export function TimeLabel({ kind, className }: { kind: 'elapsed' | 'total'; className?: string }) {
  const duration = usePlayerStore((s) => s.state?.duration ?? 0);
  const positionS = usePositionMs(250) / 1000;
  const scrub = useScrub((s) => s.value);
  const seconds =
    kind === 'total' ? duration : (scrub ?? Math.min(positionS, duration || positionS));
  return (
    <span className={cn('w-11 shrink-0 text-xs tabular-nums text-fg-muted', className)}>
      {formatTime(seconds)}
    </span>
  );
}

export function useAdPlaying(): boolean {
  return usePlayerStore((s) => s.source === 'youtube' && Boolean(s.flags?.adPlaying));
}

/** Stands where the seek bar was while an ad plays. */
export function AdNotice({ className }: { className?: string }) {
  const t = useT();
  const skippable = usePlayerStore((s) => s.flags?.adSkippable ?? false);
  return (
    <div
      className={cn('flex h-7 items-center justify-center gap-3 text-xs text-fg-muted', className)}
    >
      <span>{t('player.adPlaying')}</span>
      {/* The page's own Skip button, pressed when asked; the ad is never hidden or blocked. */}
      <button
        type="button"
        disabled={!skippable}
        title={skippable ? undefined : t('player.adNotSkippable')}
        onClick={() => void sendCommand({ type: 'skipAd' })}
        className="rounded-full bg-accent px-3 py-1 font-semibold text-accent-fg hover:brightness-110 disabled:pointer-events-none disabled:opacity-50"
      >
        {t('player.skipAd')}
      </button>
    </div>
  );
}
