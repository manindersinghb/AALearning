import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { GuideId } from '../data/model';
import type { WorkshopMode } from '../data/englishCourse';
import { builtSentence, sentenceFits, type WorkshopLesson, type WorkshopLine } from '../data/sentenceWorkshop';
import { useLearning } from '../state/AppProvider';
import { useLessonAudio } from '../services/AudioProvider';
import { LearningCheckHeading } from '../ui/LearningCheckHeading';
import { Button, Heading, Label, Mascot, Tag } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';

/** A bounded, scripted tile conversation. It neither hears speech nor awards progress. */
export function SentenceWorkshop({ lesson, guideId, mode, onBack }: {
  lesson: WorkshopLesson; guideId: GuideId; mode: WorkshopMode; onBack: () => void;
}) {
  const { state } = useLearning();
  const audio = useLessonAudio();
  const stop = useRef(audio.stop); stop.current = audio.stop;
  const [stage, setStage] = useState<'model' | 'practice' | 'fresh' | 'finish'>(mode === 'challenge' ? 'fresh' : 'model');
  const [freshIndex, setFreshIndex] = useState(0);
  const [order, setOrder] = useState<string[]>([]);
  const [fits, setFits] = useState(false);
  const [supported, setSupported] = useState(false);
  const [example, setExample] = useState(false);
  const [feedback, setFeedback] = useState<WorkshopLine | null>(null);
  const [followChoice, setFollowChoice] = useState<string | null>(null);
  const task = stage === 'practice' ? lesson.practice : lesson.fresh[freshIndex]!;
  const followUp = fits ? task.followUp : undefined;
  const choice = followUp?.choices.find(item => item.id === followChoice);
  const currentLine = stage === 'finish' ? lesson.conversation : choice?.feedback ?? feedback ?? (stage === 'model' ? lesson.model.narration : task.prompt);
  const sound = state.settings.sound;
  const tileLabel = (tile: { id: string; text: string }) => {
    const matching = task.tiles.filter(item => item.text === tile.text);
    return matching.length > 1
      ? `Add ${tile.text}, option ${matching.findIndex(item => item.id === tile.id) + 1} of ${matching.length}`
      : `Add ${tile.text}`;
  };
  useEffect(() => () => stop.current(), [lesson.id, guideId]);
  const speak = (line: WorkshopLine) => { audio.stop(); if (sound) audio.playCue(line.cue, guideId); };
  const clearTask = () => { audio.stop(); setOrder([]); setFits(false); setFeedback(null); setFollowChoice(null); };
  const enter = (next: typeof stage) => {
    if (next === 'finish') { audio.stop(); setStage(next); speak(lesson.conversation); return; }
    clearTask(); setSupported(false); setExample(false); setStage(next);
    speak(next === 'practice' ? lesson.practice.prompt : lesson.fresh[freshIndex]!.prompt);
  };
  const edit = (next: string[]) => {
    audio.stop(); setOrder(next); setFits(false); setFeedback(null); setFollowChoice(null);
  };
  const revealHint = () => { setSupported(true); setFeedback(task.hint); setFollowChoice(null); speak(task.hint); };
  const check = () => {
    const correct = sentenceFits(task, order);
    setFits(correct); setFollowChoice(null);
    if (!correct) setSupported(true);
    const line = correct ? task.explanation : task.hint;
    setFeedback(line); speak(line);
  };
  const different = () => {
    const next = (freshIndex + 1) % lesson.fresh.length;
    clearTask(); setFreshIndex(next); setSupported(false); setExample(false); setStage('fresh'); speak(lesson.fresh[next]!.prompt);
  };

  return <View style={s.card}>
    <Tag icon="book">SENTENCE WORKSHOP</Tag>
    <LearningCheckHeading announcement={`${lesson.title} · ${stage === 'model' ? 'Example' : stage === 'practice' ? 'Build together. ' + task.prompt.text : stage === 'fresh' ? 'Fresh sentence. ' + task.prompt.text : 'Take it into your day'}`}>
      <Heading style={{ fontSize: 24 }}>{lesson.title}</Heading>
      <Label style={s.body}>{lesson.objective}</Label>
      <Label style={{ fontFamily: fonts.bold }}>{stage === 'model' ? 'Watch the idea grow' : stage === 'practice' ? 'Build together' : stage === 'fresh' ? 'A fresh sentence' : 'Take it into your day'}</Label>
    </LearningCheckHeading>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Mascot size={70} guideId={guideId} floating={false} mood={audio.isPlaying ? 'listening' : fits ? 'celebrating' : 'thinking'} />
      <Label style={[s.body, { flex: 1 }]}>{stage === 'model' ? lesson.model.narration.text : stage === 'finish' ? lesson.conversation.text : task.prompt.text}</Label>
    </View>
    {stage === 'model' ? <>
      <View style={s.sentence}><Label style={s.body}>{lesson.model.sentence}</Label></View>
      <Button onPress={() => enter('practice')}>Build together</Button>
    </> : stage === 'finish' ? <>
      <View style={s.sentence}><Label style={{ fontFamily: fonts.bold }}>Your sentence</Label><Label style={s.body}>{builtSentence(task, order)}</Label></View>
      <Label accessibilityLiveRegion="polite" style={s.feedback}>{supported ? 'You used support on this fresh task. Try your own idea together.' : 'Your fresh sentence fits. You did not open support for this task. Try your own idea together.'}</Label>
      <Label style={s.body}>Say your sentence to a grown-up if you like. Take turns making a different one.</Label>
      <Button secondary onPress={different}>Try another fresh sentence</Button>
    </> : <>
      <Label style={{ fontSize: 13 }}>Tap words in order. Leave any extra word out. Tap a chosen word to remove it.</Label>
      <View style={s.sentence}>
        <Label accessibilityLiveRegion="polite" style={s.body}>{order.length ? builtSentence(task, order) : 'Your sentence goes here.'}</Label>
        <View style={s.tiles}>{order.map((id, index) => <Button secondary key={id} label={`Remove ${index + 1}: ${task.tiles.find(tile => tile.id === id)!.text}`} onPress={() => edit(order.filter((_, position) => position !== index))} style={{ paddingHorizontal: 12 }}>{task.tiles.find(tile => tile.id === id)!.text}</Button>)}</View>
      </View>
      <View style={s.tiles}>{task.tiles.map(tile => <Pressable key={tile.id} accessibilityRole="button" accessibilityLabel={tileLabel(tile)} disabled={order.includes(tile.id)} accessibilityState={{ disabled: order.includes(tile.id) }} aria-disabled={order.includes(tile.id)} onPress={() => edit([...order, tile.id])} style={[s.tile, order.includes(tile.id) && { opacity: 0.35 }]}><Label style={{ fontFamily: fonts.extra, fontSize: 19 }}>{tile.text}</Label></Pressable>)}</View>
      <View style={s.tiles}>
        <Button disabled={!order.length} onPress={check}>Check my sentence</Button>
        <Button secondary disabled={!order.length} onPress={() => edit(order.slice(0, -1))}>Undo word</Button>
        <Button secondary onPress={() => { clearTask(); }}>Reset words</Button>
      </View>
      <View style={s.tiles}>
        <Button secondary onPress={revealHint}>Show a hint</Button>
        <Button secondary onPress={() => { setExample(!example); setSupported(true); if (!example) speak(lesson.model.narration); else audio.stop(); }}>{example ? 'Hide example' : 'See an example'}</Button>
      </View>
      {example && <View style={s.sentence}><Label style={s.body}>{lesson.model.sentence}</Label><Label>{lesson.model.narration.text}</Label></View>}
      {feedback && <Label accessibilityLiveRegion="polite" style={s.feedback}>{feedback.text}</Label>}
      {fits && <Label accessibilityLiveRegion="polite" style={{ fontFamily: fonts.extra }}>Sentence fits</Label>}
      {followUp && <View style={{ gap: 10 }}>
        <Heading style={{ fontSize: 21 }}>{followUp.prompt.text}</Heading>
        {sound && <Button secondary onPress={() => speak(followUp.prompt)}>Hear the follow-up</Button>}
        {followUp.choices.map(item => <Button key={item.id} secondary={choice?.id !== item.id} label={`${item.text}${choice?.id === item.id ? ', selected' : ''}`} onPress={() => { setFollowChoice(item.id); if (!item.correct) setSupported(true); speak(item.feedback); }}>{item.text}</Button>)}
        {choice && <Label accessibilityLiveRegion="polite" style={s.feedback}>{choice.feedback.text}</Label>}
      </View>}
      {fits && (!followUp || choice?.correct) && <Button onPress={() => enter(stage === 'practice' ? 'fresh' : 'finish')}>{stage === 'practice' ? 'Try a fresh sentence' : 'Take it into your day'}</Button>}
      {stage === 'fresh' && <>
        <Label style={{ fontSize: 13 }}>{supported ? 'Support opened for this task.' : 'Try this task before opening support, if you like.'}</Label>
        <Button secondary onPress={different}>Try a different sentence</Button>
      </>}
    </>}
    {sound ? <>
      <Button secondary icon="sound" onPress={() => speak(currentLine)}>Hear this step again</Button>
      {(audio.isPlaying || audio.isPaused) && <Button secondary onPress={audio.isPaused ? audio.resume : audio.pause}>{audio.isPaused ? 'Resume voice' : 'Pause voice'}</Button>}
      {audio.error && <Label accessibilityRole="alert">{audio.error}</Label>}
    </> : <Label>Sound is off. Read and build together; every choice still works.</Label>}
    <Button secondary onPress={() => { audio.stop(); onBack(); }}>Back to chapter</Button>
  </View>;
}

const s = StyleSheet.create({
  card: { gap: 15 },
  body: { fontSize: 17, lineHeight: 25 },
  sentence: { padding: 16, borderRadius: 16, backgroundColor: '#EDF3FA', gap: 10 },
  feedback: { padding: 16, borderRadius: 16, backgroundColor: colors.mint, fontSize: 16, lineHeight: 24 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  tile: { minWidth: 54, minHeight: 54, paddingHorizontal: 14, paddingVertical: 10, justifyContent: 'center', alignItems: 'center', borderRadius: 14, borderWidth: 1, borderColor: '#96B6AA', backgroundColor: '#FFFFFF' },
});
