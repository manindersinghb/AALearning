import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { rewardIdeas, RewardId, rewardProgress } from '../data/model';
import { useLearning } from '../state/AppProvider';
import { Button, Heading, Label, Tag } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';

export function FamilyRewardCard({ profileId }: { profileId: string }) {
  const { state } = useLearning();
  const reward = rewardProgress(state, profileId);
  if (!reward) return null;
  return <View style={{ backgroundColor: '#FFF2E4', borderRadius: 22, padding: 23, gap: 12, borderWidth: 1, borderColor: '#F0DFC8' }}>
    <Tag icon="sparkle" color="#93653E">A LITTLE FAMILY MOMENT</Tag>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Label style={{ fontSize: 35 }}>{reward.idea.emoji}</Label><Heading style={{ fontSize: 21, flex: 1 }}>{reward.idea.title}</Heading></View>
    <Label style={{ fontSize: 13, lineHeight: 21, color: '#876E56' }}>{reward.enjoyed ? 'A lovely moment shared together.' : reward.ready ? 'Your little family moment is ready. Share the good news with your grown-up!' : `${reward.count} of ${reward.target} different discoveries explored. There’s no hurry; your garden grows at your pace.`}</Label>
    <View accessible accessibilityLabel={`${reward.count} of ${reward.target} discoveries`} style={{ flexDirection: 'row', gap: 9 }}>{Array.from({ length: reward.target }, (_, i) => <Label key={i} style={{ fontSize: 25 }}>{i < reward.count ? '🌼' : '🌱'}</Label>)}</View>
  </View>;
}

export function FamilyRewardSettings({ profileId }: { profileId: string }) {
  const { state, dispatch, saveStatus, error } = useLearning();
  const reward = rewardProgress(state, profileId);
  const [editing, setEditing] = useState(false);
  const [ideaId, setIdeaId] = useState<RewardId>('story');
  const [target, setTarget] = useState(3);
  const disabled = !!error || saveStatus !== 'saved';
  useEffect(() => { setEditing(false); setIdeaId('story'); setTarget(3); }, [profileId]);
  return <View style={{ gap: 13 }}><Heading style={{ fontSize: 19 }}>Optional family moments</Heading>
    <Label style={{ color: colors.muted, fontSize: 12, lineHeight: 20 }}>Choose a small experience to share after a few different discoveries. No deadlines, streaks or lost rewards. New discoveries count from when you save the plan.</Label>
    {reward && <><FamilyRewardCard profileId={profileId} />{reward.ready && !reward.enjoyed && <Button secondary disabled={disabled} onPress={() => dispatch({ type: 'enjoy-reward', profileId })}>We enjoyed it together</Button>}</>}
    {editing ? <View style={{ gap: 12 }}>
      {rewardIdeas.map(idea => <Pressable key={idea.id} accessibilityRole="button" accessibilityLabel={idea.title} accessibilityState={{ selected: idea.id === ideaId }} onPress={() => setIdeaId(idea.id)} style={{ minHeight: 52, borderWidth: 1, borderColor: idea.id === ideaId ? colors.green : colors.line, backgroundColor: idea.id === ideaId ? colors.mint : '#FFFFFF', borderRadius: 13, padding: 12, flexDirection: 'row', gap: 10, alignItems: 'center' }}><Label style={{ fontSize: 23 }}>{idea.emoji}</Label><Label style={{ flex: 1, fontFamily: fonts.bold, fontSize: 13 }}>{idea.title}</Label></Pressable>)}
      <Label style={{ fontFamily: fonts.bold }}>How many different discoveries?</Label>
      <View style={{ flexDirection: 'row', gap: 9 }}>{[1, 3, 5].map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`${value} ${value === 1 ? 'discovery' : 'discoveries'}`} accessibilityState={{ selected: target === value }} onPress={() => setTarget(value)} style={{ minHeight: 48, minWidth: 60, borderWidth: 1, borderColor: target === value ? colors.green : colors.line, backgroundColor: target === value ? colors.mint : '#FFFFFF', borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}><Label style={{ fontFamily: fonts.bold }}>{value}</Label></Pressable>)}</View>
      {reward && <Label style={{ fontSize: 12, color: colors.muted }}>Saving starts a fresh plan and replaces this learner’s current family moment.</Label>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}><Button disabled={disabled} onPress={() => { dispatch({ type: 'set-reward', profileId, ideaId, target }); setEditing(false); }}>Save family moment</Button><Button secondary onPress={() => setEditing(false)}>Cancel</Button></View>
    </View> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}><Button secondary disabled={disabled} onPress={() => setEditing(true)}>{reward ? 'Choose a new family moment' : 'Plan a family moment'}</Button>{reward && <Button secondary disabled={disabled} onPress={() => dispatch({ type: 'remove-reward', profileId })}>Remove family moment</Button>}</View>}
  </View>;
}
