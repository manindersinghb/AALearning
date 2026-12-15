import React, { useState } from 'react';
import { View } from 'react-native';
import { activities } from '../data/content';
import { masteryLevels, masteryMinimumAge, masteryPassed, masteryPassScore, masteryScore } from '../data/mastery';
import { useLearning } from '../state/AppProvider';
import { LevelOneTeacher } from '../ui/LevelOneTeacher';
import { LevelTwoTeacher } from '../ui/LevelTwoTeacher';
import { LevelThreeTeacher } from '../ui/LevelThreeTeacher';
import { ModalShell } from '../ui/ModalShell';
import { LearningCheckHeading } from '../ui/LearningCheckHeading';
import { Button, Heading, Label, Tag } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';

export function MasteryLevels({ openActivity }: { openActivity: (id: string) => void }) {
  const { state, dispatch, saveStatus } = useLearning();
  const profile = state.profiles.find(p => p.id === state.activeProfileId);
  const [selected, setSelected] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const [choice, setChoice] = useState<number | null>(null);
  if (!profile || profile.age < masteryMinimumAge) return null;
  const passed = masteryPassed(state.completions, profile.id);
  const level = selected === null ? undefined : masteryLevels[selected - 1];
  const question = level?.questions[answers.length];
  const score = selected === null || !checking ? null : masteryScore(selected, answers);
  function reset(next?: number) {
    setSelected(next ?? null);
    setChecking(false);
    setAnswers([]);
    setChoice(null);
  }
  function submit() {
    if (selected === null || choice === null || !question || !profile) return;
    const updated = [...answers, choice];
    const total = masteryScore(selected, updated);
    setAnswers(updated);
    setChoice(null);
    if (total !== null && total >= masteryPassScore && selected === passed + 1) {
      dispatch({ type: 'complete-mastery', profileId: profile.id, level: selected, answers: updated, completedAt: new Date().toISOString() });
    }
  }
  return <View style={{ padding: 22, borderRadius: 23, backgroundColor: colors.lavender, gap: 13 }}>
    <Tag>READING & GRAMMAR</Tag>
    <Heading style={{ fontSize: 24 }}>Reading & grammar practice</Heading>
    <Label style={{ lineHeight: 22 }}>Try a lesson, then do a little check. Four of five answers unlock the next level. Take your time and try again whenever you like.</Label>
    {masteryLevels.map((item, index) => {
      const number = index + 1;
      const unlocked = number <= passed + 1;
      return <View key={item.title} style={{ padding: 14, borderRadius: 16, gap: 7, backgroundColor: '#FFFFFF' }}>
        <Heading style={{ fontSize: 18 }}>Level {number}: {item.title}</Heading>
        <Label style={{ lineHeight: 20 }}>{item.focus}</Label>
        <Label style={{ color: colors.muted }}>{number <= passed ? 'Completed' : unlocked ? 'Ready for you' : 'Locked until you pass Level ' + (number - 1)}</Label>
        {unlocked && <Button secondary onPress={() => reset(number)}>{number <= passed ? 'Revisit Level ' + number : 'Open Level ' + number}</Button>}
      </View>;
    })}
    {level && selected !== null && <ModalShell visible onClose={() => reset()} title={'Level ' + selected + ': ' + level.title} subtitle={checking ? 'Your private learning check' : 'Practice at your own pace'}>
      {!checking ? <>
        <Heading style={{ fontSize: 20 }}>Try this together</Heading>
        {selected === 1 ? <LevelOneTeacher key={profile.id} guideId={profile.guideId} reducedMotion={state.settings.reducedMotion} /> : selected === 2 ? <LevelTwoTeacher key={profile.id} guideId={profile.guideId} reducedMotion={state.settings.reducedMotion} /> : selected === 3 ? <LevelThreeTeacher key={profile.id} guideId={profile.guideId} /> : <><Label style={{ lineHeight: 24 }}>{level.practice[0]}</Label><Label style={{ lineHeight: 24 }}>{level.practice[1]}</Label></>}
        {level.lessons.map(id => {
          const activity = activities.find(a => a.id === id);
          return activity && <Button key={id} secondary onPress={() => { reset(); openActivity(id); }}>{activity.title}</Button>;
        })}
        <Button onPress={() => setChecking(true)}>Start the five-question check</Button>
      </> : question ? <>
        <LearningCheckHeading announcement={'Question ' + (answers.length + 1) + ' of ' + level.questions.length + '. ' + question[0] + ' ' + question[1]}>
        <Label>Question {answers.length + 1} of {level.questions.length}</Label>
        <Label style={{ lineHeight: 24, padding: 14, backgroundColor: colors.lavender, borderRadius: 14 }}>{question[0]}</Label>
        <Label style={{ fontSize: 20, lineHeight: 28, fontFamily: fonts.extra }}>{question[1]}</Label>
        </LearningCheckHeading>
        {question[2].map((option, index) => <Button secondary={choice !== index} label={option + (choice === index ? ", selected" : "")} key={option} onPress={() => setChoice(index)}>{option}</Button>)}
        {choice !== null && <Label>Selected answer: {question[2][choice]}</Label>}
        <Button disabled={choice === null} onPress={submit}>{answers.length + 1 === level.questions.length ? 'Finish my check' : 'Next question'}</Button>
      </> : score !== null ? <>
        <LearningCheckHeading announcement={(score >= masteryPassScore ? 'You passed this level! ' : 'Every try helps you learn. ') + score + ' out of ' + level.questions.length + ' correct.'}>
        <Label style={{ fontSize: 22, lineHeight: 30, fontFamily: fonts.extra }}>{score >= masteryPassScore ? 'You passed this level!' : 'Every try helps you learn'}</Label>
        <Label>{score} out of {level.questions.length} correct.</Label>
        </LearningCheckHeading>
        <Label>{score < masteryPassScore ? 'Review the clues below and try again when you are ready.' : saveStatus === 'error' ? 'Your progress could not be saved. Close this check and retry local storage.' : saveStatus === 'saving' ? 'Saving your progress…' : selected === masteryLevels.length ? 'You have finished the current learning levels.' : 'The next level is ready for you.'}</Label>
        {level.questions.map((item, index) => <View key={item[1]} style={{ padding: 12, gap: 5, borderRadius: 12, backgroundColor: '#FFFFFF' }}>
          <Label>{index + 1}. {answers[index] === item[3] ? 'You got it' : 'A clue to remember'}</Label><Label style={{ lineHeight: 22 }}>{item[4]}</Label>
        </View>)}
        <Button secondary onPress={() => reset(selected)}>Back to practice</Button>
        <Button onPress={() => reset()}>See my levels</Button>
      </> : null}
    </ModalShell>}
  </View>;
}
