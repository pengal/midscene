import {
  type StudioReportSettings,
  normalizeStudioReportSettings,
} from '../../../shared/report-settings';

const STORAGE_KEY = 'studio:report-settings';

export function loadReportSettings(): StudioReportSettings {
  if (typeof localStorage === 'undefined') {
    return {};
  }

  const value = localStorage.getItem(STORAGE_KEY);
  if (!value) {
    return {};
  }

  try {
    return normalizeStudioReportSettings(JSON.parse(value));
  } catch {
    return {};
  }
}

export function saveReportSettings(settings: StudioReportSettings): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(normalizeStudioReportSettings(settings)),
  );
}
