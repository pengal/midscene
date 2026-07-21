import type { StudioPlaygroundContextValue } from '@renderer/playground/types';
import type { PlaygroundBootstrap } from '@shared/electron-contract';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StudioPlaygroundProvider } from '../src/renderer/playground/StudioPlaygroundProvider';
import { useStudioPlayground } from '../src/renderer/playground/useStudioPlayground';
import { ADVANCED_SETTINGS_STORAGE_KEY } from '../src/renderer/settings/advanced-settings-storage';

const readyProviderState = vi.hoisted(() => ({
  props: null as Record<string, unknown> | null,
}));

vi.mock('../src/renderer/playground/StudioPlaygroundReadyProvider', () => ({
  default: (props: Record<string, unknown>) => {
    readyProviderState.props = props;
    return null;
  },
}));

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((nextResolve) => {
    resolve = nextResolve;
  });
  return { promise, resolve };
}

let latestContext: StudioPlaygroundContextValue | null = null;

function ContextProbe() {
  latestContext = useStudioPlayground();
  return null;
}

describe('StudioPlaygroundProvider advanced settings', () => {
  beforeEach(() => {
    latestContext = null;
    readyProviderState.props = null;
    window.localStorage.clear();
  });

  afterEach(() => {
    (window as { studioRuntime?: unknown }).studioRuntime = undefined;
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it('passes stored settings to bootstrap and ignores a stale response after apply', async () => {
    const firstBootstrap = deferred<PlaygroundBootstrap>();
    const getPlaygroundBootstrap = vi
      .fn<() => Promise<PlaygroundBootstrap>>()
      .mockImplementationOnce(() => firstBootstrap.promise)
      .mockResolvedValue({
        status: 'ready',
        serverUrl: 'http://127.0.0.1:5900',
        port: 5900,
        error: null,
      });
    const restartPlayground = vi.fn(async () => ({
      status: 'ready' as const,
      serverUrl: 'http://127.0.0.1:5900',
      port: 5900,
      error: null,
    }));
    window.localStorage.setItem(
      ADVANCED_SETTINGS_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        agentOptions: { waitAfterAction: 350 },
      }),
    );
    window.studioRuntime = {
      getPlaygroundBootstrap,
      restartPlayground,
      discoverDevices: vi.fn(async () => ({ devices: [], errors: [] })),
      onDiscoveredDevicesChanged: vi.fn(() => () => undefined),
      setDiscoveryPollingPaused: vi.fn(async () => undefined),
    } as unknown as typeof window.studioRuntime;

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
      root.render(
        createElement(
          StudioPlaygroundProvider,
          null,
          createElement(ContextProbe),
        ),
      );
      await Promise.resolve();
    });

    expect(getPlaygroundBootstrap).toHaveBeenCalledWith({
      schemaVersion: 1,
      agentOptions: { waitAfterAction: 350 },
      reportOptions: {},
    });
    expect(latestContext?.phase).toBe('booting');

    const nextSettings = {
      schemaVersion: 1 as const,
      agentOptions: { waitAfterAction: 900 },
      reportOptions: {
        outputFormat: 'html-and-external-assets' as const,
        screenshotFilter: {
          mode: 'actions' as const,
          actions: ['Tap'],
        },
        imageFormat: 'jpeg' as const,
        imageQuality: 70,
      },
    };
    await act(async () => {
      await latestContext?.applyRuntimeSettings(nextSettings);
    });

    firstBootstrap.resolve({
      status: 'ready',
      serverUrl: 'http://127.0.0.1:5800',
      port: 5800,
      error: null,
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(restartPlayground).toHaveBeenCalledWith(nextSettings);
    expect(readyProviderState.props?.serverUrl).toBe('http://127.0.0.1:5900');

    await act(async () => root.unmount());
  });
});
