import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { AppState, initialState } from '../src/data/model';
import { LevelTwoTeacher } from '../src/ui/LevelTwoTeacher';

let mockState: AppState;
const mockDispatch = jest.fn();
const mockAudio = { playCue: jest.fn(), stop: jest.fn(), pause: jest.fn(), resume: jest.fn(), isPlaying: false, isPaused: false, error: null };
const mockTiming = jest.fn((value: unknown) => value);

jest.mock('../src/state/AppProvider', () => ({
  useLearning: () => ({ state: mockState, dispatch: mockDispatch, saveStatus: 'saved' }),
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
  mockState = { ...structuredClone(initialState), activeProfileId: 'big-explorer' };
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
});

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

test('Level 2 narrates the selected pronoun and links in the chosen guide voice, then resets', async () => {
  await render(<LevelTwoTeacher guideId="princess" reducedMotion={false} />);
  for (const word of ['she', 'so', 'because']) {
    expect(within(screen.getByRole('button', { name: 'Explore ' + word })).getByText(word)).toBeOnTheScreen();
  }
  await press('Hear the story');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher-two:sentence', 'princess');
  await press('Show the first clue');
  expect(screen.getByRole('button', { name: 'Explore she, selected', selected: true })).toBeOnTheScreen();
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher-two:pronoun', 'princess');
  await press('Next clue');
  expect(screen.getByRole('button', { name: 'Explore so, selected', selected: true })).toBeOnTheScreen();
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher-two:result', 'princess');
  expect(screen.getByRole('button', { name: 'Explore she', selected: false })).toBeOnTheScreen();
  await press('Next clue');
  expect(screen.getByRole('button', { name: 'Explore because, selected', selected: true })).toBeOnTheScreen();
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher-two:reason', 'princess');
  expect(screen.queryByRole('button', { name: 'Next clue' })).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
  expect(mockState.completions).toEqual([]);
  await press('Reset clues');
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.queryByTestId('teacher-pointer', { includeHiddenElements: true })).not.toBeOnTheScreen();
});

test('pause and replay keep the same reason clue until the learner chooses the story', async () => {
  const view = await render(<LevelTwoTeacher guideId="doraemon" reducedMotion={false} />);
  await press('Explore because');
  mockAudio.isPlaying = true;
  await view.rerender(<LevelTwoTeacher guideId="doraemon" reducedMotion={false} />);
  await press('Pause voice');
  expect(mockAudio.pause).toHaveBeenCalledTimes(1);
  mockAudio.isPlaying = false;
  mockAudio.isPaused = true;
  await view.rerender(<LevelTwoTeacher guideId="doraemon" reducedMotion={false} />);
  expect(screen.getByRole('button', { name: 'Explore because, selected', selected: true })).toBeOnTheScreen();
  await press('Resume voice');
  expect(mockAudio.resume).toHaveBeenCalledTimes(1);
  await press('Hear this clue again');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher-two:reason', 'doraemon');
  expect(screen.getByRole('button', { name: 'Explore because, selected', selected: true })).toBeOnTheScreen();
  await press('Hear the whole story');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher-two:sentence', 'doraemon');
  expect(screen.queryByTestId('teacher-pointer', { includeHiddenElements: true })).not.toBeOnTheScreen();
  await view.unmount();
  expect(mockAudio.stop).toHaveBeenCalled();
});

test('muted reduced-motion practice retains the explanation and static word pointer', async () => {
  mockState.settings.sound = false;
  mockState.settings.reducedMotion = true;
  jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(true);
  await render(<LevelTwoTeacher guideId="chase" reducedMotion />);
  await press('Explore so');
  expect(screen.getByRole('button', { name: 'Explore so, selected', selected: true })).toBeOnTheScreen();
  expect(screen.getByText(/So connects/)).toBeOnTheScreen();
  expect(screen.getByTestId('teacher-pointer', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Hear this clue again' })).not.toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(mockTiming).not.toHaveBeenCalled();
});
