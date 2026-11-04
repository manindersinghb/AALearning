import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
export type IconName = 'home' | 'book' | 'math' | 'story' | 'leaf' | 'lock' | 'sound' | 'mute' | 'arrow' | 'chevron' | 'check' | 'close' | 'play' | 'mic' | 'stop' | 'trash' | 'star' | 'clock' | 'sparkle' | 'headphones' | 'settings' | 'back' | 'refresh';
const paths: Partial<Record<IconName, string>> = {
  home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  book: 'M12 6c-3-3-7-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2Zm0 0v15',
  math: 'M4 7h7M7.5 3.5v7M15 7h6M4 17h7M15 15h6M15 19h6',
  story: 'M4 20V4h13a3 3 0 0 1 3 3v13H7a3 3 0 0 1 0-6h13M9 7h6M9 10h4',
  leaf: 'M20 3C7 1 1 9 6 16c7 5 15-1 14-13ZM4 21 15 10',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M12 14v3',
  sound: 'M11 4 5 9H2v6h3l6 5ZM16 8a6 6 0 0 1 0 8M19 4a11 11 0 0 1 0 16',
  mute: 'M11 4 5 9H2v6h3l6 5ZM16 9l6 6m0-6-6 6',
  arrow: 'M4 12h16M14 6l6 6-6 6', chevron: 'm9 5 7 7-7 7',
  check: 'm5 12 4 4L19 6', close: 'm6 6 12 12M6 18 18 6',
  play: 'm8 4 12 8-12 8Z', mic: 'M8 6a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0ZM5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8',
  stop: 'M6 6h12v12H6Z', trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  star: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  clock: 'M12 7v5l3 2', sparkle: 'm12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3ZM21 1v4m-2-2h4',
  headphones: 'M4 14v-3a8 8 0 0 1 16 0v3M4 12h3v9H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2Zm16 0h-3v9h3a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2Z',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
  back: 'M20 12H4m6-6-6 6 6 6', refresh: 'M20 7V2m0 5h-5M20 7a9 9 0 1 0 1 9',
};
export function Icon({ name, size = 22, color = '#367A68', strokeWidth = 1.8 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    {name === 'clock' && <Circle cx={12} cy={12} r={9} />}
    {name === 'lock' && <Rect x={4} y={10} width={16} height={12} rx={3} />}
    <Path d={paths[name]} />
  </Svg>;
}
