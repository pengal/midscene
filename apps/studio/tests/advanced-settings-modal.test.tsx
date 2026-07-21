// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdvancedSettingsModal } from '../src/renderer/components/ShellLayout/AdvancedSettingsModal';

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
          },
        }),
      );
    });

    expect(
      Array.from(container.querySelectorAll('input')).map(
        (input) => input.value,
      ),
    ).toEqual(['8', '500', '']);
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
    });
    await act(async () => root.unmount());
  });
});
