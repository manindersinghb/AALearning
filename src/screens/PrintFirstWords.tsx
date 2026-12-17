import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { GuideId } from '../data/model';
import { printFirstWords as unit, selectFreshWords, type PrintFirstWordRound, type WordPictureId } from '../data/printFirstWords';
import { useLearning } from '../state/AppProvider';
import { useLessonAudio } from '../services/AudioProvider';
import { LearningCheckHeading } from '../ui/LearningCheckHeading';
import { WordPicture } from '../ui/WordPicture';
import { Button, Heading, Label, Mascot, Tag } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';

type Phase = 'model' | 'guided' | 'fresh' | 'ending';
type Observation = { id: string; word: string; support: boolean; retried: boolean };

/** Temporary picture-choice practice; it neither hears speech nor saves a score. */
export function PrintFirstWords({ guideId, onBack }: { guideId: GuideId; onBack: () => void }) {
  const { state } = useLearning(), audio = useLessonAudio();
  const stopRef = useRef(audio.stop); stopRef.current = audio.stop;
  useEffect(() => () => stopRef.current(), [guideId]);
  const [phase, setPhase] = useState<Phase>('model'), [index, setIndex] = useState(0);
  const [form, setForm] = useState<PrintFirstWordRound[]>([]), [previousIds, setPreviousIds] = useState<string[]>([]);
  const [selected, setSelected] = useState<WordPictureId | null>(null), [checked, setChecked] = useState<'right' | 'wrong' | null>(null);
  const [support, setSupport] = useState(false), [retried, setRetried] = useState(false);
  const [matchEvidence, setMatchEvidence] = useState<{ support: boolean; retried: boolean } | null>(null);
  const [showHint, setShowHint] = useState(false), [showExample, setShowExample] = useState(false);
  const [coach, setCoach] = useState(false);
  const [observations, setObservations] = useState<Observation[]>([]);
  const lines = unit.lines;
  const round = phase === 'guided' ? unit.guided[index] : phase === 'fresh' ? form[index] : undefined;
  const description = (picture: WordPictureId) => unit.pictures.find(item => item.id === picture)!.description;
  const hear = (cue: string) => { audio.stop(); if (state.settings.sound) audio.playCue(cue, guideId); };
  const clearWord = () => { setSelected(null); setChecked(null); setMatchEvidence(null); setSupport(false); setRetried(false); setShowHint(false); setShowExample(false); setCoach(false); };
  const beginGuided = () => { audio.stop(); clearWord(); setIndex(0); setObservations([]); setPhase('guided'); };
  const beginFresh = () => {
    audio.stop(); const next = selectFreshWords(previousIds);
    setForm(next); setPreviousIds(next.map(item => item.id)); setIndex(0); setObservations([]); clearWord(); setPhase('fresh');
  };
  const check = () => {
    if (!round || !selected) return;
    const right = selected === round.answer;
    setChecked(right ? 'right' : 'wrong'); setShowHint(!right);
    setMatchEvidence(right ? { support, retried } : null);
    if (!right) { setSupport(true); setRetried(true); }
    hear(right ? round.correctCue : round.hintCue);
  };
  const nextWord = () => {
    if (!round || checked !== 'right' || !matchEvidence) return;
    audio.stop();
    if (phase === 'fresh') setObservations([...observations, { id: round.id, word: round.word, ...matchEvidence }]);
    if (phase === 'guided' && index === unit.guided.length - 1) { beginFresh(); return; }
    if (phase === 'fresh' && index === form.length - 1) { setPhase('ending'); clearWord(); return; }
    setIndex(index + 1); clearWord();
  };
  const title = phase === 'model' ? 'See one example' : phase === 'guided' ? `Try together ${index + 1} of ${unit.guided.length}` : phase === 'fresh' ? `Fresh word ${index + 1} of ${form.length}` : 'Words to talk about';
  const instructionCue = phase === 'guided' ? unit.guidedIntroCue : phase === 'fresh' ? unit.freshIntroCue : phase === 'ending' ? unit.endingCue : unit.introCue;
  const modelCard = <View style={s.example}>
    <Label style={s.word}>{unit.model.word}</Label>
    <WordPicture picture={unit.model.picture} size={170} label={description(unit.model.picture)} />
    <Label style={s.body}>{lines[unit.model.explanationCue]}</Label>
    {state.settings.sound && <Button secondary icon="sound" onPress={() => hear(unit.model.explanationCue)}>Hear the example</Button>}
  </View>;

  return <View style={{ gap: 15 }}>
    <Tag icon="book">READ AND MATCH</Tag>
    <LearningCheckHeading announcement={title}>
      <Heading style={{ fontSize: 24 }}>{title}</Heading>
      <Label style={s.body}>{unit.objective}</Label>
    </LearningCheckHeading>
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <Mascot size={64} guideId={guideId} floating={false} mood={audio.isPlaying ? 'listening' : 'thinking'} />
      <Label style={[s.body, { flex: 1 }]}>{lines[instructionCue]}</Label>
    </View>

    {phase === 'model' && <>
      {modelCard}
      {state.settings.sound && <Button secondary onPress={() => hear(unit.model.referenceCue)}>Hear this word</Button>}
      <Button onPress={beginGuided}>Try three words together</Button>
    </>}

    {round && <>
      <View style={s.print}><Label style={s.word}>{round.word}</Label></View>
      <Label style={s.body}>Look at the letters, try the word, then choose its picture. Check when you are ready.</Label>
      <View style={s.choices}>{round.choices.map((picture, position) => <Pressable
        key={picture} accessibilityRole="button"
        accessibilityLabel={`Choose picture ${position === 0 ? 'A' : 'B'}: ${description(picture)}${selected === picture ? ', selected' : ''}`}
        onPress={() => { audio.stop(); setSelected(picture); setChecked(null); setMatchEvidence(null); setShowHint(false); }}
        style={[s.choice, selected === picture && s.selected]}
      >
        <WordPicture picture={picture} size={112} decorative />
        <Label style={{ fontFamily: fonts.extra }}>{`Picture ${position === 0 ? 'A' : 'B'}${selected === picture ? ' · selected' : ''}`}</Label>
      </Pressable>)}</View>
      <Button disabled={selected === null} onPress={check}>Check my picture</Button>
      {checked === 'right' && <>
        <Label accessibilityLiveRegion="polite" style={s.feedback}>{lines[round.correctCue]}</Label>
        <Button onPress={nextWord}>{phase === 'guided' && index === unit.guided.length - 1 ? 'Try five fresh words' : phase === 'fresh' && index === form.length - 1 ? 'Talk about these words' : 'Next word'}</Button>
      </>}
      {showHint && <Label accessibilityLiveRegion="polite" style={s.feedback}>{lines[round.hintCue]}</Label>}
      <Label accessibilityLiveRegion="polite" style={{ fontSize: 13 }}>{support || retried ? 'Reference, hint or retry used for this word.' : 'Word reference and hints are still closed.'}</Label>
      {state.settings.sound && <Button secondary icon="sound" onPress={() => { setSupport(true); hear(round.referenceCue); }}>Hear this word</Button>}
      <Button secondary onPress={() => { setSupport(true); setShowHint(true); hear(round.hintCue); }}>Show a word hint</Button>
      <Button secondary onPress={() => { audio.stop(); if (!showExample) setSupport(true); setShowExample(!showExample); }}>{showExample ? 'Hide the example' : 'Show the example'}</Button>
      {showExample && modelCard}
      <Button secondary onPress={() => { audio.stop(); setSelected(null); setChecked(null); setMatchEvidence(null); setShowHint(false); }}>Reset this word</Button>
    </>}

    {phase === 'ending' && <>
      <Label style={s.body}>You matched five pictures. Talk about one word with your grown-up.</Label>
      {observations.map(item => <View key={item.id} style={s.example}>
        <Heading style={{ fontSize: 21 }}>{item.word}</Heading>
        <Label>{item.retried ? 'Picture matched after a retry.' : item.support ? 'Picture matched after opening help.' : 'Picture matched before opening word help.'}</Label>
      </View>)}
      <Label style={s.body}>These are picture-choice observations. They do not measure speech or independent reading.</Label>
      <Button onPress={beginFresh}>Try a different set</Button>
      <Button secondary onPress={() => { audio.stop(); clearWord(); setPhase('model'); }}>See the example again</Button>
    </>}

    <Button secondary onPress={() => { audio.stop(); if (!coach && round) setSupport(true); setCoach(!coach); }}>{coach ? 'Hide grown-up word guide' : 'Grown-up word guide'}</Button>
    {coach && <Label style={s.feedback}>{unit.coachText}</Label>}
    {state.settings.sound ? <>
      <Button secondary onPress={() => hear(instructionCue)}>{phase === 'ending' ? 'Hear the invitation' : 'Hear instructions'}</Button>
      {(audio.isPlaying || audio.isPaused) && <Button secondary onPress={audio.isPaused ? audio.resume : audio.pause}>{audio.isPaused ? 'Resume voice' : 'Pause voice'}</Button>}
      {audio.error && <Label accessibilityRole="alert">{audio.error}</Label>}
    </> : <Label>Sound is off. Printed words, pictures and every choice still work with your grown-up.</Label>}
    <Button secondary onPress={() => { audio.stop(); onBack(); }}>Back to chapter</Button>
  </View>;
}

const s = StyleSheet.create({
  body: { fontSize: 17, lineHeight: 25 },
  word: { fontSize: 36, lineHeight: 46, fontFamily: fonts.extra, textAlign: 'center' },
  print: { padding: 18, borderRadius: 16, backgroundColor: colors.blue },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  choice: { flexBasis: '46%', flexGrow: 1, minWidth: 136, minHeight: 172, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 10, borderWidth: 2, borderColor: '#9BB7AB', borderRadius: 16, backgroundColor: '#FFFFFF' },
  selected: { borderColor: colors.green, backgroundColor: colors.mint },
  example: { padding: 15, borderRadius: 15, backgroundColor: '#F0F5EE', gap: 10, alignItems: 'center' },
  feedback: { padding: 14, borderRadius: 14, backgroundColor: colors.mint, fontSize: 16, lineHeight: 24 },
});
