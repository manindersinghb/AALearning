const React = require('react');
export default { View: require('react-native').View };
export const useSharedValue = (value: unknown) => React.useRef({ value }).current;
export const useAnimatedStyle = (factory: () => unknown) => factory();
export const withTiming = (value: unknown) => value;
export const withSequence = (...values: unknown[]) => values[values.length - 1];
export const withRepeat = jest.fn((value: unknown) => value);
export const cancelAnimation = jest.fn();
export const Easing = { sin: Math.sin, inOut: (easing: unknown) => easing };
