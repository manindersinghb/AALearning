import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState } from '../src/data/model';
import { storyRetelling } from '../src/data/storyRetelling';
import { StoryRetelling } from '../src/ui/StoryRetelling';

let mockState: AppState;
const mockDispatch = jest.fn();
const mockAudio = { playCue: jest.fn(), stop: jest.fn(), pause: jest.fn(), resume: jest.fn(), isPlaying: false, isPaused: false, error: null };
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState, dispatch: mockDispatch }) }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => mockAudio }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));

beforeEach(() => {
  jest.clearAllMocks();
  mockState = { ...structuredClone(initialState), activeProfileId: 'big-explorer' };
  mockAudio.isPlaying = false;
  mockAudio.isPaused = false;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
});

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const choose = (title: string) => press(new RegExp('^Choose ' + title + '\\.'));

test('a mixed order waits for Check, gives a named hint, and can be undone and retold without saving a session', async () => {
  await render(<StoryRetelling guideId="doraemon" onBack={jest.fn()} />);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Check my story' })).toBeDisabled();
  await choose('Help with the cup');
  expect(screen.getByRole('button', { name: /Choose Help with the cup.*Selected as First/ })).toBeDisabled();
  await choose('Find the ball');
  expect(screen.getByRole('button', { name: 'Check my story' })).toBeDisabled();
  await choose('Ask politely');
  expect(screen.getByLabelText(storyRetelling.ready.text, { exact: false })).toBeOnTheScreen();
  expect(screen.queryAllByText(storyRetelling.finish.text)).toHaveLength(0);
  await press('Check my story');
  expect(screen.getByLabelText(storyRetelling.hints[0]!.text)).toBeOnTheScreen();
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('retell:first-hint', 'doraemon');
  for (let i = 0; i < 3; i++) await press('Undo last picture');
  expect(screen.getByRole('button', { name: 'Undo last picture' })).toBeDisabled();
  await choose('Find the ball');
  await choose('Ask politely');
  await choose('Help with the cup');
  await press('Check my story');
  expect(screen.getByLabelText(storyRetelling.finish.text)).toBeOnTheScreen();
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('retell:finish', 'doraemon');
  expect(mockDispatch).not.toHaveBeenCalled();
  expect(mockState.completions).toEqual([]);
});

test('a later mismatch gets the next hint and reset releases every picture', async () => {
  await render(<StoryRetelling guideId="princess" onBack={jest.fn()} />);
  await choose('Find the ball');
  await choose('Help with the cup');
  await choose('Ask politely');
  await press('Check my story');
  expect(screen.getByLabelText(storyRetelling.hints[1]!.text)).toBeOnTheScreen();
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('retell:next-hint', 'princess');
  await press('Start over');
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('retell:intro', 'princess');
  for (const card of storyRetelling.cards) {
    expect(screen.getByRole('button', { name: new RegExp('^Choose ' + card.title + '\\.') })).not.toBeDisabled();
    expect(screen.queryByRole('image', { name: card.description })).not.toBeOnTheScreen();
  }
  expect(screen.getByRole('button', { name: 'Check my story' })).toBeDisabled();
});

test('muted practice has the same choices and ending with no narration request', async () => {
  mockState.settings.sound = false;
  await render(<StoryRetelling guideId="kpop" onBack={jest.fn()} />);
  expect(screen.queryByRole('button', { name: 'Hear the instruction' })).not.toBeOnTheScreen();
  for (const title of ['Find the ball', 'Ask politely', 'Help with the cup']) await choose(title);
  await press('Check my story');
  expect(screen.getByLabelText(storyRetelling.finish.text)).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('preview and pause/replay retain the selected guide and picture order', async () => {
  const view = await render(<StoryRetelling guideId="labrador" onBack={jest.fn()} />);
  await press('Hear Ask politely');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('retell:ask', 'labrador');
  expect(screen.getByRole('button', { name: 'Check my story' })).toBeDisabled();
  await choose('Find the ball');
  mockAudio.isPlaying = true;
  await view.rerender(<StoryRetelling guideId="labrador" onBack={jest.fn()} />);
  await press('Pause voice');
  expect(mockAudio.pause).toHaveBeenCalledTimes(1);
  mockAudio.isPlaying = false;
  mockAudio.isPaused = true;
  await view.rerender(<StoryRetelling guideId="labrador" onBack={jest.fn()} />);
  await press('Resume voice');
  expect(mockAudio.resume).toHaveBeenCalledTimes(1);
  await press('Hear that again');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('retell:bench', 'labrador');
  expect(screen.getByRole('button', { name: /Choose Find the ball.*Selected as First/ })).toBeDisabled();
});

test('changing learner or guide clears the draft and stops owned audio; leaving is bounded', async () => {
  const onBack = jest.fn();
  const view = await render(<StoryRetelling guideId="pip" onBack={onBack} />);
  await choose('Help with the cup');
  mockState = { ...mockState, activeProfileId: 'little-explorer' };
  await view.rerender(<StoryRetelling guideId="pip" onBack={onBack} />);
  expect(mockAudio.stop).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Check my story' })).toBeDisabled();
  expect(screen.getByRole('button', { name: /^Choose Help with the cup/ })).not.toBeDisabled();
  await choose('Ask politely');
  await view.rerender(<StoryRetelling guideId="chase" onBack={onBack} />);
  expect(mockAudio.stop).toHaveBeenCalledTimes(2);
  expect(screen.getByRole('button', { name: /^Choose Ask politely/ })).not.toBeDisabled();
  await press('Back to the story ending');
  expect(onBack).toHaveBeenCalledTimes(1);
  await view.unmount();
  expect(mockAudio.stop).toHaveBeenCalledTimes(4);
  expect(mockDispatch).not.toHaveBeenCalled();
});
