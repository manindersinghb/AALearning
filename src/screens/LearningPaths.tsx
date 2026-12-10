import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { activities, words } from '../data/content';
import { AgeBand, learningPaths, lessonById, lessonsForAge, pathForAge } from '../data/curriculum';
import { guideFor } from '../data/guides';
import { progressFor } from '../data/model';
import { useLearning } from '../state/AppProvider';
import { Button, Heading, Label, Mascot, Tag } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';
import { Icon } from '../ui/Icon';
const legacyAges: Record<string, [number, number]> = {
  'english-first-words': [2, 3], 'english-little-phrases': [4, 6],
  'math-counting': [2, 3], 'math-number-match': [4, 6], 'story-little-seed': [2, 6], 'recap-garden': [2, 9],
};
export function activityFitsAge(id: string, age: number) {
  const lesson = lessonById(id);
  const [min, max] = lesson ? [lesson.minAge, lesson.maxAge] : legacyAges[id] ?? [2, 9];
  return age >= min! && age <= max!;
}
export function firstLessonForAge(age: number) {
  return [...lessonsForAge(age, 'english')].sort((a, b) => b.minAge - a.minAge)[0]?.id ?? 'english-first-words';
}
export function LearningPathOverview({ openActivity }: { openActivity: (id: string) => void }) {
  const { state } = useLearning();
  const profile = state.profiles.find(p => p.id === state.activeProfileId)!;
  const current = pathForAge(profile.age);
  const [selected, setSelected] = useState<AgeBand>(current.id);
  useEffect(() => setSelected(current.id), [profile.id, current.id]);
  const path = learningPaths.find(p => p.id === selected)!;
  const learned = progressFor(state, profile.id);
  const choices = [...lessonsForAge(path.id === current.id ? profile.age : path.minAge)].sort((a, b) => b.minAge - a.minAge);
  const next = (['english', 'math', 'stories'] as const).map(subject => choices.find(l => l.subject === subject && !learned.has(l.id)) ?? choices.find(l => l.subject === subject)).filter(l => !!l);
  return <View style={{ gap: 16 }}>
    <View style={{ gap: 5 }}><Heading style={{ fontSize: 25 }}>A path for every little mind</Heading><Label style={{ fontSize: 13, color: colors.muted }}>Your suggested path is {current.title.toLowerCase()}. Explore at your own pace, together.</Label></View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{learningPaths.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Explore ${item.title}, ${item.ages}`} accessibilityState={{ selected: selected === item.id }} onPress={() => setSelected(item.id)} style={{ flex: 1, minWidth: 185, padding: 18, borderRadius: 20, borderWidth: 2, borderColor: item.id === selected ? colors.green : colors.line, backgroundColor: item.id === selected ? colors.mint : '#FFFFFF', gap: 7 }}><Label style={{ fontSize: 29 }}>{item.emoji}</Label><Heading style={{ fontSize: 20 }}>{item.title}</Heading><Label style={{ fontSize: 12, color: colors.green, fontFamily: fonts.bold }}>{item.ages}{item.id === current.id ? ' · Suggested for you' : ''}</Label><Label style={{ fontSize: 12, lineHeight: 20, color: colors.muted }}>{item.description}</Label></Pressable>)}</View>
    <Label style={{ fontSize: 12, fontFamily: fonts.extra, color: colors.green }}>{path.title.toUpperCase()} · A LITTLE PLACE TO BEGIN</Label>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{next.map(lesson => <Pressable key={lesson.id} accessibilityRole="button" accessibilityLabel={`Start ${lesson.title}`} onPress={() => openActivity(lesson.id)} style={{ flex: 1, minWidth: 185, backgroundColor: lesson.color, padding: 18, borderRadius: 18, gap: 7 }}><Label style={{ fontSize: 28 }}>{lesson.emoji}</Label><Heading style={{ fontSize: 19 }}>{lesson.title}</Heading><Label style={{ fontSize: 12, color: colors.muted }}>{lesson.skill} · {lesson.minutes} gentle minutes</Label><Label style={{ fontFamily: fonts.extra, fontSize: 12, color: colors.green }}>{learned.has(lesson.id) ? 'Explore again →' : 'Let’s discover →'}</Label></Pressable>)}</View>
  </View>;
}
export function LessonBrowser({ subject, openActivity, mobile }: { subject: 'english' | 'math' | 'stories'; openActivity: (id: string) => void; mobile: boolean }) {
  const { state } = useLearning();
  const profile = state.profiles.find(p => p.id === state.activeProfileId)!;
  const guide = guideFor(profile.guideId);
  const path = pathForAge(profile.age);
  const learned = progressFor(state, profile.id);
  const [allLevels, setAllLevels] = useState(false);
  const theme = { english: { title: 'Words & wonders', subtitle: 'Find your voice, build a sentence, discover a word.', color: colors.blue }, math: { title: 'Little number world', subtitle: 'Count, compare, find patterns and solve a little puzzle.', color: colors.mint }, stories: { title: 'Storytime adventures', subtitle: 'Listen closely. A new idea is waiting on every page.', color: colors.lavender } }[subject];
  const shown = activities.filter(a => a.subject === subject && (allLevels || activityFitsAge(a.id, profile.age)));
  if (subject === 'stories' && !allLevels) shown.sort((a, b) => (lessonById(b.id)?.minAge ?? 2) - (lessonById(a.id)?.minAge ?? 2));
  return <View style={{ gap: 24 }}>
    <View style={{ backgroundColor: theme.color, borderRadius: 26, padding: mobile ? 23 : 30, gap: 11 }}><Tag icon="headphones">{path.title} · {path.ages}</Tag><Heading style={{ fontSize: mobile ? 29 : 35, lineHeight: 43 }}>{theme.title}</Heading><Label style={{ color: colors.muted, lineHeight: 23 }}>{theme.subtitle}</Label><Label style={{ color: colors.muted, fontSize: 12 }}>Listen with {guide.name} · US English listening examples · No scores or rankings</Label></View>
    <View style={{ gap: 12 }}><Heading style={{ fontSize: 24 }}>{allLevels ? 'All our little adventures' : 'Chosen for your learning path'}</Heading><Button secondary onPress={() => setAllLevels(!allLevels)}>{allLevels ? 'Show my suggested path' : 'Browse all age paths'}</Button></View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>{shown.map(activity => <Pressable key={activity.id} accessibilityRole="button" accessibilityLabel={`Start ${activity.title.replace('Pip', guide.name)}`} onPress={() => openActivity(activity.id)} style={({ hovered }) => ({ flexGrow: 1, flexBasis: mobile ? '100%' : '30%', minWidth: 220, padding: 22, borderRadius: 23, borderWidth: 1, borderColor: hovered ? colors.green : colors.line, backgroundColor: '#FFFFFF', gap: 12 })}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Label style={{ fontSize: 38 }}>{activity.emoji}</Label><Tag icon={learned.has(activity.id) ? 'check' : 'clock'}>{learned.has(activity.id) ? 'Explored' : `${activity.minutes} min`}</Tag></View><Heading style={{ fontSize: 22 }}>{activity.title.replace('Pip', guide.name)}</Heading><Label style={{ color: colors.muted, fontSize: 13, lineHeight: 21 }}>{activity.subtitle}</Label><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Label style={{ flex: 1, color: colors.green, fontSize: 12, fontFamily: fonts.bold }}>{lessonById(activity.id)?.skill ?? 'Listen & play'} · {activity.age}</Label><Icon name="arrow" size={18} /></View></Pressable>)}</View>
    {subject === 'english' && <><Heading style={{ fontSize: 24 }}>A picture, a word, a little practice</Heading><Label style={{ color: colors.muted, fontSize: 13 }}>{words.filter(w => !w.phrase).length} words and {words.filter(w => w.phrase).length} useful phrases. Every picture opens its own listening practice.</Label><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{words.map(word => <Pressable key={word.id} accessibilityRole="button" accessibilityLabel={`Practice ${word.word}`} onPress={() => openActivity(`word:${word.id}`)} style={{ width: mobile ? '46%' : '22%', flexGrow: 1, minWidth: 125, padding: 17, borderRadius: 19, borderWidth: 1, borderColor: colors.line, backgroundColor: '#FFFFFF', alignItems: 'center', gap: 9 }}><Label style={{ fontSize: 39 }}>{word.emoji}</Label><Label style={{ textAlign: 'center', fontFamily: fonts.extra, fontSize: word.phrase ? 13 : 16 }}>{word.word}</Label>{learned.has(`english:${word.id}`) && <Tag icon="check">Practiced</Tag>}</Pressable>)}</View></>}
    {subject === 'stories' && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15, backgroundColor: '#F6F2E8', padding: 22, borderRadius: 23 }}><Mascot size={mobile ? 75 : 105} floating={false} /><View style={{ flex: 1, gap: 7 }}><Heading style={{ fontSize: 21 }}>{guide.name}’s story corner</Heading><Label style={{ color: colors.muted, fontSize: 13, lineHeight: 22 }}>A page, a question and a little idea to talk about. Share the story with a grown-up whenever you like.</Label></View></View>}
  </View>;
}
