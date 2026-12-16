import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState, type GuideId } from '../src/data/model';
import { readingPilot, readingCueText, type ReadingBuildRound, type ReadingKind } from '../src/data/readingPilot';
import { ReadingPilot } from '../src/screens/ReadingPilot';

let mockState: AppState;
const mockDispatch = jest.fn();
const mockAudio = { playCue: jest.fn(), stop: jest.fn(), pause: jest.fn(), resume: jest.fn(), isPlaying: false, isPaused: false, error: null as string | null };
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState, dispatch: mockDispatch }) }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => mockAudio }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const closedSupport = 'Passage reference and hints are still closed.';
const openedSupport = 'Reference or support opened for this passage.';
async function buildWord(round: ReadingBuildRound) {
  for (const letter of round.word) await press('Add letter ' + letter);
  await press('Check my word');
}
beforeEach(() => {
  jest.clearAllMocks(); mockState = structuredClone(initialState);
  mockAudio.error = null; mockAudio.isPlaying = false; mockAudio.isPaused = false;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
});

test('sound links use whole-word references and targeted retry, then wait for an explicit next step', async () => {
  const unit = readingPilot.sounds, round = unit.rounds[0]!;
  await render(<ReadingPilot kind="sound-links" guideId="doraemon" onBack={jest.fn()} />);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Hear whole word');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(round.referenceCue, 'doraemon');
  const letter = unit.letters[0]!, example = readingPilot.graphemes.find(item => item.letter === letter)!;
  await press('Whole-word example for ' + letter);
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(example.referenceCue, 'doraemon');
  await press('Choose letter ' + round.choices.find(choice => choice !== round.answer)!);
  expect(screen.getByText(readingCueText[round.hintCue]!)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next sound link' })).not.toBeOnTheScreen();
  expect(screen.getByText(`Sound link 1 of ${unit.rounds.length}`)).toBeOnTheScreen();
  await press('Choose letter ' + round.answer);
  expect(screen.getByText(readingCueText[round.correctCue]!)).toBeOnTheScreen();
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(round.correctCue, 'doraemon');
  expect(screen.getByText(`Sound link 1 of ${unit.rounds.length}`)).toBeOnTheScreen();
  await press('Next sound link');
  expect(screen.getByText(`Sound link 2 of ${unit.rounds.length}`)).toBeOnTheScreen();
  expect(AccessibilityInfo.announceForAccessibility).toHaveBeenLastCalledWith(`Sound link 2 of ${unit.rounds.length}`);
  expect(screen.queryByText(readingCueText[round.correctCue]!)).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
  expect(mockState.completions).toEqual([]);
});

test('word building hides its target until support/check and supports removal, undo, reset and retry without grading speech', async () => {
  const unit = readingPilot.builder, round = unit.rounds[0]!;
  await render(<ReadingPilot kind="blend-and-build" guideId="pip" onBack={jest.fn()} />);
  expect(screen.queryByText('Target word: ' + round.word)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my word' })).toBeDisabled();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Hear whole word');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(round.referenceCue, 'pip');
  mockAudio.playCue.mockClear();
  const first = round.word[0]!, extra = round.tiles.find(letter => !round.word.includes(letter))!;
  await press('Add letter ' + first);
  expect(screen.getByRole('button', { name: 'Add letter ' + first })).toBeDisabled();
  await press('Add letter ' + extra);
  await press(`Remove letter ${first} at 1`);
  await press('Undo letter');
  expect(screen.getByText('Your word goes here.')).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Add letter ' + first);
  await press('Check my word');
  expect(screen.getByText(readingCueText[round.hintCue]!)).toBeOnTheScreen();
  expect(screen.getByText('Target word: ' + round.word)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  await press('Reset letters');
  expect(screen.getByText('Your word goes here.')).toBeOnTheScreen();
  await press('Show a word hint');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(round.hintCue, 'pip');
  await buildWord(round);
  expect(screen.getByText('Letters fit the example word')).toBeOnTheScreen();
  await press('Undo letter');
  expect(screen.queryByText('Letters fit the example word')).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  await press('Add letter ' + round.word.at(-1)!);
  await press('Check my word');
  await press('Next word');
  expect(screen.getByText('Your word goes here.')).toBeOnTheScreen();
  expect(AccessibilityInfo.announceForAccessibility).toHaveBeenLastCalledWith(`Build word 2 of ${unit.rounds.length}`);
  const next = unit.rounds[1]!;
  expect(screen.queryByText('Target word: ' + next.word)).not.toBeOnTheScreen();
  await press('Show target word');
  expect(screen.getByText('Target word: ' + next.word)).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
  expect(mockState.completions).toEqual([]);
});

test('connected text begins with print and no playback, and a correct choice never awards reading progress', async () => {
  const passage = readingPilot.texts.passages[0]!;
  await render(<ReadingPilot kind="short-text" guideId="labrador" onBack={jest.fn()} />);
  expect(screen.getByText(passage.text)).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.queryByText(readingCueText[passage.questionCue]!)).not.toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Explore the question');
  const answer = passage.choices.find(choice => choice.correct)!;
  await press(answer.text);
  expect(screen.getByText(readingCueText[answer.feedbackCue]!)).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.getByText('Talk with your grown-up about how you read the lines. Try taking turns.')).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
  expect(mockState.completions).toEqual([]);
});

