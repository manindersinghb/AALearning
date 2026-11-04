import React, { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { AudioKey, story } from '../../data/content';
import { CurriculumLesson, explanationAudio, sceneAudio, sceneQuestionAudio } from '../../data/curriculum';
import { useLearning } from '../../state/AppProvider';
import { useLessonAudio } from '../../services/AudioProvider';
import { Button, Heading, Label, Tag } from '../../ui/Primitives';
import { colors, fonts } from '../../ui/theme';
import { GuideFeedback } from '../../ui/GuideFeedback';
export function StoryActivity({ lesson, onComplete }: { lesson?: CurriculumLesson; onComplete: (needsReview?: boolean) => void }) {
  const { state } = useLearning();
  const { play, stop } = useLessonAudio();
  const [page, setPage] = useState(0);
  const [correct, setCorrect] = useState(false);
  const [message, setMessage] = useState('');
  const needsReview = useRef(false);
  const scenes = lesson?.kind === 'story' ? lesson.scenes : story;
  const scene = scenes[page]!;
  const explanation = 'explanation' in scene && typeof scene.explanation === 'string' ? scene.explanation : 'That fits the little story. Let’s see what happens next.';
  const readKey = (lesson ? sceneAudio(lesson.id, page) : `story-${page}`) as AudioKey;
  const askKey = (lesson ? sceneQuestionAudio(lesson.id, page) : `story-question-${page}`) as AudioKey;
  return <>
    <GuideFeedback mood={correct ? 'celebrating' : 'thinking'} />
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 7 }}><Tag backgroundColor={colors.lavender} color={colors.purple}>{(lesson?.title ?? 'The little seed').toUpperCase()}</Tag><Label style={{ color: colors.muted, fontSize: 12 }}>Page {page + 1} of {scenes.length}</Label></View>
    <View style={{ alignItems: 'center', backgroundColor: colors.lavender, padding: 25, borderRadius: 24, gap: 16 }}><Label style={{ fontSize: 91 }}>{scene.emoji}</Label><Heading style={{ fontSize: 28, textAlign: 'center' }}>{scene.title}</Heading><Label style={{ lineHeight: 28, textAlign: 'center', maxWidth: 470 }}>{scene.text}</Label><Button icon="sound" secondary onPress={() => play(readKey)}>Read this page to me</Button></View>
    <Heading style={{ fontSize: 21 }}>{scene.question}</Heading><Button secondary icon="sound" onPress={() => play(askKey)}>Hear the question & choices</Button>
    <View style={{ gap: 10 }}>{scene.choices.map((choice, i) => <Pressable key={`${page}-${choice}`} accessibilityRole="button" accessibilityLabel={choice} accessibilityState={{ selected: correct && i === scene.correct, disabled: correct }} disabled={correct} onPress={() => {
      if (i === scene.correct) { setCorrect(true); setMessage(explanation); if (lesson && state.settings.sound) play(explanationAudio(lesson.id, String(page)) as AudioKey); }
      else { needsReview.current = true; setMessage('Let’s listen to the page again and look for a clue together.'); }
    }} style={{ minHeight: 62, padding: 18, borderRadius: 17, backgroundColor: correct && i === scene.correct ? colors.mint : '#FFFFFF', borderWidth: 1, borderColor: correct && i === scene.correct ? colors.green : colors.line }}><Label style={{ fontFamily: fonts.bold }}>{choice}</Label></Pressable>)}</View>
    {!!message && <Label accessibilityLiveRegion="polite" style={{ color: colors.green, textAlign: 'center', fontSize: 14, lineHeight: 23 }}>{message}</Label>}
    {correct && <Button icon="arrow" onPress={() => { stop(); if (page + 1 === scenes.length) onComplete(needsReview.current); else { setPage(page + 1); setCorrect(false); setMessage(''); } }}>{page + 1 === scenes.length ? 'What a lovely little story!' : 'Turn the page'}</Button>}
  </>;
}
