import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppState, initialState } from '../src/data/model';
import { tutorStoryActivityId } from '../src/data/tutorStory';
import { weeklySummary } from '../src/data/learningInsights';
import { reducer } from '../src/data/model';
import { GuidedTutorStory } from '../src/screens/GuidedTutorStory';

let mockState: AppState;
const mockPlayCue = jest.fn();
const mockStop = jest.fn();
const mockDispatch = jest.fn();

jest.mock('../src/state/AppProvider', () => ({
  useLearning: () => ({ state: mockState, dispatch: mockDispatch, saveStatus: 'saved' }),
}));
jest.mock('../src/services/AudioProvider', () => ({
  useLessonAudio: () => ({ playCue: mockPlayCue, stop: mockStop, isPlaying: false, error: null }),
}));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));

beforeEach(() => {
  jest.clearAllMocks();
  mockState = structuredClone(initialState);
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
});

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

test('a story hint keeps the child on the question until the correct picture is chosen', async () => {
  await render(<GuidedTutorStory guideId="chase" onBack={jest.fn()} onClose={jest.fn()} />);
  await press("Let's begin");
  expect(screen.getByRole('image', { name: 'A red ball is under a wooden bench.' })).toBeOnTheScreen();
  await press('Choose On the bench');
  expect(screen.getByText('Look below the seat. The ball is under the bench.')).toBeOnTheScreen();
  expect(mockPlayCue).toHaveBeenLastCalledWith('story:bench-hint', 'chase');
  await press('Hear that again');
  expect(mockPlayCue).toHaveBeenLastCalledWith('story:bench-hint', 'chase');
  expect(screen.queryByRole('button', { name: 'Continue the story' })).not.toBeOnTheScreen();

  await press('Choose Under the bench');
  expect(mockPlayCue).toHaveBeenLastCalledWith('story:bench-correct', 'chase');
  expect(screen.getByRole('button', { name: 'Choose Under the bench' })).toBeDisabled();
  await press('Continue the story');
  expect(screen.getByText('Mia has the ball. What can we say?')).toBeOnTheScreen();
});

test('choice previews and say-it practice preserve the story turn, then lead to the ending', async () => {
  const back = jest.fn();
  await render(<GuidedTutorStory guideId="chase" onBack={back} onClose={jest.fn()} />);
  await press("Let's begin");
  await press('Choose Under the bench');
  await press('Continue the story');

  await press('Hear choice: Give it here!');
  expect(mockPlayCue).toHaveBeenLastCalledWith('story:direct', 'chase');
  expect(screen.queryByRole('button', { name: 'Continue the story' })).not.toBeOnTheScreen();
  await press('Choose Give it here!');
  expect(screen.getByText('Try asking with please.')).toBeOnTheScreen();
  await press('Choose Can I have the ball, please?');
  await press('Say it with me');
  expect(mockPlayCue).toHaveBeenLastCalledWith('story:practice', 'chase');
  expect(screen.getByText("Say the words in your own voice. Continue when you're ready.")).toBeOnTheScreen();

  await press('Continue the story');
  await press('Choose Keep walking');
  expect(screen.getByText("Mia needs her cup. Let's help her.")).toBeOnTheScreen();
  await press('Choose Pick up the cup');
  expect(mockDispatch).not.toHaveBeenCalled();
  await press('Finish our story');
  expect(screen.getByText('You helped Mia!')).toBeOnTheScreen();
  expect(screen.getByText('Your story is saved on this device.')).toBeOnTheScreen();
  expect(mockPlayCue).toHaveBeenLastCalledWith('story:finish', 'chase');
  expect(mockDispatch).toHaveBeenCalledTimes(1);
  expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'complete', completion: expect.objectContaining({ profileId: 'little-explorer', activityId: tutorStoryActivityId }) }));
  const saved = reducer(mockState, mockDispatch.mock.calls[0]![0]);
  expect(weeklySummary(saved, 'little-explorer').subjects.stories).toBe(1);
  expect(weeklySummary(saved, 'big-explorer').subjects.stories).toBe(0);
  await press('Choose another guide');
  expect(mockStop).toHaveBeenCalled();
  expect(back).toHaveBeenCalledTimes(1);
});

