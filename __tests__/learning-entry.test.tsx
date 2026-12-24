import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import LearningEntry from '../app/index';
import { initialState, reducer, restoreState, type Action, type AppState } from '../src/data/model';
import { masteryLevels } from '../src/data/mastery';
import { readingPilot } from '../src/data/readingPilot';
import { readingExtension } from '../src/data/readingExtension';
import { printFirstWords } from '../src/data/printFirstWords';
import { readingScenes } from '../src/data/readingScenes';
import { conversationPractice, conversationSentence } from '../src/data/conversationPractice';
import { conversationRepair } from '../src/data/conversationRepair';
import { storyStudio, storyReply } from '../src/data/storyStudio';
import { readingNext } from '../src/data/readingNext';
import { readingShortU } from '../src/data/readingShortU';
import { readingConsonants } from '../src/data/readingConsonants';
import { sentenceDetails } from '../src/data/sentenceDetails';
import { sentenceCompare } from '../src/data/sentenceCompare';
import type { WorkshopTask } from '../src/data/sentenceWorkshop';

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

test('parent course entry skips earlier chapters, works without an age path and opens real sentence practice', async () => {
  const state = fixture();
  delete state.profiles[1]!.learningPath;
  state.profiles[1]!.guideId = 'doraemon';
  state.profiles[1]!.englishCourse = { choices: [{ goalId: 'sentences', startChapterId: 'build-and-repair' }] };
  await render(<Harness state={state} />);
  expect(screen.getByText('Your English course')).toBeOnTheScreen();
  expect(screen.getByText('Extra lessons from your grown-up')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Open chapter: Word jobs' })).not.toBeOnTheScreen();
  expect(screen.queryByText('A path for every little mind')).not.toBeOnTheScreen();
  await press('Open my English course');
  await press('Try lesson: Sentence builders');
  expect(screen.getByText('Build a sentence about a dog running.')).toBeOnTheScreen();
  await press('Close activity');
  await tab('Words & wonders');
  expect(screen.getByText('Your English course')).toBeOnTheScreen();
  await press('Open chapter: Connect ideas');
  expect(screen.getByText('Follow your guide')).toBeOnTheScreen();
  await press('Explore because');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('teacher-two:reason', 'doraemon');
  await press('Close dialog');
  await press('Other reading & grammar practice');
  expect(screen.getByRole('button', { name: 'Open Level 1' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Open Level 2' })).not.toBeOnTheScreen();
  expect(mockLearning.state.completions).toHaveLength(0);
});

test('restored parent courses replace the chapter list independently on learner switch', async () => {
  const state = fixture();
  state.profiles[0]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'beginning-sounds' }] };
  state.profiles[1]!.englishCourse = { choices: [{ goalId: 'conversation', startChapterId: 'explain-stories' }] };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  expect(screen.getByRole('button', { name: 'Open chapter: Explain stories' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Open chapter: Everyday conversations' })).not.toBeOnTheScreen();
  await switchTo('Little Explorer');
  expect(screen.getByRole('button', { name: 'Open chapter: Sounds and letters' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Open chapter: Explain stories' })).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Other reading & grammar practice' })).not.toBeOnTheScreen();
  await switchTo('Big Explorer');
  await press('Open my English course');
  expect(screen.getByText('Find the clue')).toBeOnTheScreen();
  expect(mockLearning.state.completions).toHaveLength(0);
});

test('the real course entry reaches all workshop skills, honors parent challenge style and clears a learner draft', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  const state = fixture();
  state.profiles[1]!.guideId = 'labrador';
  state.profiles[1]!.englishCourse = { choices: [{ goalId: 'sentences', startChapterId: 'word-jobs' }], workshopMode: 'challenge' };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  await press('Open my English course'); await press('Start workshop: Who does what?');
  expect(screen.getByText('A fresh sentence')).toBeOnTheScreen();
  await press('Add Two'); await press('Show a hint');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('workshop:who-fresh-a-hint', 'labrador');
  await press('Back to chapter');
  expect(announce).toHaveBeenLastCalledWith('Choose a Sentence Workshop');
  await press('Close dialog');
  await press('Open chapter: Build and repair sentences'); await press('Start workshop: Add a useful detail');
  expect(screen.getByRole('button', { name: 'Add gently' })).toBeOnTheScreen();
  await press('Close dialog');
  await press('Open chapter: Connect ideas'); await press('Start workshop: Ask and explain');
  expect(screen.getByRole('button', { name: 'Add because' })).toBeOnTheScreen();
  await press('Close dialog'); await switchTo('Little Explorer'); await switchTo('Big Explorer');
  await press('Open my English course'); await press('Start workshop: Who does what?');
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  expect(mockLearning.state.completions).toHaveLength(0);
});

test('the real course opens parent-selected reading chapters without age placement and keeps references separate from print-first text', async () => {
  const state = fixture(); delete state.profiles[1]!.learningPath;
  state.profiles[1]!.guideId = 'princess';
  state.profiles[1]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'blend-and-build' }] };
  state.profiles[0]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'beginning-sounds' }] };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  expect(screen.queryByRole('button', { name: 'Open chapter: Sounds and letters' })).not.toBeOnTheScreen();
  await press('Open my English course');
  await press(`Start reading: ${readingPilot.builder.title}`);
  const word = readingPilot.builder.rounds[0]!;
  expect(screen.queryByText(`Target word: ${word.word}`)).not.toBeOnTheScreen();
  await press('Hear whole word'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(word.referenceCue, 'princess');
  for (const letter of word.word) await press(`Add letter ${letter}`);
  await press('Check my word'); expect(screen.getByText('Letters fit the example word')).toBeOnTheScreen();
  await press('Back to chapter'); await press('Close dialog');
  await press('Open chapter: Read short lines'); await press(`Start reading: ${readingPilot.texts.title}`);
  expect(screen.getByText(readingPilot.texts.passages[0]!.text)).toBeOnTheScreen();
  expect(screen.getByText('Passage reference and hints are still closed.')).toBeOnTheScreen();
  await press('Close dialog'); await switchTo('Little Explorer');
  await press('Open my English course'); await press(`Start reading: ${readingPilot.sounds.title}`);
  expect(screen.getByText('Sound link 1 of 4')).toBeOnTheScreen();
  expect(mockLearning.state.profiles[1]!.englishCourse?.choices[0]?.startChapterId).toBe('blend-and-build');
  expect(mockLearning.state.profiles[0]!.englishCourse?.choices[0]?.startChapterId).toBe('beginning-sounds');
  expect(mockLearning.state.completions).toHaveLength(0);
});

