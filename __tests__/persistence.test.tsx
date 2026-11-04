import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { render, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { AppProvider, useLearning } from '../src/state/AppProvider';
import { initialState } from '../src/data/model';
import { loadState, saveState } from '../src/services/storage';

jest.mock('../src/services/storage', () => ({ loadState: jest.fn(), saveState: jest.fn() }));
const mockedLoad = jest.mocked(loadState);
const mockedSave = jest.mocked(saveState);
function Probe() {
  const value = useLearning();
  return <View><Text testID="loaded">{value.loaded ? 'loaded' : 'loading'}</Text><Text testID="status">{value.saveStatus}</Text><Text testID="count">{value.state.completions.length}</Text><Pressable accessibilityRole="button" accessibilityLabel="Complete a session" onPress={() => value.dispatch({ type: 'complete', completion: { id: 'session', profileId: 'little-explorer', activityId: 'math-counting', completedAt: '2026-10-29' } })}><Text>Complete</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Retry saving" onPress={() => void value.retry()}><Text>Retry</Text></Pressable></View>;
}
beforeEach(() => { jest.clearAllMocks(); mockedLoad.mockResolvedValue(JSON.parse(JSON.stringify(initialState))); mockedSave.mockResolvedValue(undefined); });
test('retrying a failed save preserves the latest session instead of reloading stale disk data', async () => {
  await render(<AppProvider><Probe /></AppProvider>);
  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('saved'));
  mockedSave.mockRejectedValueOnce(new Error('Storage full'));
  await fireEvent.press(screen.getByRole('button', { name: 'Complete a session' }));
  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('error'));
  expect(screen.getByTestId('count')).toHaveTextContent('1');
  await fireEvent.press(screen.getByRole('button', { name: 'Retry saving' }));
  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('saved'));
  expect(mockedLoad).toHaveBeenCalledTimes(1);
  expect(mockedSave.mock.calls.at(-1)?.[0].completions).toHaveLength(1);
});
test('a failed initial read never overwrites existing local data with defaults', async () => {
  mockedLoad.mockRejectedValue(new Error('Cannot read existing data'));
  await render(<AppProvider><Probe /></AppProvider>);
  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('error'));
  await fireEvent.press(screen.getByRole('button', { name: 'Complete a session' }));
  expect(mockedSave).not.toHaveBeenCalled();
});

test('an older in-memory snapshot is upgraded before children consume new planning fields', async () => {
  const { learningPlans: _plans, feedbackNotes: _notes, ...legacy } = initialState;
  mockedLoad.mockResolvedValue({ ...legacy, version: 2 } as unknown as Parameters<typeof saveState>[0]);
  await render(<AppProvider><Probe /></AppProvider>);
  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('saved'));
  const written = mockedSave.mock.calls.at(-1)?.[0];
  expect(written?.version).toBe(3);
  expect(written?.learningPlans).toEqual([]);
  expect(written?.feedbackNotes).toEqual([]);
  expect(written?.profiles).toEqual(initialState.profiles);
});
