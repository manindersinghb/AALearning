import React from 'react';
import { View } from 'react-native';
import { recapQuestions, revisionSuggestions } from '../data/revision';
import { useLearning } from '../state/AppProvider';
import { Button, Heading, Label, Tag } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';
export function RevisionShelf({ openActivity }: { openActivity: (id: string) => void }) {
  const { state } = useLearning();
  const suggestions = revisionSuggestions(state, state.activeProfileId);
  const hasRecap = recapQuestions(state, state.activeProfileId).length > 0;
  if (!suggestions.length && !hasRecap) return null;
  return <View style={{ backgroundColor: '#FFF4E7', padding: 23, borderRadius: 23, gap: 14 }}><Tag icon="refresh" color="#93653E">A LITTLE LOOK BACK</Tag><Heading style={{ fontSize: 24 }}>Familiar things, fresh little discoveries</Heading><Label style={{ color: colors.muted, fontSize: 13, lineHeight: 22 }}>Revisit something you have explored. There is no deadline and nothing to catch up on.</Label>
    {suggestions.map(item => <View key={item.activityId} style={{ gap: 8 }}><Label style={{ fontFamily: fonts.bold }}>{item.title}</Label><Button secondary icon="refresh" onPress={() => openActivity(item.activityId)}>Explore this again</Button></View>)}
    {hasRecap && <Button icon="sparkle" onPress={() => openActivity('recap-garden')}>Play this week’s little recap</Button>}
  </View>;
}
