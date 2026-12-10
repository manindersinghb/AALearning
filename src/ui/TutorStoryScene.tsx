import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { StorySceneId } from '../data/tutorStory';
import { Label } from './Primitives';
import { colors, fonts } from './theme';

export function TutorStoryScene({ picture, description, compact = false }: { picture?: StorySceneId; description: string; compact?: boolean }) {
  return <View accessible accessibilityRole="image" accessibilityLabel={description} style={styles.frame}>
    <View style={compact ? styles.thumbnail : undefined}>
    <View style={[styles.stage, compact && styles.smallStage]}>
      <View style={styles.ground} />
      {picture === 'bench' ? <>
        <View style={styles.benchSeat} />
        <View style={[styles.benchLeg, { left: 52 }]} />
        <View style={[styles.benchLeg, { right: 52 }]} />
        <Label accessible={false} style={styles.ball}>🔴</Label>
      </> : picture === 'ask' ? <>
        <Label accessible={false} style={styles.mia}>👧</Label>
        <Label accessible={false} style={styles.heldBall}>🔴</Label>
        <Label accessible={false} style={styles.name}>Mia</Label>
        {compact && <Label accessible={false} style={styles.please}>please</Label>}
      </> : picture === 'help' ? <>
        <Label accessible={false} style={styles.mia}>👧</Label>
        <Label accessible={false} style={styles.droppedCup}>🥤</Label>
        <Label accessible={false} style={styles.name}>Mia</Label>
      </> : <>
        <Label accessible={false} style={styles.picnic}>🧺</Label>
        <Label accessible={false} style={[styles.mia, { left: 145 }]}>👧</Label>
        <Label accessible={false} style={[styles.name, { left: 147 }]}>Mia</Label>
      </>}
    </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  frame: { backgroundColor: '#EEF5EA', borderRadius: 22, alignItems: 'center', overflow: 'hidden' },
  stage: { width: 264, height: 153 },
  thumbnail: { width: 112, height: 72 },
  smallStage: { position: 'absolute', left: -76, top: -40.5, transform: [{ scale: 0.42 }] },
  please: { position: 'absolute', top: 14, left: 167, paddingHorizontal: 9, paddingVertical: 5, backgroundColor: '#FFFFFF', borderRadius: 14, color: colors.green, fontFamily: fonts.extra, fontSize: 22 },
  ground: { position: 'absolute', bottom: 17, left: 12, right: 12, height: 5, borderRadius: 4, backgroundColor: '#CADDBE' },
  benchSeat: { position: 'absolute', top: 56, left: 32, right: 32, height: 16, borderRadius: 6, backgroundColor: '#B98253' },
  benchLeg: { position: 'absolute', top: 70, width: 13, height: 63, borderRadius: 4, backgroundColor: '#94603D' },
  ball: { position: 'absolute', top: 94, left: 109, fontSize: 31, lineHeight: 38 },
  mia: { position: 'absolute', top: 24, left: 90, fontSize: 66, lineHeight: 80 },
  heldBall: { position: 'absolute', top: 71, left: 155, fontSize: 28, lineHeight: 34 },
  droppedCup: { position: 'absolute', top: 96, left: 160, fontSize: 30, lineHeight: 38, transform: [{ rotate: '35deg' }] },
  name: { position: 'absolute', top: 112, left: 92, color: colors.green, fontFamily: fonts.bold, fontSize: 12 },
  picnic: { position: 'absolute', top: 66, left: 50, fontSize: 54, lineHeight: 64 },
});
