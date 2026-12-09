import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import type { GuideId } from '../data/model';
import type { TeacherLesson } from '../data/teacherLesson';
import { guideFor } from '../data/guides';
import { useLearning } from '../state/AppProvider';
import { useLessonAudio } from '../services/AudioProvider';
import { Button, Heading, Label, Mascot } from './Primitives';
import { colors, fonts } from './theme';

export function GuidedWordTeacher({ lesson, guideId = 'pip', reducedMotion, passageLabel = 'sentence' }: { lesson: TeacherLesson; guideId?: GuideId; reducedMotion: boolean; passageLabel?: 'sentence' | 'story' }) {
  const { state } = useLearning();
  const audio = useLessonAudio();
  const stopRef = useRef(audio.stop);
  stopRef.current = audio.stop;
  const [step, setStep] = useState<number | null>(null);
  const [systemReduced, setSystemReduced] = useState(true);
  const offset = useSharedValue(0);
  const currentClue = step === null ? undefined : lesson.clues[step];
  const pointerStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const sound = state.settings.sound;
  const still = reducedMotion || systemReduced;
  const guide = guideFor(guideId);
  const clueNames = lesson.clues.map(clue => clue.word);
  const hint = 'Choose ' + clueNames.slice(0, -1).join(', ') + ', or ' + clueNames.at(-1) + ' to start.';
  useEffect(() => () => stopRef.current(), [guideId, lesson.id]);
  useEffect(() => {
    let active = true;
    let changed = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      changed = true;
      if (active) setSystemReduced(value);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (active && !changed) setSystemReduced(value);
    }).catch(() => {});
    return () => { active = false; subscription.remove(); };
  }, []);
  useEffect(() => {
    cancelAnimation(offset);
    offset.value = 0;
    if (step === null || still) return;
    offset.value = withSequence(withTiming(-7, { duration: 170 }), withTiming(0, { duration: 220 }));
    return () => { cancelAnimation(offset); };
  }, [offset, step, still]);

  const showClue = (index: number) => {
    setStep(index);
    if (sound) audio.playCue(lesson.clues[index]!.cue, guideId);
  };
  const hearSentence = () => {
    setStep(null);
    if (sound) audio.playCue(lesson.sentenceCue, guideId);
  };
  const replay = () => {
    if (sound) audio.playCue(currentClue?.cue ?? lesson.sentenceCue, guideId);
  };

  return <View style={styles.card}>
    <Heading style={styles.heading}>Follow your guide</Heading>
    <Label style={styles.body}>{passageLabel === 'story' ? 'Hear the short story, then tap a word to follow the clues. Take your time.' : 'Hear the sentence, then tap a word to explore its job. Take your time.'}</Label>
    <View style={styles.stage}>
      <Mascot guideId={guideId} size={76} floating={false}
        mood={step === null || still || audio.isPaused ? 'idle' : audio.isPlaying ? 'listening' : 'thinking'} />
      <View style={styles.sentence}>
        {lesson.words.map((word, index) => {
          const clueIndex = lesson.clues.findIndex(clue => clue.wordIndex === index);
          const clue = lesson.clues[clueIndex];
          if (!clue) return <Label key={index} style={styles.word}>{word}</Label>;
          const focused = step === clueIndex;
          return <Pressable key={index} accessibilityRole="button" accessibilityLabel={'Explore ' + clue.word + (focused ? ', selected' : '')}
            accessibilityState={{ selected: focused }} onPress={() => showClue(clueIndex)}
            style={[styles.wordButton, focused && styles.focused]}>
            {focused && <Animated.View testID="teacher-pointer" accessible={false} importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden style={[styles.pointer, pointerStyle]} />}
            <Label style={[styles.word, styles.keyword]}>{word}</Label>
          </Pressable>;
        })}
      </View>
    </View>
    <Label accessibilityLiveRegion="polite" style={styles.explanation}>
      {currentClue?.text ?? hint}
    </Label>
    {sound ? <>
      <Label style={styles.status} accessibilityLiveRegion="polite">
        {audio.isPaused ? "Voice paused. Resume when you're ready." : audio.isPlaying ? guide.name + ' is speaking.' : 'Listen again whenever you like.'}
      </Label>
      <View style={styles.controls}>
        <Button secondary icon="sound" onPress={step === null ? hearSentence : replay} style={styles.control}>
          {step === null ? 'Hear the ' + passageLabel : 'Hear this clue again'}
        </Button>
        {(audio.isPlaying || audio.isPaused) && <Button secondary onPress={audio.isPaused ? audio.resume : audio.pause} style={styles.control}>
          {audio.isPaused ? 'Resume voice' : 'Pause voice'}
        </Button>}
      </View>
      {step !== null && <Button secondary onPress={hearSentence}>{'Hear the whole ' + passageLabel}</Button>}
      {audio.error && <Label accessibilityRole="alert" style={styles.body}>{audio.error}</Label>}
    </> : <Label style={styles.status}>Sound is off. Explore the highlighted words and read along together.</Label>}
    {step === null ? <Button secondary onPress={() => showClue(0)}>Show the first clue</Button> : <>
      {step < lesson.clues.length - 1 && <Button secondary onPress={() => showClue(step + 1)}>Next clue</Button>}
      <Button secondary onPress={() => { audio.stop(); setStep(null); }}>Reset clues</Button>
    </>}
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#F1F6EE', borderRadius: 20, padding: 14, gap: 12, borderWidth: 1, borderColor: '#D5E3D4' },
  heading: { fontSize: 21 },
  body: { fontSize: 16, lineHeight: 24 },
  stage: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  sentence: { flex: 1, minWidth: 160, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 4, rowGap: 5 },
  word: { fontSize: 19, lineHeight: 28 },
  keyword: { fontFamily: fonts.extra },
  wordButton: { minWidth: 48, minHeight: 58, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6, paddingHorizontal: 5, borderRadius: 10, borderWidth: 2, borderColor: '#A9C9C0', backgroundColor: '#FFFFFF' },
  focused: { borderColor: '#245E4D', backgroundColor: colors.mint },
  pointer: { position: 'absolute', top: 6, width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopWidth: 8, borderTopColor: '#245E4D' },
  explanation: { fontSize: 17, lineHeight: 25, padding: 13, borderRadius: 13, backgroundColor: '#FFFFFF' },
  status: { fontSize: 14, lineHeight: 21, color: '#425F57' },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  control: { flexGrow: 1, flexBasis: 150, paddingHorizontal: 12 },
});
