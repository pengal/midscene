export interface StudioAgentOptionsV1 {
  aiActContext?: string;
  replanningCycleLimit?: number;
  screenshotShrinkFactor?: number;
  waitAfterAction?: number;
}

export type StudioResolvedAgentOptionsV1 = StudioAgentOptionsV1;

export interface StudioRuntimeSettingsV1 {
  schemaVersion: 1;
  agentOptions: StudioAgentOptionsV1;
}

const SETTINGS_KEYS = new Set(['schemaVersion', 'agentOptions']);
const AGENT_OPTION_KEYS = new Set([
  'aiActContext',
  'replanningCycleLimit',
  'screenshotShrinkFactor',
  'waitAfterAction',
]);
export const EMPTY_STUDIO_RUNTIME_SETTINGS: Readonly<StudioRuntimeSettingsV1> =
  Object.freeze({
    schemaVersion: 1,
    agentOptions: Object.freeze({}),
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
  { integer, min, max }: { integer?: boolean; min: number; max: number },
): number | undefined {
  if (value === undefined) return undefined;
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    (integer && !Number.isInteger(value)) ||
    value < min ||
    value > max
  ) {
    const type = integer ? 'an integer' : 'a finite number';
    throw new Error(`${label} must be ${type} between ${min} and ${max}`);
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
    { min: 1, max: 20 },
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
  };
}

export function resolveStudioAgentOptions(
  settings: Readonly<StudioRuntimeSettingsV1>,
): StudioResolvedAgentOptionsV1 {
  return { ...settings.agentOptions };
}

export function serializeStudioRuntimeSettings(
  settings: Readonly<StudioRuntimeSettingsV1>,
): string {
  return JSON.stringify(normalizeStudioRuntimeSettings(settings));
}
