import React, { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { activities } from '../data/content';
import { masteryLevels, masteryMinimumAge, masteryPassed } from '../data/mastery';
import { planProgress, weeklySummary } from '../data/learningInsights';
import { useLearning } from '../state/AppProvider';
import { Button, Heading, Label, Tag } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';
import { activityFitsAge } from './LearningPaths';

export function WeeklyLearningSummary({ profileId }: { profileId: string }) {
  const { state } = useLearning();
  const summary = weeklySummary(state, profileId);
  const showMastery = state.profiles.some(p => p.id === profileId && p.age >= masteryMinimumAge);
  const levelsPassed = masteryPassed(state.completions, profileId);
  const maximum = Math.max(1, ...summary.days.map(day => day.count));
  return <View style={{ padding: 18, borderRadius: 20, backgroundColor: '#EDF3E9', gap: 14 }}><Heading style={{ fontSize: 21 }}>Their last seven days</Heading><Label style={{ color: colors.muted, fontSize: 12, lineHeight: 20 }}>A picture of completed sessions on this device. It describes practice, not ability or pronunciation.</Label>
    {showMastery && <Label>Reading and grammar: {levelsPassed} of {masteryLevels.length} levels completed.</Label>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 15 }}>{[{ value: summary.sessions, label: 'sessions explored' }, { value: summary.differentActivities, label: 'different activities' }, { value: summary.daysExplored, label: 'days with a discovery' }].map(item => <View key={item.label} style={{ flex: 1, minWidth: 110, gap: 4 }}><Heading style={{ fontSize: 28 }}>{item.value}</Heading><Label style={{ color: colors.muted, fontSize: 11 }}>{item.label}</Label></View>)}</View>
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', minHeight: 92 }}>{summary.days.map(day => <View key={day.key} accessible accessibilityLabel={`${day.label}: ${day.count} completed sessions`} style={{ flex: 1, alignItems: 'center', gap: 5 }}><Label style={{ fontSize: 10, fontFamily: fonts.bold }}>{day.count}</Label><View style={{ width: '75%', height: Math.max(5, 48 * day.count / maximum), backgroundColor: day.count ? '#8EBDA1' : '#DDE6D9', borderRadius: 7 }} /><Label style={{ fontSize: 10, color: colors.muted }}>{day.label}</Label></View>)}</View>
    <Label style={{ color: colors.muted, fontSize: 12 }}>Words {summary.subjects.english} · Numbers {summary.subjects.math} · Stories {summary.subjects.stories} · Recaps {summary.subjects.recap}</Label>
  </View>;
}

export function ParentLessonPlan({ profileId }: { profileId: string }) {
  const { state, dispatch, saveStatus, error } = useLearning();
  const profile = state.profiles.find(p => p.id === profileId)!;
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [subject, setSubject] = useState('english');
  const [allAges, setAllAges] = useState(false);
  const planned = planProgress(state, profileId);
  const disabled = !!error || saveStatus !== 'saved';
  useEffect(() => { setEditing(false); setSelected([]); setAllAges(false); setSubject('english'); }, [profileId]);
  const choices = activities.filter(activity => activity.subject === subject && (allAges || activityFitsAge(activity.id, profile.age)));
  const move = (index: number, direction: number) => { const next = [...selected]; const target = index + direction; if (target < 0 || target >= next.length) return; [next[index], next[target]] = [next[target]!, next[index]!]; setSelected(next); };
  return <View style={{ gap: 13 }}><Heading style={{ fontSize: 21 }}>{profile.englishCourse ? 'Extra lesson priorities' : 'A little learning plan'}</Heading><Label style={{ fontSize: 12, color: colors.muted, lineHeight: 20 }}>{profile.englishCourse ? 'Keep up to five extra activities alongside their English course, in your preferred order.' : 'Choose up to five activities and put them in your preferred order. They appear in this learner’s garden without a deadline.'}</Label>
    {!editing ? <>{planned.length ? planned.map((item, index) => <View key={item.activity.id} style={{ padding: 13, borderRadius: 13, backgroundColor: '#FFFFFF', flexDirection: 'row', gap: 10, alignItems: 'center' }}><Label style={{ fontSize: 24 }}>{item.activity.emoji}</Label><Label style={{ flex: 1, fontSize: 13, fontFamily: fonts.bold }}>{index + 1}. {item.activity.title}</Label><Label style={{ color: colors.green, fontSize: 12 }}>{item.explored ? 'Explored' : 'Whenever ready'}</Label></View>) : <Label style={{ fontSize: 12, color: colors.muted }}>No parent plan yet. Age-based suggestions are still available.</Label>}<Button secondary disabled={disabled} onPress={() => { setSelected(planned.map(item => item.activity.id)); setEditing(true); }}>Choose lesson priorities</Button></> : <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[['english', 'Words'], ['math', 'Numbers'], ['stories', 'Stories'], ['recap', 'Recap']].map(([value, label]) => <Button key={value} secondary={subject !== value} onPress={() => setSubject(value!)}>{label}</Button>)}</View>
      <Button secondary onPress={() => setAllAges(!allAges)}>{allAges ? 'Show age suggestions' : 'Include all age paths'}</Button>
      {choices.map(activity => <Pressable key={activity.id} accessibilityRole="checkbox" accessibilityLabel={`Plan ${activity.title}`} accessibilityState={{ checked: selected.includes(activity.id), disabled: selected.length >= 5 && !selected.includes(activity.id) }} disabled={selected.length >= 5 && !selected.includes(activity.id)} onPress={() => setSelected(selected.includes(activity.id) ? selected.filter(id => id !== activity.id) : [...selected, activity.id])} style={{ minHeight: 57, padding: 13, borderWidth: 1, borderColor: selected.includes(activity.id) ? colors.green : colors.line, backgroundColor: selected.includes(activity.id) ? colors.mint : '#FFFFFF', borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 10, opacity: selected.length >= 5 && !selected.includes(activity.id) ? 0.5 : 1 }}><Label style={{ fontSize: 24 }}>{activity.emoji}</Label><View style={{ flex: 1 }}><Label style={{ fontSize: 13, fontFamily: fonts.bold }}>{activity.title}</Label><Label style={{ fontSize: 11, color: colors.muted }}>{activity.age}</Label></View><Label>{selected.includes(activity.id) ? '✓' : '○'}</Label></Pressable>)}
      <Heading style={{ fontSize: 18 }}>Your order · {selected.length} of 5</Heading>
      {selected.map((id, index) => { const activity = activities.find(a => a.id === id)!; return <View key={id} style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 12, gap: 9 }}><Label style={{ fontFamily: fonts.bold, fontSize: 13 }}>{index + 1}. {activity.title}</Label><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Button secondary disabled={index === 0} label={`Move ${activity.title} up`} onPress={() => move(index, -1)}>Move up</Button><Button secondary disabled={index === selected.length - 1} label={`Move ${activity.title} down`} onPress={() => move(index, 1)}>Move down</Button></View></View>; })}
      <Label style={{ color: colors.muted, fontSize: 12, lineHeight: 20 }}>Saving starts a fresh plan. Earlier discoveries stay in the garden. Saving an empty selection removes the plan.</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}><Button disabled={disabled} onPress={() => { dispatch({ type: 'set-learning-plan', profileId, lessonIds: selected, createdAt: new Date().toISOString() }); setEditing(false); }}>Save learning plan</Button><Button secondary onPress={() => setEditing(false)}>Cancel plan changes</Button></View>
    </>}
  </View>;
}

