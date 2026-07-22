import { describe, expect, it, vi } from 'vitest';
import { sendWeComCompletionNotification } from '../src/main/wecom-notification';

describe('enterprise WeChat completion notification', () => {
  it('sends a markdown message through the configured webhook', async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response(JSON.stringify({ errcode: 0, errmsg: 'ok' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    await sendWeComCompletionNotification(
      {
        webhookUrl:
          'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=test-key',
        messageTemplate:
          'Custom {{taskTitle}} / {{result}} / {{executionName}} at {{endedAt}} in {{duration}}',
        executionName: 'API Playground',
        taskTitle: '这是一个超过二十个字的自动化任务标题用于验证截断能力',
        result: '成功',
        startedAt: 1000,
        endedAt: 2500,
      },
      fetchMock,
    );

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(String(fetchMock.mock.calls[0][0])).toContain('key=test-key');
    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(String(init?.body))).toMatchObject({
      msgtype: 'markdown',
      markdown: {
        content: expect.stringMatching(
          /^Custom 这是一个超过二十个字的自动化任务标题用于 \/ 成功 \/ API Playground/,
        ),
      },
    });
  });

  it('rejects non-WeCom webhook URLs', async () => {
    await expect(
      sendWeComCompletionNotification({
        webhookUrl: 'https://example.com/hook',
        messageTemplate: 'Done',
        executionName: 'Replay',
        taskTitle: 'Replay task',
        result: '异常',
        startedAt: 1000,
        endedAt: 2500,
      }),
    ).rejects.toThrow('webhook URL is invalid');
  });
});