test('a restored later reading start reaches middle sounds, changed spellings and ability meaning while retaining the sibling foundation', async () => {
  const state = fixture(); delete state.profiles[1]!.learningPath;
  state.profiles[1]!.guideId = 'chase';
  state.profiles[1]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'more-sound-links' }] };
  state.profiles[0]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'beginning-sounds' }] };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  expect(screen.queryByRole('button', { name: 'Open chapter: Sounds and letters' })).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Open chapter: Read short lines' })).not.toBeOnTheScreen();
  await press('Open my English course'); await press(`Start reading: ${readingExtension.sounds.title}`);
  expect(screen.getByText('o is in the middle of pot.')).toBeOnTheScreen();
  await press('Choose letter i');
  expect(screen.getByText(readingExtension.lines[readingExtension.sounds.rounds[0]!.hintCue]!)).toBeOnTheScreen();
  await press('Choose letter o');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(readingExtension.sounds.rounds[0]!.correctCue, 'chase');
  await press('Close dialog'); await press('Open chapter: Change one letter');
  await press(`Start reading: ${readingExtension.builder.title}`);
  await press('Hear whole word');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith('reading2:word:dot', 'chase');
  for (const letter of 'dot') await press(`Add letter ${letter}`);
  await press('Check my word'); expect(screen.getByText('Letters fit the example word')).toBeOnTheScreen();
  await press('Close dialog'); mockAudio.playCue.mockClear();
  await press('Open chapter: Read for meaning'); await press(`Start reading: ${readingExtension.texts.title}`);
  expect(screen.getByText(readingExtension.texts.passages[0]!.text)).toBeOnTheScreen();
  expect(screen.getByText('Passage reference and hints are still closed.')).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Close dialog'); await switchTo('Little Explorer');
  await press('Open my English course'); await press(`Start reading: ${readingPilot.sounds.title}`);
  expect(screen.getByText('Sound link 1 of 4')).toBeOnTheScreen();
  expect(mockLearning.state.profiles[1]!.englishCourse?.choices[0]?.startChapterId).toBe('more-sound-links');
  expect(mockLearning.state.completions).toHaveLength(0);
});

