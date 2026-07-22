import { DEFAULT_STUDIO_NOTIFICATION_OPTIONS } from '@shared/advanced-settings';
import { loadAdvancedSettings } from './advanced-settings-storage';

export async function notifyStudioExecutionCompleted(
  executionName: string,
  taskTitle: string,
  result: '成功' | '异常' | '已停止',
  startedAt: number,
): Promise<void> {
  const settings = loadAdvancedSettings();
  const notification = {
    ...DEFAULT_STUDIO_NOTIFICATION_OPTIONS,
    ...settings.notificationOptions,
  };
  if (!notification.enabled || !notification.weComWebhookUrl.trim()) return;

  const sender = window.studioRuntime?.sendWeComCompletionNotification;
  if (typeof sender !== 'function') return;
  await sender({
    webhookUrl: notification.weComWebhookUrl,
    messageTemplate: notification.messageTemplate,
    executionName,
    taskTitle,
    result,
    startedAt,
    endedAt: Date.now(),
  });
}

export function createStudioTaskTitle(
  prompt: string | undefined,
  fallback: string,
): string {
  const normalized = (prompt || '')
    .replace(/[`#>*_[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(normalized || fallback)
    .slice(0, 20)
    .join('');
}
