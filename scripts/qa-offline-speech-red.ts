import { createAndroidOfflinePracticeAdapter } from '../src/services/androidOfflinePracticeAdapter';
import type { AndroidOfflinePracticeModule } from '../src/services/androidOfflinePracticeAdapter';
import type { Context, Outcome } from '../src/services/spokenPractice';
import { createSpokenPracticeController } from '../src/services/spokenPracticeController';

export const redExercise = { prompt: 'Which word describes the ball?', choices: ['rolls', 'red', 'ball'] } as const;
type SampleSession = 'adult-sample-a' | 'adult-sample-b';
type Choice = (typeof redExercise.choices)[number];
type Attempt = { sample: number; bridgeId: string; finish: (value: Outcome) => void };

/** Manual-control synthetic QA only. Cannot look up or accept a real native module. */
export function createRedSpeechFixture() {
  let context: Context = { learner: 'adult-sample-a', foreground: true, consent: false, readiness: 'ready' };
  let tapped: Choice | undefined;
  let disposed = false;
  let starts = 0;
  let cancels = 0;
  let pending: Attempt | undefined;
  let retired: Attempt | undefined;
  const bridge: AndroidOfflinePracticeModule = {
    start(bridgeId) {
      return new Promise<Outcome>(finish => { pending = { sample: ++starts, bridgeId, finish }; });
    },
    cancel(bridgeId) {
      if (pending?.bridgeId !== bridgeId) return;
      retired?.finish('use-taps');
      retired = pending; // Permit one intentionally delayed result after cancellation.
      pending = undefined;
      cancels++;
    },
  };
  const controller = createSpokenPracticeController(createAndroidOfflinePracticeAdapter(bridge), context);
  function update(next: Context) {
    context = next;
    controller.updateContext(next);
  }
  return {
    snapshot() {
      const state = controller.getState();
      return {
        session: context.learner, consent: context.consent, foreground: context.foreground,
        listening: state.step === 'listening', outcome: state.step === 'idle' ? state.outcome : undefined,
        tapsAvailable: !disposed, tapResult: tapped === undefined ? undefined : tapped === 'red' ? 'matched' : 'try-again',
        activeSample: pending?.sample, syntheticStarts: starts, syntheticCancels: cancels,
      };
    },
    consent(allowed: boolean) { if (!disposed) update({ ...context, consent: allowed }); },
    foreground(isForeground: boolean) { if (!disposed) update({ ...context, foreground: isForeground }); },
    selectSession(session: SampleSession) {
      if (disposed || context.learner === session) return;
      tapped = undefined;
      update({ ...context, learner: session, consent: false });
    },
    start() { if (!disposed) { tapped = undefined; controller.press(); } },
    cancel() { controller.stop(); },
    tap(choice: Choice) {
      if (disposed) return;
      controller.stop();
      tapped = choice;
    },
    completeSyntheticAttempt(sample: number, result: 'accepted' | 'microphone-unavailable') {
      if (disposed) return false;
      let attempt: Attempt;
      if (pending?.sample === sample) { attempt = pending; pending = undefined; }
      else if (retired?.sample === sample) { attempt = retired; retired = undefined; }
      else return false;
      attempt.finish(result === 'accepted' ? 'matched' : 'use-taps');
      return true;
    },
    dispose() {
      disposed = true;
      tapped = undefined;
      controller.dispose();
      retired?.finish('use-taps');
      retired = undefined;
    },
  };
}