test('the real parent-selected print-first entry models then checks pictures explicitly and clears its draft between learners', async () => {
  const state = fixture(); delete state.profiles[1]!.learningPath;
  state.profiles[1]!.guideId = 'labrador';
  state.profiles[1]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'read-and-match' }] };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  expect(screen.queryByRole('button', { name: 'Open chapter: More sounds and letters' })).not.toBeOnTheScreen();
  await press('Open my English course'); await press(`Start reading: ${printFirstWords.title}`);
  expect(screen.getByText('See one example')).toBeOnTheScreen();
  await press('Hear the example');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(printFirstWords.model.explanationCue, 'labrador');
  await press('Try three words together');
  expect(screen.getByText('Try together 1 of 3')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my picture' })).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: /^Choose picture A:/ }));
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  await press('Check my picture');
  expect(screen.getByText(printFirstWords.lines[printFirstWords.guided[0]!.correctCue]!)).toBeOnTheScreen();
  await press('Next word');
  expect(screen.getByText('Try together 2 of 3')).toBeOnTheScreen();
  await press('Close dialog'); await switchTo('Little Explorer'); await switchTo('Big Explorer');
  await press('Open my English course'); await press(`Start reading: ${printFirstWords.title}`);
  expect(screen.getByText('See one example')).toBeOnTheScreen();
  expect(mockLearning.state.completions).toHaveLength(0);
  expect(mockLearning.state.profiles[1]!.englishCourse?.choices[0]?.startChapterId).toBe('read-and-match');
});

test('a saved scene reading start opens the three passages and preserves the sibling course without recording progress', async () => {
  const state = fixture(); delete state.profiles[1]!.learningPath;
  state.profiles[1]!.guideId = 'doraemon';
  state.profiles[1]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'read-little-scenes' }] };
  state.profiles[0]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'read-and-match' }] };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  expect(screen.queryByRole('button', { name: 'Open chapter: Read and match' })).not.toBeOnTheScreen();
  await press('Open my English course'); await press(`Start reading: ${readingScenes.texts.title}`);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  for (const [index, passage] of readingScenes.texts.passages.entries()) {
    expect(screen.getByText(passage.text)).toBeOnTheScreen();
    await press('Explore the question');
    await press(passage.choices.find(choice => choice.correct)!.text);
    await press(index === readingScenes.texts.passages.length - 1 ? 'Read the scenes again' : 'Next passage');
  }
  expect(screen.getByText(readingScenes.texts.passages[0]!.text)).toBeOnTheScreen();
  await press('Close dialog'); await switchTo('Little Explorer');
  await press('Open my English course'); await press(`Start reading: ${printFirstWords.title}`);
  expect(screen.getByText('See one example')).toBeOnTheScreen();
  expect(mockLearning.state.completions).toHaveLength(0);
  expect(mockLearning.state.profiles[1]!.englishCourse?.choices[0]?.startChapterId).toBe('read-little-scenes');
  expect(mockLearning.state.profiles[0]!.englishCourse?.choices[0]?.startChapterId).toBe('read-and-match');
});

test('the saved conversation entry honors challenge mode, completes three explicit replies and resets between learners', async () => {
  const state = fixture(); delete state.profiles[1]!.learningPath;
  state.profiles[1]!.guideId = 'doraemon';
  state.profiles[1]!.englishCourse = { choices: [{ goalId: 'conversation', startChapterId: 'ask-clarify-explain' }], workshopMode: 'challenge' };
  state.profiles[0]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'read-little-scenes' }] };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  expect(screen.queryByRole('button', { name: 'Open chapter: Everyday conversations' })).not.toBeOnTheScreen();
  await press('Open my English course'); await press(`Start conversation: ${conversationPractice.title}`);
  const scene = conversationPractice.fresh[0]!;
  expect(screen.getByText(scene.context.text)).toBeOnTheScreen();
  expect(screen.queryByText('Example turn 1 of 3')).not.toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  for (const [index, turn] of scene.turns.entries()) {
    for (const id of turn.acceptedOrders[0]!) { const text = turn.tiles.find(tile => tile.id === id)!.text; await press(`Add ${text === '.' ? 'period' : text}`); }
    expect(screen.queryByRole('button', { name: index < 2 ? 'Next turn' : 'Talk it through together' })).not.toBeOnTheScreen();
    await press('Check my reply');
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.explanation.cue, 'doraemon');
    await press(index < 2 ? 'Next turn' : 'Talk it through together');
  }
  for (const turn of scene.turns) expect(screen.getByText(conversationSentence(turn, turn.acceptedOrders[0]!))).toBeOnTheScreen();
  expect(screen.getByText('These are written-choice observations, not a measure of speech or fluency.')).toBeOnTheScreen();
  await press('Close dialog'); await switchTo('Little Explorer');
  await press('Open my English course'); await press(`Start reading: ${readingScenes.texts.title}`);
  expect(screen.getByText(readingScenes.texts.passages[0]!.text)).toBeOnTheScreen();
  await press('Close dialog'); await switchTo('Big Explorer');
  await press('Open my English course'); await press(`Start conversation: ${conversationPractice.title}`);
  expect(screen.getByText('Your reply goes here.')).toBeOnTheScreen();
  expect(mockLearning.state.completions).toHaveLength(0);
  expect(mockLearning.state.profiles[1]!.englishCourse?.workshopMode).toBe('challenge');
  expect(mockLearning.state.learningPlans).toEqual(state.learningPlans);
});

