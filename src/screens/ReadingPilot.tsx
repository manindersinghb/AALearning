import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { GuideId } from '../data/model';
import type { ReadingKind, ReadingGrapheme, ReadingSoundsLesson, ReadingBuilderLesson, ReadingTextsLesson } from '../data/readingPilot';
import { readingLessonFor } from '../data/readingLessons';
import { PrintFirstWords } from './PrintFirstWords';
import { useLearning } from '../state/AppProvider';
import { useLessonAudio } from '../services/AudioProvider';
import { LearningCheckHeading } from '../ui/LearningCheckHeading';
import { Button, Heading, Label, Mascot, Tag } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';

function useReadingVoice(guideId: GuideId) {
  const { state } = useLearning();
  const audio = useLessonAudio();
  const stopRef = useRef(audio.stop); stopRef.current = audio.stop;
  useEffect(() => () => stopRef.current(), [guideId]);
  const hear = (cue: string) => { audio.stop(); if (state.settings.sound) audio.playCue(cue, guideId); };
  return { ...audio, hear, sound: state.settings.sound };
}
type Voice = ReturnType<typeof useReadingVoice>;
type Common = { guideId: GuideId; onBack: () => void };
type Lines = Readonly<Record<string, string>>;
type LessonContent<T> = { unit: T; lines: Lines; graphemes: ReadingGrapheme[] };

function ReadingFrame({ title, objective, introCue, coachText, announcement, voice, guideId, onBack, onSupport, lines, children, referenceNotice }: Common & {
  title: string; objective: string; introCue: string; coachText: string; announcement: string;
  voice: Voice; lines: Lines; onSupport?: () => void; children: React.ReactNode; referenceNotice?: string;
}) {
  const [coach, setCoach] = useState(false);
  return <View style={{ gap: 15 }}>
    <Tag icon="book">READING TOGETHER</Tag>
    <LearningCheckHeading announcement={announcement}>
      <Heading style={{ fontSize: 24 }}>{title}</Heading><Label style={s.body}>{objective}</Label>
    </LearningCheckHeading>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Mascot size={66} guideId={guideId} floating={false} mood={voice.isPlaying ? 'listening' : 'thinking'} />
      <Label style={[s.body, { flex: 1 }]}>{lines[introCue]}</Label>
    </View>
    <Label style={{ fontSize: 13, lineHeight: 20 }}>{referenceNotice ?? 'Word buttons say the whole word. A grown-up can help you model the individual sounds.'}</Label>
    {children}
    <Button secondary onPress={() => { setCoach(!coach); if (!coach) onSupport?.(); }}>{coach ? 'Hide grown-up sound guide' : 'Grown-up sound guide'}</Button>
    {coach && <Label style={s.feedback}>{coachText}</Label>}
    {voice.sound ? <>
      <Button secondary icon="sound" onPress={() => voice.hear(introCue)}>Hear instructions</Button>
      {(voice.isPlaying || voice.isPaused) && <Button secondary onPress={voice.isPaused ? voice.resume : voice.pause}>{voice.isPaused ? 'Resume voice' : 'Pause voice'}</Button>}
      {voice.error && <Label accessibilityRole="alert">{voice.error}</Label>}
    </> : <Label>Sound is off. Read and use the letters together; every choice still works.</Label>}
    <Button secondary onPress={() => { voice.stop(); onBack(); }}>Back to chapter</Button>
  </View>;
}

function LetterBoard({ letters, voice, graphemes, lines }: { letters: string[]; voice: Voice; graphemes: ReadingGrapheme[]; lines: Lines }) {
  return <View style={{ gap: 9 }}>
    <Label style={{ fontFamily: fonts.bold }}>Letters to explore</Label>
    <View style={s.row}>{letters.map(letter => {
      const item = graphemes.find(grapheme => grapheme.letter === letter)!;
      const example = lines[item.referenceCue]!.replace(/[.?!]/g, '').trim();
      const position = example.toLowerCase().indexOf(letter);
      const location = position === 0 ? 'at the start' : position === example.length - 1 ? 'at the end' : 'in the middle';
      return <Pressable key={letter} accessibilityRole="button" accessibilityLabel={`Whole-word example for ${letter}`} onPress={() => voice.hear(item.referenceCue)} style={s.letterCard}>
        <Label style={{ fontSize: 27, fontFamily: fonts.extra }}>{`${item.letter} ${item.capital}`}</Label>
        <Label style={{ fontSize: 12 }}>Whole-word example</Label>
        <Label style={{ fontSize: 19 }}>{example.split('').map((character, index) => <Label key={index} style={{ fontSize: 19, fontFamily: index === position ? fonts.extra : fonts.regular, textDecorationLine: index === position ? 'underline' : undefined }}>{character}</Label>)}</Label>
        <Label style={{ fontSize: 12 }}>{`${letter} is ${location} of ${example.toLowerCase()}.`}</Label>
      </Pressable>;
    })}</View>
  </View>;
}

