import { Agent } from '@/agent';
import { parseActionParam } from '@/ai-model';
import { actionTapParamSchema, defineActionTap } from '@/device';
import { afterEach, describe, expect, it, vi } from 'vitest';

const createAgentStub = () => {
  const agent = Object.create(Agent.prototype) as Agent<any>;
  (agent as any).callActionInActionSpace = vi.fn(async () => undefined);
  return agent;
};

describe('Tap Action', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('actionTapParamSchema', () => {
    it('defaults to a single tap with no interval', () => {
      const parsed = parseActionParam(
        { locate: { prompt: 'the attack button' } },
        actionTapParamSchema,
      );

      expect(parsed).toEqual({
        locate: { prompt: 'the attack button' },
        repeat: 1,
        interval: 0,
      });
    });

    it('accepts a positive integer repeat and non-negative interval', () => {
      const parsed = parseActionParam(
        {
          locate: { prompt: 'the attack button' },
          repeat: 5,
          interval: 100,
        },
        actionTapParamSchema,
      );

      expect(parsed?.repeat).toBe(5);
      expect(parsed?.interval).toBe(100);
    });

    it.each([
      { repeat: 0, interval: 0 },
      { repeat: -1, interval: 0 },
      { repeat: 1.5, interval: 0 },
      { repeat: 1, interval: -1 },
      { repeat: 1, interval: 1.5 },
    ])('rejects invalid repeat or interval values: %o', (param) => {
      expect(() =>
        parseActionParam(
          { locate: { prompt: 'the attack button' }, ...param },
          actionTapParamSchema,
        ),
      ).toThrow();
    });
  });

  describe('defineActionTap', () => {
    it('locates once and taps the same point repeatedly', async () => {
      const tap = vi.fn(async () => undefined);
      const action = defineActionTap(tap);

      await action.call({
        locate: { center: [120, 240] } as any,
        repeat: 5,
      });

      expect(tap).toHaveBeenCalledTimes(5);
      expect(tap).toHaveBeenNthCalledWith(1, { x: 120, y: 240 });
      expect(tap).toHaveBeenNthCalledWith(5, { x: 120, y: 240 });
    });

    it('waits only between repeated taps', async () => {
      vi.useFakeTimers();
      const tap = vi.fn(async () => undefined);
      const action = defineActionTap(tap);

      const run = action.call({
        locate: { center: [120, 240] } as any,
        repeat: 3,
        interval: 100,
      });
      await vi.runAllTimersAsync();
      await run;

      expect(tap).toHaveBeenCalledTimes(3);
    });
  });

  describe('Agent.aiTap', () => {
    it('forwards repeat and interval to the Tap action', async () => {
      const agent = createAgentStub();
      const callActionSpy = (agent as any)
        .callActionInActionSpace as ReturnType<typeof vi.fn>;

      await agent.aiTap('the attack button', { repeat: 5, interval: 100 });

      expect(callActionSpy).toHaveBeenCalledWith(
        'Tap',
        expect.objectContaining({
          repeat: 5,
          interval: 100,
          locate: expect.objectContaining({ prompt: 'the attack button' }),
        }),
      );
    });
  });
});
