import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState, type GuideId } from '../src/data/model';
import { type ReadingBuildRound, type ReadingKind } from '../src/data/readingPilot';
import { readingExtension } from '../src/data/readingExtension';
import { readingNext, readingNextCueText as lines } from '../src/data/readingNext';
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
  for (const letter of round.word) await press(`Add letter ${letter}`);
  await press('Check my word');
}

beforeEach(() => {
  jest.clearAllMocks(); mockState = structuredClone(initialState);
  mockAudio.error = null; mockAudio.isPlaying = false; mockAudio.isPaused = false;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
});

test('three new letter links use the middle of pen and starts of bin and hat, with explicit retry and next actions', async () => {
  const unit = readingNext.sounds;
  await render(<ReadingPilot kind="short-e-links" guideId="doraemon" onBack={jest.fn()} />);
  expect(screen.getByText(unit.objective)).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  for (const text of ['e is in the middle of pen.', 'b is at the start of bin.', 'h is at the start of hat.']) expect(screen.getByText(text)).toBeOnTheScreen();
  for (const grapheme of readingNext.graphemes) {
    expect(screen.getByText(`${grapheme.letter} ${grapheme.capital}`)).toBeOnTheScreen();
    await press(`Whole-word example for ${grapheme.letter}`);
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(grapheme.referenceCue, 'doraemon');
    expect(screen.queryByRole('button', { name: 'Next sound link' })).not.toBeOnTheScreen();
  }
  for (const [index, round] of unit.rounds.entries()) {
    expect(screen.getByText(`Sound link ${index + 1} of 3`)).toBeOnTheScreen();
    expect(screen.getByText(lines[round.promptCue]!)).toBeOnTheScreen();
    await press(`Choose letter ${round.choices.find(letter => letter !== round.answer)!}`);
    expect(screen.getByText(lines[round.hintCue]!)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Next sound link' })).not.toBeOnTheScreen();
    await press(`Choose letter ${round.answer}`);
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(round.correctCue, 'doraemon');
    expect(screen.getByText(lines[round.correctCue]!)).toBeOnTheScreen();
    expect(screen.getByText(`Sound link ${index + 1} of 3`)).toBeOnTheScreen();
    await press(index === 2 ? 'Try sound links again' : 'Next sound link');
  }
  expect(screen.getByText('Sound link 1 of 3')).toBeOnTheScreen();
  expect(screen.queryByText(lines[unit.rounds[2]!.correctCue]!)).not.toBeOnTheScreen();
  expect(AccessibilityInfo.announceForAccessibility).toHaveBeenLastCalledWith('Sound link 1 of 3');
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('every new word is hidden before support and requires its own checked spelling before continuation', async () => {
  const unit = readingNext.builder;
  await render(<ReadingPilot kind="short-e-build" guideId="pip" onBack={jest.fn()} />);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(unit.rounds.map(round => round.word)).toEqual(['hen', 'pen', 'pin', 'bin', 'bit', 'bat', 'hat', 'had']);
  for (const [index, round] of unit.rounds.entries()) {
    expect(screen.getByText(`Build word ${index + 1} of 8`)).toBeOnTheScreen();
    expect(screen.queryByText(`Target word: ${round.word}`)).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Check my word' })).toBeDisabled();
    await press('Hear whole word');
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(round.referenceCue, 'pip');
    expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
    await buildWord(round);
    expect(screen.getByText(`Target word: ${round.word}`)).toBeOnTheScreen();
    expect(screen.getByText(lines[round.correctCue]!)).toBeOnTheScreen();
    expect(screen.getByText('Letters fit the example word')).toBeOnTheScreen();
    expect(screen.getByText(`Build word ${index + 1} of 8`)).toBeOnTheScreen();
    await press(index === 7 ? 'Try word building again' : 'Next word');
    expect(screen.getByText('Your word goes here.')).toBeOnTheScreen();
  }
  expect(screen.getByText('Build word 1 of 8')).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('partial, extra and reversed spellings receive a hint, while removal, undo and reset relock checked words', async () => {
  const round = readingNext.builder.rounds[0]!;
  await render(<ReadingPilot kind="short-e-build" guideId="labrador" onBack={jest.fn()} />);
  await press(`Add letter ${round.word[0]}`);
  expect(screen.getByRole('button', { name: `Add letter ${round.word[0]}` })).toBeDisabled();
  await press('Check my word');
  expect(screen.getByText(lines[round.hintCue]!)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  for (const draft of [[...round.word, round.tiles.find(letter => !round.word.includes(letter))!], [...round.word].reverse()]) {
    await press('Reset letters');
    for (const letter of draft) await press(`Add letter ${letter}`);
    await press('Check my word');
    expect(screen.getByText(lines[round.hintCue]!)).toBeOnTheScreen();
    expect(screen.queryByText('Letters fit the example word')).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  }
  await press('Reset letters'); await buildWord(round);
  await press(`Remove letter ${round.word[1]} at 2`);
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  expect(screen.queryByText('Letters fit the example word')).not.toBeOnTheScreen();
  await press('Undo letter');
  expect(screen.getByRole('button', { name: `Add letter ${round.word.at(-1)}` })).toBeEnabled();
  await press('Reset letters'); await buildWord(round); await press('Reset letters');
  expect(screen.getByText('Your word goes here.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('showing the target or replaying its model never supplies a spelling or advances a round', async () => {
  const round = readingNext.builder.rounds[0]!;
  await render(<ReadingPilot kind="short-e-build" guideId="princess" onBack={jest.fn()} />);
  await press('Show target word');
  expect(screen.getByText(`Target word: ${round.word}`)).toBeOnTheScreen();
  expect(screen.getByText('Your word goes here.')).toBeOnTheScreen();
  await press('Hear whole word'); await press('Hear whole word');
  expect(mockAudio.playCue.mock.calls).toEqual([[round.referenceCue, 'princess'], [round.referenceCue, 'princess']]);
  expect(screen.getByText('Build word 1 of 8')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my word' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('the first passage asks about Pam owning a hat, and the second asks what Ben hid, using their printed clues', async () => {
  const [first, second] = readingNext.texts.passages;
  await render(<ReadingPilot kind="short-e-text" guideId="princess" onBack={jest.fn()} />);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(screen.getByText('Ben had a pen. Pam had a hat. Ben sat.')).toBeOnTheScreen();
  expect(screen.queryByText('Who had a hat?')).not.toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  await press('Explore the question'); await press('Hear the question');
  expect(screen.getByText('Who had a hat?')).toBeOnTheScreen();
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(first!.questionCue, 'princess');
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  await press('Ben');
  expect(screen.getByText(lines[first!.choices.find(choice => !choice.correct)!.feedbackCue]!)).toBeOnTheScreen();
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Try the other passage' })).not.toBeOnTheScreen();
  await press('Pam');
  expect(screen.getByText(lines[first!.choices.find(choice => choice.correct)!.feedbackCue]!)).toBeOnTheScreen();
  expect(screen.getByText(first!.text)).toBeOnTheScreen();
  await press('Try the other passage');
  expect(screen.getByText('Pam hid a hat. Ben hid a pen. Pam sat.')).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.queryByText('What did Ben hide?')).not.toBeOnTheScreen();
  await press('Explore the question'); await press('Hear the question');
  expect(screen.getByText('What did Ben hide?')).toBeOnTheScreen();
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(second!.questionCue, 'princess');
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  await press('a pen');
  expect(screen.getByText(lines[second!.choices.find(choice => choice.correct)!.feedbackCue]!)).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.getByText(second!.text)).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test.each(['reference', 'hint', 'wrong detail', 'grown-up guide'])('%s remains recorded after reset but clears on moving to another passage', async support => {
  const unit = readingNext.texts, first = unit.passages[0]!;
  await render(<ReadingPilot kind="short-e-text" guideId="chase" onBack={jest.fn()} />);
  if (support === 'reference') {
    await press('Hear these lines'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(first.referenceCue, 'chase');
  } else if (support === 'hint') {
    await press('Show a reading hint'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(first.hintCue, 'chase');
  } else if (support === 'wrong detail') {
    await press('Explore the question');
    const wrong = first.choices.find(choice => !choice.correct)!;
    await press(wrong.text); expect(screen.getByText(lines[wrong.feedbackCue]!)).toBeOnTheScreen();
  } else {
    await press('Grown-up sound guide'); expect(screen.getByText(unit.coachText)).toBeOnTheScreen();
  }
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  await press('Reset this passage');
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  expect(screen.queryByText(lines[first.questionCue]!)).not.toBeOnTheScreen();
  await press('Explore the question'); await press(first.choices.find(choice => choice.correct)!.text);
  await press('Try the other passage');
  expect(screen.getByText(unit.passages[1]!.text)).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.queryByText(unit.coachText)).not.toBeOnTheScreen();
  expect(screen.queryByText(lines[first.hintCue]!)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Grown-up sound guide' })).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('a reference opened after a matching detail honestly updates passage support without inventing a spoken result', async () => {
  const passage = readingNext.texts.passages[0]!;
  await render(<ReadingPilot kind="short-e-text" guideId="pip" onBack={jest.fn()} />);
  await press('Explore the question'); await press(passage.choices.find(choice => choice.correct)!.text);
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  await press('Hear these lines');
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Try the other passage' })).toBeOnTheScreen();
  expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test.each(['pip', 'labrador', 'chase', 'doraemon', 'princess', 'kpop'] as GuideId[])('%s requests only this unit whole-word models and feedback', async guideId => {
  const round = readingNext.builder.rounds[0]!, grapheme = readingNext.graphemes.find(item => item.letter === 'e')!;
  await render(<ReadingPilot kind="short-e-build" guideId={guideId} onBack={jest.fn()} />);
  await press('Hear whole word'); await press('Whole-word example for e'); await press('Show a word hint'); await buildWord(round);
  expect(mockAudio.playCue.mock.calls).toEqual([
    [round.referenceCue, guideId], [grapheme.referenceCue, guideId], [round.hintCue, guideId], [round.correctCue, guideId],
  ]);
  expect(mockAudio.playCue.mock.calls.every(([cue]) => cue.startsWith('reading3:'))).toBe(true);
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('guide changes and switching to an earlier reading unit reset the draft and stop the old owned narration', async () => {
  const view = await render(<ReadingPilot kind="short-e-build" guideId="pip" onBack={jest.fn()} />);
  await buildWord(readingNext.builder.rounds[0]!); await press('Next word');
  await press(`Add letter ${readingNext.builder.rounds[1]!.word[0]}`); await press('Show a word hint');
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="short-e-build" guideId="kpop" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText('Build word 1 of 8')).toBeOnTheScreen();
  expect(screen.getByText('Your word goes here.')).toBeOnTheScreen();
  expect(screen.queryByText(lines[readingNext.builder.rounds[1]!.hintCue]!)).not.toBeOnTheScreen();
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="more-blend-and-build" guideId="kpop" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(readingExtension.builder.objective)).toBeOnTheScreen();
  await buildWord(readingExtension.builder.rounds[0]!); await press('Next word');
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="short-e-build" guideId="kpop" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(readingNext.builder.objective)).toBeOnTheScreen();
  expect(screen.getByText('Build word 1 of 8')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test.each(['short-e-links', 'short-e-build', 'short-e-text'] as ReadingKind[])('%s keeps touch practice available while muted or after an audio error, and cleans up on return', async kind => {
  const back = jest.fn(); mockState.settings.sound = false;
  const view = await render(<ReadingPilot kind={kind} guideId="labrador" onBack={back} />);
  if (kind === 'short-e-links') {
    await press(`Choose letter ${readingNext.sounds.rounds[0]!.answer}`);
    expect(screen.getByRole('button', { name: 'Next sound link' })).toBeOnTheScreen();
  } else if (kind === 'short-e-build') {
    await press('Show target word'); await buildWord(readingNext.builder.rounds[0]!);
    expect(screen.getByRole('button', { name: 'Next word' })).toBeOnTheScreen();
  } else {
    await press('Explore the question'); await press(readingNext.texts.passages[0]!.choices.find(choice => choice.correct)!.text);
    expect(screen.getByRole('button', { name: 'Try the other passage' })).toBeOnTheScreen();
  }
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(screen.getByText('Sound is off. Read and use the letters together; every choice still works.')).toBeOnTheScreen();
  mockState.settings.sound = true; mockAudio.error = 'Reference playback unavailable'; mockAudio.isPlaying = true;
  await view.rerender(<ReadingPilot kind={kind} guideId="labrador" onBack={back} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Reference playback unavailable');
  await press('Pause voice'); expect(mockAudio.pause).toHaveBeenCalledTimes(1);
  mockAudio.isPlaying = false; mockAudio.isPaused = true;
  await view.rerender(<ReadingPilot kind={kind} guideId="labrador" onBack={back} />);
  await press('Resume voice'); expect(mockAudio.resume).toHaveBeenCalledTimes(1);
  const unit = kind === 'short-e-links' ? readingNext.sounds : kind === 'short-e-build' ? readingNext.builder : readingNext.texts;
  await press('Hear instructions'); await press('Hear instructions');
  expect(mockAudio.playCue.mock.calls).toEqual([[unit.introCue, 'labrador'], [unit.introCue, 'labrador']]);
  if (kind === 'short-e-links') expect(screen.getByText('Sound link 1 of 3')).toBeOnTheScreen();
  else if (kind === 'short-e-build') expect(screen.getByText(`Target word: ${readingNext.builder.rounds[0]!.word}`)).toBeOnTheScreen();
  else expect(screen.getByText(readingNext.texts.passages[0]!.text)).toBeOnTheScreen();
  await press('Back to chapter'); expect(back).toHaveBeenCalledTimes(1);
  mockAudio.stop.mockClear(); await view.unmount(); expect(mockAudio.stop).toHaveBeenCalled();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});