export function ParentFeedbackNotes({ profileId }: { profileId: string }) {
  const { state, dispatch, saveStatus, error } = useLearning();
  const [text, setText] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const notes = state.feedbackNotes.filter(note => note.profileId === profileId).slice().reverse();
  const disabled = !!error || saveStatus !== 'saved';
  useEffect(() => { setText(''); setConfirm(null); setAll(false); }, [profileId]);
  return <View style={{ gap: 12 }}><Heading style={{ fontSize: 21 }}>Private feedback notes</Heading><Label style={{ color: colors.muted, fontSize: 12, lineHeight: 20 }}>Keep a little observation about a lesson, a word to revisit or an idea for next time. Notes stay on this device and are deleted with the learner.</Label>
    <TextInput accessibilityLabel="Private feedback note" multiline maxLength={500} value={text} onChangeText={setText} placeholder="e.g. Revisit the word ‘cloud’ together." style={{ backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 14, minHeight: 100, padding: 14, fontFamily: fonts.regular, fontSize: 14, color: colors.ink, textAlignVertical: 'top' }} />
    <Label style={{ color: colors.muted, fontSize: 11 }}>{text.length}/500 characters · {notes.length}/50 notes</Label>
    <Button secondary disabled={disabled || !text.trim() || notes.length >= 50} onPress={() => { dispatch({ type: 'add-feedback-note', note: { id: Crypto.randomUUID(), profileId, text: text.trim(), createdAt: new Date().toISOString() } }); setText(''); }}>Save private note</Button>
    {(all ? notes : notes.slice(0, 5)).map(note => <View key={note.id} style={{ padding: 16, backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: colors.line, gap: 10 }}><Label style={{ fontSize: 11, color: colors.muted }}>{new Date(note.createdAt).toLocaleDateString()}</Label><Label style={{ fontSize: 14, lineHeight: 23 }}>{note.text}</Label>{confirm === note.id ? <><Label style={{ fontSize: 12 }}>Delete this private note?</Label><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Button secondary disabled={disabled} onPress={() => { dispatch({ type: 'remove-feedback-note', profileId, id: note.id }); setConfirm(null); }}>Delete this note</Button><Button secondary onPress={() => setConfirm(null)}>Keep note</Button></View></> : <Button secondary disabled={disabled} icon="trash" onPress={() => setConfirm(note.id)}>Delete private note</Button>}</View>)}
    {notes.length > 5 && <Button secondary onPress={() => setAll(!all)}>{all ? 'Show recent notes' : 'Show all private notes'}</Button>}
  </View>;
}

export function PlannedLearningShelf({ openActivity }: { openActivity: (id: string) => void }) {
  const { state } = useLearning();
  const hasCourse = !!state.profiles.find(profile => profile.id === state.activeProfileId)?.englishCourse;
  const planned = planProgress(state, state.activeProfileId);
  if (!planned.length) return null;
  return <View style={{ padding: 23, borderRadius: 23, backgroundColor: '#EDF3FA', gap: 14 }}><Tag icon="leaf">CHOSEN WITH YOUR GROWN-UP</Tag><Heading style={{ fontSize: 24 }}>{hasCourse ? 'Extra lessons from your grown-up' : 'Your little learning plan'}</Heading><Label style={{ color: colors.muted, fontSize: 13, lineHeight: 21 }}>A few ideas to explore together. Start whenever you feel ready.</Label>{planned.map(({ activity, explored }, index) => <View key={activity.id} style={{ gap: 9, padding: 15, borderRadius: 16, backgroundColor: '#FFFFFF' }}><Label style={{ fontSize: 15, fontFamily: fonts.extra }}>{activity.emoji} {index + 1}. {activity.title}</Label><Button secondary icon={explored ? 'check' : 'arrow'} onPress={() => openActivity(activity.id)}>{explored ? 'Explore this again' : 'Let’s try this idea'}</Button></View>)}</View>;
}
