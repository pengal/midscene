// @vitest-environment jsdom
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ReportSettingsConfigForm } from '../src/renderer/components/ShellLayout/ReportSettingsConfigForm';

describe('ReportSettingsConfigForm', () => {
  it('renders only the supported report output format setting', () => {
    const html = renderToStaticMarkup(
      createElement(ReportSettingsConfigForm, {
        value: { outputFormat: 'html-and-external-assets' },
        onChange: vi.fn(),
      }),
    );

    expect(html).toContain('Report Config');
    expect(html).toContain('Single HTML');
    expect(html).toContain('HTML and external assets');
    expect(html).toContain('Changes apply on the next Agent connection.');
    expect(html).not.toContain('Screenshot filter');
    expect(html).not.toContain('JPEG');
  });
});
