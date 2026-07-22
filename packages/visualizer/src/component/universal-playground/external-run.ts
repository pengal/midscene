import type { ExternalRunRequest, FormValue } from '../../types';

export async function preparePlaygroundExecution({
  clearTimeline,
  clearTimelineBeforeRun = false,
  onBeforeExecutionStart,
  value,
}: {
  clearTimeline: () => Promise<void>;
  clearTimelineBeforeRun?: boolean;
  onBeforeExecutionStart?: (value: FormValue) => Promise<void> | void;
  value: FormValue;
}) {
  await onBeforeExecutionStart?.(value);
  if (clearTimelineBeforeRun) {
    await clearTimeline();
  }
}

export function shouldExecuteExternalRunRequest({
  request,
  handledRequestIds,
  lastRequestId,
  sdkReady,
  messagesInitialized,
}: {
  request?: ExternalRunRequest | null;
  handledRequestIds?: ReadonlySet<string>;
  lastRequestId: string | null;
  sdkReady: boolean;
  messagesInitialized: boolean;
}) {
  return Boolean(
    request &&
      request.id !== lastRequestId &&
      !handledRequestIds?.has(request.id) &&
      sdkReady &&
      messagesInitialized,
  );
}