test('Doraemon uses his own clips and the story remains playable after sound is turned off', async () => {
  const view = await render(<GuidedTutorStory guideId="doraemon" onBack={jest.fn()} onClose={jest.fn()} />);
  await press("Let's begin");
  expect(mockPlayCue).toHaveBeenLastCalledWith('story:bench-prompt', 'doraemon');
  await press('Hear that again');
  expect(mockPlayCue).toHaveBeenLastCalledWith('story:bench-prompt', 'doraemon');
  mockPlayCue.mockClear();
  mockState.settings.sound = false;
  await view.rerender(<GuidedTutorStory guideId="doraemon" onBack={jest.fn()} onClose={jest.fn()} />);
  expect(screen.getByText('Sound is off. Follow the pictures and words.')).toBeOnTheScreen();

  await press('A little hint');
  await press('Choose Under the bench');
  await press('Continue the story');
  expect(screen.queryByRole('button', { name: 'Hear choice: Give it here!' })).not.toBeOnTheScreen();
  await press('Choose Can I have the ball, please?');
  await press('Say it with me');
  await press('Continue the story');
  await press('Choose Pick up the cup');
  await press('Finish our story');
  expect(screen.getByText('You helped Mia!')).toBeOnTheScreen();
  expect(mockPlayCue).not.toHaveBeenCalled();
});

test('closing the story stops its audio and returns control to its caller', async () => {
  const close = jest.fn();
  await render(<GuidedTutorStory guideId="chase" onBack={jest.fn()} onClose={close} />);
  await press("Let's begin");
  await press('Close dialog');
  expect(mockStop).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledTimes(1);
});

test('finishing a replay reaches Done again but records only one owned learning session', async () => {
  const close = jest.fn();
  await render(<GuidedTutorStory guideId="chase" onBack={jest.fn()} onClose={close} />);
  for (let play = 0; play < 2; play++) {
    if (play === 1) await press('Play the story again');
    await press("Let's begin");
    await press('Choose Under the bench');
    await press('Continue the story');
    await press('Choose Can I have the ball, please?');
    await press('Continue the story');
    await press('Choose Pick up the cup');
    await press('Finish our story');
    expect(screen.getByText('You helped Mia!')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Done' })).toBeOnTheScreen();
    expect(mockPlayCue).toHaveBeenLastCalledWith('story:finish', 'chase');
    expect(mockDispatch).toHaveBeenCalledTimes(1);
  }
  await press('Done');
  await press('Done');
  expect(close).toHaveBeenCalledTimes(2);
  expect(mockDispatch).toHaveBeenCalledTimes(1);
  const saved = reducer(mockState, mockDispatch.mock.calls[0]![0]);
  expect(saved.completions).toHaveLength(1);
  expect(saved.completions[0]).toEqual(expect.objectContaining({
    profileId: 'little-explorer', activityId: tutorStoryActivityId,
  }));
  expect(weeklySummary(saved, 'little-explorer').subjects.stories).toBe(1);
  expect(weeklySummary(saved, 'big-explorer').subjects.stories).toBe(0);
});

async function finishPicnicStory() {
  await press("Let's begin");
  await press('Choose Under the bench');
  await press('Continue the story');
  await press('Choose Can I have the ball, please?');
  await press('Continue the story');
  await press('Choose Pick up the cup');
  await press('Finish our story');
}

test.each([4, 5])('retelling is optional after the story and gated for a learner aged %s', async age => {
  mockState.profiles[0]!.age = age;
  await render(<GuidedTutorStory guideId="pip" onBack={jest.fn()} onClose={jest.fn()} />);
  expect(screen.queryByRole('button', { name: 'Tell it with pictures' })).not.toBeOnTheScreen();
  await finishPicnicStory();
  expect(mockDispatch).toHaveBeenCalledTimes(1);
  if (age === 4) {
    expect(screen.queryByRole('button', { name: 'Tell it with pictures' })).not.toBeOnTheScreen();
    return;
  }
  await press('Tell it with pictures');
  expect(mockPlayCue).toHaveBeenLastCalledWith('retell:intro', 'pip');
  expect(screen.getByText('Tell the picnic story')).toBeOnTheScreen();
  await press(/^Choose Find the ball\./);
  await press(/^Choose Ask politely\./);
  await press(/^Choose Help with the cup\./);
  await press('Check my story');
  expect(mockPlayCue).toHaveBeenLastCalledWith('retell:finish', 'pip');
  expect(mockDispatch).toHaveBeenCalledTimes(1);
  await press('Try a why question');
  await press(/^Choose The ball was under/);
  await press(/^Choose Mia dropped her cup/);
  expect(mockPlayCue).toHaveBeenLastCalledWith('retell:why-cup-correct', 'pip');
  await press('Try the question again');
  await press(/^Choose Mia dropped her cup/);
  expect(mockDispatch).toHaveBeenCalledTimes(1);
  await press('Back to my retelling');
  await press('Back to the story ending');
  expect(screen.getByText('You helped Mia!')).toBeOnTheScreen();
  expect(screen.getByLabelText('You helped Mia! The picnic story is finished.')).toBeOnTheScreen();
  expect(mockDispatch).toHaveBeenCalledTimes(1);
  expect(mockStop).toHaveBeenCalled();
});
