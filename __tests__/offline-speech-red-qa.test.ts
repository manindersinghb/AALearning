import { createRedSpeechFixture, redExercise } from '../scripts/qa-offline-speech-red';

const settle = async () => { await Promise.resolve(); await Promise.resolve(); };
const fixture = createRedSpeechFixture;
let qa: ReturnType<typeof fixture>;
beforeEach(() => { qa = fixture(); });
afterEach(() => { qa.dispose(); });

test('the fixed exercise offers taps without consent and only starts after an explicit press', async () => {
  expect(redExercise.choices).toContain('red');
  qa.start();
  await settle();
  expect(qa.snapshot()).toMatchObject({ outcome: 'use-taps', syntheticStarts: 0, tapsAvailable: true });
  qa.tap('rolls');
  expect(qa.snapshot().tapResult).toBe('try-again');
  qa.tap('red');
  expect(qa.snapshot().tapResult).toBe('matched');
  qa.consent(true);
  await settle();
  expect(qa.snapshot().syntheticStarts).toBe(0);
  qa.start();
  await settle();
  expect(qa.snapshot()).toMatchObject({ activeSample: 1, listening: true, syntheticStarts: 1 });
});

test('unavailable synthetic microphone offers taps; retry accepts only a bounded result', async () => {
  qa.consent(true);
  qa.start();
  await settle();
  expect(qa.completeSyntheticAttempt(1, 'microphone-unavailable')).toBe(true);
  await settle();
  expect(qa.snapshot()).toMatchObject({ outcome: 'use-taps', listening: false, tapsAvailable: true });
  qa.tap('red');
  expect(qa.snapshot().tapResult).toBe('matched');
  qa.start();
  await settle();
  expect(qa.completeSyntheticAttempt(2, 'accepted')).toBe(true);
  await settle();
  expect(qa.snapshot()).toMatchObject({ outcome: 'matched', listening: false, tapsAvailable: true });
});

test('session switch cancels A, resets consent and taps, and rejects its delayed completion during B', async () => {
  qa.consent(true);
  qa.start();
  await settle();
  qa.selectSession('adult-sample-b');
  expect(qa.snapshot()).toMatchObject({ session: 'adult-sample-b', consent: false, listening: false, syntheticCancels: 1, outcome: undefined, tapResult: undefined });
  qa.start();
  expect(qa.snapshot().syntheticStarts).toBe(1);
  qa.consent(true);
  qa.start();
  await settle();
  expect(qa.completeSyntheticAttempt(1, 'accepted')).toBe(true);
  await settle();
  expect(qa.snapshot()).toMatchObject({ activeSample: 2, listening: true, outcome: undefined });
  qa.cancel();
  expect(qa.completeSyntheticAttempt(2, 'accepted')).toBe(true);
  await settle();
  expect(qa.snapshot()).toMatchObject({ listening: false, outcome: undefined, syntheticCancels: 2 });
  qa.tap('red');
  qa.selectSession('adult-sample-a');
  expect(qa.snapshot()).toMatchObject({ consent: false, tapResult: undefined });
});

test('cancel before synthetic start dispatch, background and tap takeover never deliver a match', async () => {
  qa.consent(true);
  qa.start();
  qa.cancel();
  await settle();
  expect(qa.snapshot().syntheticStarts).toBe(0);
  qa.start();
  await settle();
  qa.foreground(false);
  expect(qa.completeSyntheticAttempt(1, 'accepted')).toBe(true);
  await settle();
  expect(qa.snapshot()).toMatchObject({ listening: false, outcome: undefined, syntheticCancels: 1 });
  qa.foreground(true);
  qa.start();
  await settle();
  qa.tap('ball');
  expect(qa.completeSyntheticAttempt(2, 'accepted')).toBe(true);
  await settle();
  expect(qa.snapshot()).toMatchObject({ listening: false, outcome: undefined, syntheticCancels: 2, tapResult: 'try-again' });
});
