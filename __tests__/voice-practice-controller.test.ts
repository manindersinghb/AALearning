import { createVoicePracticeController } from '../src/services/useVoicePracticeController';
import type { VoiceCaptureSession, VoicePracticeContext } from '../src/services/useVoicePracticeTypes';

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};
const settle = async () => { for (let i = 0; i < 16; i++) await Promise.resolve(); };
function fixture() {
  let context: VoicePracticeContext = { profileId: 'qa-learner', wordId: 'apple', consent: true, storageAvailable: true, foreground: true };
  const session = { stop: jest.fn<Promise<string | null>, []>().mockResolvedValue('blob:qa-capture'), cancel: jest.fn<Promise<void>, []>().mockResolvedValue(undefined) };
  const dependencies = {
    capture: { begin: jest.fn<Promise<VoiceCaptureSession>, [AbortSignal, (() => void)?]>().mockResolvedValue(session) },
    context: () => context,
    keep: jest.fn<Promise<string>, [string, string]>().mockResolvedValue('idb:qa-saved'),
    discardTemporary: jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined),
    discardSaved: jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined),
    onSaved: jest.fn(), onChange: jest.fn(),
  };
  const controller = createVoicePracticeController(dependencies);
  return { controller, session, dependencies, update: (patch: Partial<VoicePracticeContext>) => { context = { ...context, ...patch }; controller.updateContext(); } };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('no consent or unavailable storage never acquires microphone; double presses share a synchronous lock', async () => {
  const f = fixture();
  f.update({ consent: false });
  f.controller.toggle();
  expect(f.dependencies.capture.begin).not.toHaveBeenCalled();
  expect(f.controller.getState()).toMatchObject({ canContinue: true, message: expect.stringContaining('grown-up') });
  f.update({ consent: true, storageAvailable: false });
  f.controller.toggle();
  expect(f.dependencies.capture.begin).not.toHaveBeenCalled();
  f.update({ storageAvailable: true });
  f.controller.toggle(); f.controller.toggle();
  expect(f.dependencies.capture.begin).toHaveBeenCalledTimes(1);
  await settle();
  f.controller.dispose(); await settle();
});

test.each<Partial<VoicePracticeContext>>([{ consent: false }, { foreground: false }, { storageAvailable: false }, { profileId: 'other-learner' }, { wordId: 'red' }])('context invalidation %j cancels pending setup, including a later return to foreground', async patch => {
  const f = fixture();
  const acquisition = deferred<VoiceCaptureSession>();
  f.dependencies.capture.begin.mockReturnValue(acquisition.promise);
  f.controller.toggle();
  f.update(patch);
  f.update({ foreground: true });
  expect(f.controller.getState()).toMatchObject({ busy: true, isRecording: false, canContinue: true });
  f.controller.toggle();
  expect(f.dependencies.capture.begin).toHaveBeenCalledTimes(1);
  acquisition.resolve(f.session); await settle();
  expect(f.session.cancel).toHaveBeenCalledTimes(1);
  expect(f.dependencies.keep).not.toHaveBeenCalled();
  expect(f.dependencies.onSaved).not.toHaveBeenCalled();
  expect(f.controller.getState()).toMatchObject({ busy: false, isRecording: false, canContinue: true });
});

test('explicit cancel allows taps and a word change while retaining acquisition lock until cleanup', async () => {
  const f = fixture(); const acquisition = deferred<VoiceCaptureSession>();
  f.dependencies.capture.begin.mockReturnValueOnce(acquisition.promise);
  f.controller.toggle(); f.controller.cancel();
  expect(f.controller.getState()).toMatchObject({ busy: true, canContinue: true });
  f.update({ wordId: 'red' });
  expect(f.controller.getState().message).toBeNull();
  f.controller.toggle();
  expect(f.dependencies.capture.begin).toHaveBeenCalledTimes(1);
  acquisition.resolve(f.session); await settle();
  expect(f.session.cancel).toHaveBeenCalledTimes(1);
  f.controller.toggle(); await settle();
  expect(f.dependencies.capture.begin).toHaveBeenCalledTimes(2);
  expect(f.controller.getState()).toMatchObject({ isRecording: true, busy: false, canContinue: false });
  f.controller.dispose(); await settle();
});

