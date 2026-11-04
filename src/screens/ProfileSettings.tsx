import React, { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { maxProfiles, Profile, validProfile } from '../data/model';
import { useLearning } from '../state/AppProvider';
import { Button, Heading, Label } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';

export function ProfileSettings({ profile, onSelect }: { profile?: Profile; onSelect: (id: string) => void }) {
  const { state, dispatch, saveStatus, error: storageError } = useLearning();
  const [mode, setMode] = useState<'closed' | 'edit' | 'add'>('closed');
  const [name, setName] = useState('');
  const [age, setAge] = useState(2);
  const [avatar, setAvatar] = useState<Profile['avatar']>('bunny');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const disabled = !!storageError || saveStatus !== 'saved';
  useEffect(() => { setMode('closed'); setConfirmDelete(false); setError(null); setNotice(''); }, [profile?.id]);
  const open = (next: 'edit' | 'add') => {
    setMode(next); setError(null); setConfirmDelete(false); setNotice('');
    setName(next === 'edit' ? profile?.name ?? '' : '');
    setAge(next === 'edit' ? profile?.age ?? 2 : 2);
    setAvatar(next === 'edit' ? profile?.avatar ?? 'bunny' : 'bunny');
  };
  const save = () => {
    if (disabled) return;
    const clean = name.trim();
    const draft: Profile = { id: profile?.id ?? 'new', name: clean, age, avatar, guideId: profile?.guideId ?? 'pip' };
    if (!validProfile(draft)) { setError('Choose a nickname of 1–24 characters and an age from 2 to 9.'); return; }
    if (mode === 'add') {
      if (state.profiles.length >= maxProfiles) { setError('This device can hold up to six learner profiles.'); return; }
      const id = Crypto.randomUUID();
      dispatch({ type: 'add-profile', profile: { ...draft, id, guideId: 'pip' } }); onSelect(id);
    } else if (profile) dispatch({ type: 'edit-profile', profileId: profile.id, patch: { name: clean, age, avatar } });
    setMode('closed'); setNotice('Profile updated on this device.');
  };
  return <View style={{ gap: 13 }}>
    <Heading style={{ fontSize: 19 }}>Their little learning space</Heading>
    <Label style={{ fontSize: 12, color: colors.muted, lineHeight: 20 }}>Use a nickname. An age helps us choose shorter or longer sessions; no birthday is needed. Up to six learners can share this device.</Label>
    {mode === 'closed' ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
      {profile && <Button secondary disabled={disabled} onPress={() => open('edit')}>Edit nickname & age</Button>}
      <Button secondary disabled={disabled || state.profiles.length >= maxProfiles} onPress={() => open('add')}>Add a learner</Button>
    </View> : <View style={{ padding: 18, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, gap: 14 }}>
      <Heading style={{ fontSize: 19 }}>{mode === 'add' ? 'A new little explorer' : 'A space that feels like theirs'}</Heading>
      <Label style={{ fontFamily: fonts.bold }}>Nickname</Label>
      <TextInput accessibilityLabel="Learner nickname" value={name} onChangeText={setName} maxLength={24} placeholder="e.g. Little Explorer" autoCapitalize="words" style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 12, minHeight: 50, padding: 12, fontFamily: fonts.bold, color: colors.ink }} />
      <Label style={{ fontFamily: fonts.bold }}>Age</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[2, 3, 4, 5, 6, 7, 8, 9].map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`Age ${value}`} accessibilityState={{ selected: age === value }} onPress={() => setAge(value)} style={{ minWidth: 45, minHeight: 45, borderRadius: 12, borderWidth: 1, borderColor: age === value ? colors.green : colors.line, backgroundColor: age === value ? colors.mint : '#FFFFFF', justifyContent: 'center', alignItems: 'center' }}><Label style={{ fontFamily: fonts.bold }}>{value}</Label></Pressable>)}</View>
      <Label style={{ fontFamily: fonts.bold }}>A little avatar</Label>
      <View style={{ flexDirection: 'row', gap: 10 }}>{(['bunny', 'fox'] as const).map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`${value === 'bunny' ? 'Bunny' : 'Fox'} avatar`} accessibilityState={{ selected: avatar === value }} onPress={() => setAvatar(value)} style={{ minWidth: 65, minHeight: 58, borderRadius: 14, borderWidth: 1, borderColor: avatar === value ? colors.green : colors.line, backgroundColor: avatar === value ? colors.mint : '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}><Label style={{ fontSize: 29 }}>{value === 'bunny' ? '🐰' : '🦊'}</Label></Pressable>)}</View>
      {error && <Label accessibilityRole="alert" style={{ color: '#A45036', fontSize: 13 }}>{error}</Label>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}><Button disabled={disabled} onPress={save}>{mode === 'add' ? 'Create learner' : 'Save profile'}</Button><Button secondary onPress={() => setMode('closed')}>Cancel</Button></View>
    </View>}
    {profile && (confirmDelete ? <View style={{ padding: 18, borderRadius: 16, backgroundColor: '#FFF0E8', gap: 12 }}>
      <Label style={{ fontFamily: fonts.extra }}>Delete {profile.name} from this device?</Label>
      <Label style={{ fontSize: 12, lineHeight: 20 }}>This removes their nickname, guide choice, progress, family reward, learning plan, private notes, recording permission and saved recordings. It cannot be undone. Other learners stay as they are.</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}><Button disabled={disabled} onPress={() => { dispatch({ type: 'delete-profile', profileId: profile.id }); onSelect(state.profiles.find(p => p.id !== profile.id)?.id ?? ''); setConfirmDelete(false); }}>Delete this learner</Button><Button secondary onPress={() => setConfirmDelete(false)}>Keep learner</Button></View>
    </View> : mode === 'closed' && <Button secondary disabled={disabled} icon="trash" onPress={() => { setConfirmDelete(true); setNotice(''); }}>Delete learner & local data</Button>)}
    {!!notice && <Label accessibilityLiveRegion="polite" style={{ color: colors.green, fontSize: 12 }}>{notice}</Label>}
  </View>;
}
