import type { PracticeRecording } from '../data/model';
import { initialVoicePractice, VoiceCaptureCleanupError } from './useVoicePracticeTypes';
import type { VoiceCaptureFactory, VoiceCaptureSession, VoicePracticeContext, VoicePracticeState } from './useVoicePracticeTypes';

type Run = {
  owner: Pick<VoicePracticeContext, 'profileId' | 'wordId'>;
  abort: AbortController;
  phase: 'acquiring' | 'recording' | 'saving' | 'canceling';
  canceled: boolean;
  session?: VoiceCaptureSession;
  startedAt?: number;
  timer?: ReturnType<typeof setTimeout>;
  ticker?: ReturnType<typeof setInterval>;
};
type Dependencies = {
  capture: VoiceCaptureFactory;
  context: () => VoicePracticeContext;
  keep: (uri: string, id: string) => Promise<string>;
  discardTemporary: (uri: string) => Promise<void>;
  discardSaved: (uri: string) => Promise<void>;
  onSaved: (recording: PracticeRecording) => void;
  onChange: (state: VoicePracticeState) => void;
};
const eligible = (context: VoicePracticeContext) => !!context.profileId && !!context.wordId
  && context.consent && context.foreground && context.storageAvailable;
const cleanupMessage = 'Recording cleanup could not be confirmed. Close this activity and check the device microphone indicator before trying again.';

/** One bounded local capture at a time, with ownership rechecked across every await. */
export function createVoicePracticeController(deps: Dependencies) {
  let state = initialVoicePractice;
  let active: Run | undefined;
  let disposed = false;
  let releaseFailed = false;
  let owner = { profileId: deps.context().profileId, wordId: deps.context().wordId };
  const publish = (patch: Partial<VoicePracticeState>) => {
    state = { ...state, ...patch };
    if (!disposed) deps.onChange(state);
  };
  const valid = (run: Run) => {
    const context = deps.context();
    return !disposed && active === run && !run.canceled && eligible(context)
      && context.profileId === run.owner.profileId && context.wordId === run.owner.wordId;
  };
  const clearTimers = (run: Run) => { clearTimeout(run.timer); clearInterval(run.ticker); };
  const cleanupFailure = () => {
    releaseFailed = true;
    publish({ message: cleanupMessage });
  };
  const finish = (run: Run) => {
    clearTimers(run);
    if (active !== run) return;
    active = undefined;
    publish({ busy: false, isRecording: false, durationMillis: 0, canContinue: true });
  };
  const discard = async (uri: string, saved = false) => {
    try { await (saved ? deps.discardSaved(uri) : deps.discardTemporary(uri)); }
    catch { cleanupFailure(); }
  };
  async function cancelSession(run: Run) {
    try { await run.session?.cancel(); } catch { cleanupFailure(); }
  }
  function cancel(message: string | null = 'Recording canceled. You can still listen and repeat.') {
    const run = active;
    if (!run) return;
    run.canceled = true;
    run.abort.abort();
    clearTimers(run);
    publish({ busy: true, isRecording: false, durationMillis: 0, message: releaseFailed ? cleanupMessage : message, canContinue: true });
    // Acquisition/save own their pending promise and retain the lock until it settles.
    if (run.phase === 'recording') {
      run.phase = 'canceling';
      void cancelSession(run).finally(() => finish(run));
    }
  }
  async function save(run: Run) {
    if (active !== run || run.phase !== 'recording') return;
    if (!valid(run)) { cancel(); return; }
    run.phase = 'saving';
    clearTimers(run);
    publish({ busy: true, isRecording: false });
    let temporary: string | null = null;
    let retained: string | null = null;
    try {
      temporary = await run.session!.stop();
      if (!temporary) throw new Error('No audio was captured.');
      if (!valid(run)) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      retained = await deps.keep(temporary, id);
      if (!valid(run)) return;
      deps.onSaved({ id, profileId: run.owner.profileId, wordId: run.owner.wordId, uri: retained, createdAt: new Date().toISOString() });
      retained = null; // The successful callback now owns the retained recording.
      publish({ message: 'Your practice is saved here. Play it back and listen together.' });
    } catch {
      if (valid(run)) publish({ message: 'Recording could not be saved. You can keep listening and repeating.' });
      await cancelSession(run);
    } finally {
      if (retained) await discard(retained, true);
      if (temporary) await discard(temporary);
      finish(run);
    }
  }
  async function start(run: Run) {
    try {
      run.session = await deps.capture.begin(run.abort.signal, () => {
        if (active === run && (run.phase === 'acquiring' || run.phase === 'recording')) cancel('Recording stopped. You can still listen and repeat.');
      });
      if (!valid(run)) { await cancelSession(run); return; }
      run.phase = 'recording';
      run.startedAt = Date.now();
      publish({ busy: false, isRecording: true, durationMillis: 0 });
      run.ticker = setInterval(() => {
        if (!valid(run)) { cancel(); return; }
        publish({ durationMillis: Math.min(15000, Date.now() - run.startedAt!) });
      }, 100);
      run.timer = setTimeout(() => { void save(run); }, 15000);
    } catch (error) {
      if (error instanceof VoiceCaptureCleanupError) cleanupFailure();
      else if (valid(run)) publish({ message: 'Microphone access was unavailable. Listening and repeating still work. A grown-up can check device or browser permissions.' });
    } finally {
      if (run.phase !== 'recording') finish(run);
    }
  }
  return {
    getState: () => state,
    toggle() {
      if (disposed || releaseFailed) return;
      if (active) { if (active.phase === 'recording') void save(active); return; }
      const context = deps.context();
      if (!context.consent) { publish({ message: 'A grown-up needs to allow recording first. You can still listen and say the word.' }); return; }
      if (!eligible(context)) { publish({ message: 'Recording is unavailable right now. You can still listen and repeat.' }); return; }
      const run: Run = { owner: { profileId: context.profileId, wordId: context.wordId }, abort: new AbortController(), canceled: false, phase: 'acquiring' };
      active = run; // Synchronous lock also rejects a second press before React renders.
      publish({ busy: true, isRecording: false, durationMillis: 0, message: null, canContinue: false });
      void start(run);
    },
    cancel: () => cancel(),
    updateContext() {
      const context = deps.context();
      const changedOwner = context.profileId !== owner.profileId || context.wordId !== owner.wordId;
      owner = { profileId: context.profileId, wordId: context.wordId };
      if (active && (!eligible(context) || changedOwner)) cancel(changedOwner ? null : 'Recording stopped. You can still listen and repeat.');
      else if (changedOwner) publish({ message: releaseFailed ? cleanupMessage : null });
    },
    dispose() { disposed = true; cancel(null); },
  };
}