test('parent-selected story practice reaches fresh retelling and a different situation, preserving sibling work and prior plans', async () => {
  const state = fixture(); delete state.profiles[1]!.learningPath;
  state.profiles[1]!.guideId = 'chase';
  state.profiles[1]!.englishCourse = { choices: [{ goalId: 'conversation', startChapterId: 'retell-explain-transfer' }], workshopMode: 'challenge' };
  state.profiles[0]!.englishCourse = { choices: [{ goalId: 'conversation', startChapterId: 'ask-clarify-explain' }] };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  expect(screen.queryByRole('button', { name: 'Open chapter: Explain stories' })).not.toBeOnTheScreen();
  await press('Open my English course'); await press(`Start story: ${storyStudio.title}`);
  const scene = storyStudio.fresh[0]!;
  expect(screen.getByText(scene.story.text)).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  for (const [index, turn] of scene.turns.entries()) {
    if (turn.role === 'transfer') expect(screen.getByText(scene.transfer.text)).toBeOnTheScreen();
    const order = turn.role === 'transfer' ? turn.acceptedOrders[1]! : turn.acceptedOrders[0]!;
    for (const id of order) await press(`Add ${turn.tiles.find(tile => tile.id === id)!.text}`);
    await press('Check my reply');
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.explanation.cue, 'chase');
    await press(index < 2 ? 'Next turn' : 'Tell it your way');
  }
  expect(screen.getByText(storyReply(scene.turns[2]!, scene.turns[2]!.acceptedOrders[1]!))).toBeOnTheScreen();
  expect(screen.getByText('These are written-choice observations, not a measure of speech, reading or fluency.')).toBeOnTheScreen();
  await press('Close dialog'); await switchTo('Little Explorer');
  await press('Open my English course'); await press(`Start conversation: ${conversationPractice.title}`);
  expect(screen.getByText('Example turn 1 of 3')).toBeOnTheScreen();
  await press('Close dialog'); await switchTo('Big Explorer');
  await press('Open my English course'); await press(`Start story: ${storyStudio.title}`);
  expect(screen.getByText('Your reply goes here.')).toBeOnTheScreen();
  expect(mockLearning.state.completions).toEqual(state.completions);
  expect(mockLearning.state.learningPlans).toEqual(state.learningPlans);
  expect(mockLearning.state.profiles[0]!.englishCourse).toEqual(state.profiles[0]!.englishCourse);
});

test('the next saved reading entry reaches the new vowel, one-letter spelling and two meaning texts while preserving the sibling story plan', async () => {
  const state = fixture(); delete state.profiles[1]!.learningPath;
  state.profiles[1]!.guideId = 'princess';
  state.profiles[1]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'short-e-b-h' }] };
  state.profiles[0]!.englishCourse = { choices: [{ goalId: 'conversation', startChapterId: 'retell-explain-transfer' }] };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  expect(screen.queryByRole('button', { name: 'Open chapter: Sounds and letters' })).not.toBeOnTheScreen();
  await press('Open my English course'); await press(`Start reading: ${readingNext.sounds.title}`);
  const sound = readingNext.sounds.rounds[0]!;
  expect(screen.getByText('Sound link 1 of 3')).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press(`Choose letter ${sound.choices.find(letter => letter !== sound.answer)!}`);
  expect(screen.getByText(readingNext.lines[sound.hintCue]!)).toBeOnTheScreen();
  await press(`Choose letter ${sound.answer}`);
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(sound.correctCue, 'princess');
  await press('Close dialog'); await press('Open chapter: Change and blend more words');
  await press(`Start reading: ${readingNext.builder.title}`);
  const word = readingNext.builder.rounds[0]!;
  expect(screen.queryByText(`Target word: ${word.word}`)).not.toBeOnTheScreen();
  await press('Hear whole word'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(word.referenceCue, 'princess');
  for (const letter of word.word) await press(`Add letter ${letter}`);
  await press('Check my word'); expect(screen.getByText('Letters fit the example word')).toBeOnTheScreen();
  await press('Close dialog'); mockAudio.playCue.mockClear();
  await press('Open chapter: Read with new letter links'); await press(`Start reading: ${readingNext.texts.title}`);
  expect(screen.getByText('Ben had a pen. Pam had a hat. Ben sat.')).toBeOnTheScreen();
  expect(screen.getByText('Passage reference and hints are still closed.')).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  for (const [index, passage] of readingNext.texts.passages.entries()) {
    await press('Explore the question');
    expect(screen.getByText(index === 0 ? 'Who had a hat?' : 'What did Ben hide?')).toBeOnTheScreen();
    await press(passage.choices.find(choice => !choice.correct)!.text);
    expect(screen.getByText('Reference or support opened for this passage.')).toBeOnTheScreen();
    await press('Reset this passage');
    expect(screen.getByText('Reference or support opened for this passage.')).toBeOnTheScreen();
    await press('Explore the question'); await press(passage.choices.find(choice => choice.correct)!.text);
    await press('Try the other passage');
    expect(screen.getByText('Passage reference and hints are still closed.')).toBeOnTheScreen();
  }
  await press('Close dialog'); await switchTo('Little Explorer');
  await press('Open my English course'); await press(`Start story: ${storyStudio.title}`);
  expect(screen.getByText('Example story: Retell · 1 of 3')).toBeOnTheScreen();
  expect(mockLearning.state.profiles[1]!.englishCourse?.choices[0]?.startChapterId).toBe('short-e-b-h');
  expect(mockLearning.state.completions).toEqual(state.completions);
  expect(mockLearning.state.learningPlans).toEqual(state.learningPlans);
});

