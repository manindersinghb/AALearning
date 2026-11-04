import React, { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { AudioKey } from '../../data/content';
import { CurriculumLesson, explanationAudio, instructionAudio, questionAudio } from '../../data/curriculum';
import { useLearning } from '../../state/AppProvider';
import { useLessonAudio } from '../../services/AudioProvider';
import { Button, Heading, Label, Tag } from '../../ui/Primitives';
import { colors, fonts } from '../../ui/theme';
import { GuideFeedback } from '../../ui/GuideFeedback';
import { ShapePicture } from '../../ui/ShapePicture';

export function QuestionActivity({ lesson, onComplete }: { lesson: CurriculumLesson; onComplete: (needsReview?: boolean) => void }) {
  const { state } = useLearning();
  const { play, stop } = useLessonAudio();
  const [step, setStep] = useState(0);
  const [correct, setCorrect] = useState(false);
  const [message, setMessage] = useState('');
  const [ordered, setOrdered] = useState<number[]>([]);
  const needsReview = useRef(false);
  const question = lesson.questions[step];
  if (!question) return <Label>This little adventure is being prepared.</Label>;
  const answer = (matches: boolean) => {
    if (correct) return;
    if (matches) {
      setCorrect(true); setMessage(question.explanation);
      if (state.settings.sound) play(explanationAudio(lesson.id, question.id) as AudioKey);
    } else { needsReview.current = true; setMessage(question.tokens ? 'Read your sentence together. Try starting with the capital letter, and give it another go.' : 'Let’s look or listen together and try another idea. You have time.'); }
  };
  const next = () => {
    stop();
    if (step + 1 === lesson.questions.length) onComplete(needsReview.current);
    else { setStep(step + 1); setCorrect(false); setMessage(''); setOrdered([]); }
  };
  return <>
    <GuideFeedback mood={correct ? 'celebrating' : 'thinking'} />
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><Tag backgroundColor={lesson.color}>{lesson.skill.toUpperCase()}</Tag><Label style={{ fontSize: 12, color: colors.muted }}>{step + 1} of {lesson.questions.length}</Label></View>
    {step === 0 && <View style={{ backgroundColor: '#FFFFFF', padding: 16, borderRadius: 17, gap: 10 }}><Label style={{ fontSize: 13, lineHeight: 21, color: colors.muted }}>{lesson.instruction}</Label><Button secondary icon="sound" onPress={() => play(instructionAudio(lesson.id) as AudioKey)}>Hear how to play</Button></View>}
    <Heading style={{ textAlign: 'center', fontSize: 27 }}>{question.prompt}</Heading>
    <View style={{ backgroundColor: lesson.color, padding: 22, borderRadius: 23, alignItems: 'center', gap: 16 }}>
      {lesson.skill === 'Shapes' ? <ShapePicture shape={question.id} /> : <Label style={{ fontSize: question.visual.length > 18 ? 25 : question.visual.length > 8 ? 34 : 55, textAlign: 'center', lineHeight: 65 }}>{question.visual}</Label>}
      {question.operation && <View accessible accessibilityLabel={question.operation.sign === '+' ? `${question.operation.left} counters plus ${question.operation.right} counters` : `${question.operation.left} counters with ${question.operation.right} taken away`} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
        {Array.from({ length: question.operation.left }, (_, i) => <Label key={`left-${i}`} style={{ fontSize: 24, opacity: question.operation!.sign === '−' && i < question.operation!.right ? 0.24 : 1 }}>{question.operation!.sign === '−' && i < question.operation!.right ? '◌' : '🍓'}</Label>)}
        {question.operation.sign === '+' && <><Label style={{ fontSize: 25 }}> + </Label>{Array.from({ length: question.operation.right }, (_, i) => <Label key={`right-${i}`} style={{ fontSize: 24 }}>🫐</Label>)}</>}
      </View>}
      <Button secondary icon="sound" onPress={() => play(questionAudio(lesson.id, question.id) as AudioKey)}>Hear the question</Button>
    </View>
    {question.tokens ? <>
      <View accessibilityLabel="Your sentence" style={{ minHeight: 70, padding: 12, backgroundColor: '#FFFFFF', borderRadius: 17, borderWidth: 1, borderColor: colors.line, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {ordered.length ? ordered.map((index, position) => <Pressable key={position} accessibilityRole="button" accessibilityLabel={`Remove ${question.tokens![index]} from sentence`} disabled={correct} onPress={() => setOrdered(ordered.filter((_, i) => i !== position))} style={{ minHeight: 46, justifyContent: 'center', paddingHorizontal: 13, borderRadius: 12, backgroundColor: colors.blue }}><Label style={{ fontFamily: fonts.bold }}>{question.tokens![index]}</Label></Pressable>) : <Label style={{ fontSize: 13, color: colors.muted }}>Your sentence will grow here. Tap a word to begin.</Label>}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 9 }}>{question.tokens.map((token, i) => <Button key={i} secondary disabled={correct || ordered.includes(i)} onPress={() => setOrdered([...ordered, i])}>{token}</Button>)}</View>
      {!correct && <><Button disabled={ordered.length !== question.tokens.length} onPress={() => answer(ordered.map(i => question.tokens![i]).join(' ') === question.sentence)}>Check my sentence</Button><Button secondary onPress={() => { setOrdered([]); setMessage(''); }}>Start my sentence again</Button></>}
    </> : <View style={{ gap: 10 }}>{question.choices.map((choice, i) => <Pressable key={`${step}-${i}`} accessibilityRole="button" accessibilityLabel={`Choose ${choice}`} accessibilityState={{ selected: correct && i === question.correct, disabled: correct }} disabled={correct} onPress={() => answer(i === question.correct)} style={{ minHeight: 60, padding: 17, borderRadius: 17, backgroundColor: correct && i === question.correct ? colors.mint : '#FFFFFF', borderWidth: 1, borderColor: correct && i === question.correct ? colors.green : colors.line, justifyContent: 'center' }}><Label style={{ fontFamily: fonts.bold, textAlign: 'center', fontSize: 17 }}>{choice}</Label></Pressable>)}</View>}
    {!!message && <View accessibilityLiveRegion="polite" style={{ backgroundColor: correct ? colors.mint : '#F6F1E7', padding: 17, borderRadius: 17, gap: 11 }}><Label style={{ lineHeight: 23, fontSize: 14, color: colors.green }}>{message}</Label>{correct && <Button secondary icon="sound" onPress={() => play(explanationAudio(lesson.id, question.id) as AudioKey)}>Hear why it fits</Button>}</View>}
    {correct && <Button icon="arrow" onPress={next}>{step + 1 === lesson.questions.length ? 'A lovely little discovery!' : 'Try the next idea'}</Button>}
  </>;
}