function SoundLinks({ unit, lines, graphemes, ...props }: Common & LessonContent<ReadingSoundsLesson>) {
  const voice = useReadingVoice(props.guideId);
  const [index, setIndex] = useState(0), [selected, setSelected] = useState<string | null>(null);
  const [roundFocus, setRoundFocus] = useState(false);
  const round = unit.rounds[index]!;
  const correct = selected === round.answer;
  const next = () => { voice.stop(); setSelected(null); setRoundFocus(true); setIndex((index + 1) % unit.rounds.length); };
  return <ReadingFrame {...props} {...unit} lines={lines} voice={voice} announcement={unit.title}>
    <LetterBoard letters={unit.letters} voice={voice} lines={lines} graphemes={graphemes} />
    <LearningCheckHeading announcement={`Sound link ${index + 1} of ${unit.rounds.length}`} autoFocus={roundFocus}>
    <Heading style={{ fontSize: 21 }}>{`Sound link ${index + 1} of ${unit.rounds.length}`}</Heading>
    </LearningCheckHeading>
    <Label style={s.body}>{lines[round.promptCue]}</Label>
    <View style={s.paper}><Label style={s.print}>{round.word}</Label><Button secondary onPress={() => voice.hear(round.referenceCue)}>Hear whole word</Button></View>
    <View style={s.row}>{round.choices.map(letter => <Button key={letter} secondary={selected !== letter} label={`Choose letter ${letter}${selected === letter ? ', selected' : ''}`} onPress={() => { setSelected(letter); voice.hear(letter === round.answer ? round.correctCue : round.hintCue); }} style={{ minWidth: 64 }}>{letter}</Button>)}</View>
    {selected && <Label accessibilityLiveRegion="polite" style={s.feedback}>{lines[correct ? round.correctCue : round.hintCue]}</Label>}
    {correct && <Button onPress={next}>{index === unit.rounds.length - 1 ? 'Try sound links again' : 'Next sound link'}</Button>}
  </ReadingFrame>;
}

function WordBuilder({ unit, lines, graphemes, ...props }: Common & LessonContent<ReadingBuilderLesson>) {
  const voice = useReadingVoice(props.guideId);
  const [index, setIndex] = useState(0), [order, setOrder] = useState<string[]>([]);
  const [shown, setShown] = useState(false), [fits, setFits] = useState(false), [feedback, setFeedback] = useState<string | null>(null);
  const [roundFocus, setRoundFocus] = useState(false);
  const round = unit.rounds[index]!;
  const edit = (next: string[]) => { voice.stop(); setOrder(next); setFits(false); setFeedback(null); };
  const check = () => {
    const correct = order.join('') === round.word;
    setFits(correct); setShown(true); const cue = correct ? round.correctCue : round.hintCue; setFeedback(cue); voice.hear(cue);
  };
  const next = () => { voice.stop(); setIndex((index + 1) % unit.rounds.length); setOrder([]); setShown(false); setFits(false); setFeedback(null); setRoundFocus(true); };
  return <ReadingFrame {...props} {...unit} lines={lines} voice={voice} announcement={unit.title}>
    <LetterBoard letters={unit.newLetters} voice={voice} lines={lines} graphemes={graphemes} />
    <LearningCheckHeading announcement={`Build word ${index + 1} of ${unit.rounds.length}`} autoFocus={roundFocus}>
    <Heading style={{ fontSize: 21 }}>{`Build word ${index + 1} of ${unit.rounds.length}`}</Heading>
    </LearningCheckHeading>
    <Label style={s.body}>Listen to the whole word, then choose letters in order. Leave extra letters out. This is word building from listening; try reading your word together afterward.</Label>
    <Button secondary icon="sound" onPress={() => voice.hear(round.referenceCue)}>Hear whole word</Button>
    <Button secondary onPress={() => { voice.stop(); setShown(true); }}>Show target word</Button>
    {shown && <Label style={s.feedback}>{`Target word: ${round.word}`}</Label>}
    <View style={s.paper}>
      <Label accessibilityLiveRegion="polite" style={s.print}>{order.length ? order.join('') : 'Your word goes here.'}</Label>
      <View style={s.row}>{order.map((letter, position) => <Button key={position} secondary label={`Remove letter ${letter} at ${position + 1}`} style={{ paddingHorizontal: 12 }} onPress={() => edit(order.filter((_, index) => index !== position))}>{letter}</Button>)}</View>
    </View>
    <View style={s.row}>{round.tiles.map(letter => <Pressable key={letter} accessibilityRole="button" accessibilityLabel={`Add letter ${letter}`} accessibilityState={{ disabled: order.includes(letter) }} aria-disabled={order.includes(letter)} disabled={order.includes(letter)} onPress={() => edit([...order, letter])} style={[s.tile, order.includes(letter) && { opacity: 0.35 }]}><Label style={{ fontSize: 25, fontFamily: fonts.extra }}>{letter}</Label></Pressable>)}</View>
    <View style={s.row}><Button disabled={!order.length} onPress={check}>Check my word</Button><Button secondary disabled={!order.length} onPress={() => edit(order.slice(0, -1))}>Undo letter</Button><Button secondary onPress={() => edit([])}>Reset letters</Button></View>
    <Button secondary onPress={() => { setShown(true); setFeedback(round.hintCue); voice.hear(round.hintCue); }}>Show a word hint</Button>
    {feedback && <Label accessibilityLiveRegion="polite" style={s.feedback}>{lines[feedback]}</Label>}
    {fits && <><Label accessibilityLiveRegion="polite" style={{ fontFamily: fonts.extra }}>Letters fit the example word</Label><Button onPress={next}>{index === unit.rounds.length - 1 ? 'Try word building again' : 'Next word'}</Button></>}
  </ReadingFrame>;
}

