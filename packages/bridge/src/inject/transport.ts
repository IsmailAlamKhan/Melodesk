import type { BridgeEvent } from '../protocol';

/**
 * Sends events to the host: either directly to a native mobile bridge (`window.__melodeskHost__`)
 * or through Tauri's desktop IPC (`bridge_emit`). Only the `bridge_emit` command is exposed to the
 * desktop player webview (see apps/desktop/src-tauri/capabilities/player.json).
 *
 * The transport object may not exist yet when this script first runs (the host attaches its own
 * globals alongside ours), and never exists outside music.youtube.com, so events are queued until
 * one appears and dropped after a bounded wait.
 */
interface TauriInternals {
  invoke: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
}

interface NativeBridgeHost {
  emit: (json: string) => void;
}

const MAX_QUEUE = 64;
const queue: BridgeEvent[] = [];
let flushTimer: number | null = null;

function nativeHost(): NativeBridgeHost | null {
  const w = window as unknown as { __melodeskHost__?: Partial<NativeBridgeHost> };
  const h = w.__melodeskHost__;
  return h && typeof h.emit === 'function' ? (h as NativeBridgeHost) : null;
}

function internals(): TauriInternals | null {
  const w = window as unknown as { __TAURI_INTERNALS__?: Partial<TauriInternals> };
  const i = w.__TAURI_INTERNALS__;
  return i && typeof i.invoke === 'function' ? (i as TauriInternals) : null;
}

function flush(): void {
  const host = nativeHost();
  const ipc = host ? null : internals();
  if (!host && !ipc) {
    flushTimer ??= window.setTimeout(() => {
      flushTimer = null;
      flush();
    }, 100);
    return;
  }
  if (flushTimer !== null) {
    window.clearTimeout(flushTimer);
    flushTimer = null;
  }
  while (queue.length > 0) {
    const event = queue.shift();
    if (!event) continue;
    if (host) {
      try {
        host.emit(JSON.stringify(event));
      } catch {
        /* host rejected or closing; nothing useful to do inside the page */
      }
    } else if (ipc) {
      void ipc.invoke('bridge_emit', { event }).catch(() => {
        /* host rejected or window closing; nothing useful to do inside the page */
      });
    }
  }
}

export function emit(event: BridgeEvent): void {
  if (queue.length >= MAX_QUEUE) queue.shift();
  queue.push(event);
  flush();
}

export function log(level: 'debug' | 'info' | 'warn' | 'error', message: string): void {
  emit({ type: 'log', level, message: message.slice(0, 4096) });
}
