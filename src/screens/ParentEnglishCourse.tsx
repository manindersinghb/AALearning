import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { chaptersForEnglishCourse, englishGoals, validEnglishCourse, type EnglishCourseSelection, type EnglishGoalId, type WorkshopMode } from '../data/englishCourse';
import { useLearning } from '../state/AppProvider';
import { Button, Heading, Label } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';

export function ParentEnglishCourse({ profileId }: { profileId: string }) {
  return <EnglishCourseEditor key={profileId} profileId={profileId} />;
}

function EnglishCourseEditor({ profileId }: { profileId: string }) {
  const { state, dispatch, saveStatus, error } = useLearning();
  const profile = state.profiles.find(item => item.id === profileId);
  const [editing, setEditing] = useState(false);
  const [goals, setGoals] = useState<EnglishGoalId[]>([]);
  const [starts, setStarts] = useState<Partial<Record<EnglishGoalId, string>>>({});
  const [workshopMode, setWorkshopMode] = useState<WorkshopMode>('supported');
  const disabled = !!error || saveStatus !== 'saved';
  if (!profile) return null;
  const current = profile.englishCourse;
  const selection: EnglishCourseSelection = {
    choices: goals.map(goalId => ({ goalId, startChapterId: starts[goalId] ?? '' })),
    ...(workshopMode === 'challenge' ? { workshopMode } : {}),
  };
  const ready = validEnglishCourse(selection);
  const preview = ready ? chaptersForEnglishCourse(selection) : [];
  const begin = () => {
    if (disabled) return;
    setGoals(current?.choices.map(choice => choice.goalId) ?? []);
    setStarts(Object.fromEntries(current?.choices.map(choice => [choice.goalId, choice.startChapterId]) ?? []));
    setWorkshopMode(current?.workshopMode ?? 'supported');
    setEditing(true);
  };
  const toggleGoal = (goalId: EnglishGoalId) => {
    if (disabled) return;
    if (goals.includes(goalId)) {
      setGoals(goals.filter(id => id !== goalId));
      setStarts(previous => { const next = { ...previous }; delete next[goalId]; return next; });
    } else setGoals([...goals, goalId]);
  };

  return <View style={{ gap: 13 }}>
    <Heading style={{ fontSize: 21 }}>Their English course</Heading>
    <Label style={{ fontSize: 12, lineHeight: 20, color: colors.muted }}>Choose from the current sound, sentence and story practice. Pick the goals and starting chapters that feel useful for {profile.name}; no placement test is needed.</Label>
    {!editing ? <>
      {current ? current.choices.map(choice => {
        const goal = englishGoals.find(item => item.id === choice.goalId)!;
        const chapter = goal.chapters.find(item => item.id === choice.startChapterId)!;
        return <View key={goal.id} style={{ padding: 14, borderRadius: 14, gap: 6, backgroundColor: '#FFFFFF' }}>
          <Label style={{ fontFamily: fonts.extra }}>{goal.title}</Label>
          <Label>{`Start with ${chapter.title}`}</Label>
          <Label style={{ fontSize: 12, lineHeight: 20, color: colors.muted }}>{chapter.objective}</Label>
          <Label style={{ fontSize: 12, lineHeight: 20 }}>{`Example: ${chapter.example}`}</Label>
        </View>;
      }) : <Label style={{ fontSize: 13 }}>No English course chosen yet. You can keep browsing lessons or choose a starting point here.</Label>}
      {current && <Label style={{ fontSize: 13 }}>{`Sentence & conversation practice: ${current.workshopMode === 'challenge' ? 'Fresh challenge' : 'Support first'}`}</Label>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
        <Button secondary disabled={disabled} onPress={begin}>{current ? 'Edit English course' : 'Choose English goals'}</Button>
        {current && <Button secondary disabled={disabled} onPress={() => {
          if (!disabled) dispatch({ type: 'set-english-course', profileId, selection: null });
        }}>Remove English course</Button>}
      </View>
    </> : <>
      <Label style={{ fontSize: 13, lineHeight: 21 }}>Choose one or more goals. For each goal, read the examples and select a starting chapter. The course follows your chosen goal order.</Label>
      {englishGoals.map(goal => {
        const chosen = goals.includes(goal.id);
        return <View key={goal.id} style={{ gap: 9 }}>
          <Pressable accessibilityRole="checkbox" accessibilityLabel={`Choose ${goal.title}`} accessibilityHint={goal.description} accessibilityState={{ checked: chosen, disabled }} aria-checked={chosen} aria-disabled={disabled} disabled={disabled} onPress={() => toggleGoal(goal.id)} style={{ minHeight: 58, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: chosen ? colors.green : colors.line, backgroundColor: chosen ? colors.mint : '#FFFFFF', gap: 5 }}>
            <Label style={{ fontFamily: fonts.extra }}>{goal.title}</Label>
            <Label style={{ fontSize: 12, lineHeight: 20, color: colors.muted }}>{goal.description}</Label>
            <Label style={{ fontSize: 12, color: colors.green }}>{chosen ? 'Selected' : 'Choose this goal'}</Label>
          </Pressable>
          {chosen && <View style={{ gap: 8 }}>
            <Label style={{ fontFamily: fonts.bold }}>{`Starting chapter for ${goal.title}`}</Label>
            {goal.chapters.map(chapter => {
              const selected = starts[goal.id] === chapter.id;
              return <Pressable key={chapter.id} accessibilityRole="radio" accessibilityLabel={`Start ${goal.title} with ${chapter.title}`} accessibilityHint={`${chapter.objective} Example: ${chapter.example}`} accessibilityState={{ checked: selected, disabled }} aria-checked={selected} aria-disabled={disabled} disabled={disabled} onPress={() => { if (!disabled) setStarts(previous => ({ ...previous, [goal.id]: chapter.id })); }} style={{ minHeight: 58, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: selected ? colors.green : colors.line, backgroundColor: selected ? '#EDF3FA' : '#FFFFFF', gap: 5 }}>
                <Label style={{ fontFamily: fonts.bold }}>{chapter.title}</Label>
                <Label style={{ fontSize: 12, lineHeight: 20, color: colors.muted }}>{chapter.objective}</Label>
                <Label style={{ fontSize: 12, lineHeight: 20 }}>{`Example: ${chapter.example}`}</Label>
                <Label style={{ fontSize: 12, color: colors.green }}>{selected ? 'Starting here' : 'Choose this starting chapter'}</Label>
              </Pressable>;
            })}
          </View>}
        </View>;
      })}
      {goals.some(goal => goal === 'sentences' || goal === 'conversation') && <View style={{ gap: 9 }}>
        <Heading style={{ fontSize: 19 }}>Sentence & conversation starting style</Heading>
        {([
          ['supported', 'Support first', 'See an example, practice together, then try a new sentence or conversation.'],
          ['challenge', 'Fresh challenge', 'Start with a new sentence or conversation. Examples and hints are always available.'],
        ] as const).map(([mode, title, description]) => <Pressable key={mode} accessibilityRole="radio" accessibilityLabel={title} accessibilityState={{ checked: workshopMode === mode, disabled }} aria-checked={workshopMode === mode} aria-disabled={disabled} disabled={disabled} onPress={() => { if (!disabled) setWorkshopMode(mode); }} style={{ padding: 14, minHeight: 58, borderRadius: 14, borderWidth: 1, borderColor: workshopMode === mode ? colors.green : colors.line, backgroundColor: workshopMode === mode ? colors.mint : '#FFFFFF', gap: 5 }}>
          <Label style={{ fontFamily: fonts.bold }}>{title}</Label><Label style={{ lineHeight: 21 }}>{description}</Label>
        </Pressable>)}
      </View>}
      <View style={{ padding: 16, borderRadius: 16, backgroundColor: '#EDF3FA', gap: 8 }}>
        <Heading style={{ fontSize: 19 }}>Chapter preview</Heading>
        {preview.length ? preview.map((chapter, index) => <Label key={`${chapter.goalId}:${chapter.id}`} style={{ fontSize: 13, lineHeight: 21 }}>{`${index + 1}. ${chapter.title} · ${chapter.goalTitle}`}</Label>) : <Label style={{ fontSize: 13, lineHeight: 21 }}>Choose a goal and its starting chapter to see the course.</Label>}
      </View>
      <Label style={{ fontSize: 12, lineHeight: 20, color: colors.muted }}>You can change these choices or revisit chapters later. Existing discoveries and extra lesson priorities are kept.</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
        <Button disabled={disabled || !ready} onPress={() => {
          if (disabled || !validEnglishCourse(selection)) return;
          dispatch({ type: 'set-english-course', profileId, selection });
          setEditing(false);
        }}>Save English course</Button>
        <Button secondary onPress={() => setEditing(false)}>Cancel course changes</Button>
      </View>
    </>}
  </View>;
}
