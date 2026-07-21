export interface StudioAgentOptionsV1 {
  aiActContext?: string;
  replanningCycleLimit?: number;
  screenshotShrinkFactor?: number;
  waitAfterAction?: number;
}

export type StudioReportScreenshotFilterV1 =
  | { mode: 'all' }
  | { mode: 'none' }
  | { mode: 'actions'; actions: string[] };

export interface StudioReportOptionsV1 {
  outputFormat?: 'single-html' | 'html-and-external-assets';
  screenshotFilter?: StudioReportScreenshotFilterV1;
  imageFormat?: 'original' | 'jpeg';
  imageQuality?: number;
}

export interface StudioResolvedAgentOptionsV1 extends StudioAgentOptionsV1 {
  outputFormat?: StudioReportOptionsV1['outputFormat'];
  reportScreenshotFilter?: StudioReportScreenshotFilterV1;
  reportImageFormat?: StudioReportOptionsV1['imageFormat'];
  reportImageQuality?: number;
}

export interface StudioRuntimeSettingsV1 {
  schemaVersion: 1;
  agentOptions: StudioAgentOptionsV1;
  reportOptions: StudioReportOptionsV1;
}

const SETTINGS_KEYS = new Set([
  'schemaVersion',
  'agentOptions',
  'reportOptions',
]);
const AGENT_OPTION_KEYS = new Set([
  'aiActContext',
  'replanningCycleLimit',
  'screenshotShrinkFactor',
  'waitAfterAction',
]);
const REPORT_OPTION_KEYS = new Set([
  'outputFormat',
  'screenshotFilter',
  'imageFormat',
  'imageQuality',
]);
const SCREENSHOT_FILTER_KEYS = new Set(['mode', 'actions']);

export const EMPTY_STUDIO_RUNTIME_SETTINGS: Readonly<StudioRuntimeSettingsV1> =
  Object.freeze({
    schemaVersion: 1,
    agentOptions: Object.freeze({}),
    reportOptions: Object.freeze({}),
  });

