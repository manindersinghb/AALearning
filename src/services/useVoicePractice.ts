import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { keepRecording, deleteRecordingFile, discardTemporaryRecording } from './recordings';
import { useVoicePracticeCapture } from './useVoicePracticeCapture';
import { createVoicePracticeController } from './useVoicePracticeController';
import { initialVoicePractice } from './useVoicePracticeTypes';
import type { VoicePracticeContext, VoicePracticeOptions } from './useVoicePracticeTypes';

export function useVoicePractice(options: VoicePracticeOptions) {
  const capture = useVoicePracticeCapture();
  const [state, setState] = useState(initialVoicePractice);
  const foreground = useRef(AppState.currentState === 'active');
  const latest = useRef(options);
  latest.current = options;
  const context = useRef<VoicePracticeContext>({ ...options, foreground: foreground.current });
  context.current = { ...options, foreground: foreground.current };
  const controller = useRef<ReturnType<typeof createVoicePracticeController> | null>(null);

  useEffect(() => {
    const instance = createVoicePracticeController({
      capture, context: () => context.current, keep: keepRecording,
      discardTemporary: discardTemporaryRecording, discardSaved: deleteRecordingFile,
      onSaved: recording => latest.current.onSaved(recording), onChange: setState,
    });
    controller.current = instance;
    const subscription = AppState.addEventListener('change', next => {
      foreground.current = next === 'active';
      context.current = { ...context.current, foreground: foreground.current };
      instance.updateContext();
    });
    return () => { subscription.remove(); instance.dispose(); if (controller.current === instance) controller.current = null; };
  }, [capture]);
  useLayoutEffect(() => { controller.current?.updateContext(); }, [options.profileId, options.wordId, options.consent, options.storageAvailable]);

  return { ...state, toggle: () => controller.current?.toggle(), cancel: () => controller.current?.cancel() };
}
