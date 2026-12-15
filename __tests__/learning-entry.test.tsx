import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import LearningEntry from '../app/index';
import { initialState, reducer, restoreState, type Action, type AppState } from '../src/data/model';
import { masteryLevels } from '../src/data/mastery';

let mockLearning: { state: AppState; dispatch: React.Dispatch<Action>; loaded: true; saveStatus: 'saved'; error: null; retry: jest.Mock };
const mockAudio = { play: jest.fn(), playUri: jest.fn(), playCue: jest.fn(), stop: jest.fn(), pause: jest.fn(), resume: jest.fn(), isPlaying: false, isPaused: false, error: null };
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => mockLearning }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => mockAudio }));
// Keep native recording outside this navigation test; restored teaching/activity UI stays real.
jest.mock('expo-audio', () => ({ AudioModule: { requestRecordingPermissionsAsync: jest.fn() }, RecordingPresets: { HIGH_QUALITY: {} }, setAudioModeAsync: jest.fn(), useAudioRecorder: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));

function fixture() {
  const state = structuredClone(initialState);
  state.activeProfileId = 'big-explorer';
  state.profiles[0]!.learningPath = 'sprouts';
  state.profiles[1]!.learningPath = 'explorers';
  // A deliberate parent cross-age choice must stay reachable, not be silently filtered out.
  state.learningPlans = [
    { profileId: 'big-explorer', lessonIds: ['english-sentence-builders'], baselineIds: [], createdAt: '2026-12-15T18:00:00Z' },
    { profileId: 'little-explorer', lessonIds: ['english-color-friends'], baselineIds: [], createdAt: '2026-12-15T18:00:00Z' },
  ];
  return state;
}
function Harness({ state: startingState }: { state: AppState }) {
  const [state, dispatch] = React.useReducer(reducer, startingState);
  mockLearning = { state, dispatch, loaded: true, saveStatus: 'saved', error: null, retry: jest.fn() };
  return <LearningEntry />;
}
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const tab = (name: string) => fireEvent.press(screen.getByRole('tab', { name }));
async function switchTo(name: string) {
  await press('Switch learner profile');
  await press('Select ' + name);
}
beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
});

test('the app entry launches the parent-chosen sentence task and the real English teacher and linked lesson', async () => {
  await render(<Harness state={fixture()} />);
  expect(screen.getByText('Your little learning plan')).toBeOnTheScreen();
  expect(screen.getByText('🧱 1. Sentence builders')).toBeOnTheScreen();
  expect(screen.queryByText('Reading & grammar practice')).not.toBeOnTheScreen();
  await press('Let’s try this idea');
  expect(screen.getByText('Build a sentence about a dog running.')).toBeOnTheScreen();
  await press('Close activity');
  await tab('Words & wonders');
  expect(screen.getByText('Reading & grammar practice')).toBeOnTheScreen();
  await press('Open Level 1');
  expect(screen.getByText('Follow your guide')).toBeOnTheScreen();
  await press('Explore red');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher:adjective', 'pip');
  await press('A world of naming words');
  expect(screen.getByText('A noun names a person, place, animal or thing. Find the naming word.')).toBeOnTheScreen();
  expect(screen.queryByText('Follow your guide')).not.toBeOnTheScreen();
  expect(mockLearning.state.completions).toHaveLength(0);
});

test('restored unlocks and plans stay with each learner, and grammar is absent outside English or below five', async () => {
  const state = reducer(fixture(), { type: 'complete-mastery', profileId: 'big-explorer', level: 1,
    answers: masteryLevels[0]!.questions.map(question => question[3]), completedAt: '2026-12-15T18:00:00Z' });
  const restored = restoreState(JSON.parse(JSON.stringify(state)));
  await render(<Harness state={restored} />);
  await tab('Words & wonders');
  expect(screen.getByRole('button', { name: 'Revisit Level 1' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Open Level 2' })).toBeOnTheScreen();
  await press('Patterns & growth');
  expect(screen.queryByText('Reading & grammar practice')).not.toBeOnTheScreen();
  await switchTo('Little Explorer');
  expect(screen.getByText('🎨 1. Color friends')).toBeOnTheScreen();
  expect(screen.queryByText('🧱 1. Sentence builders')).not.toBeOnTheScreen();
  await tab('Words & wonders');
  expect(screen.queryByText('Reading & grammar practice')).not.toBeOnTheScreen();
  await switchTo('Big Explorer');
  expect(screen.getByText('🧱 1. Sentence builders')).toBeOnTheScreen();
  await tab('Words & wonders');
  await press('Open Level 2');
  expect(screen.getByText('Follow your guide')).toBeOnTheScreen();
  await press('Start the five-question check');
  expect(screen.getByText('Question 1 of 5')).toBeOnTheScreen();
  expect(mockLearning.state.completions).toEqual(restored.completions);
});

test('first-use English waits for explicit path confirmation and never awards progress for opening practice', async () => {
  const state = fixture();
  delete state.profiles[1]!.learningPath;
  await render(<Harness state={state} />);
  await tab('Words & wonders');
  expect(screen.getByText('A path for every little mind')).toBeOnTheScreen();
  expect(screen.queryByText('Reading & grammar practice')).not.toBeOnTheScreen();
  await press('Start this path');
  await press('Open Level 1');
  await press('Start the five-question check');
  expect(screen.getByText('Question 1 of 5')).toBeOnTheScreen();
  expect(mockLearning.state.completions).toHaveLength(0);
});