test.each([0, 1])('short-u parent entry reaches sound, spelling and literal meaning chapters for learner %s without changing earlier progress', async active => {
  const state = fixture(); const sibling = active === 0 ? 1 : 0; delete state.profiles[active]!.learningPath;
  state.profiles[active]!.guideId = 'princess';
  state.profiles[active]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'short-u-f-l' }] };
  state.profiles[sibling]!.englishCourse = { choices: [{ goalId: 'conversation', startChapterId: 'retell-explain-transfer' }] };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  expect(screen.queryByRole('button', { name: 'Open chapter: Sounds and letters' })).not.toBeOnTheScreen();
  if (active === 0) await switchTo('Little Explorer');
  await press('Open my English course'); await press(`Start reading: ${readingShortU.sounds.title}`);
  const sound = readingShortU.sounds.rounds[0]!;
  expect(screen.getByText('Sound link 1 of 3')).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press(`Choose letter ${sound.choices.find(letter => letter !== sound.answer)!}`);
  expect(screen.getByText(readingShortU.lines[sound.hintCue]!)).toBeOnTheScreen();
  await press(`Choose letter ${sound.answer}`);
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(sound.correctCue, 'princess');
  await press('Close dialog'); await press('Open chapter: From sun to log');
  await press(`Start reading: ${readingShortU.builder.title}`);
  const word = readingShortU.builder.rounds[0]!;
  expect(screen.queryByText(`Target word: ${word.word}`)).not.toBeOnTheScreen();
  await press('Hear whole word'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(word.referenceCue, 'princess');
  for (const letter of word.word) await press(`Add letter ${letter}`);
  await press('Check my word'); expect(screen.getByText('Letters fit the example word')).toBeOnTheScreen();
  await press('Close dialog'); mockAudio.playCue.mockClear();
  await press('Open chapter: Read with short u'); await press(`Start reading: ${readingShortU.texts.title}`);
  expect(screen.getByText('Gus had a fan. Gus set it on a mat. Pam sat.')).toBeOnTheScreen();
  expect(screen.getByText('Passage reference and hints are still closed.')).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  for (const [index, passage] of readingShortU.texts.passages.entries()) {
    await press('Explore the question');
    expect(screen.getByText(index === 0 ? 'Where did Gus set the fan?' : 'What did Gus hide?')).toBeOnTheScreen();
    await press(passage.choices.find(choice => !choice.correct)!.text);
    expect(screen.getByText('Reference or support opened for this passage.')).toBeOnTheScreen();
    await press('Reset this passage');
    expect(screen.getByText('Reference or support opened for this passage.')).toBeOnTheScreen();
    await press('Explore the question'); await press(passage.choices.find(choice => choice.correct)!.text);
    await press('Try the other passage');
    expect(screen.getByText('Passage reference and hints are still closed.')).toBeOnTheScreen();
  }
  await press('Close dialog'); await switchTo(sibling === 0 ? 'Little Explorer' : 'Big Explorer');
  await press('Open my English course'); await press(`Start story: ${storyStudio.title}`);
  expect(screen.getByText('Example story: Retell · 1 of 3')).toBeOnTheScreen();
  expect(mockLearning.state.profiles[active]!.englishCourse?.choices[0]?.startChapterId).toBe('short-u-f-l');
  expect(mockLearning.state.completions).toEqual(state.completions);
  expect(mockLearning.state.learningPlans).toEqual(state.learningPlans);
});

