import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { initialState, type AppState } from '../src/data/model';
import { englishGoals } from '../src/data/englishCourse';
import { ParentEnglishCourse } from '../src/screens/ParentEnglishCourse';
import { AppProvider, useLearning } from '../src/state/AppProvider';
import { loadState, saveState } from '../src/services/storage';

jest.mock('../src/services/storage', () => ({ loadState: jest.fn(), saveState: jest.fn() }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));
const mockedLoad = jest.mocked(loadState);
const mockedSave = jest.mocked(saveState);
const sentences = englishGoals.find(goal => goal.id === 'sentences')!;
const conversation = englishGoals.find(goal => goal.id === 'conversation')!;
const sentenceStart = sentences.chapters[1]!;
const conversationStart = conversation.chapters.find(chapter => chapter.id === 'explain-stories')!;

function fixture(): AppState {
  const state = structuredClone(initialState);
  state.completions = [{ id: 'qa-existing-word', profileId: 'little-explorer', activityId: 'english:apple', completedAt: '2026-12-15T19:00:00Z' }];
  state.learningPlans = [{ profileId: 'little-explorer', lessonIds: ['english-color-friends'], baselineIds: [], createdAt: '2026-12-15T19:00:00Z' }];
  return state;
}
function Probe() {
  const { state, dispatch, saveStatus } = useLearning();
  const [selected, setSelected] = useState('big-explorer');
  return <View>
    <Text testID="state-probe">{JSON.stringify(state)}</Text>
    <Text testID="save-status">{saveStatus}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Pick Little" onPress={() => setSelected('little-explorer')}><Text>Little</Text></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Pick Big" onPress={() => setSelected('big-explorer')}><Text>Big</Text></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Trigger another save" onPress={() => dispatch({ type: 'settings', patch: { reducedMotion: !state.settings.reducedMotion } })}><Text>Save a preference</Text></Pressable>
    <ParentEnglishCourse profileId={selected} />
  </View>;
}
const saved = (): AppState => JSON.parse(String(screen.getByTestId('state-probe').props.children));
const courseFor = (id: string) => saved().profiles.find(profile => profile.id === id)?.englishCourse;
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const selectSentenceStart = () => fireEvent.press(screen.getByRole('radio', { name: `Start ${sentences.title} with ${sentenceStart.title}` }));
async function start() {
  await render(<AppProvider><Probe /></AppProvider>);
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
}
async function chooseSentences() {
  await press('Choose English goals');
  await fireEvent.press(screen.getByRole('checkbox', { name: `Choose ${sentences.title}` }));
  await selectSentenceStart();
}
beforeEach(() => {
  jest.clearAllMocks();
  mockedLoad.mockResolvedValue(fixture());
  mockedSave.mockResolvedValue(undefined);
});

test('parents explicitly choose a goal and later starting chapter for the selected child, preserving existing learning', async () => {
  await start();
  await press('Choose English goals');
  expect(screen.getByRole('button', { name: 'Save English course' })).toBeDisabled();
  await fireEvent.press(screen.getByRole('checkbox', { name: `Choose ${sentences.title}` }));
  expect(screen.getByRole('button', { name: 'Save English course' })).toBeDisabled();
  await selectSentenceStart();
  expect(screen.getByText(`Example: ${sentenceStart.example}`)).toBeOnTheScreen();
  expect(screen.getByText(`1. ${sentenceStart.title} · ${sentences.title}`)).toBeOnTheScreen();
  expect(screen.queryByText(`1. ${sentences.chapters[0]!.title} · ${sentences.title}`)).not.toBeOnTheScreen();
  await press('Save English course');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  expect(courseFor('big-explorer')).toEqual({ choices: [{ goalId: 'sentences', startChapterId: sentenceStart.id }] });
  expect(courseFor('little-explorer')).toBeUndefined();
  expect(saved().activeProfileId).toBe('little-explorer');
  expect(saved().completions).toEqual(fixture().completions);
  expect(saved().learningPlans).toEqual(fixture().learningPlans);
  expect(mockedSave).toHaveBeenLastCalledWith(saved());
});

