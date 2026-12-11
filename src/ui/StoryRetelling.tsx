import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { GuideId } from '../data/model';
import { guideFor } from '../data/guides';
import { checkRetellingOrder, chooseRetellingCard, retellingCardFor, storyRetelling } from '../data/storyRetelling';
import type { RetellingCardId, RetellingLine } from '../data/storyRetelling';
import { useLessonAudio } from '../services/AudioProvider';
import { useLearning } from '../state/AppProvider';
import { Button, Heading, IconButton, Label, Mascot } from './Primitives';
import { LearningCheckHeading } from './LearningCheckHeading';
import { TutorStoryScene } from './TutorStoryScene';
import { StoryWhyQuestion } from './StoryWhyQuestion';
import { colors, fonts } from './theme';

export function StoryRetelling(props: { guideId: GuideId; onBack: () => void }) {
  const { state } = useLearning();
  return <RetellingSession key={state.activeProfileId + ':' + props.guideId} {...props} />;
}

function RetellingSession({ guideId, onBack }: { guideId: GuideId; onBack: () => void }) {
  const { state } = useLearning();
  const audio = useLessonAudio();
  const stop = useRef(audio.stop);
  stop.current = audio.stop;
  const [order, setOrder] = useState<RetellingCardId[]>([]);
  const [outcome, setOutcome] = useState<'first' | 'next' | 'complete' | null>(null);
  const [focusTurn, setFocusTurn] = useState(0);
  const [lastLine, setLastLine] = useState(storyRetelling.intro);
  const [whyOpen, setWhyOpen] = useState(false);
  const guide = guideFor(guideId);
  const sound = state.settings.sound;
  const instruction = outcome === 'complete' ? storyRetelling.finish
    : outcome === 'first' ? storyRetelling.hints[0]!
      : outcome === 'next' ? storyRetelling.hints[1]!
        : storyRetelling.prompts[order.length] ?? storyRetelling.ready;
  const lastCard = order.length ? retellingCardFor(order[order.length - 1]!) : null;
  const announcement = outcome || !lastCard ? instruction.text
    : 'Selected as ' + storyRetelling.prompts[order.length - 1]!.label + ': ' + lastCard.title + '. ' + instruction.text;

  useEffect(() => () => stop.current(), []);

  function speak(line: RetellingLine) {
    setLastLine(line);
    if (sound) audio.playCue(line.cue, guideId);
  }

  function choose(id: RetellingCardId) {
    if (order.includes(id) || order.length === storyRetelling.sequence.length) return;
    setOrder(chooseRetellingCard(order, id));
    setOutcome(null);
    setFocusTurn(turn => turn + 1);
    speak(retellingCardFor(id));
  }

  function check() {
    const result = checkRetellingOrder(order);
    if (result === 'incomplete') return;
    setOutcome(result);
    setFocusTurn(turn => turn + 1);
    speak(result === 'complete' ? storyRetelling.finish : storyRetelling.hints[result === 'first' ? 0 : 1]!);
  }

  function undo() {
    if (!order.length) return;
    const next = order.slice(0, -1);
    audio.stop();
    setOrder(next);
    setOutcome(null);
    setFocusTurn(turn => turn + 1);
    speak(storyRetelling.prompts[next.length]!);
  }

  function reset() {
    audio.stop();
    setOrder([]);
    setOutcome(null);
    setFocusTurn(turn => turn + 1);
    speak(storyRetelling.intro);
  }

  if (whyOpen && outcome === 'complete') return <StoryWhyQuestion guideId={guideId} onBack={() => {
    audio.stop();
    setWhyOpen(false);
    setFocusTurn(turn => turn + 1);
  }} />;

  return <View style={styles.activity}>
    <Heading style={styles.title}>{storyRetelling.title}</Heading>
    <Label style={styles.body}>Choose pictures in the order they happened in our picnic story. You can change your choices.</Label>
    <View style={[styles.dialogue, { backgroundColor: guide.color }]}>
      <Mascot guideId={guideId} size={54} floating={false} mood={sound && audio.isPlaying ? 'listening' : 'idle'} />
      <View style={styles.message}>
        <Label style={styles.guideName}>{guide.name}</Label>
        <Label style={styles.body}>{lastLine.text}</Label>
      </View>
    </View>

    <Heading style={styles.smallHeading}>Your story</Heading>
    <View style={styles.slots}>
      {storyRetelling.prompts.map((position, index) => <View key={position.label} style={[styles.slot, order[index] && styles.filledSlot]}>
        <Label style={styles.position}>{position.label}</Label>
        <Label style={styles.slotText}>{order[index] ? retellingCardFor(order[index]!).title : 'Choose a picture'}</Label>
      </View>)}
    </View>

    <LearningCheckHeading key={focusTurn} announcement={announcement}>
      <Label style={[styles.instruction, outcome === 'complete' ? styles.success : outcome && styles.hint]}>{instruction.text}</Label>
    </LearningCheckHeading>

    <View style={styles.cards}>
      {storyRetelling.displayOrder.map(id => {
        const card = retellingCardFor(id);
        const position = order.indexOf(id);
        const selected = position >= 0;
        return <View key={id} style={styles.cardColumn}>
          <Pressable accessibilityRole="button"
            accessibilityLabel={'Choose ' + card.title + '. ' + card.description + (selected ? ' Selected as ' + storyRetelling.prompts[position]!.label + '.' : '')}
            accessibilityState={{ selected, disabled: selected }} disabled={selected} onPress={() => choose(id)}
            style={({ pressed }) => [styles.card, selected && styles.selectedCard, pressed && styles.pressed]}>
            <View accessible={false} aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.picture}>
              <TutorStoryScene compact picture={card.picture} description={card.description} />
            </View>
            <Label style={styles.cardTitle}>{card.title}</Label>
            {selected && <Label style={styles.selection}>Selected as {storyRetelling.prompts[position]!.label.toLowerCase()}</Label>}
          </Pressable>
          {sound && <IconButton name="sound" label={'Hear ' + card.title} onPress={() => speak(card)} style={styles.cardAudio} />}
        </View>;
      })}
    </View>

    <Button icon="check" disabled={order.length !== storyRetelling.sequence.length} onPress={check}>Check my story</Button>
    {outcome === 'complete' && <>
      <Label style={styles.body}>Tell the story together in your own words. You can use first, next, and last.</Label>
      <Button onPress={() => {
        audio.stop();
        setWhyOpen(true);
        if (sound) audio.playCue(storyRetelling.why.question.cue, guideId);
      }}>Try a why question</Button>
    </>}
    <View style={styles.controls}>
      <Button secondary disabled={!order.length} onPress={undo} style={styles.control}>Undo last picture</Button>
      <Button secondary disabled={!order.length} onPress={reset} style={styles.control}>Start over</Button>
    </View>
    {sound ? <>
      <View style={styles.controls}>
        <Button secondary icon="sound" onPress={() => speak(instruction)} style={styles.control}>Hear the instruction</Button>
        <Button secondary icon="sound" onPress={() => speak(lastLine)} style={styles.control}>Hear that again</Button>
      </View>
      {(audio.isPlaying || audio.isPaused) && <Button secondary onPress={audio.isPaused ? audio.resume : audio.pause}>{audio.isPaused ? 'Resume voice' : 'Pause voice'}</Button>}
      {audio.error && <Label accessibilityRole="alert" style={styles.body}>{audio.error}</Label>}
    </> : <Label style={styles.body}>Sound is off. Follow the pictures and words together.</Label>}
    <Button secondary onPress={() => { audio.stop(); onBack(); }}>Back to the story ending</Button>
  </View>;
}