test.each(['reference', 'hint', 'incorrect answer', 'grown-up guide'])('%s counts as support, survives reset, and is cleared with the next passage', async support => {
  const unit = readingPilot.texts, passage = unit.passages[0]!;
  await render(<ReadingPilot kind="short-text" guideId="princess" onBack={jest.fn()} />);
  if (support === 'reference') {
    await press('Hear these lines');
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(passage.referenceCue, 'princess');
  } else if (support === 'hint') {
    await press('Show a reading hint');
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(passage.hintCue, 'princess');
  } else if (support === 'incorrect answer') {
    await press('Explore the question');
    const wrong = passage.choices.find(choice => !choice.correct)!;
    await press(wrong.text);
    expect(screen.getByText(readingCueText[wrong.feedbackCue]!)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Try the other passage' })).not.toBeOnTheScreen();
  } else {
    await press('Grown-up sound guide');
    expect(screen.getByText(unit.coachText)).toBeOnTheScreen();
  }
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  await press('Reset this passage');
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  await press('Explore the question');
  const answer = passage.choices.find(choice => choice.correct)!;
  await press(answer.text);
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  const played = mockAudio.playCue.mock.calls.length;
  await press('Try the other passage');
  expect(screen.getByText(unit.passages[1]!.text)).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.queryByText(readingCueText[passage.hintCue]!)).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Try the other passage' })).not.toBeOnTheScreen();
  expect(screen.queryByText(unit.coachText)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Grown-up sound guide' })).toBeOnTheScreen();
  expect(mockAudio.playCue).toHaveBeenCalledTimes(played);
  expect(mockDispatch).not.toHaveBeenCalled();
});

test.each(['pip', 'labrador', 'chase', 'doraemon', 'princess', 'kpop'] as GuideId[])('%s receives the authored whole-word, hint and feedback references without isolated-letter playback', async guideId => {
  const round = readingPilot.builder.rounds[0]!;
  const example = readingPilot.graphemes.find(item => item.letter === 'i')!;
  await render(<ReadingPilot kind="blend-and-build" guideId={guideId} onBack={jest.fn()} />);
  await press('Hear whole word');
  await press('Whole-word example for i');
  await press('Show a word hint');
  await buildWord(round);
  expect(mockAudio.playCue.mock.calls).toEqual([
    [round.referenceCue, guideId], [example.referenceCue, guideId], [round.hintCue, guideId], [round.correctCue, guideId],
  ]);
  expect(readingCueText[example.referenceCue]!.toLowerCase()).toContain('pin');
  expect(screen.getByText('i is in the middle of pin.')).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test.each(['sound-links', 'blend-and-build', 'short-text'] as ReadingKind[])('%s stays usable without sound and after playback failure, with pause/replay and owned cleanup', async kind => {
  const back = jest.fn();
  mockState.settings.sound = false;
  const view = await render(<ReadingPilot kind={kind} guideId="chase" onBack={back} />);
  expect(screen.getByText('Sound is off. Read and use the letters together; every choice still works.')).toBeOnTheScreen();
  if (kind === 'sound-links') {
    await press('Choose letter ' + readingPilot.sounds.rounds[0]!.answer);
    expect(screen.getByRole('button', { name: 'Next sound link' })).toBeOnTheScreen();
  } else if (kind === 'blend-and-build') {
    await press('Show target word');
    await buildWord(readingPilot.builder.rounds[0]!);
    expect(screen.getByRole('button', { name: 'Next word' })).toBeOnTheScreen();
  } else {
    await press('Explore the question');
    await press(readingPilot.texts.passages[0]!.choices.find(choice => choice.correct)!.text);
    expect(screen.getByRole('button', { name: 'Try the other passage' })).toBeOnTheScreen();
  }
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  mockState.settings.sound = true; mockAudio.error = 'Reference playback unavailable'; mockAudio.isPlaying = true;
  await view.rerender(<ReadingPilot kind={kind} guideId="chase" onBack={back} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Reference playback unavailable');
  await press('Pause voice'); expect(mockAudio.pause).toHaveBeenCalledTimes(1);
  mockAudio.isPlaying = false; mockAudio.isPaused = true;
  await view.rerender(<ReadingPilot kind={kind} guideId="chase" onBack={back} />);
  await press('Resume voice'); expect(mockAudio.resume).toHaveBeenCalledTimes(1);
  const unit = kind === 'sound-links' ? readingPilot.sounds : kind === 'blend-and-build' ? readingPilot.builder : readingPilot.texts;
  await press('Hear instructions'); await press('Hear instructions');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.introCue, 'chase');
  expect(mockAudio.playCue).toHaveBeenCalledTimes(2);
  await press('Back to chapter'); expect(back).toHaveBeenCalledTimes(1);
  mockAudio.stop.mockClear(); await view.unmount(); expect(mockAudio.stop).toHaveBeenCalled();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});
