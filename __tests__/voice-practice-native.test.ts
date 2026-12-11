import { createNativeVoiceCapture } from '../src/services/useVoicePracticeCapture';
import { setAudioModeAsync } from 'expo-audio';
import { discardTemporaryRecording } from '../src/services/recordings';

const mockPermission = jest.fn();
jest.mock('expo-audio', () => ({
  AudioModule: { requestRecordingPermissionsAsync: () => mockPermission() },
  RecordingPresets: { HIGH_QUALITY: {} }, setAudioModeAsync: jest.fn().mockResolvedValue(undefined), useAudioRecorder: jest.fn(),
}));
jest.mock('../src/services/recordings', () => ({ discardTemporaryRecording: jest.fn().mockResolvedValue(undefined) }));
const deferred = <T,>() => { let resolve!: (value: T) => void; const promise = new Promise<T>(yes => { resolve = yes; }); return { promise, resolve }; };
const settle = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
function recorder() {
  return {
    uri: 'file:///qa-cache/Audio/synthetic.m4a',
    getStatus: jest.fn(() => ({ canRecord: true })),
    record: jest.fn(), stop: jest.fn().mockResolvedValue(undefined), prepareToRecordAsync: jest.fn().mockResolvedValue(undefined),
  };
}
beforeEach(() => { jest.clearAllMocks(); mockPermission.mockResolvedValue({ granted: true }); });

test('cancel during permission prevents preparation; a remounted capture remains blocked until it settles', async () => {
  const permission = deferred<{ granted: boolean }>(); mockPermission.mockReturnValueOnce(permission.promise);
  const first = recorder(), second = recorder(); const abort = new AbortController();
  const pending = createNativeVoiceCapture(first as any).begin(abort.signal);
  abort.abort();
  await expect(createNativeVoiceCapture(second as any).begin(new AbortController().signal)).rejects.toThrow('still finishing');
  expect(mockPermission).toHaveBeenCalledTimes(1);
  permission.resolve({ granted: true }); await expect(pending).rejects.toThrow('canceled');
  expect(first.prepareToRecordAsync).not.toHaveBeenCalled();
  expect(first.record).not.toHaveBeenCalled();
  const current = await createNativeVoiceCapture(second as any).begin(new AbortController().signal);
  await current.cancel();
});

test('closing during preparation disposes prepared resources without starting and before a new native capture can begin', async () => {
  const preparation = deferred<void>(); const first = recorder(); first.prepareToRecordAsync.mockReturnValue(preparation.promise);
  const abort = new AbortController(); const pending = createNativeVoiceCapture(first as any).begin(abort.signal);
  await settle(); expect(first.prepareToRecordAsync).toHaveBeenCalledTimes(1);
  abort.abort();
  const second = recorder();
  await expect(createNativeVoiceCapture(second as any).begin(new AbortController().signal)).rejects.toThrow('still finishing');
  preparation.resolve(); await expect(pending).rejects.toThrow('canceled');
  expect(first.record).not.toHaveBeenCalled();
  expect(first.stop).toHaveBeenCalledTimes(1);
  expect(discardTemporaryRecording).toHaveBeenCalledWith(first.uri);
  expect(setAudioModeAsync).toHaveBeenLastCalledWith({ allowsRecording: false });
  const current = await createNativeVoiceCapture(second as any).begin(new AbortController().signal);
  expect(second.record).toHaveBeenCalledWith({ forDuration: 15 });
  // Old cleanup is already settled and cannot turn off this new recording.
  expect(setAudioModeAsync).toHaveBeenLastCalledWith({ allowsRecording: true, playsInSilentMode: true });
  await current.cancel();
});

test('normal stop and abort share one stop task, while canceled native output is discarded', async () => {
  const native = recorder(); const stopping = deferred<void>(); native.stop.mockReturnValue(stopping.promise);
  const abort = new AbortController(); const session = await createNativeVoiceCapture(native as any).begin(abort.signal);
  const saving = session.stop(); abort.abort(); const cancellation = session.cancel();
  stopping.resolve(); await expect(saving).resolves.toBeNull(); await cancellation;
  expect(native.stop).toHaveBeenCalledTimes(1);
  expect(discardTemporaryRecording).toHaveBeenCalledWith(native.uri);
  expect(setAudioModeAsync).toHaveBeenLastCalledWith({ allowsRecording: false });
});

test('denied permission never prepares or starts and releases its native acquisition lease', async () => {
  const native = recorder(); mockPermission.mockResolvedValueOnce({ granted: false });
  await expect(createNativeVoiceCapture(native as any).begin(new AbortController().signal)).rejects.toThrow('unavailable');
  expect(native.prepareToRecordAsync).not.toHaveBeenCalled(); expect(native.record).not.toHaveBeenCalled();
  const current = await createNativeVoiceCapture(recorder() as any).begin(new AbortController().signal);
  await current.cancel();
});

test('an unconfirmed native audio-mode release blocks a remounted factory until reload', async () => {
  const session = await createNativeVoiceCapture(recorder() as any).begin(new AbortController().signal);
  jest.mocked(setAudioModeAsync).mockRejectedValueOnce(new Error('mode release failed'));
  await expect(session.cancel()).rejects.toThrow();
  const calls = mockPermission.mock.calls.length;
  await expect(createNativeVoiceCapture(recorder() as any).begin(new AbortController().signal)).rejects.toThrow();
  expect(mockPermission).toHaveBeenCalledTimes(calls);
});
