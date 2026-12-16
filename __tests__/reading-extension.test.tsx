import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState, type GuideId } from '../src/data/model';
import { readingPilot, type ReadingBuildRound, type ReadingKind } from '../src/data/readingPilot';
import { readingExtension, readingExtensionCueText as lines } from '../src/data/readingExtension';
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

test('the next sound unit uses the middle vowel and each new letter with targeted retry and explicit continuation', async () => {
  const unit = readingExtension.sounds;
  await render(<ReadingPilot kind="more-sound-links" guideId="doraemon" onBack={jest.fn()} />);
  expect(screen.getByText(unit.objective)).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(screen.getByText('o is in the middle of pot.')).toBeOnTheScreen();
  for (const grapheme of readingExtension.graphemes) {
    expect(screen.getByText(`${grapheme.letter} ${grapheme.capital}`)).toBeOnTheScreen();
    await press('Whole-word example for ' + grapheme.letter);
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(grapheme.referenceCue, 'doraemon');
  }
  for (const [index, round] of unit.rounds.entries()) {
    expect(screen.getByText(lines[round.promptCue]!)).toBeOnTheScreen();
    expect(screen.getByText(`Sound link ${index + 1} of ${unit.rounds.length}`)).toBeOnTheScreen();
    await press('Choose letter ' + round.choices.find(letter => letter !== round.answer)!);
    expect(screen.getByText(lines[round.hintCue]!)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Next sound link' })).not.toBeOnTheScreen();
    await press('Choose letter ' + round.answer);
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(round.correctCue, 'doraemon');
    expect(screen.getByText(lines[round.correctCue]!)).toBeOnTheScreen();
    await press(index === unit.rounds.length - 1 ? 'Try sound links again' : 'Next sound link');
  }
  expect(screen.getByText('Sound link 1 of 4')).toBeOnTheScreen();
  expect(screen.queryByText(lines[unit.rounds.at(-1)!.correctCue]!)).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('all eight extension spellings use their own hidden targets and reset only after explicit continuation', async () => {
  const unit = readingExtension.builder;
  await render(<ReadingPilot kind="more-blend-and-build" guideId="pip" onBack={jest.fn()} />);
  for (const [index, round] of unit.rounds.entries()) {
    expect(screen.getByText(`Build word ${index + 1} of ${unit.rounds.length}`)).toBeOnTheScreen();
    expect(screen.queryByText('Target word: ' + round.word)).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Check my word' })).toBeDisabled();
    await press('Hear whole word');
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(round.referenceCue, 'pip');
    await buildWord(round);
    expect(screen.getByText('Target word: ' + round.word)).toBeOnTheScreen();
    expect(screen.getByText(lines[round.correctCue]!)).toBeOnTheScreen();
    expect(screen.getByText('Letters fit the example word')).toBeOnTheScreen();
    expect(screen.getByText(`Build word ${index + 1} of ${unit.rounds.length}`)).toBeOnTheScreen();
    await press(index === unit.rounds.length - 1 ? 'Try word building again' : 'Next word');
    expect(screen.getByText('Your word goes here.')).toBeOnTheScreen();
  }
  expect(screen.getByText('Build word 1 of 8')).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('extension spelling rejects incomplete, extra and reordered letters, and edits relock an accepted word', async () => {
  const round = readingExtension.builder.rounds[0]!;
  await render(<ReadingPilot kind="more-blend-and-build" guideId="labrador" onBack={jest.fn()} />);
  await press('Add letter ' + round.word[0]!); await press('Check my word');
  expect(screen.getByText(lines[round.hintCue]!)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  await press('Reset letters');
  for (const letter of [...round.word, round.tiles.find(letter => !round.word.includes(letter))!]) await press('Add letter ' + letter);
  await press('Check my word');
  expect(screen.queryByText('Letters fit the example word')).not.toBeOnTheScreen();
  await press('Reset letters');
  for (const letter of [...round.word].reverse()) await press('Add letter ' + letter);
  await press('Check my word');
  expect(screen.getByText(lines[round.hintCue]!)).toBeOnTheScreen();
  await press('Reset letters'); await buildWord(round);
  await press(`Remove letter ${round.word[1]} at 2`);
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  expect(screen.queryByText('Letters fit the example word')).not.toBeOnTheScreen();
  await press('Undo letter');
  expect(screen.getByRole('button', { name: 'Add letter ' + round.word.at(-1)! })).toBeEnabled();
  await press('Reset letters'); await buildWord(round);
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('extension passages connect the named person to the action, without treating question narration as a read-aloud', async () => {
  await render(<ReadingPilot kind="more-short-text" guideId="princess" onBack={jest.fn()} />);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  for (const [index, passage] of readingExtension.texts.passages.entries()) {
    expect(screen.getByText(passage.text)).toBeOnTheScreen();
    expect(screen.getByText(closedSupport)).toBeOnTheScreen();
    expect(screen.queryByText(lines[passage.questionCue]!)).not.toBeOnTheScreen();
    await press('Explore the question'); await press('Hear the question');
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(passage.questionCue, 'princess');
    expect(screen.getByText(closedSupport)).toBeOnTheScreen();
    await press(passage.choices.find(choice => choice.correct)!.text);
    expect(screen.getByText(lines[passage.choices.find(choice => choice.correct)!.feedbackCue]!)).toBeOnTheScreen();
    expect(screen.getByText(closedSupport)).toBeOnTheScreen();
    expect(screen.getByText(passage.text)).toBeOnTheScreen();
    if (index < readingExtension.texts.passages.length - 1) await press('Try the other passage');
  }
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test.each(['reference', 'hint', 'wrong action match', 'grown-up guide'])('extension %s is retained through reset and cleared for a different passage', async support => {
  const unit = readingExtension.texts, passage = unit.passages[0]!;
  await render(<ReadingPilot kind="more-short-text" guideId="chase" onBack={jest.fn()} />);
  if (support === 'reference') {
    await press('Hear these lines'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(passage.referenceCue, 'chase');
  } else if (support === 'hint') {
    await press('Show a reading hint'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(passage.hintCue, 'chase');
  } else if (support === 'wrong action match') {
    await press('Explore the question');
    const wrong = passage.choices.find(choice => !choice.correct)!;
    await press(wrong.text); expect(screen.getByText(lines[wrong.feedbackCue]!)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Try the other passage' })).not.toBeOnTheScreen();
  } else {
    await press('Grown-up sound guide'); expect(screen.getByText(unit.coachText)).toBeOnTheScreen();
  }
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  await press('Reset this passage');
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  await press('Explore the question'); await press(passage.choices.find(choice => choice.correct)!.text);
  await press('Try the other passage');
  expect(screen.getByText(unit.passages[1]!.text)).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.queryByText(unit.coachText)).not.toBeOnTheScreen();
  expect(screen.queryByText(lines[passage.hintCue]!)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Grown-up sound guide' })).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test.each(['pip', 'labrador', 'chase', 'doraemon', 'princess', 'kpop'] as GuideId[])('%s uses only the new unit whole-word and feedback cues', async guideId => {
  const round = readingExtension.builder.rounds[0]!;
  const grapheme = readingExtension.graphemes.find(item => item.letter === 'o')!;
  await render(<ReadingPilot kind="more-blend-and-build" guideId={guideId} onBack={jest.fn()} />);
  await press('Hear whole word'); await press('Whole-word example for o'); await press('Show a word hint'); await buildWord(round);
  expect(mockAudio.playCue.mock.calls).toEqual([
    [round.referenceCue, guideId], [grapheme.referenceCue, guideId], [round.hintCue, guideId], [round.correctCue, guideId],
  ]);
  expect(mockAudio.playCue.mock.calls.every(([cue]) => cue.startsWith('reading2:'))).toBe(true);
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('changing guide or same-family unit resets the task and stops its previous owned audio', async () => {
  const view = await render(<ReadingPilot kind="more-blend-and-build" guideId="pip" onBack={jest.fn()} />);
  await buildWord(readingExtension.builder.rounds[0]!); await press('Next word');
  await press('Add letter ' + readingExtension.builder.rounds[1]!.word[0]!); await press('Show a word hint');
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="more-blend-and-build" guideId="kpop" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText('Build word 1 of 8')).toBeOnTheScreen();
  expect(screen.getByText('Your word goes here.')).toBeOnTheScreen();
  expect(screen.queryByText(lines[readingExtension.builder.rounds[1]!.hintCue]!)).not.toBeOnTheScreen();
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="blend-and-build" guideId="kpop" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(readingPilot.builder.objective)).toBeOnTheScreen();
  expect(screen.getByText('Your word goes here.')).toBeOnTheScreen();
  await buildWord(readingPilot.builder.rounds[0]!); await press('Next word');
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="more-blend-and-build" guideId="kpop" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(readingExtension.builder.objective)).toBeOnTheScreen();
  expect(screen.getByText('Build word 1 of 8')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test.each(['more-sound-links', 'more-blend-and-build', 'more-short-text'] as ReadingKind[])('%s remains usable muted and after an audio error, with replay and cleanup', async kind => {
  const back = jest.fn(); mockState.settings.sound = false;
  const view = await render(<ReadingPilot kind={kind} guideId="labrador" onBack={back} />);
  if (kind === 'more-sound-links') {
    await press('Choose letter ' + readingExtension.sounds.rounds[0]!.answer);
    expect(screen.getByRole('button', { name: 'Next sound link' })).toBeOnTheScreen();
  } else if (kind === 'more-blend-and-build') {
    await press('Show target word'); await buildWord(readingExtension.builder.rounds[0]!);
    expect(screen.getByRole('button', { name: 'Next word' })).toBeOnTheScreen();
  } else {
    await press('Explore the question'); await press(readingExtension.texts.passages[0]!.choices.find(choice => choice.correct)!.text);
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
  const unit = kind === 'more-sound-links' ? readingExtension.sounds : kind === 'more-blend-and-build' ? readingExtension.builder : readingExtension.texts;
  await press('Hear instructions'); await press('Hear instructions');
  expect(mockAudio.playCue).toHaveBeenCalledTimes(2);
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.introCue, 'labrador');
  await press('Back to chapter'); expect(back).toHaveBeenCalledTimes(1);
  mockAudio.stop.mockClear(); await view.unmount(); expect(mockAudio.stop).toHaveBeenCalled();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});
