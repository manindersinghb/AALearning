import React from 'react';
import { Pressable, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, reducer, type Action, type AppState } from '../src/data/model';
import { PathFlow } from '../src/screens/PathFlow';

let mockLearning: { state: AppState; dispatch: (action: Action) => void };
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => mockLearning }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));
const onOpen = jest.fn();
function Harness() {
  const [state, dispatch] = React.useReducer(reducer, {
    ...initialState, activeProfileId: 'big-explorer',
    profiles: [...initialState.profiles, { id: 'age-eight', name: 'QA Eight', age: 8, avatar: 'fox', guideId: 'pip' }],
  });
  mockLearning = { state, dispatch };
  return <>
    <Pressable accessibilityRole="button" onPress={() => dispatch({ type: 'select-profile', id: 'age-eight' })}><Text>Switch to eight</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => dispatch({ type: 'select-profile', id: 'big-explorer' })}><Text>Switch to five</Text></Pressable>
    <PathFlow key={state.activeProfileId} mobile openActivity={onOpen} />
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
});
