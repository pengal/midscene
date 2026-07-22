import { describe, expect, it } from 'vitest';
import {
  normalizeStudioRuntimeSettings,
  resolveStudioAgentOptions,
  serializeStudioRuntimeSettings,
} from '../src/shared/advanced-settings';

describe('Studio advanced settings', () => {
  it('normalizes missing values without freezing core defaults', () => {
    expect(normalizeStudioRuntimeSettings(undefined)).toEqual({
      schemaVersion: 1,
      agentOptions: {},
      reportOptions: {},
    });
    expect(normalizeStudioRuntimeSettings({})).toEqual({
      schemaVersion: 1,
      agentOptions: {},
      reportOptions: {},
    });
  });

  it('accepts and maps report output, screenshot filtering, and image encoding', () => {
    const settings = normalizeStudioRuntimeSettings({
      schemaVersion: 1,
      agentOptions: {},
      reportOptions: {
        outputFormat: 'html-and-external-assets',
        screenshotFilter: { mode: 'actions', actions: ['Tap', 'Tap'] },
        imageFormat: 'jpeg',
        imageQuality: 65,
      },
    });

    expect(settings.reportOptions.screenshotFilter).toEqual({
      mode: 'actions',
      actions: ['Tap'],
    });
    expect(resolveStudioAgentOptions(settings)).toEqual({
      outputFormat: 'html-and-external-assets',
      reportScreenshotFilter: { mode: 'actions', actions: ['Tap'] },
      reportImageFormat: 'jpeg',
      reportImageQuality: 65,
    });
  });

  it('accepts enterprise WeChat completion notification settings', () => {
    const settings = normalizeStudioRuntimeSettings({
      notificationOptions: {
        enabled: true,
        weComWebhookUrl:
          'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=test-key',
        messageTemplate: 'Finished {{executionName}}',
      },
    });
    expect(settings.notificationOptions).toEqual({
      enabled: true,
      weComWebhookUrl:
        'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=test-key',
      messageTemplate: 'Finished {{executionName}}',
    });
    expect(resolveStudioAgentOptions(settings)).toEqual({});
  });

  it('accepts and resolves the V1 agent option whitelist', () => {
    const settings = normalizeStudioRuntimeSettings({
      schemaVersion: 1,
      agentOptions: {
        aiActContext: 'Complete checkout',
        replanningCycleLimit: 10,
        screenshotShrinkFactor: 2.5,
        waitAfterAction: 500,
      },
    });

    expect(resolveStudioAgentOptions(settings)).toEqual(settings.agentOptions);
    expect(resolveStudioAgentOptions(settings)).not.toBe(settings.agentOptions);
  });

  it('accepts screenshot shrink factors above 20 like Core', () => {
    expect(
      normalizeStudioRuntimeSettings({
        agentOptions: { screenshotShrinkFactor: 21 },
      }).agentOptions.screenshotShrinkFactor,
    ).toBe(21);
  });

  it.each([
    null,
    [],
    { schemaVersion: 2 },
    { unknown: true },
    { agentOptions: [] },
    { agentOptions: { cacheId: 'unsafe' } },
    { agentOptions: { replanningCycleLimit: 0 } },
    { agentOptions: { replanningCycleLimit: 1.5 } },
    { agentOptions: { waitAfterAction: Number.NaN } },
    { agentOptions: { waitAfterAction: Number.POSITIVE_INFINITY } },
    { agentOptions: { screenshotShrinkFactor: 0.5 } },
    { agentOptions: { screenshotShrinkFactor: Number.POSITIVE_INFINITY } },
    { agentOptions: { aiActContext: 'x'.repeat(20_001) } },
    { reportOptions: [] },
    { reportOptions: { outputFormat: 'pdf' } },
    { reportOptions: { screenshotFilter: { mode: 'actions', actions: [] } } },
    { reportOptions: { screenshotFilter: { mode: 'all', actions: ['Tap'] } } },
    { reportOptions: { imageFormat: 'webp' } },
    { reportOptions: { imageQuality: 0 } },
    { notificationOptions: [] },
    { notificationOptions: { enabled: 'yes' } },
    { notificationOptions: { weComWebhookUrl: 'https://example.com/hook' } },
    { notificationOptions: { messageTemplate: 'x'.repeat(4001) } },
  ])('rejects invalid payload %#', (input) => {
    expect(() => normalizeStudioRuntimeSettings(input)).toThrow();
  });

  it('generates the same signature regardless of source key order', () => {
    const first = normalizeStudioRuntimeSettings({
      schemaVersion: 1,
      agentOptions: { waitAfterAction: 300, replanningCycleLimit: 5 },
    });
    const second = normalizeStudioRuntimeSettings({
      agentOptions: { replanningCycleLimit: 5, waitAfterAction: 300 },
      schemaVersion: 1,
    });

    expect(serializeStudioRuntimeSettings(first)).toBe(
      serializeStudioRuntimeSettings(second),
    );
  });
});
