import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState } from '../src/data/model';
import { PicnicTutor } from '../src/screens/PicnicTutor';
import { chaseVoice } from '../src/data/chaseVoice';

let mockState: typeof initialState;
const mockPlayCue = jest.fn();
const mockPlaySource = jest.fn();
jest.mock('../src/state/AppProvider', () => ({
  useLearning: () => ({ state: mockState }),
}));
jest.mock('../src/services/AudioProvider', () => ({
  useLessonAudio: () => ({ playCue: mockPlayCue, playSource: mockPlaySource, stop: jest.fn(), isPlaying: false, error: null }),
}));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));

beforeEach(() => {
  jest.clearAllMocks();
  mockState = structuredClone(initialState);
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
});

const button = (name: string) => screen.getByRole('button', { name });
test.each([true, false])('makes each wrong fruit visible and keeps retry open (sound: %s)', async sound => {
  mockState.settings.sound = sound;
  await render(<PicnicTutor initialGuide="pip" onClose={jest.fn()} />);
  await fireEvent.press(button('Start the picnic'));
  for (const fruit of ['green apple', 'purple grapes', 'red apple']) expect(button('Choose ' + fruit)).toBeEnabled();
  await fireEvent.press(button('Choose green apple'));
  expect(screen.getByText('Green apple. Try another fruit.')).toBeOnTheScreen();
  expect(button('Choose green apple')).toHaveStyle({ borderColor: '#C78380' });
  expect(screen.getByText('0 of 3 fruits packed')).toBeOnTheScreen();
  for (const fruit of ['green apple', 'purple grapes', 'red apple']) expect(button('Choose ' + fruit)).toBeEnabled();
  await fireEvent.press(button('Choose purple grapes'));
  expect(screen.queryByText('Green apple. Try another fruit.')).not.toBeOnTheScreen();
  expect(screen.getByText('Purple grapes. Try another fruit.')).toBeOnTheScreen();
  expect(button('Choose purple grapes')).toHaveStyle({ borderColor: '#C78380' });
  expect(button('Choose green apple')).not.toHaveStyle({ borderColor: '#C78380' });
  if (sound) expect(mockPlayCue.mock.calls.filter(([cue]) => cue === 'tutor:apple-hint')).toHaveLength(2);
  else expect(mockPlayCue).not.toHaveBeenCalled();
  await fireEvent.press(button('Choose red apple'));
  expect(screen.queryByText('Purple grapes. Try another fruit.')).not.toBeOnTheScreen();
  expect(screen.getByText('1 of 3 fruits packed')).toBeOnTheScreen();
  await fireEvent.press(button('Find the next fruit'));
  expect(screen.queryByText('Try another fruit.', { exact: false })).not.toBeOnTheScreen();
});


test.each(['chase', 'doraemon'] as const)('opens the story with the selected %s guide bank and replays its intro', async guideId => {
  await render(<PicnicTutor initialGuide={guideId} onClose={jest.fn()} />);
  await fireEvent.press(button("Play Mia's picnic story"));
  expect(mockPlayCue).toHaveBeenLastCalledWith('story:intro', guideId);
  await fireEvent.press(button('Hear that again'));
  expect(mockPlayCue).toHaveBeenLastCalledWith('story:intro', guideId);
  expect(mockPlaySource).not.toHaveBeenCalled();
});

test('keeps the labeled original Chase comparison and drawer story independent', async () => {
  await render(<PicnicTutor initialGuide="chase" onClose={jest.fn()} />);
  await fireEvent.press(button('Hear the original sample'));
  expect(mockPlaySource).toHaveBeenLastCalledWith(chaseVoice.sample.source, 'chase');
  await fireEvent.press(button('Hear this line'));
  expect(mockPlaySource).toHaveBeenCalledTimes(2);
  await fireEvent.press(button('Hear the picnic voice'));
  expect(mockPlayCue.mock.calls.at(-1)?.slice(0, 2)).toEqual(['tutor:intro', 'chase']);
  await fireEvent.press(button('Play the drawer story'));
  expect(mockPlayCue).toHaveBeenLastCalledWith('drawer:clue', 'chase', chaseVoice.clue.source);
});