function ShortText({ unit, lines, ...props }: Common & LessonContent<ReadingTextsLesson>) {
  const voice = useReadingVoice(props.guideId);
  const [index, setIndex] = useState(0), [question, setQuestion] = useState(false), [selected, setSelected] = useState<string | null>(null);
  const [referenceUsed, setReferenceUsed] = useState(false), [hintUsed, setHintUsed] = useState(false), [hint, setHint] = useState(false);
  const passage = unit.passages[index]!;
  const choice = passage.choices.find(item => item.id === selected);
  const nextLabel = unit.passages.length > 2 ? (index === unit.passages.length - 1 ? 'Read the scenes again' : 'Next passage') : 'Try the other passage';
  const next = () => { voice.stop(); setIndex((index + 1) % unit.passages.length); setQuestion(false); setSelected(null); setReferenceUsed(false); setHintUsed(false); setHint(false); };
  return <ReadingFrame key={passage.id} {...props} {...unit} lines={lines} voice={voice} onSupport={() => setHintUsed(true)} referenceNotice="Reading references say the whole printed passage. Try the print first, with grown-up help whenever useful." announcement={`${unit.title} · ${question ? 'Question' : 'Read first'} · Passage ${index + 1}`}>
    <Heading style={{ fontSize: 21 }}>Read before the reference, if you like</Heading>
    <View style={s.paper}><Label style={s.print}>{passage.text}</Label></View>
    <Button secondary icon="sound" onPress={() => { setReferenceUsed(true); voice.hear(passage.referenceCue); }}>Hear these lines</Button>
    <Button secondary onPress={() => { setHintUsed(true); setHint(true); voice.hear(passage.hintCue); }}>Show a reading hint</Button>
    {hint && <Label style={s.feedback}>{lines[passage.hintCue]}</Label>}
    <Label accessibilityLiveRegion="polite" style={{ fontSize: 13 }}>{referenceUsed || hintUsed ? 'Reference or support opened for this passage.' : 'Passage reference and hints are still closed.'}</Label>
    {!question ? <Button onPress={() => { voice.stop(); setQuestion(true); }}>Explore the question</Button> : <>
      <Heading style={{ fontSize: 21 }}>{lines[passage.questionCue]}</Heading>
      {voice.sound && <Button secondary onPress={() => voice.hear(passage.questionCue)}>Hear the question</Button>}
      {passage.choices.map(item => <Button key={item.id} secondary={selected !== item.id} label={`${item.text}${selected === item.id ? ', selected' : ''}`} onPress={() => { setSelected(item.id); if (!item.correct) setHintUsed(true); voice.hear(item.feedbackCue); }}>{item.text}</Button>)}
      {choice && <Label accessibilityLiveRegion="polite" style={s.feedback}>{lines[choice.feedbackCue]}</Label>}
      {choice?.correct && <><Label style={s.body}>{unit.passages.length > 2 ? 'Tell or act out a different little scene with your grown-up.' : 'Talk with your grown-up about how you read the lines. Try taking turns.'}</Label><Button onPress={next}>{nextLabel}</Button></>}
    </>}
    <Button secondary onPress={() => { voice.stop(); setQuestion(false); setSelected(null); setHint(false); }}>Reset this passage</Button>
  </ReadingFrame>;
}

export function ReadingPilot(props: Common & { kind: ReadingKind }) {
  const definition = readingLessonFor(props.kind);
  const key = `${props.guideId}:${props.kind}`;
  if (definition.mode === 'word-meaning') return <PrintFirstWords key={key} guideId={props.guideId} onBack={props.onBack} />;
  const content = { lines: definition.lines, graphemes: definition.graphemes };
  return definition.mode === 'sounds' ? <SoundLinks key={key} {...props} {...content} unit={definition.lesson} />
    : definition.mode === 'builder' ? <WordBuilder key={key} {...props} {...content} unit={definition.lesson} />
    : <ShortText key={key} {...props} {...content} unit={definition.lesson} />;
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  body: { fontSize: 17, lineHeight: 25 },
  paper: { padding: 16, borderRadius: 16, backgroundColor: '#EDF3FA', gap: 12 },
  print: { fontSize: 25, lineHeight: 38, fontFamily: fonts.extra },
  feedback: { padding: 14, borderRadius: 14, backgroundColor: colors.mint, fontSize: 16, lineHeight: 24 },
  tile: { minWidth: 58, minHeight: 58, padding: 12, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#96B6AA' },
  letterCard: { padding: 12, borderRadius: 14, borderWidth: 1, borderColor: '#D6E4DC', backgroundColor: '#FFFFFF', minWidth: 110, flexBasis: '46%', flexGrow: 1, gap: 7 },
});
