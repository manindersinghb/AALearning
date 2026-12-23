import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState, type GuideId } from '../src/data/model';
import { type ReadingBuildRound, type ReadingKind } from '../src/data/readingPilot';
import { readingShortU } from '../src/data/readingShortU';
import { readingConsonants, readingConsonantsCueText as lines } from '../src/data/readingConsonants';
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

test('three new letter links use the starts of ram, kit and van, with explicit retry and next actions', async () => {
  const unit = readingConsonants.sounds;
  await render(<ReadingPilot kind="r-k-v-links" guideId="doraemon" onBack={jest.fn()} />);
  expect(screen.getByText(unit.objective)).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  for (const text of ['r is at the start of ram.', 'k is at the start of kit.', 'v is at the start of van.']) expect(screen.getByText(text)).toBeOnTheScreen();
  for (const grapheme of readingConsonants.graphemes) {
    expect(screen.getByText(`${grapheme.letter} ${grapheme.capital}`)).toBeOnTheScreen();
    await press(`Whole-word example for ${grapheme.letter}`);
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(grapheme.referenceCue, 'doraemon');
    expect(screen.queryByRole('button', { name: 'Next sound link' })).not.toBeOnTheScreen();
  }
  for (const [index, round] of unit.rounds.entries()) {
    expect(screen.getByText(`Sound link ${index + 1} of 3`)).toBeOnTheScreen();
    expect(screen.getByText(lines[round.promptCue]!)).toBeOnTheScreen();
    const visibleChoices = screen.getAllByRole('button', { name: /^Choose letter / });
    expect(visibleChoices[[1, 2, 0][index]!]!.props.accessibilityLabel).toBe(`Choose letter ${['r', 'k', 'v'][index]}`);
    if (index === 1) expect(screen.queryByRole('button', { name: 'Choose letter c' })).not.toBeOnTheScreen();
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

test('changing a matching sound choice to a different letter relocks continuation instead of keeping the earlier success', async () => {
  const round = readingConsonants.sounds.rounds[0]!;
  await render(<ReadingPilot kind="r-k-v-links" guideId="pip" onBack={jest.fn()} />);
  await press(`Choose letter ${round.answer}`);
  expect(screen.getByRole('button', { name: 'Next sound link' })).toBeOnTheScreen();
  await press(`Choose letter ${round.choices.find(letter => letter !== round.answer)!}`);
  expect(screen.queryByRole('button', { name: 'Next sound link' })).not.toBeOnTheScreen();
  expect(screen.getByText(lines[round.hintCue]!)).toBeOnTheScreen();
  await press(`Choose letter ${round.answer}`); await press('Next sound link');
  expect(screen.getByText('Sound link 2 of 3')).toBeOnTheScreen();
  expect(screen.queryByText(lines[round.correctCue]!)).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('every new word is hidden before support and requires its own checked spelling before continuation', async () => {
  const unit = readingConsonants.builder;
  await render(<ReadingPilot kind="r-k-v-build" guideId="pip" onBack={jest.fn()} />);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(unit.rounds.map(round => round.word)).toEqual(['ram', 'ran', 'van', 'fan', 'fin', 'fit', 'kit', 'kid']);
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
  const round = readingConsonants.builder.rounds[0]!;
  await render(<ReadingPilot kind="r-k-v-build" guideId="labrador" onBack={jest.fn()} />);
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
  const round = readingConsonants.builder.rounds[0]!;
  await render(<ReadingPilot kind="r-k-v-build" guideId="princess" onBack={jest.fn()} />);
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

test('the first passage resolves it to the van, and the second asks what Kim hid, using their printed clues', async () => {
  const [first, second] = readingConsonants.texts.passages;
  await render(<ReadingPilot kind="r-k-v-text" guideId="princess" onBack={jest.fn()} />);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(screen.getByText('Kim had a red van. Rob hid a bag in it. Kim sat.')).toBeOnTheScreen();
  expect(screen.queryByText('Where did Rob hide the bag?')).not.toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  await press('Explore the question'); await press('Hear the question');
  expect(screen.getByText('Where did Rob hide the bag?')).toBeOnTheScreen();
  expect(screen.getAllByRole('button', { name: /^(in a van|on a log)$/ }).map(button => button.props.accessibilityLabel)).toEqual(['in a van', 'on a log']);
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(first!.questionCue, 'princess');
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  await press('on a log');
  expect(screen.getByText(lines[first!.choices.find(choice => !choice.correct)!.feedbackCue]!)).toBeOnTheScreen();
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Try the other passage' })).not.toBeOnTheScreen();
  await press('in a van');
  expect(screen.getByText(lines[first!.choices.find(choice => choice.correct)!.feedbackCue]!)).toHaveTextContent(/Here it means the van\./);
  expect(screen.getByText(first!.text)).toBeOnTheScreen();
  await press('Try the other passage');
  expect(screen.getByText('Rob hid a kit in a van. Kim hid a cap in a bag. Rob sat.')).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.queryByText('What did Kim hide?')).not.toBeOnTheScreen();
  await press('Explore the question'); await press('Hear the question');
  expect(screen.getByText('What did Kim hide?')).toBeOnTheScreen();
  expect(screen.getAllByRole('button', { name: /^(a kit|a cap)$/ }).map(button => button.props.accessibilityLabel)).toEqual(['a kit', 'a cap']);
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(second!.questionCue, 'princess');
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  await press('a cap');
  expect(screen.getByText(lines[second!.choices.find(choice => choice.correct)!.feedbackCue]!)).toHaveTextContent(/Kim hid a cap in a bag\./);
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.getByText(second!.text)).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test.each([0, 1])('passage %i accepts its literal detail without opening support, then relocks if the learner changes the answer', async index => {
  const passages = readingConsonants.texts.passages, passage = passages[index]!;
  await render(<ReadingPilot kind="r-k-v-text" guideId="kpop" onBack={jest.fn()} />);
  if (index === 1) {
    await press('Explore the question');
    await press(passages[0]!.choices.find(choice => choice.correct)!.text);
    await press('Try the other passage');
  }
  expect(screen.getByText(passage.text)).toBeOnTheScreen();
  expect(screen.queryByText(lines[passage.questionCue]!)).not.toBeOnTheScreen();
  expect(mockAudio.playCue.mock.calls.some(([cue]) => cue === passage.referenceCue)).toBe(false);
  await press('Explore the question');
  await press(passage.choices.find(choice => choice.correct)!.text);
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Try the other passage' })).toBeOnTheScreen();
  await press(passage.choices.find(choice => !choice.correct)!.text);
  expect(screen.queryByRole('button', { name: 'Try the other passage' })).not.toBeOnTheScreen();
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  if (index === 1) expect(screen.getByText(lines[passage.choices.find(choice => !choice.correct)!.feedbackCue]!)).toHaveTextContent(/Rob hid a kit, but the question asks about Kim\./);
  await press('Reset this passage');
  expect(screen.queryByText(lines[passage.questionCue]!)).not.toBeOnTheScreen();
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  await press('Explore the question');
  await press(passage.choices.find(choice => choice.correct)!.text);
  expect(screen.getByRole('button', { name: 'Try the other passage' })).toBeOnTheScreen();
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test.each([0, 1].flatMap(index => ['reference', 'hint', 'wrong detail', 'grown-up guide'].map(support => ({ index, support }))))('passage $index: $support remains recorded after reset but clears on moving to another passage', async ({ index, support }) => {
  const unit = readingConsonants.texts, passage = unit.passages[index]!, next = unit.passages[(index + 1) % 2]!;
  await render(<ReadingPilot kind="r-k-v-text" guideId="chase" onBack={jest.fn()} />);
  if (index === 1) {
    await press('Explore the question');
    await press(unit.passages[0]!.choices.find(choice => choice.correct)!.text);
    await press('Try the other passage');
  }
  if (support === 'reference') {
    await press('Hear these lines'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(passage.referenceCue, 'chase');
  } else if (support === 'hint') {
    await press('Show a reading hint'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(passage.hintCue, 'chase');
  } else if (support === 'wrong detail') {
    await press('Explore the question');
    const wrong = passage.choices.find(choice => !choice.correct)!;
    await press(wrong.text); expect(screen.getByText(lines[wrong.feedbackCue]!)).toBeOnTheScreen();
  } else {
    await press('Grown-up sound guide'); expect(screen.getByText(unit.coachText)).toBeOnTheScreen();
  }
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  await press('Reset this passage');
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  expect(screen.queryByText(lines[passage.questionCue]!)).not.toBeOnTheScreen();
  await press('Explore the question'); await press(passage.choices.find(choice => choice.correct)!.text);
  await press('Try the other passage');
  expect(screen.getByText(next.text)).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.queryByText(unit.coachText)).not.toBeOnTheScreen();
  expect(screen.queryByText(lines[passage.hintCue]!)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Grown-up sound guide' })).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('a reference opened after a matching detail honestly updates passage support without inventing a spoken result', async () => {
  const passage = readingConsonants.texts.passages[0]!;
  await render(<ReadingPilot kind="r-k-v-text" guideId="pip" onBack={jest.fn()} />);
  await press('Explore the question'); await press(passage.choices.find(choice => choice.correct)!.text);
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  await press('Hear these lines');
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Try the other passage' })).toBeOnTheScreen();
  expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test.each(['pip', 'labrador', 'chase', 'doraemon', 'princess', 'kpop'] as GuideId[])('%s requests only this unit whole-word models and feedback', async guideId => {
  const round = readingConsonants.builder.rounds[0]!, grapheme = readingConsonants.graphemes.find(item => item.letter === 'r')!;
  await render(<ReadingPilot kind="r-k-v-build" guideId={guideId} onBack={jest.fn()} />);
  await press('Hear whole word'); await press('Whole-word example for r'); await press('Show a word hint'); await buildWord(round);
  expect(mockAudio.playCue.mock.calls).toEqual([
    [round.referenceCue, guideId], [grapheme.referenceCue, guideId], [round.hintCue, guideId], [round.correctCue, guideId],
  ]);
  expect(mockAudio.playCue.mock.calls.every(([cue]) => cue.startsWith('reading5:'))).toBe(true);
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('guide changes and switching to an earlier reading unit reset the draft and stop the old owned narration', async () => {
  const view = await render(<ReadingPilot kind="r-k-v-build" guideId="pip" onBack={jest.fn()} />);
  await buildWord(readingConsonants.builder.rounds[0]!); await press('Next word');
  await press(`Add letter ${readingConsonants.builder.rounds[1]!.word[0]}`); await press('Show a word hint');
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="r-k-v-build" guideId="kpop" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText('Build word 1 of 8')).toBeOnTheScreen();
  expect(screen.getByText('Your word goes here.')).toBeOnTheScreen();
  expect(screen.queryByText(lines[readingConsonants.builder.rounds[1]!.hintCue]!)).not.toBeOnTheScreen();
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="short-u-build" guideId="kpop" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(readingShortU.builder.objective)).toBeOnTheScreen();
  await buildWord(readingShortU.builder.rounds[0]!); await press('Next word');
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="r-k-v-build" guideId="kpop" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(readingConsonants.builder.objective)).toBeOnTheScreen();
  expect(screen.getByText('Build word 1 of 8')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test.each(['r-k-v-links', 'r-k-v-build', 'r-k-v-text'] as ReadingKind[])('%s keeps touch practice available while muted or after an audio error, and cleans up on return', async kind => {
  const back = jest.fn(); mockState.settings.sound = false;
  const view = await render(<ReadingPilot kind={kind} guideId="labrador" onBack={back} />);
  if (kind === 'r-k-v-links') {
    await press(`Choose letter ${readingConsonants.sounds.rounds[0]!.answer}`);
    expect(screen.getByRole('button', { name: 'Next sound link' })).toBeOnTheScreen();
  } else if (kind === 'r-k-v-build') {
    await press('Show target word'); await buildWord(readingConsonants.builder.rounds[0]!);
    expect(screen.getByRole('button', { name: 'Next word' })).toBeOnTheScreen();
  } else {
    await press('Explore the question'); await press(readingConsonants.texts.passages[0]!.choices.find(choice => choice.correct)!.text);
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
  const unit = kind === 'r-k-v-links' ? readingConsonants.sounds : kind === 'r-k-v-build' ? readingConsonants.builder : readingConsonants.texts;
  await press('Hear instructions'); await press('Hear instructions');
  expect(mockAudio.playCue.mock.calls).toEqual([[unit.introCue, 'labrador'], [unit.introCue, 'labrador']]);
  if (kind === 'r-k-v-links') expect(screen.getByText('Sound link 1 of 3')).toBeOnTheScreen();
  else if (kind === 'r-k-v-build') expect(screen.getByText(`Target word: ${readingConsonants.builder.rounds[0]!.word}`)).toBeOnTheScreen();
  else expect(screen.getByText(readingConsonants.texts.passages[0]!.text)).toBeOnTheScreen();
  await press('Back to chapter'); expect(back).toHaveBeenCalledTimes(1);
  mockAudio.stop.mockClear(); await view.unmount(); expect(mockAudio.stop).toHaveBeenCalled();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});
