import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { chaseVoice } from '../data/chaseVoice';
import { useLessonAudio } from '../services/AudioProvider';
import { useLearning } from '../state/AppProvider';
import { ModalShell } from '../ui/ModalShell';
import { Button, Heading, Label, Mascot } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';

export function ChaseDrawerLesson({ onClose, onBack }: { onClose: () => void; onBack: () => void }) {
  const { state } = useLearning();
  const { playCue, isPlaying, error } = useLessonAudio();
  const [turn, setTurn] = useState<'find' | 'look' | 'done'>('find');
  const [hint, setHint] = useState('');
  const clip = turn === 'find' ? chaseVoice.clue : chaseVoice.surprise;

  const listen = () => {
    if (state.settings.sound) playCue(turn === 'find' ? 'drawer:clue' : 'drawer:surprise', 'chase', clip.source);
  };

  const openDrawer = (drawer: 'top' | 'middle' | 'bottom') => {
    if (drawer !== 'top') {
      setHint('Listen for “top.” The top drawer is the highest one.');
      listen();
      return;
    }
    setHint('');
    setTurn('look');
    if (state.settings.sound) playCue('drawer:surprise', 'chase', chaseVoice.surprise.source);
  };

  return <ModalShell visible title="The empty drawer" subtitle="Listen to Chase and help him look." onClose={onClose} width={600}>
    <View style={styles.dialogue}>
      <Mascot guideId="chase" size={82} floating={false} mood={isPlaying ? 'listening' : turn === 'done' ? 'celebrating' : 'idle'} />
      <View style={styles.words}>
        <Label style={styles.speaker}>{isPlaying ? 'Chase is speaking' : 'Chase'}</Label>
        <Label accessibilityLiveRegion="polite" style={styles.caption}>{clip.caption}</Label>
      </View>
    </View>
    {state.settings.sound
      ? <Button secondary icon="sound" onPress={listen}>Hear Chase again</Button>
      : <Label style={styles.hint}>Sound is off. Follow the words in the speech bubble.</Label>}
    {state.settings.sound && error && <Label accessibilityRole="alert" style={styles.hint}>{error}</Label>}

    {turn === 'find' && <View style={styles.choices}>
      <Heading style={styles.question}>Which drawer did Chase say?</Heading>
      <Button secondary onPress={() => openDrawer('top')}>Open the top drawer</Button>
      <Button secondary onPress={() => openDrawer('middle')}>Open the middle drawer</Button>
      <Button secondary onPress={() => openDrawer('bottom')}>Open the bottom drawer</Button>
    </View>}

    {turn === 'look' && <View style={styles.choices}>
      <Heading style={styles.question}>What did Chase find in the drawer?</Heading>
      <Button secondary onPress={() => setHint('Listen for “empty.” An empty drawer has nothing inside.')}>A toy</Button>
      <Button secondary onPress={() => { setHint(''); setTurn('done'); }}>Nothing</Button>
    </View>}

    {!!hint && <Label accessibilityLiveRegion="polite" style={styles.hint}>{hint}</Label>}

    {turn === 'done' && <View style={styles.choices}>
      <Heading style={styles.question}>The drawer was empty!</Heading>
      <Label accessibilityLiveRegion="polite">Empty means there’s nothing inside. You listened closely.</Label>
      <Button secondary icon="refresh" onPress={onBack}>Try another guide</Button>
      <Button icon="check" onPress={onClose}>Done</Button>
    </View>}
  </ModalShell>;
}

const styles = StyleSheet.create({
  dialogue: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderRadius: 21, backgroundColor: colors.blue },
  words: { flex: 1, gap: 4 },
  speaker: { color: colors.blueInk, fontFamily: fonts.extra, fontSize: 12 },
  caption: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24 },
  choices: { gap: 10 },
  question: { fontSize: 20, lineHeight: 27 },
  hint: { color: colors.muted, fontSize: 14, lineHeight: 21 },
});