test.each([0, 1])('r-k-v parent entry reaches sound, spelling and literal meaning chapters for learner %s without changing earlier progress', async active => {
  const state = fixture(); const sibling = active === 0 ? 1 : 0; delete state.profiles[active]!.learningPath;
  state.profiles[active]!.guideId = 'princess';
  state.profiles[active]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'r-k-v' }] };
  state.profiles[sibling]!.englishCourse = { choices: [{ goalId: 'conversation', startChapterId: 'retell-explain-transfer' }] };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  expect(screen.queryByRole('button', { name: 'Open chapter: Sounds and letters' })).not.toBeOnTheScreen();
  if (active === 0) await switchTo('Little Explorer');
  await press('Open my English course'); await press(`Start reading: ${readingConsonants.sounds.title}`);
  const sound = readingConsonants.sounds.rounds[0]!;
  expect(screen.getByText('Sound link 1 of 3')).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press(`Choose letter ${sound.choices.find(letter => letter !== sound.answer)!}`);
  expect(screen.getByText(readingConsonants.lines[sound.hintCue]!)).toBeOnTheScreen();
  await press(`Choose letter ${sound.answer}`);
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(sound.correctCue, 'princess');
  await press('Close dialog'); await press('Open chapter: From ram to kid');
  await press(`Start reading: ${readingConsonants.builder.title}`);
  const word = readingConsonants.builder.rounds[0]!;
  expect(screen.queryByText(`Target word: ${word.word}`)).not.toBeOnTheScreen();
  await press('Hear whole word'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(word.referenceCue, 'princess');
  for (const letter of word.word) await press(`Add letter ${letter}`);
  await press('Check my word'); expect(screen.getByText('Letters fit the example word')).toBeOnTheScreen();
  await press('Close dialog'); mockAudio.playCue.mockClear();
  await press('Open chapter: Read with r, k and v'); await press(`Start reading: ${readingConsonants.texts.title}`);
  expect(screen.getByText('Kim had a red van. Rob hid a bag in it. Kim sat.')).toBeOnTheScreen();
  expect(screen.getByText('Passage reference and hints are still closed.')).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  for (const [index, passage] of readingConsonants.texts.passages.entries()) {
    await press('Explore the question');
    expect(screen.getByText(index === 0 ? 'Where did Rob hide the bag?' : 'What did Kim hide?')).toBeOnTheScreen();
    await press(passage.choices.find(choice => !choice.correct)!.text);
    expect(screen.getByText('Reference or support opened for this passage.')).toBeOnTheScreen();
    await press('Reset this passage');
    expect(screen.getByText('Reference or support opened for this passage.')).toBeOnTheScreen();
    await press('Explore the question'); await press(passage.choices.find(choice => choice.correct)!.text);
    await press('Try the other passage');
    expect(screen.getByText('Passage reference and hints are still closed.')).toBeOnTheScreen();
  }
  await press('Close dialog'); await switchTo(sibling === 0 ? 'Little Explorer' : 'Big Explorer');
  await press('Open my English course'); await press(`Start story: ${storyStudio.title}`);
  expect(screen.getByText('Example story: Retell · 1 of 3')).toBeOnTheScreen();
  expect(mockLearning.state.profiles[active]!.englishCourse?.choices[0]?.startChapterId).toBe('r-k-v');
  expect(mockLearning.state.completions).toEqual(state.completions);
  expect(mockLearning.state.learningPlans).toEqual(state.learningPlans);
});

