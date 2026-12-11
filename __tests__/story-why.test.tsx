import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState, type GuideId } from '../src/data/model';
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
async function finishRetelling() {
  for (const title of ['Find the ball', 'Ask politely', 'Help with the cup']) await press(new RegExp('^Choose ' + title + '\\.'));
  await press('Check my story');
}

test('Why is optional after a successful check; returning keeps the order, while editing relocks entry', async () => {
  await render(<StoryRetelling guideId="pip" onBack={jest.fn()} />);
  expect(screen.queryByRole('button', { name: 'Try a why question' })).not.toBeOnTheScreen();
  for (const title of ['Help with the cup', 'Find the ball', 'Ask politely']) await press(new RegExp('^Choose ' + title + '\\.'));
  await press('Check my story');
  expect(screen.queryByRole('button', { name: 'Try a why question' })).not.toBeOnTheScreen();
  await press('Start over');
  await finishRetelling();
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('retell:finish', 'pip');
  await press('Try a why question');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('retell:why-question', 'pip');
  await press('Back to my retelling');
  expect(screen.getByLabelText(storyRetelling.finish.text)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /Choose Find the ball.*Selected as First/ })).toBeDisabled();
  await press('Undo last picture');
  expect(screen.queryByRole('button', { name: 'Try a why question' })).not.toBeOnTheScreen();
  await press(/^Choose Help with the cup\./);
  await press('Check my story');
  await press('Start over');
  expect(screen.queryByRole('button', { name: 'Try a why question' })).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test.each<GuideId>(['pip', 'labrador', 'chase', 'doraemon', 'princess', 'kpop'])('%s keeps the question open after a named hint and explains because on the correct reason', async guideId => {
  await render(<StoryRetelling guideId={guideId} onBack={jest.fn()} />);
  await finishRetelling();
  await press('Try a why question');
  expect(screen.queryByText('Your reason')).not.toBeOnTheScreen();
  await press(/^Choose The ball was under/);
  expect(screen.getByLabelText(storyRetelling.why.choices[0]!.feedback.text)).toBeOnTheScreen();
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('retell:why-ball-hint', guideId);
  expect(screen.getByRole('button', { name: /^Choose Mia dropped/ })).not.toBeDisabled();
  await press(/^Choose Mia dropped/);
  expect(screen.getByLabelText(storyRetelling.why.choices[1]!.feedback.text)).toBeOnTheScreen();
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('retell:why-cup-correct', guideId);
  expect(screen.getByRole('button', { name: /^Choose Mia dropped/ })).toBeDisabled();
  expect(screen.getByText(/Tell the reason together in your own words/)).toBeOnTheScreen();
  await press('Try the question again');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('retell:why-question', guideId);
  expect(screen.getByRole('button', { name: /^Choose Mia dropped/ })).not.toBeDisabled();
  expect(screen.queryByText('Your reason')).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
  expect(mockState.completions).toEqual([]);
});

test('hearing either choice, replay and pause do not select an answer or complete practice', async () => {
  const view = await render(<StoryRetelling guideId="doraemon" onBack={jest.fn()} />);
  await finishRetelling();
  await press('Try a why question');
  for (const choice of storyRetelling.why.choices) {
    await press('Hear choice: ' + choice.text);
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(choice.cue, 'doraemon');
    await press('Hear that again');
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(choice.cue, 'doraemon');
  }
  expect(screen.queryByRole('button', { name: 'Try the question again' })).not.toBeOnTheScreen();
  mockAudio.isPlaying = true;
  await view.rerender(<StoryRetelling guideId="doraemon" onBack={jest.fn()} />);
  await press('Pause voice');
  expect(mockAudio.pause).toHaveBeenCalledTimes(1);
  mockAudio.isPlaying = false;
  mockAudio.isPaused = true;
  await view.rerender(<StoryRetelling guideId="doraemon" onBack={jest.fn()} />);
  await press('Resume voice');
  expect(mockAudio.resume).toHaveBeenCalledTimes(1);
  await press('Hear the question');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('retell:why-question', 'doraemon');
  expect(screen.queryByText('Your reason')).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('muted Why has the same hint, retry and reason without requesting audio', async () => {
  mockState.settings.sound = false;
  await render(<StoryRetelling guideId="princess" onBack={jest.fn()} />);
  await finishRetelling();
  await press('Try a why question');
  expect(screen.queryByRole('button', { name: 'Hear the question' })).not.toBeOnTheScreen();
  await press(/^Choose The ball was under/);
  await press('Try the question again');
  await press(/^Choose Mia dropped/);
  expect(screen.getByText('Your reason')).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('learner and guide changes stop Why audio and replace the entire local draft', async () => {
  const onBack = jest.fn();
  const view = await render(<StoryRetelling guideId="chase" onBack={onBack} />);
  await finishRetelling();
  await press('Try a why question');
  await press(/^Choose Mia dropped/);
  const before = mockAudio.stop.mock.calls.length;
  mockState = { ...mockState, activeProfileId: 'little-explorer' };
  await view.rerender(<StoryRetelling guideId="chase" onBack={onBack} />);
  expect(mockAudio.stop.mock.calls.length).toBeGreaterThan(before);
  expect(screen.queryByText('Think about why')).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my story' })).toBeDisabled();
  mockState = { ...mockState, activeProfileId: 'big-explorer' };
  await view.rerender(<StoryRetelling guideId="chase" onBack={onBack} />);
  await finishRetelling();
  await press('Try a why question');
  await view.rerender(<StoryRetelling guideId="labrador" onBack={onBack} />);
  expect(screen.queryByText('Think about why')).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my story' })).toBeDisabled();
  expect(mockDispatch).not.toHaveBeenCalled();
});
