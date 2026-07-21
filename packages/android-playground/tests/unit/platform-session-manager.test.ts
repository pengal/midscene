import { beforeEach, describe, expect, test, vi } from 'vitest';

const connectMock = vi.fn();
const currentDevice = { connect: connectMock };
const getConnectedDevicesWithDetailsMock = vi.fn();
const findAvailablePortMock = vi.fn(async (port: number) => port);

vi.mock('@midscene/android', () => ({
  AndroidAgent: vi.fn().mockImplementation((device) => ({
    interface: {
      interfaceType: 'android',
      describe: () => 'Mock Android device',
      actionSpace: () => [],
    },
    destroy: vi.fn(),
    device,
  })),
  AndroidDevice: vi.fn().mockImplementation(() => currentDevice),
  getConnectedDevicesWithDetails: getConnectedDevicesWithDetailsMock,
}));

vi.mock('@midscene/shared/node', () => ({
  findAvailablePort: findAvailablePortMock,
}));

vi.mock('@midscene/playground', () => ({
  definePlaygroundPlatform: (descriptor: unknown) => descriptor,
  createScrcpyPreviewDescriptor: (
    custom: Record<string, unknown>,
    overrides: Record<string, unknown> = {},
  ) => ({
    kind: 'scrcpy',
    custom,
    capabilities: [],
    ...overrides,
  }),
}));

describe('androidPlaygroundPlatform session manager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getConnectedDevicesWithDetailsMock.mockResolvedValue([
      {
        udid: 'SERIAL123',
        state: 'device',
        model: 'Pixel 8',
        resolution: '1080x2400',
        density: 420,
      },
    ]);
    connectMock.mockResolvedValue(undefined);
  });

  test('returns device setup fields and creates a connected session', async () => {
    const { androidPlaygroundPlatform } = await import('../../src/platform');
    const prepared = await androidPlaygroundPlatform.prepare({});
    const setup = await prepared.sessionManager!.getSetupSchema!();

    expect(setup?.fields[0]).toMatchObject({
      key: 'deviceId',
      type: 'select',
      defaultValue: 'SERIAL123',
    });
    expect(setup?.autoSubmitWhenReady).toBe(true);
    expect(setup?.fields[0]?.options?.[0]?.description).toBe(
      'Pixel 8 · 1080x2400',
    );

    const created = await prepared.sessionManager?.createSession({
      deviceId: 'SERIAL123',
    });
    expect(created?.displayName).toBe('SERIAL123');
    expect(created?.metadata).toMatchObject({
      deviceId: 'SERIAL123',
    });
    expect(connectMock).toHaveBeenCalled();
  });

  test('passes agent options to initial and recreated agents', async () => {
    const { AndroidAgent } = await import('@midscene/android');
    const { androidPlaygroundPlatform } = await import('../../src/platform');
    const agentOptions = {
      replanningCycleLimit: 7,
      waitAfterAction: 450,
    };
    const prepared = await androidPlaygroundPlatform.prepare({ agentOptions });
    const created = await prepared.sessionManager?.createSession({
      deviceId: 'SERIAL123',
    });

    await created?.agentFactory?.();

    expect(AndroidAgent).toHaveBeenCalledTimes(2);
    expect(AndroidAgent).toHaveBeenNthCalledWith(
      1,
      currentDevice,
      agentOptions,
    );
    expect(AndroidAgent).toHaveBeenNthCalledWith(
      2,
      currentDevice,
      agentOptions,
    );
    const androidAgentMock = AndroidAgent as unknown as ReturnType<
      typeof vi.fn
    >;
    expect(androidAgentMock.mock.calls[0]?.[1]).not.toBe(
      androidAgentMock.mock.calls[1]?.[1],
    );
  });

  test('keeps the Scrcpy controller lifecycle independent from agent options', async () => {
    const scrcpyServer = {
      currentDeviceId: null as string | null,
      launch: vi.fn(async () => undefined),
      close: vi.fn(async () => undefined),
    };
    const { androidPlaygroundPlatform } = await import('../../src/platform');
    const prepared = await androidPlaygroundPlatform.prepare({
      agentOptions: { waitAfterAction: 500 },
      scrcpyServer,
    });
    await prepared.sessionManager?.createSession({ deviceId: 'SERIAL123' });
    await prepared.sidecars?.[0]?.start?.();
    await prepared.sidecars?.[0]?.stop?.();

    expect(scrcpyServer.currentDeviceId).toBe('SERIAL123');
    expect(scrcpyServer.launch).toHaveBeenCalledWith(5700);
    expect(scrcpyServer.close).toHaveBeenCalledTimes(1);
  });

  test('keeps the setup schema usable when adb discovery fails', async () => {
    getConnectedDevicesWithDetailsMock
      .mockRejectedValueOnce(new Error('adb executable not found'))
      .mockRejectedValueOnce(new Error('adb executable not found'));

    const { androidPlaygroundPlatform } = await import('../../src/platform');
    const prepared = await androidPlaygroundPlatform.prepare({});

    const setup = await prepared.sessionManager!.getSetupSchema!();
    expect(setup?.targets).toEqual([]);
    expect(setup?.autoSubmitWhenReady).toBe(false);
    expect(setup?.notice).toMatchObject({
      type: 'warning',
      description: expect.stringContaining('adb executable not found'),
    });

    await expect(prepared.sessionManager?.listTargets?.()).resolves.toEqual([]);
  });

  test('bubbles adb discovery failures out of createSession so the user sees the root cause', async () => {
    getConnectedDevicesWithDetailsMock.mockRejectedValueOnce(
      new Error('adb executable not found'),
    );

    const { androidPlaygroundPlatform } = await import('../../src/platform');
    const prepared = await androidPlaygroundPlatform.prepare({});

    await expect(prepared.sessionManager?.createSession({})).rejects.toThrow(
      'adb executable not found',
    );
  });
});
