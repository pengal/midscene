// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdvancedSettingsModal } from '../src/renderer/components/ShellLayout/AdvancedSettingsModal';
import { DEFAULT_STUDIO_NOTIFICATION_TEMPLATE } from '../src/shared/advanced-settings';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

function getButton(container: HTMLElement, label: string): HTMLButtonElement {
  const button = Array.from(container.querySelectorAll('button')).find(
    (item) => item.textContent?.trim() === label,
  );
  expect(button).toBeTruthy();
  return button as HTMLButtonElement;
}

describe('AdvancedSettingsModal', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('loads current values and applies defaults after reset', async () => {
    const onApply = vi.fn(async () => undefined);
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
      root.render(
        createElement(AdvancedSettingsModal, {
          onApply,
          onClose: () => undefined,
          open: true,
          runtimeReady: true,
          settings: {
            schemaVersion: 1,
            agentOptions: {
              replanningCycleLimit: 8,
              waitAfterAction: 500,
            },
            reportOptions: {},
          },
        }),
      );
    });

    expect(
      Array.from(
        container.querySelectorAll<HTMLInputElement>('input[type="number"]'),
      ).map((input) => input.value),
    ).toEqual(['8', '500', '', '']);
    expect(
      container.querySelector<HTMLInputElement>(
        'input[placeholder^="https://qyapi.weixin.qq.com"]',
      )?.value,
    ).toBe('');
    expect(
      Array.from(
        container.querySelectorAll<HTMLTextAreaElement>('textarea'),
      ).at(-1)?.value,
    ).toBe(DEFAULT_STUDIO_NOTIFICATION_TEMPLATE);
    expect(container.textContent).toContain(
      'Applying settings disconnects the current target',
    );

    await act(async () => {
      getButton(container, 'Reset to defaults').click();
    });
    await act(async () => {
      getButton(container, 'Apply').click();
      await Promise.resolve();
    });

    expect(onApply).toHaveBeenCalledWith({
      schemaVersion: 1,
      agentOptions: {},
      reportOptions: {},
      notificationOptions: {
        enabled: true,
        weComWebhookUrl: '',
        messageTemplate: DEFAULT_STUDIO_NOTIFICATION_TEMPLATE,
      },
    });
    await act(async () => root.unmount());
  });

  it('applies external assets, Tap screenshots, and JPEG quality', async () => {
    const onApply = vi.fn(async () => undefined);
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
      root.render(
        createElement(AdvancedSettingsModal, {
          onApply,
          onClose: () => undefined,
          open: true,
          runtimeReady: false,
          settings: {
            schemaVersion: 1,
            agentOptions: {},
            reportOptions: {},
          },
        }),
      );
    });

    const selects = container.querySelectorAll('select');
    await act(async () => {
      selects[0].value = 'html-and-external-assets';
      selects[0].dispatchEvent(new Event('change', { bubbles: true }));
      selects[1].value = 'actions';
      selects[1].dispatchEvent(new Event('change', { bubbles: true }));
      selects[2].value = 'jpeg';
      selects[2].dispatchEvent(new Event('change', { bubbles: true }));
    });
    const quality = Array.from(
      container.querySelectorAll('input[type="number"]'),
    ).at(-1) as HTMLInputElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set?.call(quality, '65');
      quality.dispatchEvent(new Event('input', { bubbles: true }));
      getButton(container, 'Apply').click();
      await Promise.resolve();
    });

    expect(onApply).toHaveBeenCalledWith({
      schemaVersion: 1,
      agentOptions: {},
      reportOptions: {
        outputFormat: 'html-and-external-assets',
        screenshotFilter: { mode: 'actions', actions: ['Tap'] },
        imageFormat: 'jpeg',
        imageQuality: 65,
      },
      notificationOptions: {
        enabled: true,
        weComWebhookUrl: '',
        messageTemplate: DEFAULT_STUDIO_NOTIFICATION_TEMPLATE,
      },
    });
    await act(async () => root.unmount());
  });
});
