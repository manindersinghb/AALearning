import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppState, initialState, reducer } from '../src/data/model';
import { masteryLevels } from '../src/data/mastery';
import { MasteryLevels } from '../src/screens/MasteryLevels';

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

test('an unlocked Level 2 opens the teacher and withholds quiz explanations until scoring', async () => {
  mockState = reducer(mockState, {
    type: 'complete-mastery', profileId: 'big-explorer', level: 1,
    answers: masteryLevels[0]!.questions.map(question => question[3]),
    completedAt: '2026-12-07T17:00:00Z',
  });
  mockState.profiles.find(profile => profile.id === 'big-explorer')!.guideId = 'princess';
  await render(<MasteryLevels openActivity={jest.fn()} />);
  await press('Open Level 2');
  expect(screen.getByText('Follow your guide')).toBeOnTheScreen();
  await press('Explore so');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher-two:result', 'princess');
  expect(mockDispatch).not.toHaveBeenCalled();
  mockAudio.stop.mockClear();
  await press('Start the five-question check');
  expect(mockAudio.stop).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('Follow your guide')).not.toBeOnTheScreen();
  const explanations = masteryLevels[1]!.questions.map(question => question[4]);
  const answers = ['The scarf', 'Slippery', 'The rattling stopped after Mia shut the window', 'Nova', 'Because the field was wet'];
  for (const [index, answer] of answers.entries()) {
    expect(screen.getByText('Question ' + (index + 1) + ' of 5')).toBeOnTheScreen();
    for (const explanation of explanations) expect(screen.queryByText(explanation)).not.toBeOnTheScreen();
    await press(answer);
    await press(index === 4 ? 'Finish my check' : 'Next question');
  }
  expect(screen.getByText('5 out of 5 correct.')).toBeOnTheScreen();
  for (const explanation of explanations) expect(screen.getByText(explanation)).toBeOnTheScreen();
  expect(mockDispatch).toHaveBeenCalledTimes(1);
  expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'complete-mastery', profileId: 'big-explorer', level: 2 }));
});
