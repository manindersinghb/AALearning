import { useMemo } from 'react';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import type { AudioRecorder } from 'expo-audio';
import { discardTemporaryRecording } from './recordings';
import { VoiceCaptureCleanupError } from './useVoicePracticeTypes';
import type { VoiceCaptureFactory, VoiceCaptureSession } from './useVoicePracticeTypes';

// A remounted activity must not acquire while a canceled native preparation settles.
let nativeLease: symbol | null = null;
let nativeCleanupFailed = false;
type NativeRecorder = Pick<AudioRecorder, 'uri' | 'getStatus' | 'record' | 'stop' | 'prepareToRecordAsync'>;

export function createNativeVoiceCapture(recorder: NativeRecorder): VoiceCaptureFactory {
  return { async begin(signal: AbortSignal) {
    if (nativeCleanupFailed) throw new VoiceCaptureCleanupError();
    if (nativeLease) throw new Error('Previous recording is still finishing.');
    const lease = Symbol('local-capture');
    nativeLease = lease;
    const unlock = () => { if (nativeLease === lease && !nativeCleanupFailed) nativeLease = null; };
    const failedRelease = () => { nativeCleanupFailed = true; return new VoiceCaptureCleanupError(); };
    let preparationAttempted = false;
    let modeEnabled = false;
    let canceled = false;
    let temporary: string | null = null;
    let stopTask: Promise<string | null> | null = null;
    const modeOff = async () => {
      if (!modeEnabled) return;
      modeEnabled = false;
      try { await setAudioModeAsync({ allowsRecording: false }); }
      catch { throw failedRelease(); }
    };
    const releasePrepared = async () => {
      let failure = false;
      if (preparationAttempted) {
        preparationAttempted = false;
        // Android's stop always releases in finally, including prepared-only stop errors.
        try { await recorder.stop(); } catch { /* Prepared-only stop may report no captured data. */ }
        try { if (recorder.uri) await discardTemporaryRecording(recorder.uri); } catch { failure = true; }
      }
      try { await modeOff(); } catch { failure = true; }
      if (failure) throw failedRelease();
    };
    const assertLive = () => { if (signal.aborted) throw new Error('Recording canceled.'); };
    try {
      assertLive();
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      assertLive();
      if (!permission.granted) throw new Error('Microphone access was unavailable.');
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      modeEnabled = true;
      assertLive();
      preparationAttempted = true;
      await recorder.prepareToRecordAsync();
      assertLive();
      recorder.record({ forDuration: 15 });
    } catch (error) {
      try { await releasePrepared(); } catch { throw failedRelease(); }
      unlock();
      throw error;
    }
    const stop = () => {
      if (!stopTask) stopTask = (async () => {
        try {
          // The native duration limit can finish before the JavaScript timer runs.
          if (recorder.getStatus().canRecord) await recorder.stop();
          preparationAttempted = false;
          temporary = recorder.uri;
          await modeOff();
          return temporary;
        } catch (error) { await releasePrepared(); throw error; }
        finally { unlock(); }
      })();
      return stopTask;
    };
    const cancel = async () => {
      canceled = true;
      signal.removeEventListener('abort', onAbort);
      try { await stop(); } finally {
        if (temporary) { await discardTemporaryRecording(temporary); temporary = null; }
      }
    };
    const onAbort = () => { void cancel().catch(() => {}); };
    signal.addEventListener('abort', onAbort, { once: true });
    const session: VoiceCaptureSession = {
      async stop() {
        const uri = await stop();
        signal.removeEventListener('abort', onAbort);
        return canceled ? null : uri;
      },
      cancel,
    };
    if (signal.aborted) { await cancel(); throw new Error('Recording canceled.'); }
    return session;
  } };
}

/** Native Expo remains optional; on-device microphone behavior still needs device QA. */
export function useVoicePracticeCapture(): VoiceCaptureFactory {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  return useMemo(() => createNativeVoiceCapture(recorder), [recorder]);
}
