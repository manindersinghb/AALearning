import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppState, initialState } from '../src/data/model';
import { LevelOneTeacher } from '../src/ui/LevelOneTeacher';

let mockState: AppState;
const mockAudio = { playCue: jest.fn(), stop: jest.fn(), pause: jest.fn(), resume: jest.fn(), isPlaying: false, isPaused: false, error: null };
const mockTiming = jest.fn((value: unknown) => value);
jest.mock('../src/state/AppProvider', () => ({
  useLearning: () => ({ state: mockState }),
}));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => mockAudio }));
jest.mock('react-native-reanimated', () => ({
  ...require('./support/reanimatedMock'),
  __esModule: true,
  withTiming: (value: unknown) => mockTiming(value),
}));
beforeEach(() => {
  jest.clearAllMocks();
  mockAudio.isPlaying = false;
  mockAudio.isPaused = false;
  mockState = structuredClone(initialState);
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
});
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

test('three clue choices point to the intended words and reset without saving progress', async () => {
  await render(<LevelOneTeacher guideId="chase" reducedMotion={false} />);
  expect(screen.queryByTestId('teacher-pointer', { includeHiddenElements: true })).not.toBeOnTheScreen();
  await press('Show the first clue');
  expect(screen.getByRole('button', { name: 'Explore red, selected', selected: true })).toBeOnTheScreen();
  expect(screen.getByText(/is an adjective/)).toBeOnTheScreen();
  expect(mockTiming).toHaveBeenCalledWith(-7);
  await press('Next clue');
  expect(screen.getByRole('button', { name: 'Explore rolls, selected', selected: true })).toBeOnTheScreen();
  expect(screen.getByText(/is a verb/)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Explore red', selected: false })).toBeOnTheScreen();
  await press('Explore it');
  expect(screen.getByRole('button', { name: 'Explore it, selected', selected: true })).toBeOnTheScreen();
  expect(screen.getByText(/It stands for the ball/)).toBeOnTheScreen();
  await press('Reset clues');
  expect(screen.queryByTestId('teacher-pointer', { includeHiddenElements: true })).not.toBeOnTheScreen();
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(mockState.completions).toEqual([]);
});

test.each(['in-app', 'system'])('%s reduced motion keeps a static pointer', async pref => {
  jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(pref === 'system');
  await render(<LevelOneTeacher guideId="pip" reducedMotion={pref === 'in-app'} />);
  await press('Explore rolls');
  expect(screen.getByTestId('teacher-pointer', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByText(/is a verb/)).toBeOnTheScreen();
  expect(mockTiming).not.toHaveBeenCalled();
});

test('teacher narration uses the selected guide and pause never advances the word', async () => {
  const view = await render(<LevelOneTeacher guideId="doraemon" reducedMotion={false} />);
  await press('Hear the sentence');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher:sentence', 'doraemon');
  await press('Explore red');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher:adjective', 'doraemon');
  mockAudio.isPlaying = true;
  await view.rerender(<LevelOneTeacher guideId="doraemon" reducedMotion={false} />);
  await press('Pause voice');
  expect(mockAudio.pause).toHaveBeenCalledTimes(1);
  mockAudio.isPlaying = false;
  mockAudio.isPaused = true;
  await view.rerender(<LevelOneTeacher guideId="doraemon" reducedMotion={false} />);
  expect(screen.getByRole('button', { name: 'Explore red, selected', selected: true })).toBeOnTheScreen();
  await press('Resume voice');
  expect(mockAudio.resume).toHaveBeenCalledTimes(1);
  await press('Hear this clue again');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher:adjective', 'doraemon');
  await press('Next clue');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher:verb', 'doraemon');
  await press('Explore it');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher:pronoun', 'doraemon');
  await press('Hear the whole sentence');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher:sentence', 'doraemon');
  expect(screen.queryByTestId('teacher-pointer', { includeHiddenElements: true })).not.toBeOnTheScreen();
});

test('muted teaching retains readable explanations without requesting playback', async () => {
  mockState.settings.sound = false;
  const view = await render(<LevelOneTeacher guideId="princess" reducedMotion={false} />);
  await press('Explore it');
  expect(screen.getByRole('button', { name: 'Explore it, selected', selected: true })).toBeOnTheScreen();
  expect(screen.getByText(/It stands for the ball/)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Hear this clue again' })).not.toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await view.unmount();
  expect(mockAudio.stop).toHaveBeenCalled();
});

test('changing guide or leaving practice stops the previous narration', async () => {
  const view = await render(<LevelOneTeacher guideId="pip" reducedMotion={false} />);
  await press('Explore rolls');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher:verb', 'pip');
  mockAudio.stop.mockClear();
  await view.rerender(<LevelOneTeacher guideId="princess" reducedMotion={false} />);
  expect(mockAudio.stop).toHaveBeenCalledTimes(1);
  await press('Explore it');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher:pronoun', 'princess');
  await view.unmount();
  expect(mockAudio.stop).toHaveBeenCalledTimes(2);
});
