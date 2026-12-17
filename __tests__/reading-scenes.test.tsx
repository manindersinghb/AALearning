import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState, type GuideId } from '../src/data/model';
import { readingPilot } from '../src/data/readingPilot';
import { readingScenes } from '../src/data/readingScenes';
import { ReadingPilot } from '../src/screens/ReadingPilot';

let mockState: AppState;
const mockDispatch = jest.fn();
const mockAudio = { playCue: jest.fn(), stop: jest.fn(), pause: jest.fn(), resume: jest.fn(), isPlaying: false, isPaused: false, error: null as string | null };
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState, dispatch: mockDispatch }) }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => mockAudio }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));

const unit = readingScenes.texts, lines = readingScenes.lines;
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const closedSupport = 'Passage reference and hints are still closed.';
const openedSupport = 'Reference or support opened for this passage.';
const answer = (index: number) => unit.passages[index]!.choices.find(choice => choice.correct)!;
const continuation = (index: number) => index === unit.passages.length - 1 ? 'Read the scenes again' : 'Next passage';

async function finishPassage(index: number) {
  await press('Explore the question');
  await press(answer(index).text);
  await press(continuation(index));
}

beforeEach(() => {
  jest.clearAllMocks(); mockState = structuredClone(initialState);
  mockAudio.error = null; mockAudio.isPlaying = false; mockAudio.isPaused = false;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
});

