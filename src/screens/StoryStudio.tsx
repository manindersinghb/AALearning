import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { GuideId } from '../data/model';
import type { WorkshopMode } from '../data/englishCourse';
import { storyStudio as lesson, storyFits, storyReply, type StoryLine, type StoryRole } from '../data/storyStudio';
import { useLearning } from '../state/AppProvider';
import { useLessonAudio } from '../services/AudioProvider';
import { LearningCheckHeading } from '../ui/LearningCheckHeading';
import { Button, Heading, Label, Mascot, Tag } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';

type Props = { guideId: GuideId; mode: WorkshopMode; onBack: () => void };
type Observation = { role: StoryRole; reply: string; support: boolean; retried: boolean };
const roleNames: Record<StoryRole, string> = { retell: 'Retell', explain: 'Explain a reason', transfer: 'Try a new idea' };

export function StoryStudio(props: Props) {
  return <StorySession key={`${props.guideId}:${props.mode}`} {...props} />;
}

function StorySession({ guideId, mode, onBack }: Props) {
  const { state } = useLearning();
  const audio = useLessonAudio();
  const stop = useRef(audio.stop); stop.current = audio.stop;
  useEffect(() => () => stop.current(), []);
  const [phase, setPhase] = useState<'model' | 'guided' | 'fresh' | 'ending'>(mode === 'challenge' ? 'fresh' : 'model');
  const [modelIndex, setModelIndex] = useState(0), [freshIndex, setFreshIndex] = useState(0), [turnIndex, setTurnIndex] = useState(0);
  const [order, setOrder] = useState<string[]>([]), [checked, setChecked] = useState(false);
  const [support, setSupport] = useState(false), [retried, setRetried] = useState(false);
  const [matched, setMatched] = useState<{ support: boolean; retried: boolean } | null>(null);
  const [feedback, setFeedback] = useState<StoryLine | null>(null);
  const [example, setExample] = useState(false), [coach, setCoach] = useState(false);
  const [observations, setObservations] = useState<Observation[]>([]);
  const scenario = phase === 'guided' ? lesson.guided : lesson.fresh[freshIndex]!;
  const turn = scenario.turns[turnIndex]!;
  const model = lesson.model.turns[phase === 'model' ? modelIndex : turnIndex]!;
  const taskActive = phase === 'guided' || phase === 'fresh';
  const sound = state.settings.sound;
  const speak = (line: StoryLine) => { audio.stop(); if (sound) audio.playCue(line.cue, guideId); };
  const clearDraft = () => {
    audio.stop(); setOrder([]); setChecked(false); setMatched(null); setFeedback(null);
    setSupport(false); setRetried(false); setExample(false); setCoach(false);
  };
  const beginGuided = () => { clearDraft(); setTurnIndex(0); setObservations([]); setPhase('guided'); speak(lesson.guided.turns[0]!.prompt); };
  const beginFresh = (index = 0) => { clearDraft(); setFreshIndex(index); setTurnIndex(0); setObservations([]); setPhase('fresh'); speak(lesson.fresh[index]!.turns[0]!.prompt); };
  const edit = (next: string[]) => { audio.stop(); setOrder(next); setChecked(false); setMatched(null); setFeedback(null); };
  const check = () => {
    const fits = storyFits(turn, order);
    setChecked(fits); setMatched(fits ? { support, retried } : null);
    if (!fits) { setSupport(true); setRetried(true); }
    const line = fits ? turn.explanation : turn.hint; setFeedback(line); speak(line);
  };
  const next = () => {
    if (!checked || !matched) return;
    if (phase === 'fresh') setObservations([...observations, { role: turn.role, reply: storyReply(turn, order), ...matched }]);
    if (turnIndex === scenario.turns.length - 1) {
      if (phase === 'guided') { beginFresh(); return; }
      clearDraft(); setPhase('ending'); return;
    }
    clearDraft(); setTurnIndex(turnIndex + 1); speak(scenario.turns[turnIndex + 1]!.prompt);
  };
  const title = phase === 'model' ? `Example story: ${roleNames[model.role]} · ${modelIndex + 1} of 3`
    : phase === 'guided' ? `Together: ${roleNames[turn.role]} · ${turnIndex + 1} of 3`
    : phase === 'fresh' ? `New story: ${roleNames[turn.role]} · ${turnIndex + 1} of 3` : 'Your story ideas';

  return <View style={{ gap: 15 }}>
    <Tag icon="book">STORY IDEAS</Tag>
    <LearningCheckHeading announcement={title}>
      <Heading style={{ fontSize: 24 }}>{title}</Heading>
      <Label style={s.body}>{lesson.objective}</Label>
    </LearningCheckHeading>
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <Mascot size={66} guideId={guideId} floating={false} mood={audio.isPlaying ? 'listening' : checked ? 'celebrating' : 'thinking'} />
      <Label style={[s.body, { flex: 1 }]}>{phase === 'ending' ? lesson.ending.text : lesson.intro.text}</Label>
    </View>

    {phase === 'model' && <>
      <View style={s.story}><Label style={s.caption}>{lesson.model.title}</Label><Label style={s.body}>{lesson.model.story.text}</Label></View>
      {sound && <Button secondary onPress={() => speak(lesson.model.story)}>Hear the story</Button>}
      <View style={s.paper}>
        <Label style={s.caption}>Guide asks</Label><Label style={s.body}>{model.prompt.text}</Label>
        <Label style={s.caption}>Example reply</Label><Label style={s.reply}>{model.response.text}</Label>
      </View>
      {sound && <Button secondary onPress={() => speak(model.prompt)}>Hear the guide</Button>}
      {sound && <Button secondary icon="sound" onPress={() => speak(model.response)}>Hear this turn</Button>}
      {modelIndex < lesson.model.turns.length - 1
        ? <Button onPress={() => { audio.stop(); setModelIndex(modelIndex + 1); speak(lesson.model.turns[modelIndex + 1]!.prompt); }}>Next example turn</Button>
        : <Button onPress={beginGuided}>Try it together</Button>}
      <Button secondary onPress={() => beginFresh()}>Try a new story</Button>
    </>}

    {taskActive && <>
      <View style={s.story}>
        <Label style={s.caption}>{turn.role === 'transfer' ? 'A new situation' : scenario.title}</Label>
        <Label style={s.body}>{turn.role === 'transfer' ? scenario.transfer.text : scenario.story.text}</Label>
      </View>
      <Label style={s.caption}>{roleNames[turn.role]}</Label>
      <Heading style={{ fontSize: 21 }}>{turn.prompt.text}</Heading>
      {sound && <>
        <Button secondary icon="sound" onPress={() => speak(turn.prompt)}>Hear this turn</Button>
        <Button secondary onPress={() => speak(scenario.story)}>Hear the story</Button>
        {turn.role === 'transfer' && <Button secondary onPress={() => speak(scenario.transfer)}>Hear the new situation</Button>}
      </>}
      <Label style={{ fontSize: 13, lineHeight: 21 }}>{turn.role === 'retell' ? 'Choose three story sentences in order. Leave the extra sentence out. You can retell in your own words with your grown-up too.' : 'Choose phrases for one idea that fits this situation. Leave extra phrases out. Other ideas can be discussed with your grown-up.'}</Label>
      <View style={s.paper}>
        <Label accessibilityLiveRegion="polite" style={s.reply}>{order.length ? storyReply(turn, order) : 'Your reply goes here.'}</Label>
        <View style={s.phrases}>{order.map((id, position) => <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Remove ${position + 1}: ${turn.tiles.find(tile => tile.id === id)!.text}`} onPress={() => edit(order.filter((_, index) => index !== position))} style={[s.tile, { paddingHorizontal: 12 }]}>
          <Label style={{ fontSize: 17, fontFamily: fonts.bold, flexShrink: 1 }}>{turn.tiles.find(tile => tile.id === id)!.text}</Label>
        </Pressable>)}</View>
      </View>
      <View style={s.phrases}>{turn.tiles.map(tile => <Pressable key={tile.id} accessibilityRole="button" accessibilityLabel={`Add ${tile.text}`} accessibilityState={{ disabled: order.includes(tile.id) }} aria-disabled={order.includes(tile.id)} disabled={order.includes(tile.id)} onPress={() => edit([...order, tile.id])} style={[s.tile, order.includes(tile.id) && { opacity: 0.4 }]}>
        <Label style={{ fontSize: 18, fontFamily: fonts.extra, flexShrink: 1 }}>{tile.text}</Label>
      </Pressable>)}</View>
      <Button disabled={!order.length} onPress={check}>Check my reply</Button>
      <View style={s.phrases}>
        <Button secondary disabled={!order.length} onPress={() => edit(order.slice(0, -1))}>Undo phrase</Button>
        <Button secondary onPress={() => { audio.stop(); setOrder([]); setChecked(false); setMatched(null); setFeedback(null); setExample(false); }}>Reset this reply</Button>
      </View>
      {feedback && <Label accessibilityLiveRegion="polite" style={s.feedback}>{feedback.text}</Label>}
      {checked && <Button onPress={next}>{turnIndex < scenario.turns.length - 1 ? 'Next turn' : phase === 'guided' ? 'Try a new story' : 'Tell it your way'}</Button>}
      <Label accessibilityLiveRegion="polite" style={{ fontSize: 13, lineHeight: 21 }}>{support || retried ? 'Help or a retry used for this reply.' : 'Examples and hints are still closed for this reply.'}</Label>
      <Button secondary onPress={() => { setSupport(true); setFeedback(turn.hint); speak(turn.hint); }}>Show a hint</Button>
      <Button secondary onPress={() => { audio.stop(); if (!example) setSupport(true); setExample(!example); }}>{example ? 'Hide the example' : 'Show an example'}</Button>
      {example && <View style={s.paper}>
        <Label style={s.caption}>A different example</Label><Label style={s.body}>{lesson.model.story.text}</Label>
        <Label style={s.body}>{model.prompt.text}</Label><Label style={s.reply}>{model.response.text}</Label>
        {sound && <Button secondary onPress={() => speak(model.response)}>Hear this example</Button>}
      </View>}
    </>}

    {phase === 'ending' && <>
      {observations.map(item => <View key={item.role} style={s.paper}>
        <Heading style={{ fontSize: 20 }}>{roleNames[item.role]}</Heading><Label style={s.reply}>{item.reply}</Label>
        <Label>{item.retried ? 'Reply checked after a retry.' : item.support ? 'Reply checked after opening help.' : 'Reply checked before opening help.'}</Label>
      </View>)}
      <Label style={s.body}>These are written-choice observations, not a measure of speech, reading or fluency.</Label>
      <Button onPress={() => beginFresh((freshIndex + 1) % lesson.fresh.length)}>Try another story</Button>
      <Button secondary onPress={() => { clearDraft(); setModelIndex(0); setTurnIndex(0); setObservations([]); setPhase('model'); }}>See the example again</Button>
    </>}

    <Button secondary onPress={() => { audio.stop(); if (!coach && taskActive) setSupport(true); setCoach(!coach); }}>{coach ? 'Hide grown-up story guide' : 'Grown-up story guide'}</Button>
    {coach && <Label style={s.feedback}>{lesson.adultSupport}</Label>}
    {sound ? <>
      <Button secondary onPress={() => speak(phase === 'ending' ? lesson.ending : lesson.intro)}>{phase === 'ending' ? 'Hear the invitation' : 'Hear instructions'}</Button>
      {(audio.isPlaying || audio.isPaused) && <Button secondary onPress={audio.isPaused ? audio.resume : audio.pause}>{audio.isPaused ? 'Resume voice' : 'Pause voice'}</Button>}
      {audio.error && <Label accessibilityRole="alert">{audio.error}</Label>}
    </> : <Label>Sound is off. Read and choose replies together; every turn still works.</Label>}
    <Button secondary onPress={() => { audio.stop(); onBack(); }}>Back to chapter</Button>
  </View>;
}

const s = StyleSheet.create({
  body: { fontSize: 17, lineHeight: 25 },
  caption: { fontFamily: fonts.extra, fontSize: 14 },
  reply: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 29 },
  story: { padding: 16, borderRadius: 16, backgroundColor: colors.mint, gap: 10 },
  paper: { padding: 16, borderRadius: 16, backgroundColor: colors.blue, gap: 11 },
  phrases: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  tile: { minWidth: 58, minHeight: 54, maxWidth: '100%', paddingHorizontal: 14, paddingVertical: 11, justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderColor: '#96B6AA', backgroundColor: '#FFFFFF' },
  feedback: { padding: 15, borderRadius: 15, backgroundColor: colors.mint, fontSize: 16, lineHeight: 24 },
});
