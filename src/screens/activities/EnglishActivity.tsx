import React, { useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { AudioKey, words } from '../../data/content';
import { usage } from '../../data/usage';
import { useLearning } from '../../state/AppProvider';
import { useLessonAudio } from '../../services/AudioProvider';
import { deleteRecordingFile, keepRecording, recordingUrl } from '../../services/recordings';
import { Button, Heading, Label, Tag } from '../../ui/Primitives';
import { Icon } from '../../ui/Icon';
import { colors, fonts } from '../../ui/theme';
import { GuideFeedback } from '../../ui/GuideFeedback';

export function EnglishActivity({ phrases, singleWordId, wordIds, onComplete, onParent }: { phrases: boolean; singleWordId?: string; wordIds?: string[]; onComplete: () => void; onParent: () => void }) {
  const { state, dispatch, error: storageError } = useLearning();
  const { play, playUri, stop } = useLessonAudio();
  const profile = state.profiles.find(p => p.id === state.activeProfileId)!;
  const lesson = singleWordId ? words.filter(w => w.id === singleWordId) : wordIds ? wordIds.map(id => words.find(w => w.id === id)!).filter(Boolean) : words.filter(w => w.phrase === phrases).slice(0, profile.age < 4 ? 3 : 10);
  const practiceSession = useRef(`${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const [index, setIndex] = useState(0);
  const word = lesson[index]!;
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  const active = useRef(false);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recording = useAudioRecorderState(recorder, 100);
  const consent = state.settings.recordingConsent[state.activeProfileId] === true;
  const recent = [...state.recordings].reverse().find(r => r.profileId === state.activeProfileId && r.wordId === word.id);
  useEffect(() => {
    alive.current = true;
    const subscription = AppState.addEventListener('change', next => { if (next !== 'active' && active.current) { active.current = false; void recorder.stop().catch(() => {}).then(() => setAudioModeAsync({ allowsRecording: false })).catch(() => {}); setMessage('Recording stopped when the app left the foreground. Tap Record to try again.'); } });
    return () => { alive.current = false; subscription.remove(); if (active.current) { active.current = false; void recorder.stop().catch(() => {}).then(() => setAudioModeAsync({ allowsRecording: false })).catch(() => {}); } };
  }, [recorder]);
  const record = async () => {
    if (busy || storageError) return;
    setMessage(null);
    if (!consent) { setMessage('A grown-up needs to allow recording first. You can still listen and say the word.'); return; }
    setBusy(true);
    try {
      stop();
      if (active.current) {
        await recorder.stop(); active.current = false;
        await setAudioModeAsync({ allowsRecording: false });
        if (!recorder.uri) throw new Error('No audio was captured. Please try again.');
        const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const uri = await keepRecording(recorder.uri, id);
        if (!alive.current) { await deleteRecordingFile(uri); return; }
        dispatch({ type: 'add-recording', recording: { id, profileId: state.activeProfileId, wordId: word.id, uri, createdAt: new Date().toISOString() } });
        setMessage('Your practice is saved here. Play it back and listen together.');
      } else {
        const permission = await AudioModule.requestRecordingPermissionsAsync();
        if (!permission.granted) { setMessage('Microphone permission was not granted. Listening and repeating still work. A grown-up can check device or browser permissions.'); return; }
        if (!alive.current) return;
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        if (!alive.current) { await setAudioModeAsync({ allowsRecording: false }); return; }
        recorder.record(); active.current = true;
      }
    } catch (error) { active.current = false; if (alive.current) setMessage(error instanceof Error ? error.message : 'Recording could not start. You can keep practicing without it.'); await setAudioModeAsync({ allowsRecording: false }).catch(() => {}); }
    finally { if (alive.current) setBusy(false); }
  };
  useEffect(() => { if (recording.durationMillis >= 15000 && active.current && !busy) void record(); }, [recording.durationMillis, busy]);
  useEffect(() => { if (!consent && active.current) { active.current = false; void recorder.stop().catch(() => {}).then(() => setAudioModeAsync({ allowsRecording: false })).catch(() => {}); } }, [consent]);
  const next = () => { stop(); dispatch({ type: 'complete', completion: { id: `${practiceSession.current}:${word.id}`, profileId: profile.id, activityId: `english:${word.id}`, completedAt: new Date().toISOString() } }); setMessage(null); if (index + 1 >= lesson.length) onComplete(); else setIndex(index + 1); };
  return <>
    <GuideFeedback mood={recording.isRecording ? 'thinking' : 'idle'} />
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Tag backgroundColor={colors.blue} color={colors.blueInk}>{phrases ? 'LITTLE PHRASES' : 'LISTEN & SAY'}</Tag><Label style={{ fontSize: 13, color: colors.muted }}>{index + 1} of {lesson.length}</Label></View>
    <View style={{ height: 5, borderRadius: 5, backgroundColor: '#E4EAF0' }}><View style={{ height: 5, borderRadius: 5, width: `${(index + 1) / lesson.length * 100}%`, backgroundColor: '#86A9D0' }} /></View>
    <View style={{ alignItems: 'center', backgroundColor: colors.blue, padding: 27, borderRadius: 24, gap: 13 }}><Label style={{ fontSize: phrases ? 72 : 100 }}>{word.emoji}</Label><Heading style={{ fontSize: phrases ? 29 : 39, textAlign: 'center' }}>{word.word}</Heading><Label style={{ color: colors.muted, textAlign: 'center' }}>{word.hint}</Label><Button icon="sound" secondary disabled={recording.isRecording} onPress={() => play(word.id as AudioKey)}>Listen to the word{phrases ? 's' : ''}</Button></View>
    {usage[word.id] && <View style={{ backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 20, padding: 18, gap: 11 }}><Tag icon="book">A little word in the real world</Tag><Heading style={{ fontSize: 21 }}>{usage[word.id]!.example}</Heading><Label style={{ fontSize: 13, color: colors.muted, lineHeight: 21 }}>{usage[word.id]!.when}</Label>{profile.age >= 4 && <Label style={{ fontSize: 13, lineHeight: 21 }}>{usage[word.id]!.tip}</Label>}<Button secondary icon="sound" disabled={recording.isRecording} onPress={() => play(`use-${word.id}` as AudioKey)}>Hear how to use it</Button></View>}
    <View style={{ gap: 11 }}><Heading style={{ fontSize: 20 }}>Your turn. Say it your way.</Heading><Label style={{ color: colors.muted, fontSize: 13, lineHeight: 22 }}>Listen, repeat, and have a go. Every voice belongs here.{ '\n' }Recording is optional. A clip lasts up to 15 seconds.</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button icon={recording.isRecording ? 'stop' : 'mic'} disabled={busy || !!storageError} onPress={() => void record()} secondary={!recording.isRecording}>{busy ? 'One moment…' : recording.isRecording ? `Stop · ${Math.floor(recording.durationMillis / 1000)}s` : 'Record my voice'}</Button>{recent && <Button icon="play" secondary disabled={recording.isRecording || busy} onPress={() => void recordingUrl(recent.uri).then(playUri).catch(() => setMessage('This recording could not be played.'))}>Hear my voice</Button>}</View>
      {storageError && <Label accessibilityRole="alert" style={{ color: colors.peachInk, fontSize: 12 }}>Recording is unavailable until local storage recovers. You can still listen and repeat.</Label>}
      {!consent && <Button secondary icon="lock" onPress={onParent}>Ask a grown-up about recording</Button>}
      {message && <Label accessibilityLiveRegion="polite" style={{ backgroundColor: '#F3F3E9', padding: 13, borderRadius: 12, fontSize: 13, lineHeight: 21 }}>{message}</Label>}
    </View>
    <Button icon="check" disabled={recording.isRecording || busy} onPress={next}>{index + 1 === lesson.length ? 'I explored them all!' : 'I said it! Next word'}</Button>
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}><Icon name="headphones" size={15} color={colors.muted} /><Label style={{ fontSize: 11, color: colors.muted, fontFamily: fonts.semi }}>A reference to listen to. No scores, no accent judgments.</Label></View>
  </>;
}
