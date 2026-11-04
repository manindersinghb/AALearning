import React, { useEffect, useRef, useState } from 'react';
import { AppState as NativeAppState, Modal, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { useLearning } from '../state/AppProvider';
import { progressFor } from '../data/model';
import { activities, words } from '../data/content';
import { deleteRecordingFile, recordingUrl } from '../services/recordings';
import { useLessonAudio } from '../services/AudioProvider';
import { naturalNarrationReady } from '../data/generatedNarration';
import { Button, Heading, IconButton, Label, Tag } from '../ui/Primitives';
import { Icon } from '../ui/Icon';
import { colors, fonts } from '../ui/theme';
import { ProfileSettings } from './ProfileSettings';
import { FamilyRewardSettings } from './FamilyRewards';
import { ParentFeedbackNotes, ParentLessonPlan, WeeklyLearningSummary } from './ParentLearning';

export async function hashPin(pin: string, salt: string) { return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`); }
export function ParentModal({ onClose }: { onClose: () => void }) {
  const { state, dispatch, saveStatus, error: storageError } = useLearning();
  const { playUri, stop } = useLessonAudio();
  const [authorized, setAuthorized] = useState(false);
  const [stage, setStage] = useState<'adult' | 'create' | 'confirm'>('adult');
  const [pin, setPin] = useState('');
  const firstPin = useRef('');
  const [adultAnswer, setAdultAnswer] = useState('');
  const [challenge] = useState(() => ({ a: 17 + Math.floor(Math.random() * 12), b: 18 + Math.floor(Math.random() * 10) }));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [clock, setClock] = useState(Date.now());
  const [selected, setSelected] = useState(state.activeProfileId);
  const [confirm, setConfirm] = useState<string | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(true);
  const touch = () => { clearTimeout(timeout.current); if (authorized) timeout.current = setTimeout(onClose, 120000); };
  useEffect(() => { touch(); return () => { clearTimeout(timeout.current); stop(); }; }, [authorized]);
  useEffect(() => {
    if (!authorized || typeof document === 'undefined') return;
    const active = () => touch();
    document.addEventListener('keydown', active);
    return () => document.removeEventListener('keydown', active);
  }, [authorized, onClose]);
  useEffect(() => { const timer = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    mounted.current = true;
    const subscription = NativeAppState.addEventListener('change', value => { if (value !== 'active') onClose(); });
    return () => { mounted.current = false; subscription.remove(); };
  }, [onClose]);
  const locked = Math.max(0, Math.ceil((state.settings.lockedUntil - clock) / 1000));
  const profile = state.profiles.find(p => p.id === selected);
  const recordings = state.recordings.filter(r => r.profileId === selected);
  const submit = async () => {
    setError(null);
    if (locked || busy || storageError) return;
    if (!state.settings.pinHash && stage === 'adult') {
      if (Number(adultAnswer) !== challenge.a + challenge.b) { setError('Ask a grown-up to help with this step.'); return; }
      setStage('create'); return;
    }
    if (!/^\d{4}$/.test(pin)) { setError('Please enter four digits.'); return; }
    if (!state.settings.pinHash && stage === 'create') { firstPin.current = pin; setPin(''); setStage('confirm'); return; }
    setBusy(true);
    try {
      if (!state.settings.pinHash) {
        if (pin !== firstPin.current) { setError('Those PINs do not match. Choose your PIN again.'); setPin(''); firstPin.current = ''; setStage('create'); return; }
        const salt = Array.from(await Crypto.getRandomBytesAsync(24), value => value.toString(16).padStart(2, '0')).join('');
        const pinHash = await hashPin(pin, salt);
        if (!mounted.current) return;
        dispatch({ type: 'settings', patch: { pinHash, pinSalt: salt, failedAttempts: 0, lockedUntil: 0 } });
        firstPin.current = ''; setPin(''); setAuthorized(true);
      } else {
        const hash = await hashPin(pin, state.settings.pinSalt!);
        if (!mounted.current) return;
        if (hash === state.settings.pinHash) { dispatch({ type: 'settings', patch: { failedAttempts: 0, lockedUntil: 0 } }); setPin(''); setAuthorized(true); }
        else { const attempts = state.settings.failedAttempts + 1; dispatch({ type: 'settings', patch: { failedAttempts: attempts, lockedUntil: attempts >= 5 ? Date.now() + 30000 : 0 } }); setError(attempts >= 5 ? 'Let’s pause for 30 seconds before trying again.' : 'That PIN did not match. Please try again.'); setPin(''); }
      }
    } catch { if (mounted.current) setError('The parent PIN could not be checked. Please try again.'); }
    finally { if (mounted.current) setBusy(false); }
  };
  const remove = async (id: string, uri: string) => {
    try { stop(); await deleteRecordingFile(uri); dispatch({ type: 'remove-recording', id }); setConfirm(null); setError(null); }
    catch { setError('The recording could not be deleted. Please try again.'); }
  };
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}><View style={s.overlay}><View style={s.panel} onTouchStart={touch}>
    <View style={s.header}><View style={{ flexDirection: 'row', gap: 9, alignItems: 'center' }}><Icon name="lock" /><Label style={{ fontFamily: fonts.extra }}>Grown-ups’ corner</Label></View><IconButton name="close" label="Close parent area" onPress={onClose} /></View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 26, gap: 17 }}>
      {storageError && <Label accessibilityRole="alert" style={s.error}>Parent settings cannot be changed while local storage is unavailable. Close this panel and retry storage.</Label>}
      {!authorized ? <>
        <Tag icon="leaf">A LITTLE SPACE FOR GROWN-UPS</Tag><Heading>{state.settings.pinHash ? 'Welcome back.' : stage === 'adult' ? 'Let’s set things up together.' : stage === 'create' ? 'Choose your parent PIN.' : 'One more time.'}</Heading>
        <Label style={s.description}>{state.settings.pinHash ? 'Enter your four-digit parent PIN to manage progress, recordings, and device preferences.' : stage === 'adult' ? 'Ask a grown-up to finish this step. Then choose a private PIN for the parent area.' : stage === 'create' ? 'Choose four digits you can remember. This local child gate is not an account or device security lock.' : 'Enter the same four digits to confirm your PIN.'}</Label>
        {!state.settings.pinHash && stage === 'adult' ? <><Label style={{ fontFamily: fonts.extra, fontSize: 21 }}>What is {challenge.a} + {challenge.b}?</Label><TextInput accessibilityLabel="Grown-up setup answer" value={adultAnswer} onChangeText={setAdultAnswer} keyboardType="number-pad" inputMode="numeric" style={s.input} placeholder="Your answer" onSubmitEditing={() => void submit()} /></> : <TextInput accessibilityLabel={stage === 'confirm' ? 'Confirm parent PIN' : 'Parent PIN'} autoFocus value={pin} onChangeText={value => setPin(value.replace(/\D/g, '').slice(0, 4))} maxLength={4} secureTextEntry keyboardType="number-pad" inputMode="numeric" style={[s.input, { fontSize: 27, letterSpacing: 12, textAlign: 'center' }]} placeholder="• • • •" onSubmitEditing={() => void submit()} />}
        {error && <Label accessibilityRole="alert" style={s.error}>{error}</Label>}
        <Button onPress={() => void submit()} disabled={busy || locked > 0 || !!storageError} icon="lock">{locked > 0 ? `Try again in ${locked}s` : busy ? 'One moment…' : state.settings.pinHash ? 'Open parent area' : stage === 'confirm' ? 'Save parent PIN' : 'Continue'}</Button>
        <Label style={{ fontSize: 11, color: colors.muted, lineHeight: 18 }}>This app saves profiles and practice on this device. No account, cloud upload, advertising, or AI speech scoring is used.</Label>
      </> : <>
        <Heading>A little room to help them grow.</Heading><Label style={s.description}>Gentle learning. Private practice. Progress at their pace.</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{state.profiles.map(p => <Pressable key={p.id} accessibilityRole="button" accessibilityState={{ selected: p.id === selected }} onPress={() => { setSelected(p.id); setConfirm(null); stop(); }} style={[s.childTab, { minWidth: 120 }, selected === p.id && { backgroundColor: colors.mint, borderColor: colors.green }]}><Label style={{ fontSize: 21 }}>{p.avatar === 'bunny' ? '🐰' : '🦊'}</Label><Label style={{ fontFamily: fonts.bold, fontSize: 12 }}>{p.name}</Label></Pressable>)}</View>
        <ProfileSettings profile={profile} onSelect={id => { setSelected(id); setConfirm(null); stop(); }} />
        {profile && <>
        <View style={s.summary}><Label style={{ fontSize: 35 }}>🌱</Label><View style={{ flex: 1 }}><Label style={{ fontFamily: fonts.extra, fontSize: 20 }}>{activities.filter(a => progressFor(state, selected).has(a.id)).length} activities explored</Label><Label style={{ fontSize: 12, color: colors.muted }}>{profile.name} · Age {profile.age} · No pressure, no rankings</Label></View></View>
        <Heading style={{ fontSize: 19 }}>Voice practice permission</Heading><View style={s.preference}><View style={{ flex: 1 }}><Label style={{ fontFamily: fonts.extra }}>Allow recording for {profile.name}</Label><Label style={s.small}>I give permission for microphone practice. Audio stays on this device. The operating system will ask separately when recording starts.</Label></View><Switch accessibilityLabel={`Allow microphone practice for ${profile.name}`} value={state.settings.recordingConsent[selected] === true} disabled={!!storageError} onValueChange={enabled => dispatch({ type: 'settings', patch: { recordingConsent: { ...state.settings.recordingConsent, [selected]: enabled } } })} trackColor={{ false: '#D9E1D9', true: '#76A88E' }} thumbColor="#FFFFFF" /></View>
        <Heading style={{ fontSize: 19 }}>Practice recordings · {recordings.length}</Heading>
        {recordings.length === 0 ? <Label style={s.small}>No recordings yet. Listening and repeating work without recording.</Label> : recordings.map(r => <View key={r.id} style={s.recording}><View style={{ flex: 1 }}><Label style={{ fontFamily: fonts.bold }}>{words.find(w => w.id === r.wordId)?.word ?? 'Word practice'}</Label><Label style={s.small}>{new Date(r.createdAt).toLocaleDateString()}</Label></View>{confirm === r.id ? <View style={{ gap: 6 }}><Label style={s.small}>Delete this recording?</Label><View style={{ flexDirection: 'row', gap: 8 }}><Button secondary onPress={() => void remove(r.id, r.uri)}>Delete</Button><Button secondary onPress={() => setConfirm(null)}>Keep</Button></View></View> : <><IconButton name="play" label={`Play recording of ${words.find(w => w.id === r.wordId)?.word ?? 'word'}`} onPress={() => void recordingUrl(r.uri).then(playUri).catch(() => setError('This recording could not be played.'))} /><IconButton name="trash" label="Delete recording" onPress={() => setConfirm(r.id)} /></>}</View>)}
        <FamilyRewardSettings profileId={profile.id} />
        <WeeklyLearningSummary profileId={profile.id} />
        <ParentLessonPlan profileId={profile.id} />
        <ParentFeedbackNotes profileId={profile.id} />
        </>}
        <Heading style={{ fontSize: 19 }}>Learning voices</Heading><Label style={s.small}>{naturalNarrationReady ? 'Michael narrates male guides and Heart narrates female guides in US English. Listening examples are saved with the app for offline use.' : 'The prototype narrator is currently active. Natural male and female US English voice packs are being prepared.'}</Label>
        <Heading style={{ fontSize: 19, marginTop: 9 }}>On this device</Heading>
        <View style={s.preference}><View style={{ flex: 1 }}><Label style={{ fontFamily: fonts.extra }}>Spoken examples & prompts</Label><Label style={s.small}>Bundled US English reference audio.</Label></View><Switch accessibilityLabel="Enable spoken examples" value={state.settings.sound} onValueChange={sound => dispatch({ type: 'settings', patch: { sound } })} trackColor={{ false: '#D9E1D9', true: '#76A88E' }} /></View>
        <View style={s.preference}><View style={{ flex: 1 }}><Label style={{ fontFamily: fonts.extra }}>Reduce motion</Label><Label style={s.small}>Keep your guide still. Device accessibility settings also apply.</Label></View><Switch accessibilityLabel="Reduce animation" value={state.settings.reducedMotion} onValueChange={reducedMotion => dispatch({ type: 'settings', patch: { reducedMotion } })} trackColor={{ false: '#D9E1D9', true: '#76A88E' }} /></View>
        <View style={s.cloud}><Icon name="lock" /><View style={{ flex: 1 }}><Label style={{ fontFamily: fonts.extra }}>Family cloud sync · Coming later</Label><Label style={s.small}>Supabase is planned for optional parent accounts. Nothing is uploaded by this framework.</Label></View></View>
        {profile && (confirm === 'progress' ? <View style={{ gap: 12 }}><Label>Clear {profile.name}’s progress and family moment? Recordings will stay.</Label><Button secondary disabled={!!storageError || saveStatus !== 'saved'} onPress={() => { dispatch({ type: 'reset-progress', profileId: selected }); setConfirm(null); }}>Clear this child’s progress</Button><Button secondary onPress={() => setConfirm(null)}>Keep progress</Button></View> : <Button secondary disabled={!!storageError || saveStatus !== 'saved'} icon="refresh" onPress={() => setConfirm('progress')}>Reset {profile.name}’s progress</Button>)}
        {error && <Label accessibilityRole="alert" style={s.error}>{error}</Label>}
        <Label style={s.small}>{saveStatus === 'saved' ? 'Settings saved on this device.' : saveStatus === 'saving' ? 'Saving settings…' : 'Settings could not be saved.'} Parent access closes after two minutes of inactivity.</Label>
      </>}
    </ScrollView>
  </View></View></Modal>;
}
const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#17392F88', justifyContent: 'center', alignItems: 'center', padding: 18 }, panel: { backgroundColor: colors.cream, borderRadius: 25, width: '100%', maxWidth: 650, maxHeight: '92%' }, header: { flexDirection: 'row', paddingHorizontal: 23, paddingVertical: 13, borderBottomWidth: 1, borderColor: colors.line, justifyContent: 'space-between', alignItems: 'center' },
  description: { lineHeight: 23, fontSize: 14, color: colors.muted }, input: { borderWidth: 1, borderColor: '#CDDACE', backgroundColor: '#FFFFFF', borderRadius: 15, minHeight: 62, padding: 18, fontFamily: fonts.bold, fontSize: 19, color: colors.ink }, error: { color: '#A45036', fontSize: 13, lineHeight: 21 },
  childTab: { flex: 1, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 12, gap: 7, alignItems: 'center', minHeight: 80 }, summary: { backgroundColor: colors.mint, borderRadius: 16, padding: 20, flexDirection: 'row', gap: 15, alignItems: 'center' }, preference: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingBottom: 18, borderBottomWidth: 1, borderColor: colors.line }, small: { fontSize: 12, lineHeight: 20, color: colors.muted, marginTop: 4 }, recording: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.line }, cloud: { padding: 18, backgroundColor: colors.blue, borderRadius: 16, flexDirection: 'row', gap: 12 },
});