const styles = StyleSheet.create({
  activity: { gap: 14 },
  title: { fontSize: 23, lineHeight: 31 },
  body: { fontSize: 16, lineHeight: 24 },
  smallHeading: { fontSize: 19, lineHeight: 27 },
  dialogue: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 18, alignItems: 'center' },
  message: { flex: 1, gap: 3 },
  guideName: { fontSize: 14, fontFamily: fonts.extra },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: { flex: 1, minWidth: 70, padding: 10, gap: 4, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: '#FFFFFF' },
  filledSlot: { backgroundColor: '#EEF5EA', borderColor: '#91B5A1' },
  position: { fontSize: 14, fontFamily: fonts.extra, color: colors.green },
  slotText: { fontSize: 15, lineHeight: 21 },
  instruction: { padding: 13, borderRadius: 14, backgroundColor: colors.lavender, fontSize: 17, lineHeight: 25, fontFamily: fonts.bold },
  hint: { backgroundColor: '#FFF0E7' },
  success: { backgroundColor: colors.mint },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cardColumn: { flexGrow: 1, flexBasis: '30%', minWidth: 112, gap: 7 },
  card: { flex: 1, gap: 9, minHeight: 143, padding: 6, alignItems: 'center', borderWidth: 2, borderRadius: 17, borderColor: '#A9C9C0', backgroundColor: '#FFFFFF' },
  selectedCard: { backgroundColor: colors.mint, borderColor: colors.green },
  picture: { width: '100%' },
  cardTitle: { fontSize: 16, lineHeight: 23, fontFamily: fonts.extra, textAlign: 'center' },
  selection: { fontSize: 14, lineHeight: 20, color: colors.green, textAlign: 'center' },
  pressed: { opacity: 0.8 },
  cardAudio: { alignSelf: 'stretch' },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  control: { flexGrow: 1, flexBasis: 180, paddingHorizontal: 12 },
});
