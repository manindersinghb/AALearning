import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { GuideId } from '../data/model';
import lesson from '../data/teacherLevelThree.json';
import { useLessonAudio } from '../services/AudioProvider';
import { useLearning } from '../state/AppProvider';
import { Button, Heading, Label, Mascot } from './Primitives';
import { colors, fonts } from './theme';

export function LevelThreeTeacher({ guideId = 'pip' }: { guideId?: GuideId }) {
  const { state } = useLearning();
  const { sound } = state.settings;
  const audio = useLessonAudio();
  const stopRef = useRef(audio.stop);
  stopRef.current = audio.stop;
  const owned = useRef(false);
  const [selection, setSelection] = useState<string | null>(null);
  const selected = lesson.choices.find(choice => choice.id === selection);
  const [lastCue, setLastCue] = useState<string | null>(null);

  useEffect(() => () => {
    if (owned.current) stopRef.current();
    owned.current = false;
  }, [guideId]);

  function play(cue: string) {
    if (!sound) return;
    owned.current = true;
    setLastCue(cue);
    audio.playCue(cue, guideId);
  }

  function choose(choice: (typeof lesson.choices)[number]) {
    setSelection(choice.id);
    play(choice.cue);
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(choice.feedback);
  }

  function reset() {
    if (owned.current) audio.stop();
    owned.current = false;
    setLastCue(null);
    setSelection(null);
  }

  return <View style={styles.card}>
    <View style={styles.header}>
      <Mascot guideId={guideId} size={58} floating={false} />
      <Heading style={styles.heading}>Find the clue</Heading>
    </View>
    <Label style={styles.body}>Read or hear the short story. Then tap the detail that helps answer the question.</Label>
    <Label style={styles.story}>{lesson.story}</Label>
    {sound && <Button secondary icon="sound" onPress={() => play(lesson.storyCue)}>Hear the story</Button>}
    <Heading style={styles.question}>{lesson.question}</Heading>
    {sound && <Button secondary icon="sound" onPress={() => play(lesson.questionCue)}>Hear the question</Button>}
    {lesson.choices.map(choice => {
      const active = selection === choice.id;
      return <Pressable key={choice.id} accessibilityRole="button" accessibilityLabel={choice.label + (active ? ', selected' : '')}
        accessibilityState={{ selected: active }} onPress={() => choose(choice)}
        style={({ pressed }) => [styles.choice, active && (choice.correct ? styles.correct : styles.retry), pressed && styles.pressed]}>
        <Label style={styles.choiceText}>{choice.label}</Label>
        {active && <Label style={styles.marker}>{choice.correct ? 'Clue found' : 'Your pick'}</Label>}
      </Pressable>;
    })}
    <Label accessibilityLiveRegion="polite" style={styles.feedback}>
      {selected?.feedback ?? 'Choose one detail. You can try again as often as you like.'}
    </Label>
    {sound ? <>
      {lastCue && <Button secondary icon="sound" onPress={() => play(lastCue)}>Hear it again</Button>}
      {lastCue && (audio.isPlaying || audio.isPaused) && <Button secondary onPress={audio.isPaused ? audio.resume : audio.pause}>
        {audio.isPaused ? 'Resume voice' : 'Pause voice'}
      </Button>}
      {lastCue && audio.error && <Label accessibilityRole="alert">{audio.error}</Label>}
    </> : <Label style={styles.body}>Sound is off. You can read and tap the clues.</Label>}
    {(selected || lastCue) && <Button secondary onPress={reset}>Reset clues</Button>}
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#F1F6EE', borderRadius: 20, padding: 14, gap: 12, borderWidth: 1, borderColor: '#D5E3D4' },
  header: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  heading: { fontSize: 23, flexShrink: 1 },
  body: { fontSize: 16, lineHeight: 24 },
  story: { fontSize: 18, lineHeight: 27, padding: 12, borderRadius: 12, backgroundColor: '#FFFFFF' },
  question: { fontSize: 19, lineHeight: 26 },
  choice: { minHeight: 56, justifyContent: 'center', padding: 12, gap: 3, borderWidth: 2, borderColor: '#A9C9C0', borderRadius: 12, backgroundColor: '#FFFFFF' },
  correct: { borderColor: '#245E4D', backgroundColor: colors.mint },
  retry: { borderColor: '#9C5143', backgroundColor: '#FFF1E8' },
  pressed: { opacity: 0.8 },
  choiceText: { fontSize: 17, lineHeight: 24, fontFamily: fonts.extra },
  marker: { fontSize: 13, lineHeight: 18 },
  feedback: { fontSize: 17, lineHeight: 25, padding: 12, borderRadius: 12, backgroundColor: '#FFFFFF' },
});
