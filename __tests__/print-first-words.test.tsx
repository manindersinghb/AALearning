import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState, type GuideId } from '../src/data/model';
import { printFirstWords as unit, type PrintFirstWordRound, type WordPictureId } from '../src/data/printFirstWords';
import { ReadingPilot } from '../src/screens/ReadingPilot';
import { EnglishCourseShelf } from '../src/screens/EnglishCourseShelf';

let mockState: AppState;
const mockDispatch = jest.fn();
const mockAudio = { playCue: jest.fn(), stop: jest.fn(), pause: jest.fn(), resume: jest.fn(), isPlaying: false, isPaused: false, error: null as string | null };
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState, dispatch: mockDispatch }) }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => mockAudio }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const closedHelp = 'Word reference and hints are still closed.';
const openedHelp = 'Reference, hint or retry used for this word.';
const beforeHelp = 'Picture matched before opening word help.';
const afterHelp = 'Picture matched after opening help.';
const afterRetry = 'Picture matched after a retry.';

async function choose(round: PrintFirstWordRound, picture: WordPictureId) {
  const position = round.choices.indexOf(picture), description = unit.pictures.find(item => item.id === picture)!.description;
  const name = `Choose picture ${position === 0 ? 'A' : 'B'}: ${description}`;
  await fireEvent.press(screen.queryByRole('button', { name }) ?? screen.getByRole('button', { name: name + ', selected' }));
}
async function match(round: PrintFirstWordRound) {
  await choose(round, round.answer); await press('Check my picture');
}
async function startFresh() {
  await press('Try three words together');
  for (const [index, round] of unit.guided.entries()) {
    await match(round);
    await press(index === unit.guided.length - 1 ? 'Try five fresh words' : 'Next word');
  }
}
function freshRound() {
  const round = unit.freshPool.find(item => screen.queryByText(item.word));
  if (!round) throw new Error('No fresh printed word is visible');
  return round;
}
async function continueFresh(index: number) {
  await press(index === unit.blueprint.length - 1 ? 'Talk about these words' : 'Next word');
}
beforeEach(() => {
  jest.clearAllMocks(); mockState = structuredClone(initialState);
  mockAudio.error = null; mockAudio.isPlaying = false; mockAudio.isPaused = false;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
});

