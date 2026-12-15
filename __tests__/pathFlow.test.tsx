import React from 'react';
import { Pressable, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, reducer, restoreState, type Action, type AppState } from '../src/data/model';
import type { PathTopic } from '../src/data/pathPlacement';
import { PathFlow } from '../src/screens/PathFlow';

let mockLearning: { state: AppState; dispatch: (action: Action) => void };
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => mockLearning }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => ({ stop: jest.fn(), playCue: jest.fn(), isPlaying: false, isPaused: false, error: null }) }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));
const onOpen = jest.fn();
function Harness({ startingState, initialTopic }: { startingState?: AppState; initialTopic?: PathTopic } = {}) {
  const [state, dispatch] = React.useReducer(reducer, startingState ?? {
    ...initialState, activeProfileId: 'big-explorer',
    profiles: [...initialState.profiles, { id: 'age-eight', name: 'QA Eight', age: 8, avatar: 'fox', guideId: 'pip' }],
  });
  mockLearning = { state, dispatch };
  return <>
    <Pressable accessibilityRole="button" onPress={() => dispatch({ type: 'select-profile', id: 'age-eight' })}><Text>Switch to eight</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => dispatch({ type: 'select-profile', id: 'big-explorer' })}><Text>Switch to five</Text></Pressable>
    <PathFlow key={state.activeProfileId} mobile initialTopic={initialTopic} openActivity={onOpen} />
  </>;
}
const press = async (name: string | RegExp) => { await fireEvent.press(screen.getByRole('button', { name })); };
test('topic selection reveals levels and launches a different age-appropriate Patterns lesson', async () => {
  await render(<Harness />);
  expect(screen.queryByText('My learning levels')).toBeNull();
  await press('Start this path');
  expect(screen.queryByText('A path for every little mind')).toBeNull();
  await press('Patterns & growth');
  await press(/Level \d+: Patterns/);
  expect(screen.getByText('Pattern parade')).toBeTruthy();
  await press('Start lesson');
  expect(onOpen).toHaveBeenLastCalledWith('math-pattern-play');

  await press('Switch to eight');
  expect(screen.getByText('A path for every little mind')).toBeTruthy();
  expect(screen.queryByText('Pattern parade')).toBeNull();
  await press('Start this path');
  await press('Patterns & growth');
  await press(/Level \d+: Patterns/);
  expect(screen.getByText('Patterns that grow')).toBeTruthy();
  await press('Start lesson');
  expect(onOpen).toHaveBeenLastCalledWith('math-growing-patterns');

  await press('Switch to five');
  expect(screen.queryByText('A path for every little mind')).toBeNull();
  expect(screen.queryByText('Patterns that grow')).toBeNull();
  expect(screen.getByText('My learning levels')).toBeTruthy();
  expect(mockLearning.state.profiles.find(profile => profile.id === 'big-explorer')?.lastTopic).toBe('math');
});

test('returning learners recover their own topic after switching and a serialized reload', async () => {
  const mounted = await render(<Harness />);
  await press('Start this path');
  await press('Patterns & growth');
  await press('Switch to eight');
  await press('Start this path');
  await press('Words & wonders');
  await press('Switch to five');
  expect(screen.getByRole('button', { name: /Level \d+: Patterns/ })).toBeTruthy();
  const saved = JSON.parse(JSON.stringify(mockLearning.state));
  await mounted.unmount();
  await render(<Harness startingState={restoreState(saved)} />);
  expect(screen.getByRole('button', { name: /Level \d+: Patterns/ })).toBeTruthy();
  expect(screen.queryByText('A path for every little mind')).toBeNull();
  await press('Switch to eight');
  expect(mockLearning.state.profiles.find(profile => profile.id === 'age-eight')?.lastTopic).toBe('english');
  expect(screen.queryByRole('button', { name: /Level \d+: Patterns/ })).toBeNull();
  expect(screen.getByText('My learning levels')).toBeTruthy();
});

test('subject-tab entry saves its topic and allows a later explicit topic choice', async () => {
  const state = structuredClone(initialState);
  state.activeProfileId = 'big-explorer';
  state.profiles[1]!.learningPath = 'explorers';
  state.profiles[1]!.lastTopic = 'english';
  await render(<Harness startingState={state} initialTopic="math" />);
  expect(mockLearning.state.profiles[1]!.lastTopic).toBe('math');
  expect(screen.getByRole('button', { name: /Level \d+: Patterns/ })).toBeTruthy();
  await press('Words & wonders');
  expect(mockLearning.state.profiles[1]!.lastTopic).toBe('english');
  expect(screen.queryByRole('button', { name: /Level \d+: Patterns/ })).toBeNull();
});
