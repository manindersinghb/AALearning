import { createSpokenPracticeController } from '../src/services/spokenPracticeController';
import type { VerifiedOfflinePracticeAdapter } from '../src/services/spokenPracticeController';
import type { Context, Outcome } from '../src/services/spokenPractice';

const ready: Context = { learner: 'test-a', consent: true, foreground: true, readiness: 'ready' };

function fixture() {
  const session = { cancel: jest.fn(), dispose: jest.fn() };
  const callbacks: ((value: Outcome) => void)[] = [];
  const signals: AbortSignal[] = [];
  const begin = jest.fn<ReturnType<VerifiedOfflinePracticeAdapter['begin']>, Parameters<VerifiedOfflinePracticeAdapter['begin']>>((signal, callback) => {
    signals.push(signal);
    callbacks.push(callback);
    return session;
  });
  const onChange = jest.fn();
  const controller = createSpokenPracticeController({ begin }, ready, onChange);
  return { controller, begin, session, callbacks, signals, onChange };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('only an eligible explicit press starts; duplicate presses do not open a new attempt', () => {
  const { controller, begin, callbacks, signals, session } = fixture();
  controller.updateContext({ ...ready, readiness: 'unknown' });
  controller.press();
  expect(controller.getState()).toMatchObject({ outcome: 'use-taps' });
  controller.updateContext(ready);
  expect(begin).not.toHaveBeenCalled();
  controller.press();
  controller.press();
  expect(begin).toHaveBeenCalledTimes(1);
  expect(controller.getState()).toMatchObject({ step: 'listening' });
  callbacks[0]!('matched');
  expect(controller.getState()).toMatchObject({ outcome: 'matched' });
  expect(signals[0]!.aborted).toBe(true);
  expect(session.cancel).toHaveBeenCalledTimes(1);
  expect(session.dispose).toHaveBeenCalledTimes(1);
  expect(jest.getTimerCount()).toBe(0);
});

test('rejects pre-handle synchronous results; timeout cleans up and rejects late callbacks', () => {
  const { controller, begin, session, signals, callbacks } = fixture();
  begin.mockImplementationOnce((signal, callback) => {
    signals.push(signal);
    callbacks.push(callback);
    callback('matched');
    return session;
  });
  controller.press();
  expect(controller.getState()).toMatchObject({ step: 'listening' });
  jest.advanceTimersByTime(5000);
  callbacks[0]!('matched');
  expect(controller.getState()).toMatchObject({ outcome: 'use-taps' });
  expect(signals[0]!.aborted).toBe(true);
  expect(session.cancel).toHaveBeenCalledTimes(1);
  expect(session.dispose).toHaveBeenCalledTimes(1);
});

test.each([
  { learner: 'test-b' }, { consent: false }, { foreground: false }, { readiness: 'unavailable' as const },
])('context invalidation cancels and discards results: %j', changes => {
  const { controller, begin, callbacks, session, signals, onChange } = fixture();
  controller.press();
  session.cancel.mockImplementationOnce(() => callbacks[0]!('matched'));
  controller.updateContext({ ...ready, ...changes });
  callbacks[0]!('matched');
  expect(controller.getState()).toEqual({ step: 'idle', sequence: 1 });
  expect(begin).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledTimes(2);
  expect(signals[0]!.aborted).toBe(true);
  expect(session.dispose).toHaveBeenCalledTimes(1);
});

test('a previous learner cannot affect a newer attempt; stop cleans up and remains reusable', () => {
  const { controller, callbacks, session } = fixture();
  controller.press();
  controller.updateContext({ ...ready, learner: 'test-b' });
  controller.press();
  callbacks[0]!('matched');
  expect(controller.getState()).toMatchObject({ step: 'listening', attempt: { id: 2, learner: 'test-b' } });
  controller.stop();
  callbacks[1]!('matched');
  expect(controller.getState()).toEqual({ step: 'idle', sequence: 2 });
  expect(session.dispose).toHaveBeenCalledTimes(2);
  controller.press();
  expect(controller.getState()).toMatchObject({ step: 'listening', sequence: 3 });
  controller.dispose();
});

test('start throw and rejection both fall back without leaving a timer', async () => {
  const { controller, begin } = fixture();
  begin.mockImplementationOnce(() => { throw Error('device unavailable'); });
  controller.press();
  expect(controller.getState()).toMatchObject({ outcome: 'use-taps' });
  begin.mockRejectedValueOnce(Error('device unavailable'));
  controller.press();
  await Promise.resolve();
  expect(controller.getState()).toMatchObject({ outcome: 'use-taps', sequence: 2 });
  expect(jest.getTimerCount()).toBe(0);
});

test('a pending acquisition is aborted and does not allow a parallel session', async () => {
  const { controller, begin, session, signals } = fixture();
  let resolve!: (value: typeof session) => void;
  begin.mockImplementationOnce(signal => {
    signals.push(signal);
    return new Promise<typeof session>(done => { resolve = done; });
  });
  controller.press();
  controller.stop();
  controller.press();
  expect(signals[0]!.aborted).toBe(true);
  expect(begin).toHaveBeenCalledTimes(1);
  resolve(session);
  await Promise.resolve();
  expect(session.cancel).toHaveBeenCalledTimes(1);
  expect(session.dispose).toHaveBeenCalledTimes(1);
  controller.press();
  expect(begin).toHaveBeenCalledTimes(2);
  controller.dispose();
});

test('disposing suppresses late state changes, is idempotent, and still disposes if cancel throws', () => {
  const { controller, begin, callbacks, session, onChange } = fixture();
  controller.press();
  session.cancel.mockImplementationOnce(() => { throw Error('already closed'); });
  controller.dispose();
  controller.dispose();
  controller.press();
  callbacks[0]!('matched');
  expect(controller.getState()).toEqual({ step: 'idle', sequence: 1 });
  expect(begin).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(session.dispose).toHaveBeenCalledTimes(1);
  expect(jest.getTimerCount()).toBe(0);
});
