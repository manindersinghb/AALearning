import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Action, AppState, initialState, reducer } from '../src/data/model';
import { MasteryLevels } from '../src/screens/MasteryLevels';
import { WeeklyLearningSummary } from '../src/screens/ParentLearning';

let mockLearning: { state: AppState; dispatch: React.Dispatch<Action>; saveStatus: 'saved'; error: null };

jest.mock('../src/state/AppProvider', () => ({ useLearning: () => mockLearning }));
// The teacher's cue and playback behavior have their own focused suite.
jest.mock('../src/ui/LevelOneTeacher', () => ({ LevelOneTeacher: () => null }));
jest.mock('../src/ui/LevelTwoTeacher', () => ({ LevelTwoTeacher: () => null }));
jest.mock('../src/ui/LevelThreeTeacher', () => ({ LevelThreeTeacher: () => null }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));

const correctLevelOne = ['Blue', 'Claps', 'The kitten', 'Shell', 'What the bag feels like to lift'];
const adjectiveExplanation = 'Blue describes the kite. It is an adjective.';

function Harness() {
  const [state, dispatch] = React.useReducer(reducer, {
    ...structuredClone(initialState),
    activeProfileId: 'big-explorer',
    profiles: [
      ...structuredClone(initialState.profiles),
      { id: 'second-reader', name: 'Second Reader', age: 7, avatar: 'fox' as const, guideId: 'doraemon' as const },
    ],
  });
  mockLearning = { state, dispatch, saveStatus: 'saved', error: null };
  return <>
    <MasteryLevels key={state.activeProfileId} openActivity={jest.fn()} />
    <WeeklyLearningSummary profileId={state.activeProfileId} />
  </>;
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

async function startCheck(button = 'Open Level 1') {
  await press(button);
  await press('Start the five-question check');
}

async function answerLevelOne(choices: string[]) {
  for (const [index, option] of choices.entries()) {
    expect(screen.queryByText(adjectiveExplanation)).not.toBeOnTheScreen();
    await press(option);
    await press(index === 4 ? 'Finish my check' : 'Next question');
  }
}

test('a failed check teaches after scoring, then a four-of-five retry unlocks once', async () => {
  await render(<Harness />);
  await startCheck();
  expect(screen.getByRole('button', { name: 'Next question' })).toBeDisabled();
  await answerLevelOne(['Dips', 'After', ...correctLevelOne.slice(2)]);
  expect(screen.getByText('Every try helps you learn')).toBeOnTheScreen();
  expect(screen.getByText('3 out of 5 correct.')).toBeOnTheScreen();
  expect(screen.getByText(adjectiveExplanation)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Open Level 2' })).not.toBeOnTheScreen();
  expect(mockLearning.state.completions).toHaveLength(0);

  await press('Back to practice');
  expect(screen.queryByText(adjectiveExplanation)).not.toBeOnTheScreen();
  await press('Start the five-question check');
  await answerLevelOne(['Dips', ...correctLevelOne.slice(1)]);
  expect(screen.getByText('4 out of 5 correct.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Open Level 2' })).toBeOnTheScreen();
  expect(screen.getByText('Reading and grammar: 1 of 3 levels completed.')).toBeOnTheScreen();
  expect(mockLearning.state.completions).toHaveLength(1);

  await press('See my levels');
  await startCheck('Revisit Level 1');
  await answerLevelOne(correctLevelOne);
  expect(screen.getByText('5 out of 5 correct.')).toBeOnTheScreen();
  expect(mockLearning.state.completions).toHaveLength(1);
});

test('learner changes reset the check and keep unlocks and parent summaries separate', async () => {
  await render(<Harness />);
  await startCheck();
  await answerLevelOne(correctLevelOne);
  await press('See my levels');
  await startCheck('Revisit Level 1');
  await press('Blue');
  await press('Next question');
  expect(screen.getByText('Question 2 of 5')).toBeOnTheScreen();

  await act(() => mockLearning.dispatch({ type: 'select-profile', id: 'second-reader' }));
  expect(screen.queryByText('Question 2 of 5')).not.toBeOnTheScreen();
  expect(screen.getByText('Reading and grammar: 0 of 3 levels completed.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Open Level 2' })).not.toBeOnTheScreen();
  await startCheck();
  expect(screen.getByText('Question 1 of 5')).toBeOnTheScreen();
  await answerLevelOne(correctLevelOne);
  expect(screen.getByText('Reading and grammar: 1 of 3 levels completed.')).toBeOnTheScreen();
  expect(mockLearning.state.completions.filter(c => c.profileId === 'big-explorer')).toHaveLength(1);
  expect(mockLearning.state.completions.filter(c => c.profileId === 'second-reader')).toHaveLength(1);

  await act(() => mockLearning.dispatch({ type: 'select-profile', id: 'little-explorer' }));
  expect(screen.queryByText('Reading & grammar practice')).not.toBeOnTheScreen();
  expect(screen.queryByText(/Reading and grammar:/)).not.toBeOnTheScreen();

  await act(() => mockLearning.dispatch({ type: 'select-profile', id: 'big-explorer' }));
  expect(screen.getByRole('button', { name: 'Open Level 2' })).toBeOnTheScreen();
  expect(screen.queryByText('Question 1 of 5')).not.toBeOnTheScreen();
  expect(screen.getByText('Reading and grammar: 1 of 3 levels completed.')).toBeOnTheScreen();
});


test('question changes announce the full prompt while changing a choice does not advance or reveal explanations', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  announce.mockClear();
  try {
    await render(<Harness />);
    await startCheck();
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenLastCalledWith(expect.stringMatching(/^Question 1 of 5\. /));
    await press('Dips');
    expect(screen.getByRole('button', { name: 'Dips, selected' })).toBeOnTheScreen();
    expect(screen.getByText('Selected answer: Dips')).toBeOnTheScreen();
    await press('Blue');
    expect(screen.getByRole('button', { name: 'Dips' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Blue, selected' })).toBeOnTheScreen();
    expect(screen.queryByText('Selected answer: Dips')).not.toBeOnTheScreen();
    expect(screen.queryByText(adjectiveExplanation)).not.toBeOnTheScreen();
    expect(announce).toHaveBeenCalledTimes(1);
    await press('Next question');
    expect(announce).toHaveBeenLastCalledWith(expect.stringMatching(/^Question 2 of 5\. /));
    expect(screen.queryByText('Selected answer: Blue')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Next question' })).toBeDisabled();
    for (const [index, option] of correctLevelOne.slice(1).entries()) {
      await press(option);
      await press(index === 3 ? 'Finish my check' : 'Next question');
    }
    expect(announce).toHaveBeenLastCalledWith('You passed this level! 5 out of 5 correct.');
  } finally { announce.mockRestore(); }
});