test.each(['supported', 'challenge'] as const)('the saved description chapter starts in %s style at the real app entry without changing sibling reading or progress', async mode => {
  const state = fixture();
  const active = mode === 'supported' ? 0 : 1, sibling = active === 0 ? 1 : 0;
  state.activeProfileId = state.profiles[active]!.id;
  delete state.profiles[active]!.learningPath;
  state.profiles[active]!.guideId = mode === 'supported' ? 'labrador' : 'doraemon';
  state.profiles[active]!.englishCourse = { choices: [{ goalId: 'sentences', startChapterId: 'describe-clearly' }], workshopMode: mode };
  state.profiles[sibling]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'short-e-b-h' }] };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  expect(screen.queryByRole('button', { name: 'Open chapter: Word jobs' })).not.toBeOnTheScreen();
  await press('Open my English course'); await press(`Start workshop: ${sentenceDetails.title}`);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  const build = async (task: WorkshopTask) => {
    for (const id of task.acceptedOrders[0]!) {
      const tile = task.tiles.find(item => item.id === id)!;
      const matching = task.tiles.filter(item => item.text === tile.text);
      await press(matching.length > 1 ? `Add ${tile.text}, option ${matching.findIndex(item => item.id === id) + 1} of ${matching.length}` : `Add ${tile.text}`);
    }
    await press('Check my sentence');
  };
  const follow = async (task: WorkshopTask, wrongFirst = false) => {
    if (wrongFirst) {
      await press(task.followUp!.choices.find(item => !item.correct)!.text);
      expect(screen.queryByRole('button', { name: mode === 'supported' && task === sentenceDetails.practice ? 'Try a fresh sentence' : 'Take it into your day' })).not.toBeOnTheScreen();
    }
    await press(task.followUp!.choices.find(item => item.correct)!.text);
  };
  if (mode === 'supported') {
    expect(screen.getByText(sentenceDetails.model.sentence)).toBeOnTheScreen();
    await press('Build together'); await build(sentenceDetails.practice); await follow(sentenceDetails.practice, true); await press('Try a fresh sentence');
  } else expect(screen.queryByText(sentenceDetails.model.sentence)).not.toBeOnTheScreen();
  for (const [index, task] of sentenceDetails.fresh.entries()) {
    expect(screen.getByText(task.prompt.text)).toBeOnTheScreen();
    await build(task); await follow(task, index === 0); await press('Take it into your day');
    expect(screen.getByText(sentenceDetails.conversation.text)).toBeOnTheScreen();
    expect(screen.getByText(index === 0 ? /You used support on this fresh task/ : /You did not open support for this task/)).toBeOnTheScreen();
    await press('Try another fresh sentence');
  }
  expect(screen.getByText(sentenceDetails.fresh[0]!.prompt.text)).toBeOnTheScreen();
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  await press('Close dialog'); await switchTo(state.profiles[sibling]!.name);
  await press('Open my English course'); await press(`Start reading: ${readingNext.sounds.title}`);
  expect(screen.getByText('Sound link 1 of 3')).toBeOnTheScreen();
  await press('Close dialog'); await switchTo(state.profiles[active]!.name);
  await press('Open my English course'); await press(`Start workshop: ${sentenceDetails.title}`);
  expect(screen.getByText(mode === 'supported' ? sentenceDetails.model.sentence : 'Your sentence goes here.')).toBeOnTheScreen();
  expect(mockLearning.state.completions).toEqual(state.completions);
  expect(mockLearning.state.learningPlans).toEqual(state.learningPlans);
  expect(mockLearning.state.profiles[sibling]!.englishCourse).toEqual(state.profiles[sibling]!.englishCourse);
});

test.each(['supported', 'challenge'] as const)('the saved comparison chapter starts in %s style at the real app entry without changing sibling reading or progress', async mode => {
  const state = fixture();
  const active = mode === 'supported' ? 0 : 1, sibling = active === 0 ? 1 : 0;
  state.activeProfileId = state.profiles[active]!.id;
  delete state.profiles[active]!.learningPath;
  state.profiles[active]!.guideId = mode === 'supported' ? 'labrador' : 'doraemon';
  state.profiles[active]!.englishCourse = { choices: [{ goalId: 'sentences', startChapterId: 'compare-and-choose' }], workshopMode: mode };
  state.profiles[sibling]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'short-e-b-h' }] };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  expect(screen.queryByRole('button', { name: 'Open chapter: Word jobs' })).not.toBeOnTheScreen();
  await press('Open my English course'); await press(`Start workshop: ${sentenceCompare.title}`);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  const build = async (task: WorkshopTask) => {
    for (const id of task.acceptedOrders[0]!) {
      const tile = task.tiles.find(item => item.id === id)!;
      const matching = task.tiles.filter(item => item.text === tile.text);
      await press(matching.length > 1 ? `Add ${tile.text}, option ${matching.findIndex(item => item.id === id) + 1} of ${matching.length}` : `Add ${tile.text}`);
    }
    await press('Check my sentence');
  };
  const follow = async (task: WorkshopTask, wrongFirst = false) => {
    if (wrongFirst) {
      await press(task.followUp!.choices.find(item => !item.correct)!.text);
      expect(screen.queryByRole('button', { name: mode === 'supported' && task === sentenceCompare.practice ? 'Try a fresh sentence' : 'Take it into your day' })).not.toBeOnTheScreen();
    }
    await press(task.followUp!.choices.find(item => item.correct)!.text);
  };
  if (mode === 'supported') {
    expect(screen.getByText(sentenceCompare.model.sentence)).toBeOnTheScreen();
    await press('Build together'); await build(sentenceCompare.practice); await follow(sentenceCompare.practice, true); await press('Try a fresh sentence');
  } else expect(screen.queryByText(sentenceCompare.model.sentence)).not.toBeOnTheScreen();
  for (const [index, task] of sentenceCompare.fresh.entries()) {
    expect(screen.getByText(task.prompt.text)).toBeOnTheScreen();
    await build(task); await follow(task, index === 0); await press('Take it into your day');
    expect(screen.getByText(sentenceCompare.conversation.text)).toBeOnTheScreen();
    expect(screen.getByText(index === 0 ? /You used support on this fresh task/ : /You did not open support for this task/)).toBeOnTheScreen();
    await press('Try another fresh sentence');
  }
  expect(screen.getByText(sentenceCompare.fresh[0]!.prompt.text)).toBeOnTheScreen();
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  await press('Close dialog'); await switchTo(state.profiles[sibling]!.name);
  await press('Open my English course'); await press(`Start reading: ${readingNext.sounds.title}`);
  expect(screen.getByText('Sound link 1 of 3')).toBeOnTheScreen();
  await press('Close dialog'); await switchTo(state.profiles[active]!.name);
  await press('Open my English course'); await press(`Start workshop: ${sentenceCompare.title}`);
  expect(screen.getByText(mode === 'supported' ? sentenceCompare.model.sentence : 'Your sentence goes here.')).toBeOnTheScreen();
  expect(mockLearning.state.completions).toEqual(state.completions);
  expect(mockLearning.state.learningPlans).toEqual(state.learningPlans);
  expect(mockLearning.state.profiles[sibling]!.englishCourse).toEqual(state.profiles[sibling]!.englishCourse);
});

