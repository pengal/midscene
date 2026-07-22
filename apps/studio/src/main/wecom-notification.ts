import { DEFAULT_STUDIO_NOTIFICATION_TEMPLATE } from '@shared/advanced-settings';
import type { SendWeComCompletionNotificationRequest } from '@shared/electron-contract';

type Fetch = typeof fetch;

function validateRequest(request: SendWeComCompletionNotificationRequest): URL {
  let url: URL;
  try {
    url = new URL(request.webhookUrl.trim());
  } catch {
    throw new Error('Enterprise WeChat webhook URL is invalid');
  }
  if (
    url.protocol !== 'https:' ||
    url.hostname !== 'qyapi.weixin.qq.com' ||
    url.pathname !== '/cgi-bin/webhook/send' ||
    !url.searchParams.get('key')
  ) {
    throw new Error('Enterprise WeChat webhook URL is invalid');
  }
  if (
    !Number.isFinite(request.startedAt) ||
    !Number.isFinite(request.endedAt) ||
    request.endedAt < request.startedAt
  ) {
    throw new Error('Execution timestamps are invalid');
  }
  return url;
}

function formatDuration(durationMs: number): string {
  if (durationMs < 1000) return `${durationMs} 毫秒`;
  if (durationMs < 60_000) return `${(durationMs / 1000).toFixed(1)} 秒`;
  return `${(durationMs / 60_000).toFixed(1)} 分钟`;
}

export async function sendWeComCompletionNotification(
  request: SendWeComCompletionNotificationRequest,
  fetchImpl: Fetch = fetch,
): Promise<void> {
  const url = validateRequest(request);
  const variables = {
    executionName: request.executionName.trim() || 'Studio automation',
    taskTitle:
      Array.from(request.taskTitle.trim()).slice(0, 20).join('') ||
      'Studio automation',
    result: request.result.trim() || '未知',
    endedAt: new Date(request.endedAt).toLocaleString('zh-CN', {
      hour12: false,
    }),
    duration: formatDuration(request.endedAt - request.startedAt),
  };
  const template =
    request.messageTemplate.trim() || DEFAULT_STUDIO_NOTIFICATION_TEMPLATE;
  const content = template.replace(
    /\{\{(taskTitle|result|executionName|endedAt|duration)\}\}/g,
    (_match, key: keyof typeof variables) => variables[key],
  );

  const response = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      msgtype: 'markdown',
      markdown: { content },
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    throw new Error(
      `Enterprise WeChat webhook returned HTTP ${response.status}`,
    );
  }
  const result = (await response.json()) as {
    errcode?: number;
    errmsg?: string;
  };
  if (result.errcode !== 0) {
    throw new Error(
      `Enterprise WeChat notification failed: ${result.errmsg || `error ${result.errcode}`}`,
    );
  }
}
