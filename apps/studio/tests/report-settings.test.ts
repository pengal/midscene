import { describe, expect, it } from 'vitest';
import { normalizeStudioReportSettings } from '../src/shared/report-settings';

describe('report settings', () => {
  it('accepts the two Core report output formats', () => {
    expect(
      normalizeStudioReportSettings({ outputFormat: 'single-html' }),
    ).toEqual({ outputFormat: 'single-html' });
    expect(
      normalizeStudioReportSettings({
        outputFormat: 'html-and-external-assets',
      }),
    ).toEqual({ outputFormat: 'html-and-external-assets' });
  });

  it('drops unsupported report fields and invalid formats', () => {
    expect(
      normalizeStudioReportSettings({
        outputFormat: 'zip',
        screenshotFilter: 'failed-only',
        reportFileName: 'custom.html',
      }),
    ).toEqual({});
  });
});
