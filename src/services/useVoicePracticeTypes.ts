import type { PracticeRecording } from '../data/model';

export type VoicePracticeContext = {
  profileId: string;
  wordId: string;
  consent: boolean;
  storageAvailable: boolean;
  foreground: boolean;
};
export type VoicePracticeState = {
  busy: boolean;
  isRecording: boolean;
  durationMillis: number;
  message: string | null;
  canContinue: boolean;
};
export type VoicePracticeOptions = Omit<VoicePracticeContext, 'foreground'> & {
  onSaved: (recording: PracticeRecording) => void;
};
/** A driver owns all acquired microphone resources, including late setup results. */
export interface VoiceCaptureSession {
  stop(): Promise<string | null>;
  cancel(): Promise<void>;
}
export interface VoiceCaptureFactory {
  begin(signal: AbortSignal, onUnexpectedEnd?: () => void): Promise<VoiceCaptureSession>;
}

export const initialVoicePractice: VoicePracticeState = {
  busy: false, isRecording: false, durationMillis: 0, message: null, canContinue: true,
};
export class VoiceCaptureCleanupError extends Error {}
