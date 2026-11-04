import React from 'react';
import { Image, Pressable, View } from 'react-native';
import { guides } from '../data/guides';
import { useLearning } from '../state/AppProvider';
import { useLessonAudio } from '../services/AudioProvider';
import { ModalShell } from '../ui/ModalShell';
import { Label, Tag } from '../ui/Primitives';
import { colors, fonts } from '../ui/theme';
import { Icon } from '../ui/Icon';
export function GuidePicker({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state, dispatch } = useLearning();
  const { play } = useLessonAudio();
  const profile = state.profiles.find(p => p.id === state.activeProfileId)!;
  return <ModalShell visible={visible} onClose={onClose} title="Who’s exploring with you?" subtitle={`Choose a guide for ${profile.name}. You can change any time.`} width={760}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
      {guides.map(guide => {
        const selected = profile.guideId === guide.id;
        return <Pressable key={guide.id} accessibilityRole="button" accessibilityLabel={`Choose ${guide.name}`} accessibilityState={{ selected }} onPress={() => { dispatch({ type: 'select-guide', profileId: profile.id, guideId: guide.id }); play('encouragement', guide.id); onClose(); }} style={({ hovered, pressed }) => ({ width: '47%', flexGrow: 1, minWidth: 130, borderRadius: 22, borderWidth: 2, borderColor: selected ? colors.green : hovered ? '#B9D6C7' : '#EAECE7', backgroundColor: guide.color, padding: 17, alignItems: 'center', opacity: pressed ? 0.8 : 1 })}>
          {selected && <View style={{ position: 'absolute', right: 12, top: 12 }}><Icon name="check" /></View>}
          {guide.image ? <Image source={guide.image} style={{ width: 115, height: 130 }} resizeMode="contain" /> : <View style={{ width: 115, height: 130, alignItems: 'center', justifyContent: 'center' }}><Label style={{ fontSize: 60 }}>🐾</Label></View>}
          <Label style={{ fontFamily: fonts.extra, fontSize: 17, marginTop: 8 }}>{guide.name}</Label>
          <Label style={{ color: guide.ink, fontSize: 12, marginTop: 2 }}>{guide.world}</Label>
          <Label style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 8 }}>{guide.description}</Label>
        </Pressable>;
      })}
    </View>
    <Tag icon="headphones">Short stories, kind words, your own pace</Tag>
  </ModalShell>;
}
