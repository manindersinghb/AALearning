import { initialPractice, reducePractice, type Context } from '../src/services/spokenPractice';

const ready: Context = { learner: 'qa-a', consent: true, foreground: true, readiness: 'ready' };
function start() {
  const active = reducePractice(initialPractice, { type: 'press', context: ready });
  if (active.step !== 'listening') throw Error('Expected a synthetic attempt');
  return active;
}
test.each([
  { ...ready, consent: false }, { ...ready, foreground: false },
  { ...ready, readiness: 'unknown' as const }, { ...ready, readiness: 'unavailable' as const },
])('requires consent, foreground and verified readiness', context => {
  expect(reducePractice(initialPractice, { type: 'press', context }))
    .toEqual({ step: 'idle', sequence: 0, outcome: 'use-taps' });
});
test.each([{ ...ready, learner: 'qa-b' }, { ...ready, consent: false }, { ...ready, foreground: false }])(
  'drops recognition as soon as learner, consent or visibility changes', context => {
    const active = start();
    const stopped = reducePractice(active, { type: 'context', context });
    expect(stopped).toEqual({ step: 'idle', sequence: 1 });
    expect(reducePractice(stopped, { type: 'result', attempt: active.attempt, context: ready, result: 'matched' })).toBe(stopped);
    expect(reducePractice(active, { type: 'result', attempt: active.attempt, context, result: 'matched' })).toEqual(stopped);
  },
);
test('uses taps on timeout and discards stale callbacks after retry', () => {
  const old = start();
  expect(reducePractice(old, { type: 'press', context: ready })).toBe(old);
  const expired = reducePractice(old, { type: 'timeout', attempt: old.attempt });
  expect(expired).toEqual({ step: 'idle', sequence: 1, outcome: 'use-taps' });
  const next = reducePractice(expired, { type: 'press', context: ready });
  expect(reducePractice(next, { type: 'result', attempt: old.attempt, context: ready, result: 'matched' })).toBe(next);
});
test('only stores the bounded match outcome', () => {
  const active = start();
  expect(reducePractice(active, { type: 'result', attempt: active.attempt, context: ready, result: 'matched' }))
    .toEqual({ step: 'idle', sequence: 1, outcome: 'matched' });
  expect(reducePractice(active, { type: 'dismiss' })).toEqual({ step: 'idle', sequence: 1 });
});
