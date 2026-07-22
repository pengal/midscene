import {
  DEFAULT_STUDIO_NOTIFICATION_OPTIONS,
  type StudioAgentOptionsV1,
  type StudioNotificationOptionsV1,
  type StudioReportOptionsV1,
  type StudioRuntimeSettingsV1,
  normalizeStudioRuntimeSettings,
} from '@shared/advanced-settings';
import { useEffect, useState } from 'react';

export interface AdvancedSettingsModalProps {
  open: boolean;
  runtimeReady: boolean;
  settings: StudioRuntimeSettingsV1;
  onApply: (settings: StudioRuntimeSettingsV1) => Promise<void>;
  onClose: () => void;
}

type NumericAgentOption =
  | 'replanningCycleLimit'
  | 'screenshotShrinkFactor'
  | 'waitAfterAction';

const REPORT_ACTIONS = [
  'Tap',
  'RightClick',
  'DoubleClick',
  'Hover',
  'Input',
  'KeyboardPress',
  'Scroll',
  'DragAndDrop',
  'LongPress',
  'Swipe',
  'ClearInput',
  'CursorMove',
  'Pinch',
  'Sleep',
] as const;

function optionalNumber(value: string): number | undefined {
  return value.trim() ? Number(value) : undefined;
}

export function AdvancedSettingsModal({
  onApply,
  onClose,
  open,
  runtimeReady,
  settings,
}: AdvancedSettingsModalProps) {
  const [draft, setDraft] = useState<StudioAgentOptionsV1>({});
  const [reportDraft, setReportDraft] = useState<StudioReportOptionsV1>({});
  const [notificationDraft, setNotificationDraft] =
    useState<StudioNotificationOptionsV1>({
      ...DEFAULT_STUDIO_NOTIFICATION_OPTIONS,
    });
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const reportOptions = settings.reportOptions ?? {};
    setDraft({ ...settings.agentOptions });
    setReportDraft({
      ...reportOptions,
      ...(reportOptions.screenshotFilter?.mode === 'actions'
        ? {
            screenshotFilter: {
              mode: 'actions',
              actions: [...reportOptions.screenshotFilter.actions],
            },
          }
        : {}),
    });
    setNotificationDraft({
      ...DEFAULT_STUDIO_NOTIFICATION_OPTIONS,
      ...settings.notificationOptions,
    });
    setApplying(false);
    setError(null);
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !applying) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [applying, onClose, open]);

  if (!open) return null;

  const setNumericOption = (key: NumericAgentOption, value: string) => {
    setDraft((current) => ({
      ...current,
      [key]: optionalNumber(value),
    }));
    setError(null);
  };

  const handleApply = async () => {
    setError(null);
    setApplying(true);
    try {
      const normalized = normalizeStudioRuntimeSettings({
        schemaVersion: 1,
        agentOptions: draft,
        reportOptions: reportDraft,
        notificationOptions: notificationDraft,
      });
      await onApply(normalized);
    } catch (applyError) {
      setError(
        applyError instanceof Error ? applyError.message : String(applyError),
      );
    } finally {
      setApplying(false);
    }
  };

  const numberInputClass =
    'box-border h-[34px] w-full rounded-[6px] border border-border-control bg-surface-elevated px-[10px] text-[13px] text-text-primary outline-none focus:border-brand';
  const selectClass = `${numberInputClass} cursor-pointer`;
  const screenshotFilter = reportDraft.screenshotFilter ?? { mode: 'all' };
  const selectedActions =
    screenshotFilter.mode === 'actions' ? screenshotFilter.actions : [];

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/35 font-sans"
      onClick={() => {
        if (!applying) onClose();
      }}
      // biome-ignore lint/a11y/useSemanticElements: overlay wrapper styled as backdrop; card below carries the dialog content
      role="dialog"
    >
      <div
        className="box-border flex max-h-[calc(100vh-32px)] w-[560px] max-w-[calc(100vw-32px)] flex-col rounded-[8px] border border-border-subtle bg-surface-elevated shadow-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-divider px-[20px] py-[16px]">
          <h2 className="m-0 text-[16px] font-semibold text-text-primary">
            Advanced Settings
          </h2>
          <button
            aria-label="Close"
            className="h-[24px] w-[24px] cursor-pointer border-0 bg-transparent p-0 text-[20px] leading-[24px] text-text-secondary hover:text-text-primary"
            disabled={applying}
            onClick={onClose}
            type="button"
          >
            &times;
          </button>
        </div>

        <div className="grid min-h-0 grid-cols-2 gap-x-[16px] gap-y-[14px] overflow-y-auto px-[20px] py-[18px]">
          <label className="flex min-w-0 flex-col gap-[6px] text-[12px] text-text-secondary">
            Replanning cycle limit
            <input
              className={numberInputClass}
              max={1000}
              min={1}
              onChange={(event) =>
                setNumericOption('replanningCycleLimit', event.target.value)
              }
              placeholder="Use default"
              step={1}
              type="number"
              value={draft.replanningCycleLimit ?? ''}
            />
          </label>
          <label className="flex min-w-0 flex-col gap-[6px] text-[12px] text-text-secondary">
            Wait after action (ms)
            <input
              className={numberInputClass}
              max={60000}
              min={0}
              onChange={(event) =>
                setNumericOption('waitAfterAction', event.target.value)
              }
              placeholder="Use default"
              step={1}
              type="number"
              value={draft.waitAfterAction ?? ''}
            />
          </label>
          <label className="col-span-2 flex min-w-0 flex-col gap-[6px] text-[12px] text-text-secondary">
            Screenshot shrink factor
            <input
              className={numberInputClass}
              min={1}
              onChange={(event) =>
                setNumericOption('screenshotShrinkFactor', event.target.value)
              }
              placeholder="Use default"
              step="any"
              type="number"
              value={draft.screenshotShrinkFactor ?? ''}
            />
          </label>

          <h3 className="col-span-2 m-0 border-t border-divider pt-[16px] text-[13px] font-semibold text-text-primary">
            Report
          </h3>
          <label className="flex min-w-0 flex-col gap-[6px] text-[12px] text-text-secondary">
            Output format
            <select
              className={selectClass}
              onChange={(event) => {
                setReportDraft((current) => ({
                  ...current,
                  outputFormat: event.target.value as NonNullable<
                    StudioReportOptionsV1['outputFormat']
                  >,
                }));
                setError(null);
              }}
              value={reportDraft.outputFormat ?? 'single-html'}
            >
              <option value="single-html">Single HTML</option>
              <option value="html-and-external-assets">
                HTML and external assets
              </option>
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-[6px] text-[12px] text-text-secondary">
            Screenshot filter
            <select
              className={selectClass}
              onChange={(event) => {
                const mode = event.target.value;
                setReportDraft((current) => ({
                  ...current,
                  screenshotFilter:
                    mode === 'actions'
                      ? { mode: 'actions', actions: ['Tap'] }
                      : { mode: mode as 'all' | 'none' },
                }));
                setError(null);
              }}
              value={screenshotFilter.mode}
            >
              <option value="all">All screenshots</option>
              <option value="actions">Selected actions</option>
              <option value="none">No screenshots</option>
            </select>
          </label>

          {screenshotFilter.mode === 'actions' ? (
            <fieldset className="col-span-2 m-0 grid grid-cols-3 gap-[8px] rounded-[6px] border border-border-control p-[10px]">
              <legend className="px-[4px] text-[12px] text-text-secondary">
                Actions with screenshots
              </legend>
              {REPORT_ACTIONS.map((action) => (
                <label
                  className="flex min-w-0 items-center gap-[6px] text-[12px] text-text-primary"
                  key={action}
                >
                  <input
                    checked={selectedActions.includes(action)}
                    onChange={(event) => {
                      setReportDraft((current) => {
                        const currentFilter = current.screenshotFilter;
                        const actions =
                          currentFilter?.mode === 'actions'
                            ? currentFilter.actions
                            : [];
                        return {
                          ...current,
                          screenshotFilter: {
                            mode: 'actions',
                            actions: event.target.checked
                              ? [...actions, action]
                              : actions.filter((item) => item !== action),
                          },
                        };
                      });
                      setError(null);
                    }}
                    type="checkbox"
                  />
                  {action}
                </label>
              ))}
            </fieldset>
          ) : null}

          <label className="flex min-w-0 flex-col gap-[6px] text-[12px] text-text-secondary">
            Report image format
            <select
              className={selectClass}
              onChange={(event) => {
                const imageFormat = event.target.value as NonNullable<
                  StudioReportOptionsV1['imageFormat']
                >;
                setReportDraft((current) => ({
                  ...current,
                  imageFormat,
                  ...(imageFormat === 'original'
                    ? { imageQuality: undefined }
                    : {}),
                }));
                setError(null);
              }}
              value={reportDraft.imageFormat ?? 'original'}
            >
              <option value="original">Preserve original</option>
              <option value="jpeg">JPEG</option>
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-[6px] text-[12px] text-text-secondary">
            JPEG quality
            <input
              className={numberInputClass}
              disabled={(reportDraft.imageFormat ?? 'original') !== 'jpeg'}
              max={100}
              min={1}
              onChange={(event) => {
                setReportDraft((current) => ({
                  ...current,
                  imageQuality: optionalNumber(event.target.value),
                }));
                setError(null);
              }}
              placeholder="80"
              step={1}
              type="number"
              value={reportDraft.imageQuality ?? ''}
            />
          </label>
          <label className="col-span-2 flex min-w-0 flex-col gap-[6px] text-[12px] text-text-secondary">
            AI action context
            <textarea
              className="box-border h-[92px] w-full resize-y rounded-[6px] border border-border-control bg-surface-elevated p-[10px] text-[13px] leading-[18px] text-text-primary outline-none focus:border-brand"
              maxLength={20000}
              onChange={(event) => {
                const value = event.target.value;
                setDraft((current) => ({
                  ...current,
                  aiActContext: value || undefined,
                }));
                setError(null);
              }}
              placeholder="Use default"
              value={draft.aiActContext ?? ''}
            />
          </label>

          <h3 className="col-span-2 m-0 border-t border-divider pt-[16px] text-[13px] font-semibold text-text-primary">
            Completion notification
          </h3>
          <label className="col-span-2 flex min-w-0 items-center gap-[8px] text-[12px] text-text-primary">
            <input
              checked={notificationDraft.enabled ?? true}
              onChange={(event) => {
                setNotificationDraft((current) => ({
                  ...current,
                  enabled: event.target.checked,
                }));
                setError(null);
              }}
              type="checkbox"
            />
            Send an enterprise WeChat message after each execution finishes
          </label>
          <label className="col-span-2 flex min-w-0 flex-col gap-[6px] text-[12px] text-text-secondary">
            Enterprise WeChat webhook URL
            <input
              className={numberInputClass}
              disabled={notificationDraft.enabled === false}
              maxLength={2048}
              onChange={(event) => {
                setNotificationDraft((current) => ({
                  ...current,
                  weComWebhookUrl: event.target.value,
                }));
                setError(null);
              }}
              placeholder="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=YOUR_KEY"
              type="url"
              value={notificationDraft.weComWebhookUrl ?? ''}
            />
          </label>
          <label className="col-span-2 flex min-w-0 flex-col gap-[6px] text-[12px] text-text-secondary">
            Message content template
            <textarea
              className="box-border h-[112px] w-full resize-y rounded-[6px] border border-border-control bg-surface-elevated p-[10px] font-mono text-[12px] leading-[18px] text-text-primary outline-none focus:border-brand"
              disabled={notificationDraft.enabled === false}
              maxLength={4000}
              onChange={(event) => {
                setNotificationDraft((current) => ({
                  ...current,
                  messageTemplate: event.target.value,
                }));
                setError(null);
              }}
              value={notificationDraft.messageTemplate ?? ''}
            />
            <span className="text-[11px] leading-[16px] text-text-tertiary">
              Variables: {'{{taskTitle}}'}, {'{{result}}'},{' '}
              {'{{executionName}}'}, {'{{endedAt}}'}, {'{{duration}}'}
            </span>
          </label>

          {runtimeReady ? (
            <p className="col-span-2 m-0 rounded-[6px] bg-surface-muted px-[10px] py-[8px] text-[12px] leading-[18px] text-text-secondary">
              Applying settings disconnects the current target and restarts the
              runtime.
            </p>
          ) : null}
          {error ? (
            <p className="col-span-2 m-0 text-[12px] leading-[18px] text-[#e13e37]">
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex justify-between border-t border-divider px-[20px] py-[14px]">
          <button
            className="h-[32px] cursor-pointer rounded-[6px] border border-border-control bg-transparent px-[12px] text-[13px] text-text-secondary hover:bg-surface-hover"
            disabled={applying}
            onClick={() => {
              setDraft({});
              setReportDraft({});
              setNotificationDraft({
                ...DEFAULT_STUDIO_NOTIFICATION_OPTIONS,
              });
              setError(null);
            }}
            type="button"
          >
            Reset to defaults
          </button>
          <div className="flex gap-[8px]">
            <button
              className="h-[32px] cursor-pointer rounded-[6px] border border-border-control bg-transparent px-[14px] text-[13px] text-text-primary hover:bg-surface-hover"
              disabled={applying}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="h-[32px] cursor-pointer rounded-[6px] border border-brand bg-brand px-[14px] text-[13px] text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={applying}
              onClick={() => void handleApply()}
              type="button"
            >
              {applying ? 'Applying...' : 'Apply'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