test.each(['supported', 'challenge'] as const)('saved repair conversation honors %s entry, explicit replies and learner isolation at the real app boundary', async mode => {
  const state = fixture(); const active = mode === 'supported' ? 0 : 1, sibling = active === 0 ? 1 : 0;
  state.activeProfileId = state.profiles[active]!.id; delete state.profiles[active]!.learningPath;
  const guide = mode === 'supported' ? 'labrador' : 'doraemon'; state.profiles[active]!.guideId = guide;
  state.profiles[active]!.englishCourse = { choices: [{ goalId: 'conversation', startChapterId: 'check-plan-repair' }], workshopMode: mode };
  state.profiles[sibling]!.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'r-k-v' }] };
  await render(<Harness state={restoreState(JSON.parse(JSON.stringify(state)))} />);
  expect(screen.queryByRole('button', { name: 'Open chapter: Ask, clarify and explain' })).not.toBeOnTheScreen();
  await press('Open my English course'); await press('Start conversation: Check, plan and repair');
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  if (mode === 'supported') {
    expect(screen.getByText('Example turn 1 of 3')).toBeOnTheScreen();
    expect(screen.getByText(conversationRepair.model.context)).toBeOnTheScreen();
    await press('Try a new scene');
  } else expect(screen.getByText('New scene: Ask a useful question · 1 of 3')).toBeOnTheScreen();
  const scene = conversationRepair.fresh[0]!;
  expect(screen.getByText(scene.context.text)).toBeOnTheScreen();
  for (const [index, turn] of scene.turns.entries()) {
    for (const id of turn.acceptedOrders[turn.acceptedOrders.length - 1]!) {
      const text = turn.tiles.find(tile => tile.id === id)!.text; await press('Add ' + (text === '.' ? 'period' : text));
    }
    const next = index < 2 ? 'Next turn' : 'Talk it through together';
    expect(screen.queryByRole('button', { name: next })).not.toBeOnTheScreen();
    await press('Check my reply'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.explanation.cue, guide); await press(next);
  }
  expect(screen.getByText('These are written-choice observations, not a measure of speech or fluency.')).toBeOnTheScreen();
  expect(screen.getAllByText('Reply checked before opening help.')).toHaveLength(3);
  await press('Close dialog'); await switchTo(sibling === 0 ? 'Little Explorer' : 'Big Explorer'); mockAudio.playCue.mockClear();
  await press('Open my English course'); await press('Start reading: ' + readingConsonants.sounds.title);
  expect(screen.getByText('Sound link 1 of 3')).toBeOnTheScreen(); expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Close dialog'); await switchTo(active === 0 ? 'Little Explorer' : 'Big Explorer');
  await press('Open my English course'); await press('Start conversation: Check, plan and repair');
  expect(screen.getByText(mode === 'supported' ? 'Example turn 1 of 3' : 'New scene: Ask a useful question · 1 of 3')).toBeOnTheScreen();
  expect(mockLearning.state.profiles[active]!.englishCourse?.choices[0]?.startChapterId).toBe('check-plan-repair');
  expect(mockLearning.state.profiles[sibling]!.englishCourse?.choices[0]?.startChapterId).toBe('r-k-v');
  expect(mockLearning.state.completions).toEqual(state.completions); expect(mockLearning.state.learningPlans).toEqual(state.learningPlans);
});
