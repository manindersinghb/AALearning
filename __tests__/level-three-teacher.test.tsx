import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppState, initialState } from '../src/data/model';
import lesson from '../src/data/teacherLevelThree.json';
import { LevelThreeTeacher } from '../src/ui/LevelThreeTeacher';

let mockState: AppState;
const mockDispatch = jest.fn();
const mockAudio = { playCue: jest.fn(), stop: jest.fn(), pause: jest.fn(), resume: jest.fn(), isPlaying: false, isPaused: false, error: null };
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState, dispatch: mockDispatch }) }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => mockAudio }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));

beforeEach(() => {
  jest.clearAllMocks();
  mockState = structuredClone(initialState);
  mockAudio.isPlaying = false;
  mockAudio.isPaused = false;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
});

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

test('chosen guide only speaks on action and each clue gives its own feedback without changing progress', async () => {
  await render(<LevelThreeTeacher guideId="doraemon" />);
  expect(screen.getByText(lesson.story)).toBeOnTheScreen();
  expect(screen.getByText(lesson.question)).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Hear the story');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher-three:story', 'doraemon');
  await press('Hear the question');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher-three:question', 'doraemon');
  for (const choice of [lesson.choices[0]!, lesson.choices[2]!, lesson.choices[1]!]) {
    await press(choice.label);
    expect(screen.getByRole('button', { name: choice.label + ', selected', selected: true })).toBeOnTheScreen();
    expect(screen.getByText(choice.feedback)).toHaveProp('accessibilityLiveRegion', 'polite');
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(choice.cue, 'doraemon');
    for (const other of lesson.choices.filter(item => item !== choice)) {
      expect(screen.getByRole('button', { name: other.label, selected: false })).not.toBeDisabled();
      expect(screen.queryByText(other.feedback)).not.toBeOnTheScreen();
    }
  }
  expect(screen.getByText('Clue found')).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
  expect(mockState.completions).toEqual([]);
});

test('replay, pause, reset and unmount keep the clue session bounded', async () => {
  const view = await render(<LevelThreeTeacher guideId="princess" />);
  const leaves = lesson.choices[1]!;
  await press(leaves.label);
  await press('Hear it again');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher-three:leaves', 'princess');
  mockAudio.isPlaying = true;
  await view.rerender(<LevelThreeTeacher guideId="princess" />);
  await press('Pause voice');
  expect(mockAudio.pause).toHaveBeenCalledTimes(1);
  mockAudio.isPlaying = false;
  mockAudio.isPaused = true;
  await view.rerender(<LevelThreeTeacher guideId="princess" />);
  await press('Resume voice');
  expect(mockAudio.resume).toHaveBeenCalledTimes(1);
  await press('Reset clues');
  expect(mockAudio.stop).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(leaves.feedback)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: leaves.label, selected: false })).toBeOnTheScreen();
  await press('Hear the question');
  await view.unmount();
  expect(mockAudio.stop).toHaveBeenCalledTimes(2);
});

test('muted practice retains the story, question, selection and clear retry feedback', async () => {
  mockState.settings.sound = false;
  await render(<LevelThreeTeacher guideId="chase" />);
  expect(screen.queryByRole('button', { name: 'Hear the story' })).not.toBeOnTheScreen();
  expect(screen.getByText(lesson.story)).toBeOnTheScreen();
  expect(screen.getByText(lesson.question)).toBeOnTheScreen();
  await press(lesson.choices[2]!.label);
  expect(screen.getByText(lesson.choices[2]!.feedback)).toBeOnTheScreen();
  await press(lesson.choices[1]!.label);
  expect(screen.getByText(lesson.choices[1]!.feedback)).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
});