test('15 seconds stops and saves exactly one local clip for the captured learner and word', async () => {
  const f = fixture(); f.controller.toggle(); await settle();
  jest.advanceTimersByTime(14900);
  expect(f.controller.getState().durationMillis).toBe(14900);
  expect(f.session.stop).not.toHaveBeenCalled();
  jest.advanceTimersByTime(100); await settle();
  expect(f.session.stop).toHaveBeenCalledTimes(1);
  expect(f.dependencies.onSaved).toHaveBeenCalledWith(expect.objectContaining({ profileId: 'qa-learner', wordId: 'apple', uri: 'idb:qa-saved' }));
  expect(f.dependencies.onSaved).toHaveBeenCalledTimes(1);
  expect(f.dependencies.discardTemporary).toHaveBeenCalledWith('blob:qa-capture');
  expect(f.dependencies.discardSaved).not.toHaveBeenCalled();
  expect(f.controller.getState()).toMatchObject({ busy: false, canContinue: true, message: expect.stringContaining('saved here') });
});

test('cancel while stopping discards late temporary output and never retains it', async () => {
  const f = fixture(); const stopping = deferred<string | null>();
  f.session.stop.mockReturnValue(stopping.promise);
  f.controller.toggle(); await settle(); f.controller.toggle(); f.controller.cancel();
  expect(f.controller.getState()).toMatchObject({ busy: true, canContinue: true });
  stopping.resolve('blob:late'); await settle();
  expect(f.dependencies.keep).not.toHaveBeenCalled();
  expect(f.dependencies.discardTemporary).toHaveBeenCalledWith('blob:late');
  expect(f.dependencies.onSaved).not.toHaveBeenCalled();
});

test('consent removal while retention is pending deletes the late retained result without dispatching it', async () => {
  const f = fixture(); const retaining = deferred<string>();
  f.dependencies.keep.mockReturnValue(retaining.promise);
  f.controller.toggle(); await settle(); f.controller.toggle(); await settle();
  expect(f.dependencies.keep).toHaveBeenCalledTimes(1);
  f.update({ consent: false });
  retaining.resolve('idb:late'); await settle();
  expect(f.dependencies.discardSaved).toHaveBeenCalledWith('idb:late');
  expect(f.dependencies.discardTemporary).toHaveBeenCalledWith('blob:qa-capture');
  expect(f.dependencies.onSaved).not.toHaveBeenCalled();
});

test('unmount during pending setup rejects its result without publishing more state', async () => {
  const f = fixture(); const acquisition = deferred<VoiceCaptureSession>();
  f.dependencies.capture.begin.mockReturnValue(acquisition.promise);
  f.controller.toggle(); f.controller.dispose();
  const changes = f.dependencies.onChange.mock.calls.length;
  acquisition.resolve(f.session); await settle();
  expect(f.session.cancel).toHaveBeenCalledTimes(1);
  expect(f.dependencies.onChange).toHaveBeenCalledTimes(changes);
  expect(f.dependencies.onSaved).not.toHaveBeenCalled();
});

test('a cleanup failure blocks a new capture and reports the incomplete cleanup', async () => {
  const f = fixture(); f.session.cancel.mockRejectedValue(new Error('release failed'));
  f.controller.toggle(); await settle(); f.controller.cancel(); await settle();
  expect(f.controller.getState().message).toContain('cleanup could not be confirmed');
  f.update({ wordId: 'red' });
  expect(f.controller.getState().message).toContain('cleanup could not be confirmed');
  f.controller.toggle();
  expect(f.dependencies.capture.begin).toHaveBeenCalledTimes(1);
});

test('an unexpected capture end cancels immediately, keeps taps available, and never saves', async () => {
  const f = fixture(); f.controller.toggle(); await settle();
  f.dependencies.capture.begin.mock.calls[0]![1]!();
  expect(f.controller.getState()).toMatchObject({ canContinue: true, isRecording: false, message: expect.stringContaining('Recording stopped') });
  await settle();
  expect(f.session.cancel).toHaveBeenCalled();
  expect(f.dependencies.keep).not.toHaveBeenCalled();
  expect(f.dependencies.onSaved).not.toHaveBeenCalled();
});