test('the model and three guided words wait for explicit select, check and next actions without automatic narration', async () => {
  await render(<ReadingPilot kind="print-first-words" guideId="doraemon" onBack={jest.fn()} />);
  expect(screen.getByText('See one example')).toBeOnTheScreen();
  expect(screen.getByText(unit.model.word)).toBeOnTheScreen();
  expect(screen.getByText(unit.lines[unit.model.explanationCue]!)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Check my picture' })).not.toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Try three words together');
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  for (const [index, round] of unit.guided.entries()) {
    expect(screen.getByText(`Try together ${index + 1} of ${unit.guided.length}`)).toBeOnTheScreen();
    expect(screen.getAllByText(round.word)).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Check my picture' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Try a different set' })).not.toBeOnTheScreen();
    const played = mockAudio.playCue.mock.calls.length;
    await choose(round, round.answer);
    expect(screen.getByRole('button', { name: 'Check my picture' })).toBeEnabled();
    expect(screen.queryByText(unit.lines[round.correctCue]!)).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
    expect(mockAudio.playCue).toHaveBeenCalledTimes(played);
    await press('Check my picture');
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(round.correctCue, 'doraemon');
    expect(screen.getByText(unit.lines[round.correctCue]!)).toBeOnTheScreen();
    expect(screen.getByText(`Try together ${index + 1} of ${unit.guided.length}`)).toBeOnTheScreen();
    await press(index === unit.guided.length - 1 ? 'Try five fresh words' : 'Next word');
    expect(mockAudio.playCue).toHaveBeenCalledTimes(played + 1);
  }
  expect(screen.getByText('Fresh word 1 of 5')).toBeOnTheScreen();
  expect(screen.getByText(closedHelp)).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('wrong checks give the authored hint, reset retains help and changing a matched picture requires another check', async () => {
  const round = unit.guided[0]!, wrong = round.choices.find(picture => picture !== round.answer)!;
  await render(<ReadingPilot kind="print-first-words" guideId="pip" onBack={jest.fn()} />);
  await press('Try three words together');
  await choose(round, wrong);
  expect(screen.getByText(closedHelp)).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Check my picture');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(round.hintCue, 'pip');
  expect(screen.getByText(unit.lines[round.hintCue]!)).toBeOnTheScreen();
  expect(screen.getByText(openedHelp)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  await press('Reset this word');
  expect(screen.getByText(openedHelp)).toBeOnTheScreen();
  expect(screen.queryByText(unit.lines[round.hintCue]!)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my picture' })).toBeDisabled();
  await match(round); await choose(round, wrong);
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  expect(screen.queryByText(unit.lines[round.correctCue]!)).not.toBeOnTheScreen();
  await choose(round, round.answer);
  expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
  await press('Check my picture'); await press('Next word');
  expect(screen.getByText(unit.guided[1]!.word)).toBeOnTheScreen();
  expect(screen.getByText(closedHelp)).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test.each(['word reference', 'hint', 'example', 'grown-up guide', 'wrong check'])('%s marks the fresh attempt as supported, survives reset and clears for the next word', async support => {
  await render(<ReadingPilot kind="print-first-words" guideId="princess" onBack={jest.fn()} />);
  await startFresh(); const round = freshRound();
  if (support === 'word reference') {
    await press('Hear this word'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(round.referenceCue, 'princess');
  } else if (support === 'hint') {
    await press('Show a word hint'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(round.hintCue, 'princess');
  } else if (support === 'example') {
    await press('Show the example'); expect(screen.getByText(unit.lines[unit.model.explanationCue]!)).toBeOnTheScreen();
  } else if (support === 'grown-up guide') {
    await press('Grown-up word guide'); expect(screen.getByText(unit.coachText)).toBeOnTheScreen();
  } else {
    await choose(round, round.choices.find(picture => picture !== round.answer)!); await press('Check my picture');
    expect(screen.getByText(unit.lines[round.hintCue]!)).toBeOnTheScreen();
  }
  expect(screen.getByText(openedHelp)).toBeOnTheScreen();
  await press('Reset this word');
  expect(screen.getByText(round.word)).toBeOnTheScreen();
  expect(screen.getByText(openedHelp)).toBeOnTheScreen();
  await match(round); await press('Next word');
  expect(screen.getByText('Fresh word 2 of 5')).toBeOnTheScreen();
  expect(screen.getByText(closedHelp)).toBeOnTheScreen();
  expect(screen.queryByText(unit.coachText)).not.toBeOnTheScreen();
  expect(screen.queryByText(unit.lines[unit.model.explanationCue]!)).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('five fresh prompts stay fixed through retries and rerenders, then another completed form avoids previous targets where possible', async () => {
  const view = await render(<ReadingPilot kind="print-first-words" guideId="pip" onBack={jest.fn()} />);
  await startFresh(); const forms: PrintFirstWordRound[][] = [];
  for (let form = 0; form < 2; form++) {
    const observed: PrintFirstWordRound[] = [];
    for (let index = 0; index < 5; index++) {
      const round = freshRound(); observed.push(round);
      expect(screen.getByText(`Fresh word ${index + 1} of 5`)).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Try a different set' })).not.toBeOnTheScreen();
      await choose(round, round.choices.find(picture => picture !== round.answer)!); await press('Check my picture');
      await press('Reset this word');
      await view.rerender(<ReadingPilot kind="print-first-words" guideId="pip" onBack={jest.fn()} />);
      expect(freshRound().id).toBe(round.id);
      expect(screen.getByText(`Fresh word ${index + 1} of 5`)).toBeOnTheScreen();
      await match(round); await continueFresh(index);
    }
    forms.push(observed);
    expect(new Set(observed.map(round => round.id)).size).toBe(5);
    expect(observed.map(round => round.vowel)).toEqual(['a', 'a', 'i', 'i', 'o']);
    expect(screen.getByText('Words to talk about')).toBeOnTheScreen();
    expect(screen.getByText('These are picture-choice observations. They do not measure speech or independent reading.')).toBeOnTheScreen();
    expect(screen.getAllByText(afterRetry)).toHaveLength(5);
    for (const round of observed) expect(screen.getByText(round.word)).toBeOnTheScreen();
    if (form === 0) await press('Try a different set');
  }
  const previous = new Set(forms[0]!.map(round => round.id));
  // Four short-a, three short-i and two short-o pool targets allow four new
  // choices; one of the two short-i prompts necessarily repeats.
  expect(forms[1]!.filter(round => previous.has(round.id))).toHaveLength(1);
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('the summary keeps the evidence at each matched check rather than rewriting it when help opens afterward', async () => {
  await render(<ReadingPilot kind="print-first-words" guideId="labrador" onBack={jest.fn()} />);
  await startFresh();
  for (let index = 0; index < 5; index++) {
    const round = freshRound();
    if (index === 0) {
      await press('Hear instructions'); expect(screen.getByText(closedHelp)).toBeOnTheScreen();
      await match(round); await press('Hear this word');
      expect(screen.getByText(openedHelp)).toBeOnTheScreen();
    } else if (index === 1) {
      await press('Show a word hint'); await match(round);
    } else if (index === 2) {
      await choose(round, round.choices.find(picture => picture !== round.answer)!); await press('Check my picture');
      await press('Reset this word'); await match(round);
    } else if (index === 3) {
      await match(round); await press('Grown-up word guide');
      await choose(round, round.answer);
      expect(screen.queryByRole('button', { name: 'Next word' })).not.toBeOnTheScreen();
      await press('Check my picture');
    } else {
      await match(round);
    }
    await continueFresh(index);
  }
  expect(screen.getAllByText(beforeHelp)).toHaveLength(2);
  expect(screen.getAllByText(afterHelp)).toHaveLength(2);
  expect(screen.getAllByText(afterRetry)).toHaveLength(1);
  expect(screen.getByText('These are picture-choice observations. They do not measure speech or independent reading.')).toBeOnTheScreen();
  await press('See the example again');
  expect(screen.getByText('See one example')).toBeOnTheScreen();
  expect(screen.queryByText(beforeHelp)).not.toBeOnTheScreen();
  expect(screen.queryByText(afterRetry)).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
  expect(mockState.recordings).toEqual([]);
});

test.each(['pip', 'labrador', 'chase', 'doraemon', 'princess', 'kpop'] as GuideId[])('%s gets the authored model, whole-word, hint and match cues without automatic word audio', async guideId => {
  await render(<ReadingPilot kind="print-first-words" guideId={guideId} onBack={jest.fn()} />);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Hear this word'); await press('Hear the example'); await press('Try three words together');
  const round = unit.guided[0]!;
  await press('Hear this word'); await press('Show a word hint'); await match(round);
  expect(mockAudio.playCue.mock.calls).toEqual([
    [unit.model.referenceCue, guideId], [unit.model.explanationCue, guideId], [round.referenceCue, guideId], [round.hintCue, guideId], [round.correctCue, guideId],
  ]);
  expect(mockAudio.playCue.mock.calls.every(([cue]) => cue.startsWith('printword:'))).toBe(true);
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('printed choices stay usable muted and after audio failure, with pause, replay and owned cleanup', async () => {
  const back = jest.fn(); mockState.settings.sound = false;
  const view = await render(<ReadingPilot kind="print-first-words" guideId="chase" onBack={back} />);
  expect(screen.getByText('Sound is off. Printed words, pictures and every choice still work with your grown-up.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Hear this word' })).not.toBeOnTheScreen();
  await press('Try three words together'); await press('Show a word hint'); await match(unit.guided[0]!);
  expect(screen.getByRole('button', { name: 'Next word' })).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  mockState.settings.sound = true; mockAudio.error = 'Reference playback unavailable'; mockAudio.isPlaying = true;
  await view.rerender(<ReadingPilot kind="print-first-words" guideId="chase" onBack={back} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Reference playback unavailable');
  await press('Pause voice'); expect(mockAudio.pause).toHaveBeenCalledTimes(1);
  mockAudio.isPlaying = false; mockAudio.isPaused = true;
  await view.rerender(<ReadingPilot kind="print-first-words" guideId="chase" onBack={back} />);
  await press('Resume voice'); expect(mockAudio.resume).toHaveBeenCalledTimes(1);
  await press('Hear instructions'); await press('Hear instructions');
  expect(mockAudio.playCue).toHaveBeenCalledTimes(2);
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.guidedIntroCue, 'chase');
  await press('Back to chapter'); expect(back).toHaveBeenCalledTimes(1);
  mockAudio.stop.mockClear(); await view.unmount(); expect(mockAudio.stop).toHaveBeenCalled();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('changing the actual reading kind or guide discards its local selection, help and phase and stops owned audio', async () => {
  const view = await render(<ReadingPilot kind="print-first-words" guideId="pip" onBack={jest.fn()} />);
  await startFresh(); await choose(freshRound(), freshRound().answer); await press('Hear this word');
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="print-first-words" guideId="princess" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled(); expect(screen.getByText('See one example')).toBeOnTheScreen();
  expect(screen.queryByText(openedHelp)).not.toBeOnTheScreen();
  await press('Try three words together'); await choose(unit.guided[0]!, unit.guided[0]!.answer);
  mockAudio.stop.mockClear();
  await view.rerender(<ReadingPilot kind="more-short-text" guideId="princess" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled(); expect(screen.queryByRole('button', { name: 'Check my picture' })).not.toBeOnTheScreen();
  await view.rerender(<ReadingPilot kind="print-first-words" guideId="princess" onBack={jest.fn()} />);
  expect(screen.getByText('See one example')).toBeOnTheScreen();
  await press('Try three words together');
  expect(screen.getByRole('button', { name: 'Check my picture' })).toBeDisabled();
  expect(screen.getByText(closedHelp)).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('the course shelf clears word practice for a different learner even when both have the same guide and chapter', async () => {
  for (const profile of mockState.profiles) profile.englishCourse = { choices: [{ goalId: 'sounds', startChapterId: 'read-and-match' }] };
  const openActivity = jest.fn();
  const view = await render(<EnglishCourseShelf openActivity={openActivity} />);
  await press('Open chapter: Read and match'); await press(`Start reading: ${unit.title}`);
  await press('Try three words together'); await press('Show a word hint'); await choose(unit.guided[0]!, unit.guided[0]!.answer);
  mockAudio.stop.mockClear(); mockState.activeProfileId = mockState.profiles[1]!.id;
  await view.rerender(<EnglishCourseShelf openActivity={openActivity} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.queryByText('Try together 1 of 3')).not.toBeOnTheScreen();
  await press('Open chapter: Read and match'); await press(`Start reading: ${unit.title}`);
  expect(screen.getByText('See one example')).toBeOnTheScreen(); await press('Try three words together');
  expect(screen.getByRole('button', { name: 'Check my picture' })).toBeDisabled();
  expect(screen.getByText(closedHelp)).toBeOnTheScreen();
  expect(openActivity).not.toHaveBeenCalled(); expect(mockDispatch).not.toHaveBeenCalled();
  expect(mockState.completions).toEqual([]);
});
