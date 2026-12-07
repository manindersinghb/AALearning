import React, { useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { activities } from '../../data/content';
import { guideFor } from '../../data/guides';
import { useLearning } from '../../state/AppProvider';
import { useLessonAudio } from '../../services/AudioProvider';
import { Button, Heading, IconButton, Label, Mascot, Tag } from '../../ui/Primitives';
import { colors, fonts } from '../../ui/theme';
import { EnglishActivity } from './EnglishActivity';
import { CountingActivity } from './CountingActivity';
import { StoryActivity } from './StoryActivity';
import { RecapActivity } from './RecapActivity';
import { QuestionActivity } from './QuestionActivity';
import { lessonById } from '../../data/curriculum';
export type Activity = typeof activities[number];
export function ActivityModal({ activity, onClose, onParent }: { activity: Activity; onClose: () => void; onParent: () => void }) {
  const { state, dispatch, saveStatus } = useLearning();
  const { play, stop } = useLessonAudio();
  const [done, setDone] = useState(false);
  const guide = guideFor(state.profiles.find(p => p.id === state.activeProfileId)?.guideId);
  const sessionId = useRef(`${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const completed = useRef(false);
  const lesson = lessonById(activity.id);
  const complete = (needsReview = false) => {
    if (completed.current) return;
    completed.current = true; stop();
    dispatch({ type: 'complete', completion: { id: sessionId.current, profileId: state.activeProfileId, activityId: activity.id, completedAt: new Date().toISOString(), needsReview } });
    setDone(true); play('encouragement');
  };
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}><View style={s.overlay}><View style={s.panel}>
    <View style={s.header}><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', flex: 1, minWidth: 0 }}><Label style={{ fontSize: 25 }}>{activity.emoji}</Label><View style={{ flex: 1 }}><Label style={{ fontFamily: fonts.extra }}>{activity.title.replace('Pip', guide.name)}</Label><Label style={{ fontSize: 11, color: colors.muted }}>With {guide.name} · US English listening practice</Label></View></View><IconButton name="close" label="Close activity" onPress={onClose} /></View>
    <ScrollView contentContainerStyle={{ padding: 24, gap: 18 }} keyboardShouldPersistTaps="handled">
      {done ? <View style={s.celebration}><Tag icon="leaf">A LITTLE DISCOVERY MADE</Tag><Mascot size={180} mood="celebrating" /><Heading style={{ textAlign: 'center', fontSize: 31 }}>Look at you grow!</Heading><Label style={{ textAlign: 'center', color: colors.muted, lineHeight: 24 }}>{guide.encouragement}</Label><Label style={{ fontSize: 12, color: colors.green }}>{saveStatus === 'saved' ? 'Your discovery is saved on this device.' : saveStatus === 'saving' ? 'Saving your discovery…' : 'Your discovery could not be saved. Keep the app open and retry storage.'}</Label><Button icon="leaf" onPress={onClose}>Back to my little world</Button></View> : lesson?.kind === 'questions' ? <QuestionActivity lesson={lesson} onComplete={complete} /> : activity.subject === 'english' ? <EnglishActivity wordIds={lesson?.wordIds} singleWordId={activity.id.startsWith('word:') ? activity.id.slice(5) : undefined} phrases={activity.id === 'english-little-phrases'} onComplete={complete} onParent={onParent} /> : activity.subject === 'math' ? <CountingActivity advanced={activity.id === 'math-number-match'} onComplete={complete} /> : activity.subject === 'stories' ? <StoryActivity lesson={lesson} onComplete={complete} /> : <RecapActivity onComplete={complete} onClose={onClose} />}
    </ScrollView>
  </View></View></Modal>;
}
const s = StyleSheet.create({ overlay: { flex: 1, backgroundColor: '#163D306B', padding: 15, alignItems: 'center', justifyContent: 'center' }, panel: { backgroundColor: colors.cream, width: '100%', maxWidth: 740, maxHeight: '94%', borderRadius: 27, overflow: 'hidden' }, header: { paddingHorizontal: 23, paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, celebration: { alignItems: 'center', gap: 20, paddingVertical: 15 } });
