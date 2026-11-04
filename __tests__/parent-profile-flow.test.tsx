import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { initialState } from '../src/data/model';
import { AppProvider, useLearning } from '../src/state/AppProvider';
import { ProfileSettings } from '../src/screens/ProfileSettings';
import { FamilyRewardSettings } from '../src/screens/FamilyRewards';
import { loadState, saveState } from '../src/services/storage';

jest.mock('../src/services/storage', () => ({ loadState: jest.fn(), saveState: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'test-new-learner' }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));
const mockedLoad = jest.mocked(loadState);
const mockedSave = jest.mocked(saveState);
function Probe() {
  const { state, dispatch, saveStatus } = useLearning();
  const [selected, select] = useState(state.activeProfileId);
  return <View><Text testID="state">{JSON.stringify(state)}</Text><Text testID="status">{saveStatus}</Text><ProfileSettings profile={state.profiles.find(p => p.id === selected)} onSelect={select} />{selected && <FamilyRewardSettings profileId={selected} />}<Pressable accessibilityRole="button" accessibilityLabel="Explore a session" onPress={() => dispatch({ type: 'complete', completion: { id: 'new-session', profileId: selected, activityId: 'math-counting', completedAt: '2026-11-04' } })}><Text>Explore</Text></Pressable></View>;
}
const savedState = () => JSON.parse(String(screen.getByTestId('state').props.children));
async function start() { await render(<AppProvider><Probe /></AppProvider>); await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('saved')); }
beforeEach(() => { jest.clearAllMocks(); mockedLoad.mockResolvedValue(structuredClone(initialState)); mockedSave.mockResolvedValue(undefined); });

test('parent form validates a nickname, then adds the selected age/avatar without giving recording consent', async () => {
  await start();
  await fireEvent.press(screen.getByRole('button', { name: 'Add a learner' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Create learner' }));
  expect(screen.getByRole('alert')).toHaveTextContent(/nickname/);
  await fireEvent.changeText(screen.getByLabelText('Learner nickname'), 'Little Owl');
  await fireEvent.press(screen.getByRole('button', { name: 'Age 7' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Fox avatar' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Create learner' }));
  await waitFor(() => expect(savedState().profiles).toHaveLength(3));
  expect(savedState().profiles[2]).toMatchObject({ id: 'test-new-learner', name: 'Little Owl', age: 7, avatar: 'fox', guideId: 'pip' });
  expect(savedState().settings.recordingConsent['test-new-learner']).not.toBe(true);
});

test('editing a profile keeps its identity and persists the change', async () => {
  await start();
  await fireEvent.press(screen.getByRole('button', { name: 'Edit nickname & age' }));
  await fireEvent.changeText(screen.getByLabelText('Learner nickname'), 'Little Robin');
  await fireEvent.press(screen.getByRole('button', { name: 'Age 4' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save profile' }));
  await waitFor(() => expect(mockedSave.mock.calls.at(-1)?.[0].profiles[0]).toMatchObject({ id: 'little-explorer', name: 'Little Robin', age: 4 }));
  expect(savedState().profiles[1]).toEqual(initialState.profiles[1]);
});

test('deletion requires the explicit confirm step and works through the last profile', async () => {
  await start();
  await fireEvent.press(screen.getByRole('button', { name: 'Delete learner & local data' }));
  expect(savedState().profiles).toHaveLength(2);
  await fireEvent.press(screen.getByRole('button', { name: 'Keep learner' }));
  expect(savedState().profiles).toHaveLength(2);
  for (const remaining of [1, 0]) {
    await fireEvent.press(screen.getByRole('button', { name: 'Delete learner & local data' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Delete this learner' }));
    await waitFor(() => expect(savedState().profiles).toHaveLength(remaining));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('saved'));
  }
  expect(screen.getByRole('button', { name: 'Add a learner' })).toBeEnabled();
  expect(screen.queryByRole('button', { name: 'Delete learner & local data' })).not.toBeOnTheScreen();
});

test('a parent plans a family moment, a completed session readies it, and the parent marks it enjoyed', async () => {
  await start();
  await fireEvent.press(screen.getByRole('button', { name: 'Plan a family moment' }));
  await fireEvent.press(screen.getByRole('button', { name: 'A family game together' }));
  await fireEvent.press(screen.getByRole('button', { name: '1 discovery' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save family moment' }));
  expect(screen.getByLabelText('0 of 1 discoveries')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'We enjoyed it together' })).not.toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Explore a session' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'We enjoyed it together' })).toBeEnabled());
  await fireEvent.press(screen.getByRole('button', { name: 'We enjoyed it together' }));
  expect(screen.getByText('A lovely moment shared together.')).toBeOnTheScreen();
});

test('a failed save blocks further profile changes until storage recovers', async () => {
  await start();
  mockedSave.mockRejectedValueOnce(new Error('Storage full'));
  await fireEvent.press(screen.getByRole('button', { name: 'Explore a session' }));
  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('error'));
  expect(screen.getByRole('button', { name: 'Add a learner' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Delete learner & local data' })).toBeDisabled();
});
