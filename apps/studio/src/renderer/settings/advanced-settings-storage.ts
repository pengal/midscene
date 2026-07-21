import {
  EMPTY_STUDIO_RUNTIME_SETTINGS,
  type StudioRuntimeSettingsV1,
  normalizeStudioRuntimeSettings,
} from '@shared/advanced-settings';

export const ADVANCED_SETTINGS_STORAGE_KEY =
  'midscene-studio.advanced-settings';

let warnedAboutInvalidSettings = false;

export function loadAdvancedSettings(): StudioRuntimeSettingsV1 {
  if (typeof window === 'undefined') {
    return normalizeStudioRuntimeSettings(EMPTY_STUDIO_RUNTIME_SETTINGS);
  }

  const stored = window.localStorage.getItem(ADVANCED_SETTINGS_STORAGE_KEY);
  if (!stored) {
    return normalizeStudioRuntimeSettings(EMPTY_STUDIO_RUNTIME_SETTINGS);
  }

  try {
    return normalizeStudioRuntimeSettings(JSON.parse(stored));
  } catch (error) {
    if (!warnedAboutInvalidSettings) {
      warnedAboutInvalidSettings = true;
      console.warn('[studio] Ignoring invalid advanced settings:', error);
    }
    return normalizeStudioRuntimeSettings(EMPTY_STUDIO_RUNTIME_SETTINGS);
  }
}

export function saveAdvancedSettings(
  settings: StudioRuntimeSettingsV1,
): StudioRuntimeSettingsV1 {
  const normalized = normalizeStudioRuntimeSettings(settings);
  window.localStorage.setItem(
    ADVANCED_SETTINGS_STORAGE_KEY,
    JSON.stringify(normalized),
  );
  return normalized;
}
