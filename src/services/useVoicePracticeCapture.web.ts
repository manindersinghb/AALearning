import { useMemo } from 'react';
import { VoiceCaptureCleanupError } from './useVoicePracticeTypes';
import type { VoiceCaptureFactory, VoiceCaptureSession } from './useVoicePracticeTypes';

type WebCaptureEnvironment = {
  acquire: () => Promise<MediaStream>;
  recorder: (stream: MediaStream) => MediaRecorder;
  objectUrl: (blob: Blob) => string;
  revokeUrl: (uri: string) => void;
};
let browserCleanupFailed = false;

/** Own the stream directly: canceling a prepared capture never starts MediaRecorder. */
export function createWebVoiceCapture(environment: WebCaptureEnvironment): VoiceCaptureFactory {
  return { async begin(signal, onUnexpectedEnd) {
    if (browserCleanupFailed) throw new VoiceCaptureCleanupError();
    if (signal.aborted) throw new Error('Recording canceled.');
    const stream = await environment.acquire();
    let releaseFailed = false;
    const release = () => {
      for (const track of stream.getTracks()) {
        try { track.stop(); } catch { releaseFailed = browserCleanupFailed = true; }
      }
    };
    if (signal.aborted) {
      release();
      if (releaseFailed) throw new VoiceCaptureCleanupError('Microphone release could not be confirmed.');
      throw new Error('Recording canceled.');
    }
    let recorder: MediaRecorder;
    try { recorder = environment.recorder(stream); }
    catch (error) { release(); if (releaseFailed) throw new VoiceCaptureCleanupError(); throw error; }
    const chunks: Blob[] = [];
    let discarded = false;
    let finished = false;
    let output: string | null = null;
    let requestedStop = false;
    let finishTimer: ReturnType<typeof setTimeout> | undefined;
    let resolveStop!: (uri: string | null) => void;
    const stopped = new Promise<string | null>(resolve => { resolveStop = resolve; });
    const cleanup = () => {
      clearTimeout(finishTimer);
      release();
      recorder.removeEventListener('dataavailable', onData);
      recorder.removeEventListener('stop', onStop);
      recorder.removeEventListener('error', onError);
      signal.removeEventListener('abort', onAbort);
    };
    const settle = () => {
      if (finished) return;
      finished = true;
      cleanup();
      if (!discarded && !releaseFailed) try {
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size) output = environment.objectUrl(blob);
      } catch { output = null; }
      chunks.length = 0;
      resolveStop(output);
    };
    const onData = (event: BlobEvent) => { if (!discarded && event.data.size) chunks.push(event.data); };
    const onStop = () => {
      const unexpected = !requestedStop;
      if (unexpected) discarded = true;
      settle();
      if (unexpected) onUnexpectedEnd?.();
    };
    const requestStop = () => {
      if (requestedStop || finished) { release(); return; }
      requestedStop = true;
      if (recorder.state === 'inactive') { settle(); return; }
      // A missing stop event discards output; microphone release does not depend on it.
      finishTimer = setTimeout(() => { discarded = true; settle(); }, 2000);
      try { recorder.stop(); } catch { discarded = true; settle(); }
      finally { release(); }
    };
    const onError = () => { discarded = true; requestStop(); settle(); onUnexpectedEnd?.(); };
    const onAbort = () => {
      discarded = true;
      release();
      if (output) { environment.revokeUrl(output); output = null; }
      requestStop();
    };
    recorder.addEventListener('dataavailable', onData);
    recorder.addEventListener('stop', onStop);
    recorder.addEventListener('error', onError);
    signal.addEventListener('abort', onAbort, { once: true });
    if (signal.aborted) { onAbort(); if (releaseFailed) throw new VoiceCaptureCleanupError(); throw new Error('Recording canceled.'); }
    try { recorder.start(); }
    catch (error) { discarded = true; settle(); if (releaseFailed) throw new VoiceCaptureCleanupError(); throw error; }
    const session: VoiceCaptureSession = {
      async stop() { requestStop(); const uri = await stopped; if (releaseFailed) throw new VoiceCaptureCleanupError(); return discarded ? null : uri; },
      async cancel() {
        onAbort();
        await stopped;
        if (releaseFailed) throw new VoiceCaptureCleanupError();
      },
    };
    return session;
  } };
}

export function useVoicePracticeCapture(): VoiceCaptureFactory {
  return useMemo(() => createWebVoiceCapture({
    acquire: async () => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new Error('Local recording is unavailable.');
      return navigator.mediaDevices.getUserMedia({ audio: true });
    },
    recorder: stream => new MediaRecorder(stream),
    objectUrl: blob => URL.createObjectURL(blob), revokeUrl: uri => URL.revokeObjectURL(uri),
  }), []);
}