test('three printed scenes use location, event order and joined-subject questions, with targeted retry and explicit continuation', async () => {
  await render(<ReadingPilot kind="scene-texts" guideId="doraemon" onBack={jest.fn()} />);
  expect(screen.getByText(unit.objective)).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  const expected = [
    ['Where did the cat sit?', 'on Sam'],
    ['What did Dan get last?', 'a map'],
    ['Who can dig in the last sentence?', 'Pam and Tim'],
  ];
  for (const [index, passage] of unit.passages.entries()) {
    expect(screen.getByText(passage.text)).toBeOnTheScreen();
    expect(screen.getByText(closedSupport)).toBeOnTheScreen();
    expect(screen.queryByText(expected[index]![0]!)).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: continuation(index) })).not.toBeOnTheScreen();
    await press('Explore the question');
    expect(screen.getByText(expected[index]![0]!)).toBeOnTheScreen();
    await press('Hear the question');
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(passage.questionCue, 'doraemon');
    expect(screen.getByText(closedSupport)).toBeOnTheScreen();
    const wrong = passage.choices.find(choice => !choice.correct)!;
    await press(wrong.text);
    expect(screen.getByText(lines[wrong.feedbackCue]!)).toBeOnTheScreen();
    expect(screen.getByText(openedSupport)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: continuation(index) })).not.toBeOnTheScreen();
    await press(expected[index]![1]!);
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(answer(index).feedbackCue, 'doraemon');
    expect(screen.getByText(lines[answer(index).feedbackCue]!)).toBeOnTheScreen();
    expect(screen.getByText('Tell or act out a different little scene with your grown-up.')).toBeOnTheScreen();
    expect(screen.getByText(passage.text)).toBeOnTheScreen();
    await press(continuation(index));
  }
  expect(screen.getByText(unit.passages[0]!.text)).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Explore the question' })).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test.each(['reference', 'hint', 'wrong answer', 'grown-up guide'])('scene %s support survives reset and is cleared only for a different scene', async support => {
  const passage = unit.passages[0]!;
  await render(<ReadingPilot kind="scene-texts" guideId="chase" onBack={jest.fn()} />);
  if (support === 'reference') {
    await press('Hear these lines');
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(passage.referenceCue, 'chase');
  } else if (support === 'hint') {
    await press('Show a reading hint');
    expect(screen.getByText(lines[passage.hintCue]!)).toBeOnTheScreen();
  } else if (support === 'wrong answer') {
    await press('Explore the question'); await press(passage.choices.find(choice => !choice.correct)!.text);
  } else {
    await press('Grown-up sound guide'); expect(screen.getByText(unit.coachText)).toBeOnTheScreen();
  }
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  mockAudio.stop.mockClear();
  await press('Reset this passage');
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(passage.text)).toBeOnTheScreen();
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  expect(screen.queryByText(lines[passage.questionCue]!)).not.toBeOnTheScreen();
  expect(screen.queryByText(lines[passage.hintCue]!)).not.toBeOnTheScreen();
  await finishPassage(0);
  expect(screen.getByText(unit.passages[1]!.text)).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.queryByText(unit.coachText)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Grown-up sound guide' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next passage' })).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test.each(['pip', 'labrador', 'chase', 'doraemon', 'princess', 'kpop'] as GuideId[])('%s routes the current scene reference, question and meaning feedback without changing reading evidence', async guideId => {
  await render(<ReadingPilot kind="scene-texts" guideId={guideId} onBack={jest.fn()} />);
  await finishPassage(0); await finishPassage(1);
  const passage = unit.passages[2]!;
  expect(screen.getByText(passage.text)).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  mockAudio.playCue.mockClear();
  await press('Hear instructions'); await press('Explore the question'); await press('Hear the question');
  await press(answer(2).text);
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(mockAudio.playCue.mock.calls).toEqual([
    [unit.introCue, guideId], [passage.questionCue, guideId], [answer(2).feedbackCue, guideId],
  ]);
  await press('Hear these lines');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(passage.referenceCue, guideId);
  expect(screen.getByText(openedSupport)).toBeOnTheScreen();
  expect(mockAudio.playCue.mock.calls.every(([cue]) => cue.startsWith('scenes:'))).toBe(true);
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('guide and sibling text-unit changes discard a later-scene draft and stop the former owner', async () => {
  const view = await render(<ReadingPilot kind="scene-texts" guideId="pip" onBack={jest.fn()} />);
  await finishPassage(0); await finishPassage(1);
  await press('Grown-up sound guide'); await press('Show a reading hint'); await press('Explore the question');
  await press(answer(2).text);
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="scene-texts" guideId="kpop" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(unit.passages[0]!.text)).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.queryByText(unit.coachText)).not.toBeOnTheScreen();
  expect(screen.queryByText(lines[unit.passages[2]!.hintCue]!)).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next passage' })).not.toBeOnTheScreen();
  await finishPassage(0); await press('Explore the question');
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="short-text" guideId="kpop" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(readingPilot.texts.passages[0]!.text)).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Explore the question' })).toBeOnTheScreen();
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="scene-texts" guideId="kpop" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(unit.passages[0]!.text)).toBeOnTheScreen();
  expect(screen.getByText(closedSupport)).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('scene choices stay usable muted and after a playback error, with owned pause, replay and back cleanup', async () => {
  mockState.settings.sound = false;
  const back = jest.fn();
  const view = await render(<ReadingPilot kind="scene-texts" guideId="labrador" onBack={back} />);
  await finishPassage(0);
  expect(screen.getByText(unit.passages[1]!.text)).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(screen.getByText('Sound is off. Read and use the letters together; every choice still works.')).toBeOnTheScreen();
  mockState.settings.sound = true; mockAudio.error = 'Scene reference unavailable'; mockAudio.isPlaying = true;
  await view.rerender(<ReadingPilot kind="scene-texts" guideId="labrador" onBack={back} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Scene reference unavailable');
  await press('Pause voice'); expect(mockAudio.pause).toHaveBeenCalledTimes(1);
  mockAudio.isPlaying = false; mockAudio.isPaused = true;
  await view.rerender(<ReadingPilot kind="scene-texts" guideId="labrador" onBack={back} />);
  await press('Resume voice'); expect(mockAudio.resume).toHaveBeenCalledTimes(1);
  await press('Hear these lines'); await press('Hear these lines');
  expect(mockAudio.playCue).toHaveBeenCalledTimes(2);
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.passages[1]!.referenceCue, 'labrador');
  await press('Explore the question'); await press(answer(1).text);
  expect(screen.getByRole('button', { name: 'Next passage' })).toBeOnTheScreen();
  await press('Back to chapter'); expect(back).toHaveBeenCalledTimes(1);
  mockAudio.stop.mockClear(); await view.unmount(); expect(mockAudio.stop).toHaveBeenCalled();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});
