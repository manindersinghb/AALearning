import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { AudioSource } from 'expo-audio';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import { AudioKey, audio } from '../data/content';
import { naturalNarration, naturalNarrationReady } from '../data/generatedNarration';
import { guideBank } from '../data/generatedGuideBank';
import { resolveGuideNarration } from '../data/voiceProfiles';
import type { GuideId } from '../data/model';
import { useLearning } from '../state/AppProvider';
import { releaseRecordingUrl } from './recordings';

const soundOffMessage = 'Sound is off. Tap the sound button to listen.';
type LessonAudio = {
  play: (key: AudioKey, guideOverride?: GuideId) => void;
  playCue: (key: string, guideOverride: GuideId, fallback?: AudioSource) => void;
  playSource: (source: AudioSource, guideOverride?: GuideId) => void;
  playUri: (uri: string) => void;
  stop: () => void;
  pause: () => void;
  resume: () => void;
  error: string | null;
  isPlaying: boolean;
  isPaused: boolean;
};
const Context = createContext<LessonAudio>({
  play: () => {}, playCue: () => {}, playSource: () => {}, playUri: () => {},
  stop: () => {}, pause: () => {}, resume: () => {}, error: null, isPlaying: false, isPaused: false,
});

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const { state } = useLearning();
  const guideId = state.profiles.find(profile => profile.id === state.activeProfileId)?.guideId;
  const activeGuide = guideId ?? 'pip';
  const current = useRef({ activeGuide, profileId: state.activeProfileId, sound: state.settings.sound });
  current.current = { activeGuide, profileId: state.activeProfileId, sound: state.settings.sound };
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [error, setError] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const paused = useRef(false);
  const objectUrl = useRef<string | null>(null);
  const playbackGuide = useRef<GuideId | null>(null);
  const playbackOwnerGuide = useRef<GuideId | null>(null);
  const playbackProfile = useRef<string | null>(null);
  const stop = () => {
    player.pause();
    paused.current = false;
    setIsPaused(false);
    playbackGuide.current = null;
    playbackOwnerGuide.current = null;
    playbackProfile.current = null;
    if (objectUrl.current) { releaseRecordingUrl(objectUrl.current); objectUrl.current = null; }
  };
  const pause = () => {
    if (state.activeProfileId !== current.current.profileId || activeGuide !== current.current.activeGuide) return;
    if (!player.playing || playbackProfile.current !== current.current.profileId) return;
    player.pause();
    paused.current = true;
    setIsPaused(true);
  };
  const resume = () => {
    if (state.activeProfileId !== current.current.profileId || activeGuide !== current.current.activeGuide) return;
    if (!paused.current || !current.current.sound || playbackProfile.current !== current.current.profileId ||
      playbackOwnerGuide.current !== current.current.activeGuide) return;
    try {
      player.play();
      paused.current = false;
      setIsPaused(false);
    } catch { setError('Tap the speaker to try playback again.'); }
  };
  const playSource = (source: AudioSource, speaker: GuideId = activeGuide) => {
    if (!state.settings.sound) { setError(soundOffMessage); return; }
    try {
      stop();
      setError(null);
      playbackGuide.current = speaker;
      playbackOwnerGuide.current = activeGuide;
      playbackProfile.current = state.activeProfileId;
      player.replace(source);
      player.play();
    } catch { setError('Tap the speaker to try playback again.'); }
  };
  const play = (key: string, guideOverride?: GuideId, fallback?: AudioSource) => {
    if (!state.settings.sound) { setError(soundOffMessage); return; }
    try {
      const selected = resolveGuideNarration<AudioSource>(key, { activeGuide, guideOverride, guideBank, sharedBank: naturalNarrationReady ? naturalNarration : {}, prototype: audio });
      if (__DEV__ && selected.kind !== 'guide') console.warn('[AA Learning] narration fallback', guideOverride ?? activeGuide, key, selected.kind);
      if (selected.source === undefined && fallback !== undefined) { playSource(fallback, guideOverride ?? activeGuide); return; }
      if (selected.source === undefined) { stop(); setError('This listening example is unavailable.'); return; }
      playSource(selected.source, guideOverride ?? activeGuide);
    } catch { setError('Tap the speaker to try playback again.'); }
  };
  const playUri = (uri: string) => {
    if (state.activeProfileId !== current.current.profileId || activeGuide !== current.current.activeGuide) { releaseRecordingUrl(uri); return; }
    if (!current.current.sound) { releaseRecordingUrl(uri); setError(soundOffMessage); return; }
    try {
      stop(); setError(null); objectUrl.current = uri; playbackGuide.current = activeGuide;
      playbackOwnerGuide.current = activeGuide; playbackProfile.current = state.activeProfileId;
      player.replace({ uri }); player.play();
    } catch { setError('This recording could not be played.'); }
  };
  useEffect(() => { void setAudioModeAsync({ playsInSilentMode: true }).catch(() => {}); }, []);
  useEffect(() => { if (status.error) setError('Playback was unavailable. Tap the speaker to try again.'); }, [status.error]);
  useEffect(() => {
    if (!state.settings.sound) stop();
    else setError(previous => previous === soundOffMessage ? null : previous);
  }, [state.settings.sound]);
  useEffect(() => { if (playbackProfile.current !== state.activeProfileId || playbackGuide.current !== activeGuide) stop(); }, [activeGuide, state.activeProfileId]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', next => { if (next !== 'active') stop(); });
    return () => { subscription.remove(); if (objectUrl.current) releaseRecordingUrl(objectUrl.current); };
  }, [player]);
  return <Context.Provider value={{ play, playCue: play, playSource, playUri, stop, pause, resume, error, isPlaying: status.playing, isPaused }}>{children}</Context.Provider>;
}
export function useLessonAudio() { return useContext(Context); }
