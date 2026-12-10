import React, { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { recapQuestions } from '../../data/revision';
import { useLearning } from '../../state/AppProvider';
import { useLessonAudio } from '../../services/AudioProvider';
import { Button, Heading, Label, Mascot, Tag } from '../../ui/Primitives';
import { colors, fonts } from '../../ui/theme';
import { GuideFeedback } from '../../ui/GuideFeedback';
import { ShapePicture } from '../../ui/ShapePicture';
export function RecapActivity({ onComplete, onClose }: { onComplete: (needsReview?: boolean) => void; onClose: () => void }) {
  const { state } = useLearning();
  const { play, stop } = useLessonAudio();
  const [questions] = useState(() => recapQuestions(state, state.activeProfileId));
  const [step, setStep] = useState(0);
  const [correct, setCorrect] = useState(false);
  const [message, setMessage] = useState('');
  const needsReview = useRef(false);
  const question = questions[step];
  if (!question) return <View style={{ alignItems: 'center', padding: 25, gap: 19 }}><Mascot size={145} floating={false} /><Heading style={{ textAlign: 'center' }}>First, a little exploring.</Heading><Label style={{ textAlign: 'center', lineHeight: 24, color: colors.muted }}>Try a word, number adventure or story first. Your recap will use things you have already explored.</Label><Button onPress={onClose}>Find my first adventure</Button></View>;
  return <>
    <GuideFeedback mood={correct ? 'celebrating' : 'thinking'} />
    <Tag backgroundColor={colors.peach} color={colors.peachInk}>THIS WEEK’S LITTLE RECAP · {step + 1} OF {questions.length}</Tag>
    <Label style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>Familiar things to revisit. No timer, no score, just another little try.</Label>
    {question.passage && <View style={{ gap: 8 }}>
      <Label style={{ lineHeight: 24 }}>{question.passage}</Label>
      {question.passageAudio && <Button icon="sound" secondary onPress={() => question.passageAudio && play(question.passageAudio)}>Hear the story clue</Button>}
    </View>}
    <Heading style={{ textAlign: 'center' }}>{question.prompt}</Heading>
    <View style={{ backgroundColor: colors.peach, borderRadius: 23, padding: 30, alignItems: 'center' }}>{question.shape ? <ShapePicture shape={question.shape} /> : <Label style={{ fontSize: question.visual.length > 16 ? 28 : 53, textAlign: 'center', lineHeight: 65 }}>{question.visual}</Label>}</View>
    <Button icon="sound" secondary onPress={() => play(question.audio)}>Listen together</Button>
    <View style={{ gap: 10 }}>{question.choices.map((choice, i) => <Pressable key={`${step}-${i}`} accessibilityRole="button" accessibilityLabel={choice} accessibilityState={{ disabled: correct, selected: correct && i === question.correct }} disabled={correct} onPress={() => {
      if (i === question.correct) { setCorrect(true); setMessage(question.explanation ?? 'A lovely little discovery to remember!'); if (state.settings.sound) play(question.explanationKey ?? 'encouragement'); }
      else { needsReview.current = true; setMessage('Let’s look or listen together and give it another go.'); }
    }} style={{ backgroundColor: correct && i === question.correct ? colors.mint : '#FFFFFF', padding: 18, borderRadius: 17, minHeight: 60, borderColor: colors.line, borderWidth: 1, justifyContent: 'center' }}>{question.choiceVisuals?.[i] && <Label style={{ fontSize: 32, textAlign: 'center', marginBottom: 7 }}>{question.choiceVisuals[i]}</Label>}<Label style={{ fontSize: 17, textAlign: 'center', fontFamily: fonts.extra }}>{choice}</Label></Pressable>)}</View>
    {!!message && <Label accessibilityLiveRegion="polite" style={{ textAlign: 'center', color: colors.green, fontSize: 14, lineHeight: 23 }}>{message}</Label>}
    {correct && <Button icon="arrow" onPress={() => { stop(); if (step + 1 === questions.length) onComplete(needsReview.current); else { setStep(step + 1); setCorrect(false); setMessage(''); } }}>{step + 1 === questions.length ? 'What a lovely look back!' : 'Another little discovery'}</Button>}
  </>;
}
