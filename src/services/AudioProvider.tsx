import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import { AudioKey, audio } from '../data/content';
import { naturalNarration, naturalNarrationReady } from '../data/generatedNarration';
import { narratorForGuide, resolveNarration } from '../data/voiceProfiles';
import type { NarratorId } from '../data/voiceProfiles';
import type { GuideId } from '../data/model';
import { useLearning } from '../state/AppProvider';
import { releaseRecordingUrl } from './recordings';
const Context = createContext<{ play: (key: AudioKey, guideOverride?: GuideId) => void; playUri: (uri: string) => void; stop: () => void; error: string | null; isPlaying: boolean }>({ play: () => {}, playUri: () => {}, stop: () => {}, error: null, isPlaying: false });
export function AudioProvider({ children }: { children: React.ReactNode }) {
  const { state } = useLearning();
  const guideId = state.profiles.find(profile => profile.id === state.activeProfileId)?.guideId;
  const narrator = narratorForGuide(guideId);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [error, setError] = useState<string | null>(null);
  const objectUrl = useRef<string | null>(null);
  const playbackNarrator = useRef<NarratorId | null>(null);
  const playbackProfile = useRef<string | null>(null);
  const stop = () => { player.pause(); playbackNarrator.current = null; playbackProfile.current = null; if (objectUrl.current) { releaseRecordingUrl(objectUrl.current); objectUrl.current = null; } };
  const play = (key: AudioKey, guideOverride?: GuideId) => {
    if (!state.settings.sound) { setError('Sound is off. Tap the sound button to listen.'); return; }
    try {
      stop(); setError(null);
      const selectedNarrator = guideOverride ? narratorForGuide(guideOverride) : narrator;
      const selected = resolveNarration(key, selectedNarrator, naturalNarrationReady ? naturalNarration : {}, audio);
      if (selected.source === undefined) { setError('This listening example is unavailable.'); return; }
      playbackNarrator.current = selectedNarrator; playbackProfile.current = state.activeProfileId;
      player.replace(selected.source); player.play();
    } catch { setError('Tap the speaker to try playback again.'); }
  };
  const playUri = (uri: string) => {
    if (!state.settings.sound) { releaseRecordingUrl(uri); setError('Sound is off. Tap the sound button to listen.'); return; }
    try { stop(); setError(null); objectUrl.current = uri; player.replace({ uri }); player.play(); } catch { setError('This recording could not be played.'); }
  };
  useEffect(() => { void setAudioModeAsync({ playsInSilentMode: true }).catch(() => {}); }, []);
  useEffect(() => { if (status.error) setError('Playback was unavailable. Tap the speaker to try again.'); }, [status.error]);
  useEffect(() => { if (!state.settings.sound) stop(); }, [state.settings.sound]);
  useEffect(() => { if (playbackNarrator.current !== narrator || playbackProfile.current !== state.activeProfileId) stop(); }, [narrator, state.activeProfileId]);
  useEffect(() => { const subscription = AppState.addEventListener('change', next => { if (next !== 'active') stop(); }); return () => { subscription.remove(); if (objectUrl.current) releaseRecordingUrl(objectUrl.current); }; }, [player]);
  return <Context.Provider value={{ play, playUri, stop, error, isPlaying: status.playing }}>{children}</Context.Provider>;
}
export function useLessonAudio() { return useContext(Context); }
