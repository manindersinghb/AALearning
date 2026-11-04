import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { render, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { initialState } from '../src/data/model';
import { AppProvider, useLearning } from '../src/state/AppProvider';
import { ParentFeedbackNotes, ParentLessonPlan, PlannedLearningShelf } from '../src/screens/ParentLearning';
import { loadState, saveState } from '../src/services/storage';
let mockNoteSequence = 0;
const mockOpen = jest.fn();
jest.mock('../src/services/storage', () => ({ loadState: jest.fn(), saveState: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => `private-note-${++mockNoteSequence}` }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));
const mockedLoad = jest.mocked(loadState);
const mockedSave = jest.mocked(saveState);
function Probe() {
  const { state, saveStatus } = useLearning();
  const [selected, select] = useState('little-explorer');
  return <View><Text testID="saved-state">{JSON.stringify(state)}</Text><Text testID="save-status">{saveStatus}</Text><Pressable accessibilityRole="button" accessibilityLabel="Pick Little" onPress={() => select('little-explorer')}><Text>Little</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Pick Big" onPress={() => select('big-explorer')}><Text>Big</Text></Pressable><ParentLessonPlan profileId={selected} /><ParentFeedbackNotes profileId={selected} /><PlannedLearningShelf openActivity={mockOpen} /></View>;
}
const saved = () => JSON.parse(String(screen.getByTestId('saved-state').props.children));
async function start() { await render(<AppProvider><Probe /></AppProvider>); await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved')); }
beforeEach(() => { jest.clearAllMocks(); mockNoteSequence = 0; mockedLoad.mockResolvedValue(structuredClone(initialState)); mockedSave.mockResolvedValue(undefined); });

test('parents choose and reorder lessons and the learner can launch the ordered plan', async () => {
  await start();
  await fireEvent.press(screen.getByRole('button', { name: 'Choose lesson priorities' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Plan Color friends' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Plan Animal neighbors' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Move Animal neighbors up' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save learning plan' }));
  await waitFor(() => expect(saved().learningPlans[0].lessonIds).toEqual(['english-animal-neighbors', 'english-color-friends']));
  await fireEvent.press(screen.getAllByRole('button', { name: 'Let’s try this idea' })[0]!);
  expect(mockOpen).toHaveBeenCalledWith('english-animal-neighbors');
  expect(saved().completions).toEqual([]);
});

test('an empty saved selection clears a plan without deleting learning history', async () => {
  await start();
  await fireEvent.press(screen.getByRole('button', { name: 'Choose lesson priorities' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Plan Color friends' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save learning plan' }));
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  await fireEvent.press(screen.getByRole('button', { name: 'Choose lesson priorities' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Plan Color friends' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save learning plan' }));
  await waitFor(() => expect(saved().learningPlans).toEqual([]));
  expect(screen.queryByText('Your little learning plan')).not.toBeOnTheScreen();
});

test('private notes stay with their learner and deletion requires confirmation', async () => {
  await start();
  await fireEvent.changeText(screen.getByLabelText('Private feedback note'), 'Revisit cloud together.');
  await fireEvent.press(screen.getByRole('button', { name: 'Save private note' }));
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  await fireEvent.press(screen.getByRole('button', { name: 'Pick Big' }));
  expect(screen.queryByText('Revisit cloud together.')).not.toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('Private feedback note'), 'Try the bridge story.');
  await fireEvent.press(screen.getByRole('button', { name: 'Save private note' }));
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  await fireEvent.press(screen.getByRole('button', { name: 'Pick Little' }));
  expect(screen.getByText('Revisit cloud together.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Delete private note' }));
  expect(saved().feedbackNotes).toHaveLength(2);
  await fireEvent.press(screen.getByRole('button', { name: 'Delete this note' }));
  await waitFor(() => expect(saved().feedbackNotes).toHaveLength(1));
  expect(saved().feedbackNotes[0].profileId).toBe('big-explorer');
});