test('cancel restores the saved choice on reopen, and removing a course keeps learning history and extra priorities', async () => {
  await start();
  await chooseSentences();
  await press('Save English course');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  await press('Edit English course');
  await fireEvent.press(screen.getByRole('checkbox', { name: `Choose ${conversation.title}` }));
  await fireEvent.press(screen.getByRole('radio', { name: `Start ${conversation.title} with ${conversationStart.title}` }));
  await fireEvent.press(screen.getByRole('radio', { name: `Start ${sentences.title} with ${sentences.chapters[0]!.title}` }));
  await press('Cancel course changes');
  expect(courseFor('big-explorer')?.choices).toEqual([{ goalId: 'sentences', startChapterId: sentenceStart.id }]);
  await press('Edit English course');
  expect(screen.getByRole('radio', { name: `Start ${sentences.title} with ${sentenceStart.title}` })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: `Choose ${conversation.title}` })).not.toBeChecked();
  await press('Cancel course changes');
  await press('Remove English course');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  expect(courseFor('big-explorer')).toBeUndefined();
  expect(saved().completions).toEqual(fixture().completions);
  expect(saved().learningPlans).toEqual(fixture().learningPlans);
});

test('switching parent-selected children discards the open draft and keeps their independent starting chapters', async () => {
  const initial = fixture();
  initial.profiles[1]!.englishCourse = { choices: [{ goalId: 'sentences', startChapterId: sentenceStart.id }] };
  mockedLoad.mockResolvedValue(initial);
  await start();
  await press('Edit English course');
  await fireEvent.press(screen.getByRole('checkbox', { name: `Choose ${conversation.title}` }));
  await press('Pick Little');
  expect(screen.getByRole('button', { name: 'Choose English goals' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Save English course' })).not.toBeOnTheScreen();
  await press('Choose English goals');
  expect(screen.getByRole('checkbox', { name: `Choose ${conversation.title}` })).not.toBeChecked();
  await fireEvent.press(screen.getByRole('checkbox', { name: `Choose ${conversation.title}` }));
  await fireEvent.press(screen.getByRole('radio', { name: `Start ${conversation.title} with ${conversationStart.title}` }));
  await press('Save English course');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  expect(courseFor('little-explorer')?.choices).toEqual([{ goalId: 'conversation', startChapterId: conversationStart.id }]);
  expect(courseFor('big-explorer')).toEqual(initial.profiles[1]!.englishCourse);
  await press('Pick Big');
  await press('Edit English course');
  expect(screen.getByRole('radio', { name: `Start ${sentences.title} with ${sentenceStart.title}` })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: `Choose ${conversation.title}` })).not.toBeChecked();
});

test('pending or failed persistence disables a prepared course save without changing the course', async () => {
  await start();
  await chooseSentences();
  let finishSave!: () => void;
  mockedSave.mockImplementationOnce(() => new Promise<void>(resolve => { finishSave = resolve; }));
  await press('Trigger another save');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saving'));
  expect(screen.getByRole('button', { name: 'Save English course' })).toBeDisabled();
  await press('Save English course');
  expect(courseFor('big-explorer')).toBeUndefined();
  await act(async () => finishSave());
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  mockedSave.mockRejectedValueOnce(new Error('Synthetic storage failure'));
  await press('Trigger another save');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('error'));
  expect(screen.getByRole('button', { name: 'Save English course' })).toBeDisabled();
  await press('Save English course');
  expect(courseFor('big-explorer')).toBeUndefined();
});

test('parents save and revisit the workshop starting style independently, and cancel keeps the saved style', async () => {
  await start(); await chooseSentences();
  expect(screen.getByRole('radio', { name: 'Support first' })).toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: 'Fresh challenge' }));
  await press('Save English course');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  expect(courseFor('big-explorer')?.workshopMode).toBe('challenge');
  expect(courseFor('little-explorer')).toBeUndefined();
  await press('Edit English course');
  expect(screen.getByRole('radio', { name: 'Fresh challenge' })).toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: 'Support first' }));
  await press('Cancel course changes');
  expect(courseFor('big-explorer')?.workshopMode).toBe('challenge');
  await press('Pick Little'); await chooseSentences();
  expect(screen.getByRole('radio', { name: 'Support first' })).toBeChecked();
  await press('Save English course');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  expect(courseFor('little-explorer')?.workshopMode).toBeUndefined();
  expect(courseFor('big-explorer')?.workshopMode).toBe('challenge');
});

