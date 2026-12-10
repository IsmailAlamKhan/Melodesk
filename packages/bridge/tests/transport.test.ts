import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BridgeEvent } from '../src/protocol';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('bridge inject transport', () => {
  it('routes events to __melodeskHost__.emit as JSON when present', async () => {
    const nativeEmit = vi.fn();
    const invoke = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('window', {
      __melodeskHost__: { emit: nativeEmit },
      __TAURI_INTERNALS__: { invoke },
      setTimeout,
      clearTimeout,
    });

    const { emit } = await import('../src/inject/transport');
    const event: BridgeEvent = { type: 'navigation', path: '/explore' };
    emit(event);

    expect(nativeEmit).toHaveBeenCalledTimes(1);
    expect(nativeEmit).toHaveBeenCalledWith(JSON.stringify(event));
    expect(invoke).not.toHaveBeenCalled();
  });

  it('falls back to __TAURI_INTERNALS__.invoke when __melodeskHost__ is absent', async () => {
    const invoke = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('window', {
      __TAURI_INTERNALS__: { invoke },
      setTimeout,
      clearTimeout,
    });

    const { emit } = await import('../src/inject/transport');
    const event: BridgeEvent = { type: 'navigation', path: '/library' };
    emit(event);

    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith('bridge_emit', { event });
  });

  it('queues events until a host appears', async () => {
    vi.useFakeTimers();
    const nativeEmit = vi.fn();
    const win: Record<string, unknown> = {
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
    };
    vi.stubGlobal('window', win);

    const { emit } = await import('../src/inject/transport');
    const first: BridgeEvent = { type: 'navigation', path: '/' };
    const second: BridgeEvent = { type: 'health', status: 'ok', reason: null };
    emit(first);
    emit(second);
    expect(nativeEmit).not.toHaveBeenCalled();

    win['__melodeskHost__'] = { emit: nativeEmit };
    await vi.advanceTimersByTimeAsync(150);

    expect(nativeEmit).toHaveBeenCalledTimes(2);
    expect(nativeEmit).toHaveBeenNthCalledWith(1, JSON.stringify(first));
    expect(nativeEmit).toHaveBeenNthCalledWith(2, JSON.stringify(second));
  });
});
