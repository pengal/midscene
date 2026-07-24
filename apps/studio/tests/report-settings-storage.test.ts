// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import {
  loadReportSettings,
  saveReportSettings,
} from '../src/renderer/components/ShellLayout/report-settings-storage';

describe('report settings storage', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('persists and restores the report output format', () => {
    saveReportSettings({ outputFormat: 'html-and-external-assets' });
    expect(loadReportSettings()).toEqual({
      outputFormat: 'html-and-external-assets',
    });
  });

  it('recovers from unsupported or malformed stored values', () => {
    localStorage.setItem(
      'studio:report-settings',
      JSON.stringify({ outputFormat: 'zip', screenshotFilter: 'failed-only' }),
    );
    expect(loadReportSettings()).toEqual({});

    localStorage.setItem('studio:report-settings', '{invalid');
    expect(loadReportSettings()).toEqual({});
  });
});
