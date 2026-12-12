import React, { useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { AudioKey, words } from '../../data/content';
import { usage, usageNarrationCue } from '../../data/usage';
import { useLearning } from '../../state/AppProvider';
import { useLessonAudio } from '../../services/AudioProvider';
import { recordingUrl, releaseRecordingUrl } from '../../services/recordings';
import { useVoicePractice } from '../../services/useVoicePractice';
import { Button, Heading, Label, Tag } from '../../ui/Primitives';
import { Icon } from '../../ui/Icon';
import { colors, fonts } from '../../ui/theme';
import { GuideFeedback } from '../../ui/GuideFeedback';

export function EnglishActivity({ phrases, singleWordId, wordIds, onComplete, onParent }: { phrases: boolean; singleWordId?: string; wordIds?: string[]; onComplete: () => void; onParent: () => void }) {
  const { state, dispatch, error: storageError } = useLearning();
  const { play, playUri, stop, error: audioError } = useLessonAudio();
  const profile = state.profiles.find(p => p.id === state.activeProfileId)!;
  const lesson = singleWordId ? words.filter(w => w.id === singleWordId) : wordIds ? wordIds.map(id => words.find(w => w.id === id)!).filter(Boolean) : words.filter(w => w.phrase === phrases).slice(0, profile.age < 4 ? 3 : 10);
  const practiceSession = useRef(`${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const [index, setIndex] = useState(0);
  const word = lesson[index]!;
  const [playbackMessage, setPlaybackMessage] = useState<string | null>(null);
  const consent = state.settings.recordingConsent[state.activeProfileId] === true;
  const recording = useVoicePractice({ profileId: profile.id, wordId: word.id, consent, storageAvailable: !storageError,
    onSaved: saved => dispatch({ type: 'add-recording', recording: saved }) });
  const { busy } = recording;
  const message = playbackMessage ?? recording.message;
  const recent = [...state.recordings].reverse().find(r => r.profileId === state.activeProfileId && r.wordId === word.id);
  const replay = useRef({ alive: true, foreground: AppState.currentState === 'active', turn: 0 });
  const playbackOwner = useRef(profile.id + ':' + word.id);
  playbackOwner.current = profile.id + ':' + word.id;
  const stopRef = useRef(stop);
  stopRef.current = stop;
  useEffect(() => {
    replay.current.alive = true;
    const subscription = AppState.addEventListener('change', next => {
      replay.current.foreground = next === 'active';
      if (next !== 'active') { replay.current.turn++; stopRef.current(); }
    });
    return () => { replay.current.alive = false; replay.current.turn++; subscription.remove(); stopRef.current(); };
  }, []);
  useEffect(() => { replay.current.turn++; setPlaybackMessage(null); }, [profile.id, word.id]);
  useEffect(() => { if (!state.settings.sound) replay.current.turn++; }, [state.settings.sound]);
  const playReference = (key: AudioKey) => { replay.current.turn++; setPlaybackMessage(null); play(key); };
  const record = () => { replay.current.turn++; setPlaybackMessage(null); stop(); return recording.toggle(); };
  const hearRecent = async () => {
    if (!recent || busy || recording.isRecording) return;
    const owner = playbackOwner.current;
    const turn = ++replay.current.turn;
    setPlaybackMessage(null);
    try {
      const uri = await recordingUrl(recent.uri);
      if (!replay.current.alive || !replay.current.foreground || replay.current.turn !== turn || playbackOwner.current !== owner) {
        releaseRecordingUrl(uri); return;
      }
      playUri(uri);
    } catch {
      if (replay.current.alive && replay.current.turn === turn && playbackOwner.current === owner) setPlaybackMessage('This recording could not be played.');
    }
  };
  const next = () => { replay.current.turn++; stop(); dispatch({ type: 'complete', completion: { id: `${practiceSession.current}:${word.id}`, profileId: profile.id, activityId: `english:${word.id}`, completedAt: new Date().toISOString() } }); setPlaybackMessage(null); if (index + 1 >= lesson.length) onComplete(); else setIndex(index + 1); };
  return <>
    <GuideFeedback mood={recording.isRecording ? 'thinking' : 'idle'} />
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Tag backgroundColor={colors.blue} color={colors.blueInk}>{phrases ? 'LITTLE PHRASES' : 'LISTEN & SAY'}</Tag><Label style={{ fontSize: 13, color: colors.muted }}>{index + 1} of {lesson.length}</Label></View>
    <View style={{ height: 5, borderRadius: 5, backgroundColor: '#E4EAF0' }}><View style={{ height: 5, borderRadius: 5, width: `${(index + 1) / lesson.length * 100}%`, backgroundColor: '#86A9D0' }} /></View>
    <View style={{ alignItems: 'center', backgroundColor: colors.blue, padding: 27, borderRadius: 24, gap: 13 }}><Label style={{ fontSize: phrases ? 72 : 100 }}>{word.emoji}</Label><Heading style={{ fontSize: phrases ? 29 : 39, textAlign: 'center' }}>{word.word}</Heading><Label style={{ color: colors.muted, textAlign: 'center' }}>{word.hint}</Label><Button icon="sound" secondary disabled={!recording.canContinue} onPress={() => playReference(word.id as AudioKey)}>Listen to the word{phrases ? 's' : ''}</Button></View>
    {usage[word.id] && <View style={{ backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 20, padding: 18, gap: 11 }}><Tag icon="book">A little word in the real world</Tag><Heading style={{ fontSize: 21 }}>{usage[word.id]!.example}</Heading><Label style={{ fontSize: 13, color: colors.muted, lineHeight: 21 }}>{usage[word.id]!.when}</Label>{profile.age >= 4 && <Label style={{ fontSize: 13, lineHeight: 21 }}>{usage[word.id]!.tip}</Label>}<Button secondary icon="sound" disabled={!recording.canContinue} onPress={() => playReference(usageNarrationCue(word.id, profile.age) as AudioKey)}>Hear how to use it</Button></View>}
    <View style={{ gap: 11 }}><Heading style={{ fontSize: 20 }}>Your turn. Say it your way.</Heading><Label style={{ color: colors.muted, fontSize: 13, lineHeight: 22 }}>Listen, repeat, and have a go. Every voice belongs here.{ '\n' }Recording is optional. A clip lasts up to 15 seconds.</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button icon={recording.isRecording ? 'stop' : 'mic'} disabled={busy || !!storageError} onPress={() => void record()} secondary={!recording.isRecording}>{busy ? 'One moment…' : recording.isRecording ? `Stop · ${Math.floor(recording.durationMillis / 1000)}s` : 'Record my voice'}</Button>{recent && <Button icon="play" secondary disabled={recording.isRecording || busy} onPress={() => void hearRecent()}>Hear my voice</Button>}{(busy || recording.isRecording) && <Button secondary onPress={recording.cancel}>Cancel recording</Button>}</View>
      {storageError && <Label accessibilityRole="alert" style={{ color: colors.peachInk, fontSize: 12 }}>Recording is unavailable until local storage recovers. You can still listen and repeat.</Label>}
      {!consent && <Button secondary icon="lock" onPress={onParent}>Ask a grown-up about recording</Button>}
      {message && <Label accessibilityLiveRegion="polite" style={{ backgroundColor: '#F3F3E9', padding: 13, borderRadius: 12, fontSize: 13, lineHeight: 21 }}>{message}</Label>}
      {audioError && <Label accessibilityRole="alert" style={{ color: colors.peachInk, fontSize: 13, lineHeight: 21 }}>{audioError}</Label>}
    </View>
    <Button icon="check" disabled={!recording.canContinue} onPress={next}>{index + 1 === lesson.length ? 'I explored them all!' : 'I said it! Next word'}</Button>
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}><Icon name="headphones" size={15} color={colors.muted} /><Label style={{ fontSize: 11, color: colors.muted, fontFamily: fonts.semi }}>A reference to listen to. No scores, no accent judgments.</Label></View>
  </>;
}