function assertPlainObject(
  value: unknown,
  label: string,
): asserts value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${label} must be a plain object`);
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new Error(`${label} must be a plain object`);
  }
}

function normalizeScreenshotFilter(
  input: unknown,
): StudioReportScreenshotFilterV1 | undefined {
  if (input === undefined) return undefined;
  assertPlainObject(input, 'reportOptions.screenshotFilter');
  assertKnownKeys(
    input,
    SCREENSHOT_FILTER_KEYS,
    'reportOptions.screenshotFilter',
  );
  if (input.mode === 'all' || input.mode === 'none') {
    if (input.actions !== undefined) {
      throw new Error(
        'reportOptions.screenshotFilter.actions is only valid in actions mode',
      );
    }
    return { mode: input.mode };
  }
  if (input.mode !== 'actions' || !Array.isArray(input.actions)) {
    throw new Error(
      'reportOptions.screenshotFilter must use all, none, or actions mode',
    );
  }
  const actions = input.actions.map((action) => {
    if (
      typeof action !== 'string' ||
      action.trim().length === 0 ||
      action.length > 100
    ) {
      throw new Error(
        'reportOptions.screenshotFilter.actions must contain non-empty strings up to 100 characters',
      );
    }
    return action.trim();
  });
  if (actions.length === 0 || actions.length > 100) {
    throw new Error(
      'reportOptions.screenshotFilter.actions must contain between 1 and 100 actions',
    );
  }
  return { mode: 'actions', actions: [...new Set(actions)] };
}

function normalizeReportOptions(input: unknown): StudioReportOptionsV1 {
  if (input === undefined) return {};
  assertPlainObject(input, 'reportOptions');
  assertKnownKeys(input, REPORT_OPTION_KEYS, 'reportOptions');

  const outputFormat = input.outputFormat;
  if (
    outputFormat !== undefined &&
    outputFormat !== 'single-html' &&
    outputFormat !== 'html-and-external-assets'
  ) {
    throw new Error(
      'reportOptions.outputFormat must be single-html or html-and-external-assets',
    );
  }
  const imageFormat = input.imageFormat;
  if (
    imageFormat !== undefined &&
    imageFormat !== 'original' &&
    imageFormat !== 'jpeg'
  ) {
    throw new Error('reportOptions.imageFormat must be original or jpeg');
  }
  const imageQuality = optionalNumber(
    input.imageQuality,
    'reportOptions.imageQuality',
    { integer: true, min: 1, max: 100 },
  );

  return {
    ...(outputFormat !== undefined ? { outputFormat } : {}),
    ...(input.screenshotFilter !== undefined
      ? { screenshotFilter: normalizeScreenshotFilter(input.screenshotFilter)! }
      : {}),
    ...(imageFormat !== undefined ? { imageFormat } : {}),
    ...(imageQuality !== undefined ? { imageQuality } : {}),
  };
}

function assertKnownKeys(
  value: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  label: string,
): void {
  const unknownKey = Object.keys(value).find((key) => !allowed.has(key));
  if (unknownKey) {
    throw new Error(`${label} contains unknown key: ${unknownKey}`);
  }
}

function optionalNumber(
  value: unknown,
  label: string,
  { integer, min, max }: { integer?: boolean; min: number; max?: number },
): number | undefined {
  if (value === undefined) return undefined;
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    (integer && !Number.isInteger(value)) ||
    value < min ||
    (max !== undefined && value > max)
  ) {
    const type = integer ? 'an integer' : 'a finite number';
    const range =
      max === undefined
        ? `greater than or equal to ${min}`
        : `between ${min} and ${max}`;
    throw new Error(`${label} must be ${type} ${range}`);
  }
  return value;
}

function normalizeAgentOptions(input: unknown): StudioAgentOptionsV1 {
  if (input === undefined) return {};
  assertPlainObject(input, 'agentOptions');
  assertKnownKeys(input, AGENT_OPTION_KEYS, 'agentOptions');

  const aiActContext = input.aiActContext;
  if (
    aiActContext !== undefined &&
    (typeof aiActContext !== 'string' || aiActContext.length > 20_000)
  ) {
    throw new Error(
      'aiActContext must be a string with at most 20000 characters',
    );
  }

  const replanningCycleLimit = optionalNumber(
    input.replanningCycleLimit,
    'replanningCycleLimit',
    { integer: true, min: 1, max: 1000 },
  );
  const screenshotShrinkFactor = optionalNumber(
    input.screenshotShrinkFactor,
    'screenshotShrinkFactor',
    { min: 1 },
  );
  const waitAfterAction = optionalNumber(
    input.waitAfterAction,
    'waitAfterAction',
    { integer: true, min: 0, max: 60_000 },
  );

  return {
    ...(aiActContext !== undefined ? { aiActContext } : {}),
    ...(replanningCycleLimit !== undefined ? { replanningCycleLimit } : {}),
    ...(screenshotShrinkFactor !== undefined ? { screenshotShrinkFactor } : {}),
    ...(waitAfterAction !== undefined ? { waitAfterAction } : {}),
  };
}

export function normalizeStudioRuntimeSettings(
  input: unknown,
): StudioRuntimeSettingsV1 {
  if (input === undefined) {
    return {
      schemaVersion: 1,
      agentOptions: {},
      reportOptions: {},
    };
  }

  assertPlainObject(input, 'settings');
  assertKnownKeys(input, SETTINGS_KEYS, 'settings');
  if (input.schemaVersion !== undefined && input.schemaVersion !== 1) {
    throw new Error('settings.schemaVersion must be 1');
  }

  return {
    schemaVersion: 1,
    agentOptions: normalizeAgentOptions(input.agentOptions),
    reportOptions: normalizeReportOptions(input.reportOptions),
  };
}

export function resolveStudioAgentOptions(
  settings: Readonly<StudioRuntimeSettingsV1>,
): StudioResolvedAgentOptionsV1 {
  const reportOptions = settings.reportOptions;
  return {
    ...settings.agentOptions,
    ...(reportOptions.outputFormat
      ? { outputFormat: reportOptions.outputFormat }
      : {}),
    ...(reportOptions.screenshotFilter
      ? {
          reportScreenshotFilter:
            reportOptions.screenshotFilter.mode === 'actions'
              ? {
                  mode: 'actions' as const,
                  actions: [...reportOptions.screenshotFilter.actions],
                }
              : { mode: reportOptions.screenshotFilter.mode },
        }
      : {}),
    ...(reportOptions.imageFormat
      ? { reportImageFormat: reportOptions.imageFormat }
      : {}),
    ...(reportOptions.imageQuality !== undefined
      ? { reportImageQuality: reportOptions.imageQuality }
      : {}),
  };
}

export function serializeStudioRuntimeSettings(
  settings: Readonly<StudioRuntimeSettingsV1>,
): string {
  return JSON.stringify(normalizeStudioRuntimeSettings(settings));
}
