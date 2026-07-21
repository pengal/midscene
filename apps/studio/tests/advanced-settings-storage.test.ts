import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ADVANCED_SETTINGS_STORAGE_KEY,
  loadAdvancedSettings,
  saveAdvancedSettings,
} from '../src/renderer/settings/advanced-settings-storage';

describe('advanced settings storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('round-trips normalized settings', () => {
    saveAdvancedSettings({
      schemaVersion: 1,
      agentOptions: { waitAfterAction: 900 },
      reportOptions: {
        outputFormat: 'html-and-external-assets',
        screenshotFilter: { mode: 'actions', actions: ['Tap'] },
        imageFormat: 'jpeg',
        imageQuality: 70,
      },
    });

    expect(loadAdvancedSettings()).toEqual({
      schemaVersion: 1,
      agentOptions: { waitAfterAction: 900 },
      reportOptions: {
        outputFormat: 'html-and-external-assets',
        screenshotFilter: { mode: 'actions', actions: ['Tap'] },
        imageFormat: 'jpeg',
        imageQuality: 70,
      },
    });
  });

  it('falls back to defaults when stored data is corrupt', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    window.localStorage.setItem(ADVANCED_SETTINGS_STORAGE_KEY, '{broken');

    expect(loadAdvancedSettings()).toEqual({
      schemaVersion: 1,
      agentOptions: {},
      reportOptions: {},
    });
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
