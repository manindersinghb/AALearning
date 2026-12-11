import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { GuideId } from '../data/model';
import { guideFor } from '../data/guides';
import { storyRetelling, type RetellingLine, type RetellingWhyChoice } from '../data/storyRetelling';
import { useLessonAudio } from '../services/AudioProvider';
import { useLearning } from '../state/AppProvider';
import { Button, Heading, IconButton, Label, Mascot } from './Primitives';
import { LearningCheckHeading } from './LearningCheckHeading';
import { TutorStoryScene } from './TutorStoryScene';
import { colors, fonts } from './theme';

/** Optional, in-memory reasoning practice. It never records or awards progress. */
export function StoryWhyQuestion({ guideId, onBack }: { guideId: GuideId; onBack: () => void }) {
  const { state } = useLearning();
  const audio = useLessonAudio();
  const stop = useRef(audio.stop);
  stop.current = audio.stop;
  const [selected, setSelected] = useState<RetellingWhyChoice | null>(null);
  const [lastLine, setLastLine] = useState(storyRetelling.why.question);
  const [focusTurn, setFocusTurn] = useState(0);
  const guide = guideFor(guideId);
  const sound = state.settings.sound;
  const instruction = selected?.feedback ?? storyRetelling.why.question;

  useEffect(() => () => stop.current(), []);

  function speak(line: RetellingLine) {
    setLastLine(line);
    if (sound) audio.playCue(line.cue, guideId);
  }

  function choose(choice: RetellingWhyChoice) {
    if (selected?.correct) return;
    setSelected(choice);
    setFocusTurn(turn => turn + 1);
    speak(choice.feedback);
  }

  function retry() {
    audio.stop();
    setSelected(null);
    setFocusTurn(turn => turn + 1);
    speak(storyRetelling.why.question);
  }

  return <View style={styles.activity}>
    <Heading style={styles.title}>Think about why</Heading>
    <Label style={styles.body}>Choose the reason from our picnic story.</Label>
    <View style={[styles.dialogue, { backgroundColor: guide.color }]}>
      <Mascot guideId={guideId} size={54} floating={false} mood={sound && audio.isPlaying ? 'listening' : 'idle'} />
      <View style={styles.message}>
        <Label style={styles.guideName}>{guide.name}</Label>
        <Label style={styles.body}>{lastLine.text}</Label>
      </View>
    </View>
    {selected && <Label style={styles.body}>{storyRetelling.why.question.text}</Label>}
    <LearningCheckHeading key={focusTurn} announcement={instruction.text}>
      <Label style={[styles.instruction, selected && (selected.correct ? styles.success : styles.hint)]}>{instruction.text}</Label>
    </LearningCheckHeading>
    <View style={styles.choices}>
      {storyRetelling.why.choices.map(choice => <View key={choice.id} style={styles.choiceColumn}>
        <Pressable accessibilityRole="button" accessibilityLabel={'Choose ' + choice.text + ' ' + choice.description}
          accessibilityState={{ selected: selected?.id === choice.id, disabled: !!selected?.correct }} disabled={!!selected?.correct}
          onPress={() => choose(choice)}
          style={({ pressed }) => [styles.choice, selected?.id === choice.id && (choice.correct ? styles.correctChoice : styles.retryChoice), pressed && styles.pressed]}>
          <View accessible={false} aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.picture}>
            <TutorStoryScene compact picture={choice.picture} description={choice.description} />
          </View>
          <Label style={styles.choiceText}>{choice.text}</Label>
          {selected?.id === choice.id && <Label style={styles.selection}>{choice.correct ? 'Your reason' : 'Try another picture'}</Label>}
        </Pressable>
        {sound && <IconButton name="sound" label={'Hear choice: ' + choice.text} onPress={() => speak(choice)} style={styles.choiceAudio} />}
      </View>)}
    </View>
    {selected?.correct && <Label style={styles.body}>Tell the reason together in your own words. You can use because.</Label>}
    {selected && <Button secondary onPress={retry}>Try the question again</Button>}
    {sound ? <>
      <View style={styles.controls}>
        <Button secondary icon="sound" onPress={() => speak(storyRetelling.why.question)} style={styles.control}>Hear the question</Button>
        <Button secondary icon="sound" onPress={() => speak(lastLine)} style={styles.control}>Hear that again</Button>
      </View>
      {(audio.isPlaying || audio.isPaused) && <Button secondary onPress={audio.isPaused ? audio.resume : audio.pause}>{audio.isPaused ? 'Resume voice' : 'Pause voice'}</Button>}
      {audio.error && <Label accessibilityRole="alert" style={styles.body}>{audio.error}</Label>}
    </> : <Label style={styles.body}>Sound is off. Follow the pictures and words together.</Label>}
    <Button secondary onPress={() => { audio.stop(); onBack(); }}>Back to my retelling</Button>
  </View>;
}

const styles = StyleSheet.create({
  activity: { gap: 14 },
  title: { fontSize: 23, lineHeight: 31 },
  body: { fontSize: 16, lineHeight: 24 },
  dialogue: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 18, alignItems: 'center' },
  message: { flex: 1, gap: 3 },
  guideName: { fontSize: 14, fontFamily: fonts.extra },
  instruction: { padding: 13, borderRadius: 14, backgroundColor: colors.lavender, fontSize: 17, lineHeight: 25, fontFamily: fonts.bold },
  hint: { backgroundColor: '#FFF0E7' },
  success: { backgroundColor: colors.mint },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  choiceColumn: { flexGrow: 1, flexBasis: '45%', minWidth: 112, gap: 7 },
  choice: { flex: 1, gap: 9, minHeight: 143, padding: 8, alignItems: 'center', borderWidth: 2, borderRadius: 17, borderColor: '#A9C9C0', backgroundColor: '#FFFFFF' },
  correctChoice: { backgroundColor: colors.mint, borderColor: colors.green },
  retryChoice: { backgroundColor: '#FFF0E7', borderColor: '#C77554' },
  picture: { width: '100%' },
  choiceText: { fontSize: 16, lineHeight: 23, fontFamily: fonts.extra, textAlign: 'center' },
  selection: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  pressed: { opacity: 0.8 },
  choiceAudio: { alignSelf: 'stretch' },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  control: { flexGrow: 1, flexBasis: 180, paddingHorizontal: 12 },
});