test.each(['short-text', 'more-sound-links', 'change-short-words', 'read-for-meaning', 'read-and-match', 'read-little-scenes', 'short-e-b-h', 'short-e-word-changes', 'short-e-stories', 'short-u-f-l', 'short-u-word-steps', 'short-u-scenes', 'r-k-v', 'r-k-v-word-steps', 'r-k-v-scenes'])('a parent can start directly with %s without a test or automatic prerequisite unlock', async startChapterId => {
  await start(); await press('Choose English goals');
  const sounds = englishGoals.find(goal => goal.id === 'sounds')!;
  const text = sounds.chapters.find(chapter => chapter.id === startChapterId)!;
  await fireEvent.press(screen.getByRole('checkbox', { name: `Choose ${sounds.title}` }));
  await fireEvent.press(screen.getByRole('radio', { name: `Start ${sounds.title} with ${text.title}` }));
  expect(screen.getByText(`1. ${text.title} · ${sounds.title}`)).toBeOnTheScreen();
  expect(screen.queryByText(`1. ${sounds.chapters[0]!.title} · ${sounds.title}`)).not.toBeOnTheScreen();
  await press('Save English course');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  expect(courseFor('big-explorer')?.choices).toEqual([{ goalId: 'sounds', startChapterId }]);
  expect(saved().completions).toEqual(fixture().completions);
  expect(saved().profiles[1]!.learningPath).toBeUndefined();
});

test('parents choose conversation entry and starting style for one learner without changing the sibling or older progress', async () => {
  await start(); await press('Pick Little'); await press('Choose English goals');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Choose Conversation & stories' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Start Conversation & stories with Ask, clarify and explain' }));
  expect(screen.getByText('1. Ask, clarify and explain · Conversation & stories')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: 'Fresh challenge' }));
  await press('Save English course');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  expect(courseFor('little-explorer')).toEqual({ choices: [{ goalId: 'conversation', startChapterId: 'ask-clarify-explain' }], workshopMode: 'challenge' });
  expect(courseFor('big-explorer')).toBeUndefined();
  expect(saved().completions).toEqual(fixture().completions);
  expect(saved().learningPlans).toEqual(fixture().learningPlans);
  await press('Edit English course');
  await fireEvent.press(screen.getByRole('radio', { name: 'Support first' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Start Conversation & stories with Explain stories' }));
  await press('Cancel course changes');
  expect(courseFor('little-explorer')?.workshopMode).toBe('challenge');
  expect(courseFor('little-explorer')?.choices[0]?.startChapterId).toBe('ask-clarify-explain');
});

test('a parent can save story transfer as the younger learner starting chapter and cancel changes independently', async () => {
  await start(); await press('Pick Little'); await press('Choose English goals');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Choose Conversation & stories' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Start Conversation & stories with Tell, explain and imagine' }));
  expect(screen.getByText('1. Tell, explain and imagine · Conversation & stories')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: 'Fresh challenge' }));
  await press('Save English course');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  expect(courseFor('little-explorer')).toEqual({ choices: [{ goalId: 'conversation', startChapterId: 'retell-explain-transfer' }], workshopMode: 'challenge' });
  expect(courseFor('big-explorer')).toBeUndefined();
  expect(saved().completions).toEqual(fixture().completions);
  expect(saved().learningPlans).toEqual(fixture().learningPlans);
  await press('Edit English course');
  await fireEvent.press(screen.getByRole('radio', { name: 'Support first' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Start Conversation & stories with Explain stories' }));
  await press('Cancel course changes');
  expect(courseFor('little-explorer')?.workshopMode).toBe('challenge');
  expect(courseFor('little-explorer')?.choices[0]?.startChapterId).toBe('retell-explain-transfer');
});

test('parents save a later description workshop for the younger learner and preserve its style, sibling and older discoveries', async () => {
  await start(); await press('Pick Little'); await press('Choose English goals');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Choose Sentences & grammar' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Start Sentences & grammar with Describe it clearly' }));
  expect(screen.getByText('1. Describe it clearly · Sentences & grammar')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: 'Fresh challenge' }));
  await press('Save English course');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  const chosen = { choices: [{ goalId: 'sentences', startChapterId: 'describe-clearly' }], workshopMode: 'challenge' };
  expect(courseFor('little-explorer')).toEqual(chosen);
  expect(courseFor('big-explorer')).toBeUndefined();
  expect(saved().completions).toEqual(fixture().completions);
  expect(saved().learningPlans).toEqual(fixture().learningPlans);
  await press('Edit English course');
  expect(screen.getByRole('radio', { name: 'Start Sentences & grammar with Describe it clearly' })).toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: 'Start Sentences & grammar with Word jobs' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Support first' }));
  await press('Cancel course changes');
  expect(courseFor('little-explorer')).toEqual(chosen);
  const restored = structuredClone(saved());
  await screen.unmount(); mockedLoad.mockResolvedValue(restored); await start(); await press('Pick Little');
  expect(courseFor('little-explorer')).toEqual(chosen);
  expect(saved().completions).toEqual(fixture().completions);
});

