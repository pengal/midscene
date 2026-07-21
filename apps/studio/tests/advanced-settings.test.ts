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
    });
    expect(normalizeStudioRuntimeSettings({})).toEqual({
      schemaVersion: 1,
      agentOptions: {},
    });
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
    { agentOptions: { aiActContext: 'x'.repeat(20_001) } },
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
