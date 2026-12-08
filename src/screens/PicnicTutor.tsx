import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { guides, guideFor } from '../data/guides';
import { chaseVoice } from '../data/chaseVoice';
import { ChaseDrawerLesson } from './ChaseDrawerLesson';
import { GuidedTutorStory } from './GuidedTutorStory';
import { storyNarration } from '../data/storyNarration';
import { tutorNarration } from '../data/generatedTutorNarration';
import { tutorLesson, tutorRoundIds } from '../data/tutorLesson';
import type { TutorCue, TutorTurn } from '../data/tutorLesson';
import type { GuideId } from '../data/model';
import { useLessonAudio } from '../services/AudioProvider';
import { useLearning } from '../state/AppProvider';
import { Icon } from '../ui/Icon';
import { ModalShell } from '../ui/ModalShell';
import { Button, Heading, Label, Mascot } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';

type PicnicPhase =
  | { kind: 'choose'; hearOriginal?: boolean }
  | { kind: 'chase-story' }
  | { kind: 'tutor-story' }
  | { kind: 'round'; index: number; turn: TutorTurn; triedId?: string }
  | { kind: 'finished' };

export function PicnicTutor({ initialGuide, onClose }: { initialGuide: GuideId; onClose: () => void }) {
  const { state } = useLearning();
  const { playSource, playCue, stop, isPlaying, error } = useLessonAudio();
  const [guideId, setGuideId] = useState(initialGuide);
  const [phase, setPhase] = useState<PicnicPhase>({ kind: 'choose' });
  const guide = guideFor(guideId);
  const sound = state.settings.sound;
  const storyGuide = guideId === 'chase' || guideId === 'doraemon' ? guideId : null;
  const activeRound = phase.kind === 'round' ? tutorRoundIds[phase.index] : undefined;
  const round = activeRound ? tutorLesson.rounds[activeRound] : undefined;
  const solved = phase.kind === 'round' && phase.turn === 'correct';
  const triedFruit = phase.kind === 'round' && phase.turn === 'hint' ? round?.options.find(option => option.id === phase.triedId) : undefined;
  const cue: TutorCue = phase.kind === 'finished' ? 'finish'
    : phase.kind === 'round' && activeRound ? `${activeRound}-${phase.turn}` : 'intro';
  const hearOriginal = guideId === 'chase' && phase.kind === 'choose' && phase.hearOriginal === true;
  const caption = hearOriginal ? chaseVoice.sample.caption
    : phase.kind === 'finished' ? tutorLesson.finish
      : phase.kind === 'round' && round ? round[phase.turn] : tutorLesson.guides[guideId].intro;
  const packed = phase.kind === 'finished' ? tutorRoundIds.length
    : phase.kind === 'round' ? phase.index + Number(solved) : 0;

  const speak = (line: TutorCue, speaker = guideId) => {
    if (sound) playCue(`tutor:${line}`, speaker, speaker === 'chase' ? undefined : tutorNarration[speaker][line]);
  };

  const startRound = (index: number) => {
    const id = tutorRoundIds[index];
    if (!id) return;
    setPhase({ kind: 'round', index, turn: 'prompt' });
    speak(`${id}-prompt`);
  };

  const openTutorStory = () => {
    if (!storyGuide) return;
    setPhase({ kind: 'tutor-story' });
    if (sound) playCue('story:intro', storyGuide, storyNarration[storyGuide].intro);
  };

  const openDrawerStory = () => {
    setPhase({ kind: 'chase-story' });
    if (sound) playCue('drawer:clue', 'chase', chaseVoice.clue.source);
  };

  const toggleOriginal = () => {
    setPhase({ kind: 'choose', hearOriginal: !hearOriginal });
    if (!sound) return;
    if (hearOriginal) speak('intro');
    else playSource(chaseVoice.sample.source, 'chase');
  };

  const replay = () => {
    if (hearOriginal && sound) playSource(chaseVoice.sample.source, 'chase');
    else speak(cue);
  };

  const chooseFruit = (id: string) => {
    if (phase.kind !== 'round' || !activeRound || !round || solved) return;
    const turn = id === round.answer ? 'correct' : 'hint';
    setPhase({ ...phase, turn, triedId: turn === 'hint' ? id : undefined });
    speak(`${activeRound}-${turn}`);
  };

  const next = () => {
    if (phase.kind !== 'round' || !solved) return;
    if (phase.index + 1 < tutorRoundIds.length) {
      startRound(phase.index + 1);
    } else {
      setPhase({ kind: 'finished' });
      speak('finish');
    }
  };

  const close = () => {
    stop();
    onClose();
  };

  if (phase.kind === 'tutor-story' && storyGuide) {
    return <GuidedTutorStory guideId={storyGuide} onClose={onClose} onBack={() => setPhase({ kind: 'choose' })} />;
  }

  if (phase.kind === 'chase-story') {
    return <ChaseDrawerLesson onClose={close} onBack={() => {
      stop();
      setPhase({ kind: 'choose' });
    }} />;
  }

  return <ModalShell visible title="Pack a picnic" subtitle="Listen, choose a fruit, and see what your guide says." onClose={close} width={690}>
    {phase.kind === 'choose' && <View style={styles.group}>
      <Heading style={styles.sectionTitle}>Choose your guide</Heading>
      <View style={styles.grid}>
        {guides.map(candidate => {
          const selected = guideId === candidate.id;
          return <Pressable
            key={candidate.id}
            accessibilityRole="button"
            accessibilityLabel={`Try ${candidate.name}’s voice`}
            accessibilityState={{ selected }}
            onPress={() => {
              setGuideId(candidate.id);
              setPhase({ kind: 'choose' });
              speak('intro', candidate.id);
            }}
            style={({ pressed, hovered }) => [
              styles.voice,
              { backgroundColor: candidate.color },
              selected && styles.selected,
              hovered && styles.hovered,
              pressed && styles.pressed,
            ]}
          >
            {candidate.image && <Image source={candidate.image} style={styles.avatar} resizeMode="contain" accessible={false} />}
            <Label style={styles.voiceName}>{candidate.name}</Label>
            <Icon name={selected ? 'check' : 'sound'} size={15} color={candidate.ink} />
          </Pressable>;
        })}
      </View>
    </View>}

    {phase.kind !== 'choose' && <View style={styles.basket}>
      <Label accessible={false} style={{ fontSize: 28 }}>🧺</Label>
      <Label style={styles.basketLabel}>{packed} of {tutorRoundIds.length} fruits packed</Label>
    </View>}

    <View style={[styles.dialogue, { backgroundColor: guide.color }]}>
      <Mascot
        guideId={guideId}
        size={82}
        floating={false}
        mood={isPlaying ? 'listening' : solved || phase.kind === 'finished' ? 'celebrating' : 'idle'}
      />
      <View style={styles.message}>
        <Label style={[styles.speaker, { color: guide.ink }]}>{guide.name}{isPlaying ? ' is speaking' : ''}</Label>
        <Label accessibilityLiveRegion="polite" style={styles.caption}>{caption}</Label>
      </View>
    </View>

    {(sound || phase.kind === 'choose') && <View style={phase.kind === 'choose' ? styles.actions : undefined}>
      {sound && <Button secondary icon="sound" style={phase.kind === 'choose' ? styles.actionButton : undefined} onPress={replay}>Hear this line</Button>}
      {phase.kind === 'choose' && <Button icon="play" style={styles.actionButton} onPress={() => startRound(0)}>Start the picnic</Button>}
    </View>}
    {storyGuide && phase.kind === 'choose' && <Button secondary icon="story" onPress={openTutorStory}>Play Mia's picnic story</Button>}
    {guideId === 'chase' && phase.kind === 'choose' && <View style={styles.actions}>
      {sound && <Button secondary icon="headphones" style={styles.actionButton} onPress={toggleOriginal}>{hearOriginal ? "Hear the picnic voice" : "Hear the original sample"}</Button>}
      <Button secondary icon="story" style={styles.actionButton} onPress={openDrawerStory}>Play the drawer story</Button>
    </View>}
    {!sound && <Label style={styles.status}>Sound is off. Follow the words in the speech bubble.</Label>}
    {sound && error && <Label accessibilityRole="alert" style={styles.status}>{error}</Label>}

    {round && <View style={styles.group}>
      <Heading style={styles.sectionTitle}>Pick a fruit</Heading>
      {triedFruit && <Label accessibilityLiveRegion="polite" style={styles.tryAgain}>{triedFruit.label}. Try another fruit.</Label>}
      <View style={styles.grid}>
        {round.options.map(option => {
          const selected = solved && option.id === round.answer;
          const tried = triedFruit?.id === option.id;
          return <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityLabel={`Choose ${option.label.toLowerCase()}`}
            accessibilityState={{ disabled: solved, selected }}
            disabled={solved}
            onPress={() => chooseFruit(option.id)}
            style={({ pressed, hovered }) => [
              styles.fruit,
              selected && styles.fruitSelected,
              hovered && !solved && !tried && styles.hovered,
              tried && styles.fruitTried,
              pressed && styles.pressed,
            ]}
          >
            <Label accessible={false} style={styles.emoji}>{option.emoji}</Label>
            <Label style={styles.voiceName}>{option.label}</Label>
            {selected && <Icon name="check" color={colors.green} size={18} />}
          </Pressable>;
        })}
      </View>
      {solved && <Button icon="arrow" onPress={next}>{packed < tutorRoundIds.length ? 'Find the next fruit' : 'See our picnic basket'}</Button>}
    </View>}

    {phase.kind === 'finished' && <>
      <Button secondary icon="refresh" onPress={() => {
        setPhase({ kind: 'choose' });
        speak('intro');
      }}>Try another guide</Button>
      <Button icon="check" onPress={close}>Done</Button>
    </>}
  </ModalShell>;
}

const styles = StyleSheet.create({
  group: { gap: 12 },
  sectionTitle: { fontSize: 19, lineHeight: 25 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  voice: { flexBasis: '29%', flexGrow: 1, minWidth: 86, borderRadius: 16, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 8 },
  selected: { borderColor: colors.green },
  hovered: { borderColor: '#9FC4B2' },
  pressed: { opacity: 0.78 },
  avatar: { width: 58, height: 60 },
  voiceName: { fontFamily: fonts.extra, fontSize: 12, textAlign: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  actionButton: { flexGrow: 1 },
  basket: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  basketLabel: { color: colors.green, fontFamily: fonts.extra, fontSize: 14 },
  dialogue: { flexDirection: 'row', alignItems: 'center', borderRadius: 21, padding: 13, gap: 11 },
  message: { flex: 1, gap: 5 },
  speaker: { fontSize: 12, fontFamily: fonts.extra },
  caption: { fontSize: 17, lineHeight: 24, fontFamily: fonts.bold },
  status: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  fruit: { flexBasis: '29%', flexGrow: 1, minWidth: 81, minHeight: 104, borderRadius: 17, borderWidth: 2, borderColor: colors.line, backgroundColor: '#FFFFFF', padding: 8, alignItems: 'center', justifyContent: 'center', gap: 6 },
  fruitTried: { backgroundColor: '#FFF0EE', borderColor: '#C78380' },
  tryAgain: { color: '#804341', fontFamily: fonts.bold, fontSize: 14 },
  fruitSelected: { backgroundColor: colors.mint, borderColor: colors.green },
  emoji: { fontSize: 39, lineHeight: 48 },
});
