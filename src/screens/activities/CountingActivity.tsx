import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AudioKey } from '../../data/content';
import { useLessonAudio } from '../../services/AudioProvider';
import { useLearning } from '../../state/AppProvider';
import { Button, Heading, Label, Tag } from '../../ui/Primitives';
import { colors, fonts } from '../../ui/theme';
import { GuideFeedback } from '../../ui/GuideFeedback';

export function CountingActivity({ advanced, onComplete }: { advanced: boolean; onComplete: () => void }) {
  const { play, stop } = useLessonAudio();
  const { state } = useLearning();
  const profile = state.profiles.find(p => p.id === state.activeProfileId)!;
  const [step, setStep] = useState(0);
  const [tapped, setTapped] = useState<number[]>([]);
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState('Tap each berry. Let’s count together.');
  const sequence = advanced ? [3, 7, 2, 9, 5, 10, 4, 8, 6, 1] : profile.age < 4 ? [1, 2, 3] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const number = sequence[step]!;
  const count = advanced ? 4 : 3;
  const start = Math.max(1, Math.min(11 - count, number - (step % count)));
  const options = Array.from({ length: count }, (_, i) => start + i);
  const answer = (value: number) => { if (success) return; if (value === number) { setSuccess(true); play(`count-${value}` as AudioKey); setMessage(`Yes, ${number} ${number === 1 ? 'berry' : 'berries'}! Lovely counting.`); } else setMessage('Let’s count together again. Tap each berry, then have another go.'); };
  const next = () => { stop(); if (step === sequence.length - 1) onComplete(); else { setStep(step + 1); setTapped([]); setSuccess(false); setMessage('Tap each berry. Let’s count together.'); } };
  return <>
    <GuideFeedback mood={success ? 'celebrating' : 'thinking'} />
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Tag backgroundColor={colors.mint}>LITTLE NUMBERS, BIG WONDER</Tag><Label style={{ color: colors.muted, fontSize: 12 }}>{step + 1} of {sequence.length}</Label></View>
    <Heading style={{ textAlign: 'center', fontSize: 29 }}>How many berries can you find?</Heading><Button secondary icon="sound" onPress={() => play('count-prompt')}>Hear the instructions</Button>
    <View style={{ backgroundColor: colors.mint, borderRadius: 24, padding: 23, minHeight: 200, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'center', gap: 12 }}>{Array.from({ length: number }, (_, i) => <Pressable key={`${step}-${i}`} accessibilityRole="button" accessibilityLabel={`Count berry ${i + 1}`} accessibilityState={{ selected: tapped.includes(i) }} onPress={() => { if (tapped.includes(i)) return; const updated = [...tapped, i]; setTapped(updated); play(`count-${updated.length}` as AudioKey); }} style={({ pressed }) => [{ width: 65, height: 69, borderRadius: 20, justifyContent: 'center', alignItems: 'center', backgroundColor: tapped.includes(i) ? '#C4DFCE' : '#F8FCF7', transform: [{ scale: pressed ? 0.95 : 1 }] }]}><Label style={{ fontSize: 40 }}>🍓</Label>{tapped.includes(i) && <View style={{ position: 'absolute', bottom: -3, right: -3, backgroundColor: colors.green, borderRadius: 12, minWidth: 23, alignItems: 'center', padding: 3 }}><Label style={{ color: '#FFFFFF', fontSize: 11, fontFamily: fonts.extra }}>{tapped.indexOf(i) + 1}</Label></View>}</Pressable>)}</View>
    <Label style={{ textAlign: 'center', color: colors.muted, fontSize: 13 }}>Tap the matching number.</Label><View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>{options.map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`Answer ${value}`} accessibilityState={{ disabled: success, selected: success && value === number }} onPress={() => answer(value)} disabled={success} style={({ pressed }) => [{ backgroundColor: success && value === number ? colors.green : '#FFFFFF', borderColor: '#C8DDD0', borderWidth: 2, minWidth: 73, minHeight: 74, borderRadius: 20, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.65 : 1 }]}><Label style={{ fontFamily: fonts.extra, fontSize: 30, color: success && value === number ? '#FFFFFF' : colors.ink }}>{value}</Label></Pressable>)}</View>
    <Label accessibilityLiveRegion="polite" style={{ textAlign: 'center', color: colors.green, lineHeight: 23, minHeight: 47 }}>{message}</Label>
    {success && <Button icon="arrow" onPress={next}>{step === sequence.length - 1 ? 'A little counting discovery!' : 'More berries, please'}</Button>}
  </>;
}
