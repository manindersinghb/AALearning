import React from 'react';
import { Platform } from 'react-native';
import Svg, { Circle, Polygon, Rect } from 'react-native-svg';
export function ShapePicture({ shape }: { shape: string }) {
  return <Svg width={165} height={145} viewBox="0 0 180 150" accessible={Platform.OS === 'web' ? undefined : true} accessibilityLabel={`${shape} with clearly drawn edges`}>
    {shape === 'circle' ? <Circle cx={90} cy={75} r={55} fill="#F9D97B" stroke="#91743A" strokeWidth={3} /> : shape === 'triangle' ? <Polygon points="90,13 158,132 22,132" fill="#EDA993" stroke="#9D6554" strokeWidth={3} /> : <Rect testID="teaching-quadrilateral" x={shape === 'rectangle' ? 15 : 35} y={25} width={shape === 'rectangle' ? 150 : 110} height={shape === 'rectangle' ? 100 : 110} fill="#A4C5E7" stroke="#547C9D" strokeWidth={3} />}
  </Svg>;
}
