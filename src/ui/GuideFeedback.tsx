import React from 'react';
import { View } from 'react-native';
import { guideFor } from '../data/guides';
import { useLessonAudio } from '../services/AudioProvider';
import { useLearning } from '../state/AppProvider';
import { GuideMood, Label, Mascot } from './Primitives';
import { colors, fonts } from './theme';
export function GuideFeedback({ mood = 'thinking', message }: { mood?: GuideMood; message?: string }) {
  const { state } = useLearning();
  const { isPlaying } = useLessonAudio();
  const guide = guideFor(state.profiles.find(p => p.id === state.activeProfileId)?.guideId);
  const activeMood = isPlaying ? 'listening' : mood;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 11, backgroundColor: '#F3F5ED', borderRadius: 19 }}><Mascot size={76} floating={false} mood={activeMood} /><View style={{ flex: 1, gap: 5 }}><Label style={{ fontSize: 12, fontFamily: fonts.extra, color: colors.green }}>{guide.name} · {isPlaying ? 'Listening together' : mood === 'celebrating' ? 'A little discovery' : 'Here with you'}</Label><Label style={{ fontSize: 12, color: colors.muted, lineHeight: 20 }}>{message ?? (mood === 'celebrating' ? guide.encouragement : 'Take your time. We can look, listen and try an idea together.')}</Label></View></View>;
}
