import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Image, Pressable, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { colors, fonts } from './theme';
import { Icon, IconName } from './Icon';
import { useLearning } from '../state/AppProvider';
import { GuideId } from '../data/model';
import { guideFor } from '../data/guides';

export function Label({ children, style, ...props }: React.ComponentProps<typeof Text>) { return <Text {...props} style={[{ fontFamily: fonts.regular, color: colors.ink, fontSize: 15 }, style]}>{children}</Text>; }
export function Heading({ children, style }: { children: React.ReactNode; style?: TextStyle }) { return <Label accessibilityRole="header" style={[{ fontFamily: fonts.extra, fontSize: 27, lineHeight: 35 }, style]}>{children}</Label>; }
export function Button({ children, onPress, icon, secondary = false, disabled = false, style, label }: { children: React.ReactNode; onPress: () => void; icon?: IconName; secondary?: boolean; disabled?: boolean; style?: ViewStyle; label?: string }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label ?? (typeof children === 'string' ? children : undefined)} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed, hovered }) => [styles.button, secondary && styles.secondary, style, { opacity: disabled ? 0.45 : pressed ? 0.8 : 1, transform: [{ translateY: pressed ? 2 : 0 }], ...(hovered && !disabled ? { borderColor: colors.green } : {}) }]}>
    {icon && <Icon name={icon} color={secondary ? colors.green : '#FFFFFF'} size={20} />}
    <Label style={{ fontFamily: fonts.extra, color: secondary ? colors.green : '#FFFFFF', fontSize: 15 }}>{children}</Label>
  </Pressable>;
}
export function IconButton({ name, onPress, label, size = 22, style }: { name: IconName; onPress: () => void; label: string; size?: number; style?: ViewStyle }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed, hovered }) => [styles.iconButton, style, (pressed || hovered) && { backgroundColor: '#E5F0EA' }]}><Icon name={name} size={size} /></Pressable>;
}
export type GuideMood = 'idle' | 'thinking' | 'listening' | 'celebrating';
export function Mascot({ size = 200, floating = true, guideId, mood = 'idle' }: { size?: number; floating?: boolean; guideId?: GuideId; mood?: GuideMood }) {
  const { state } = useLearning();
  const guide = guideFor(guideId ?? state.profiles.find(p => p.id === state.activeProfileId)?.guideId);
  const [systemReduced, setSystemReduced] = useState(true);
  const y = useSharedValue(0);
  const tilt = useSharedValue(0);
  const scale = useSharedValue(1);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setSystemReduced);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduced);
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    cancelAnimation(y); cancelAnimation(tilt); cancelAnimation(scale);
    y.value = 0; tilt.value = 0; scale.value = 1;
    if (systemReduced || state.settings.reducedMotion) return;
    if (mood === 'celebrating') {
      y.value = withSequence(withTiming(-10, { duration: 250 }), withTiming(0, { duration: 300 }), withTiming(-5, { duration: 230 }), withTiming(0, { duration: 300 }));
      scale.value = withSequence(withTiming(1.04, { duration: 250 }), withTiming(1, { duration: 350 }));
    } else if (mood === 'listening') scale.value = withRepeat(withSequence(withTiming(1.025, { duration: 650 }), withTiming(1, { duration: 650 })), -1);
    else if (mood === 'thinking') tilt.value = withSequence(withTiming(-4, { duration: 500 }), withTiming(3, { duration: 650 }), withTiming(0, { duration: 500 }));
    else if (floating) y.value = withRepeat(withSequence(withTiming(-8, { duration: 1900, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 1900, easing: Easing.inOut(Easing.sin) })), -1);
    return () => { cancelAnimation(y); cancelAnimation(tilt); cancelAnimation(scale); };
  }, [floating, mood, systemReduced, state.settings.reducedMotion, y, tilt, scale]);
  const animation = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${tilt.value}deg` }, { scale: scale.value }] }));
  return <Animated.View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, animation]}>{guide.image ? <Image accessible accessibilityLabel={`${guide.name}, your learning guide, waves hello`} source={guide.image} style={{ width: size, height: size }} resizeMode="contain" /> : <View style={{ alignItems: 'center', gap: 10 }}><Label style={{ fontSize: size / 2 }}>🐾</Label><Label style={{ fontSize: 12, color: colors.muted }}>Your learning guide</Label></View>}</Animated.View>;
}
export function Tag({ children, color = colors.green, backgroundColor = '#FFFFFFA8', icon }: { children: React.ReactNode; color?: string; backgroundColor?: string; icon?: IconName }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 9, backgroundColor, alignSelf: 'flex-start' }}>{icon && <Icon name={icon} size={13} color={color} />}<Label style={{ color, fontSize: 11, fontFamily: fonts.extra, letterSpacing: 0.3 }}>{children}</Label></View>;
}
export const styles = StyleSheet.create({
  button: { minHeight: 54, paddingHorizontal: 21, paddingVertical: 13, borderRadius: 16, backgroundColor: colors.green, borderWidth: 1, borderColor: colors.green, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  secondary: { backgroundColor: '#FFFFFF', borderColor: '#DDE8E1' },
  iconButton: { minWidth: 48, minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
});
