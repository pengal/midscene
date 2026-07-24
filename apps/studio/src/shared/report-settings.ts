import type { AgentOpt } from '@midscene/core/agent';

export type StudioReportOutputFormat = NonNullable<AgentOpt['outputFormat']>;

export interface StudioReportSettings {
  outputFormat?: StudioReportOutputFormat;
}

const SUPPORTED_OUTPUT_FORMATS = new Set<StudioReportOutputFormat>([
  'single-html',
  'html-and-external-assets',
]);

export function normalizeStudioReportSettings(
  value: unknown,
): StudioReportSettings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  const outputFormat = (value as Record<string, unknown>).outputFormat;
  return SUPPORTED_OUTPUT_FORMATS.has(outputFormat as StudioReportOutputFormat)
    ? { outputFormat: outputFormat as StudioReportOutputFormat }
    : {};
}
