// The platform recognizer must expose an outcome, never text or audio.
export type Outcome = 'matched' | 'use-taps';
export type Context = { learner: string; consent: boolean; foreground: boolean; readiness: 'ready' | 'unavailable' | 'unknown' };
export type Attempt = { id: number; learner: string };
export type Practice =
  | { step: 'idle'; sequence: number; outcome?: Outcome }
  | { step: 'listening'; sequence: number; attempt: Attempt };
export type Action =
  | { type: 'press' | 'context'; context: Context }
  | { type: 'dismiss' }
  | { type: 'timeout'; attempt: Attempt }
  | { type: 'result'; attempt: Attempt; context: Context; result: Outcome };
export const initialPractice: Practice = { step: 'idle', sequence: 0 };
const eligible = (c: Context) => !!c.learner && c.consent && c.foreground && c.readiness === 'ready';

export function reducePractice(s: Practice, a: Action): Practice {
  const idle = (outcome?: Outcome): Practice => outcome
    ? { step: 'idle', sequence: s.sequence, outcome } : { step: 'idle', sequence: s.sequence };
  switch (a.type) {
    case 'dismiss': return idle();
    case 'context': return s.step === 'listening' && eligible(a.context) && s.attempt.learner === a.context.learner ? s : idle();
    case 'press': {
      if (!eligible(a.context)) return idle('use-taps');
      if (s.step === 'listening' && s.attempt.learner === a.context.learner) return s;
      const id = s.sequence + 1;
      return { step: 'listening', sequence: id, attempt: { id, learner: a.context.learner } };
    }
    case 'timeout':
    case 'result': {
      if (s.step !== 'listening' || s.attempt.id !== a.attempt.id || s.attempt.learner !== a.attempt.learner) return s;
      if (a.type === 'timeout') return idle('use-taps');
      if (!eligible(a.context) || s.attempt.learner !== a.context.learner) return idle();
      return idle(a.result === 'matched' ? 'matched' : 'use-taps');
    }
  }
}