test('parents save a later comparison workshop for the younger learner and preserve its style, sibling and older discoveries', async () => {
  await start(); await press('Pick Little'); await press('Choose English goals');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Choose Sentences & grammar' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Start Sentences & grammar with Compare and choose' }));
  expect(screen.getByText('1. Compare and choose · Sentences & grammar')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: 'Fresh challenge' }));
  await press('Save English course');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  const chosen = { choices: [{ goalId: 'sentences', startChapterId: 'compare-and-choose' }], workshopMode: 'challenge' };
  expect(courseFor('little-explorer')).toEqual(chosen);
  expect(courseFor('big-explorer')).toBeUndefined();
  expect(saved().completions).toEqual(fixture().completions);
  expect(saved().learningPlans).toEqual(fixture().learningPlans);
  await press('Edit English course');
  expect(screen.getByRole('radio', { name: 'Start Sentences & grammar with Compare and choose' })).toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: 'Start Sentences & grammar with Word jobs' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Support first' }));
  await press('Cancel course changes');
  expect(courseFor('little-explorer')).toEqual(chosen);
  const restored = structuredClone(saved());
  await screen.unmount(); mockedLoad.mockResolvedValue(restored); await start(); await press('Pick Little');
  expect(courseFor('little-explorer')).toEqual(chosen);
  expect(saved().completions).toEqual(fixture().completions);
});

test.each(['supported', 'challenge'] as const)('check-plan-repair parent start saves %s independently and cancel keeps the chosen unit', async mode => {
  await start(); await press('Pick Little'); await press('Choose English goals');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Choose Conversation & stories' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Start Conversation & stories with Check, plan and repair' }));
  await fireEvent.press(screen.getByRole('radio', { name: mode === 'challenge' ? 'Fresh challenge' : 'Support first' }));
  expect(screen.getByText('1. Check, plan and repair · Conversation & stories')).toBeOnTheScreen();
  await press('Save English course');
  await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('saved'));
  expect(courseFor('little-explorer')?.choices).toEqual([{ goalId: 'conversation', startChapterId: 'check-plan-repair' }]);
  expect(courseFor('little-explorer')?.workshopMode ?? 'supported').toBe(mode);
  expect(courseFor('big-explorer')).toBeUndefined();
  expect(saved().completions).toEqual(fixture().completions);
  expect(saved().learningPlans).toEqual(fixture().learningPlans);
  await press('Edit English course');
  await fireEvent.press(screen.getByRole('radio', { name: 'Start Conversation & stories with Ask, clarify and explain' }));
  await fireEvent.press(screen.getByRole('radio', { name: mode === 'challenge' ? 'Support first' : 'Fresh challenge' }));
  await press('Cancel course changes');
  expect(courseFor('little-explorer')?.choices[0]?.startChapterId).toBe('check-plan-repair');
  expect(courseFor('little-explorer')?.workshopMode ?? 'supported').toBe(mode);
});
