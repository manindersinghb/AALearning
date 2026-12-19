import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState, type GuideId } from '../src/data/model';
import { storyStudio as unit, storyReply, type StoryTurn } from '../src/data/storyStudio';
import { StoryStudio } from '../src/screens/StoryStudio';

let mockState: AppState;
const mockDispatch = jest.fn();
const mockAudio = { playCue: jest.fn(), stop: jest.fn(), pause: jest.fn(), resume: jest.fn(), isPlaying: false, isPaused: false, error: null as string | null };
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState, dispatch: mockDispatch }) }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => mockAudio }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const closed = 'Examples and hints are still closed for this reply.';
const opened = 'Help or a retry used for this reply.';
const beforeHelp = 'Reply checked before opening help.';
const afterHelp = 'Reply checked after opening help.';
const afterRetry = 'Reply checked after a retry.';
const disclaimer = 'These are written-choice observations, not a measure of speech, reading or fluency.';
const addLabel = (text: string) => `Add ${text === '.' ? 'period' : text}`;
const nextLabel = (index: number, guided = false) => index < 2 ? 'Next turn' : guided ? 'Try a new story' : 'Tell it your way';

async function build(turn: StoryTurn, order = turn.acceptedOrders[0]!) {
  for (const id of order) await press(addLabel(turn.tiles.find(tile => tile.id === id)!.text));
}
async function check(turn: StoryTurn, order = turn.acceptedOrders[0]!) {
  await build(turn, order); await press('Check my reply');
}
async function finishFresh(index = 0) {
  for (const [turnIndex, turn] of unit.fresh[index]!.turns.entries()) {
    await check(turn); await press(nextLabel(turnIndex));
  }
}
async function enterGuided() {
  await press('Next example turn'); await press('Next example turn'); await press('Try it together');
}
async function enterTransfer(index: number) {
  for (const turn of unit.fresh[index]!.turns.slice(0, 2)) { await check(turn); await press('Next turn'); }
}

beforeEach(() => {
  jest.clearAllMocks(); mockState = structuredClone(initialState);
  mockAudio.error = null; mockAudio.isPlaying = false; mockAudio.isPaused = false;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
});

test('supported entry is silent and models one story turn at a time with separate story, question and reply playback', async () => {
  await render(<StoryStudio guideId="doraemon" mode="supported" onBack={jest.fn()} />);
  expect(screen.getAllByText(unit.model.story.text).length).toBeGreaterThan(0);
  expect(screen.getByText('Example story: Retell · 1 of 3')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Check my reply' })).not.toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Hear the story'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.model.story.cue, 'doraemon');
  for (const [index, turn] of unit.model.turns.entries()) {
    expect(screen.getByText(turn.prompt.text)).toBeOnTheScreen();
    expect(screen.getByText(turn.response.text)).toBeOnTheScreen();
    await press('Hear the guide'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.prompt.cue, 'doraemon');
    await press('Hear this turn'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.response.cue, 'doraemon');
    if (index < 2) await press('Next example turn');
  }
  expect(screen.queryByRole('button', { name: 'Next example turn' })).not.toBeOnTheScreen();
  await press('Try it together');
  expect(screen.getAllByText(unit.guided.story.text).length).toBeGreaterThan(0);
  expect(screen.getByText(unit.guided.turns[0]!.prompt.text)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('guided retelling, reason and transfer require checked replies and preserve retry observations through reset', async () => {
  await render(<StoryStudio guideId="pip" mode="supported" onBack={jest.fn()} />);
  await enterGuided();
  for (const [index, turn] of unit.guided.turns.entries()) {
    expect(screen.getByText(turn.prompt.text)).toBeOnTheScreen();
    expect(screen.getByText(closed)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
    if (turn.role === 'transfer') {
      expect(screen.getByText(unit.guided.transfer.text)).toBeOnTheScreen();
      await press('Hear the new situation'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.guided.transfer.cue, 'pip');
    } else expect(screen.queryByRole('button', { name: 'Hear the new situation' })).not.toBeOnTheScreen();
    await build(turn, turn.acceptedOrders[0]!.slice(0, -1));
    expect(screen.queryByRole('button', { name: nextLabel(index, true) })).not.toBeOnTheScreen();
    await press('Check my reply');
    expect(screen.getByText(turn.hint.text)).toBeOnTheScreen();
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.hint.cue, 'pip');
    expect(screen.getByText(opened)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: nextLabel(index, true) })).not.toBeOnTheScreen();
    await press('Reset this reply'); expect(screen.getByText(opened)).toBeOnTheScreen();
    await check(turn);
    expect(screen.getByText(turn.explanation.text)).toBeOnTheScreen();
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.explanation.cue, 'pip');
    expect(screen.getAllByText(storyReply(turn, turn.acceptedOrders[0]!)).length).toBeGreaterThan(0);
    await press(nextLabel(index, true));
  }
  expect(screen.getAllByText(unit.fresh[0]!.story.text).length).toBeGreaterThan(0);
  expect(screen.getByText(closed)).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('only explicit navigation presents the next turn; story and prompt replay leave the reply and support unchanged', async () => {
  await render(<StoryStudio guideId="kpop" mode="supported" onBack={jest.fn()} />);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Next example turn');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.model.turns[1]!.prompt.cue, 'kpop');
  await press('Hear the guide');
  expect(screen.getByText(unit.model.turns[1]!.response.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Try it together' })).not.toBeOnTheScreen();
  await press('Next example turn'); await press('Try it together');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.guided.turns[0]!.prompt.cue, 'kpop');
  for (const [index, turn] of unit.guided.turns.entries()) {
    await check(turn); await press(nextLabel(index, true));
    const nextPrompt = index < 2 ? unit.guided.turns[index + 1]!.prompt : unit.fresh[0]!.turns[0]!.prompt;
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(nextPrompt.cue, 'kpop');
  }
  await press('Hear the story'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.fresh[0]!.story.cue, 'kpop');
  await press('Hear this turn'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.fresh[0]!.turns[0]!.prompt.cue, 'kpop');
  await press('Hear instructions'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.intro.cue, 'kpop');
  expect(screen.getByText(closed)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Next turn' })).not.toBeOnTheScreen();
  await finishFresh(); await press('Try another story');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.fresh[1]!.turns[0]!.prompt.cue, 'kpop');
  expect(screen.getAllByText(unit.fresh[1]!.story.text).length).toBeGreaterThan(0);
  expect(screen.getByText(closed)).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('both fresh stories remain stable through rerender and reset, rotating only on the explicit ending action', async () => {
  const view = await render(<StoryStudio guideId="chase" mode="challenge" onBack={jest.fn()} />);
  expect(screen.queryByRole('button', { name: 'Next example turn' })).not.toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  for (const [storyIndex, scenario] of unit.fresh.entries()) {
    expect(screen.getAllByText(scenario.story.text).length).toBeGreaterThan(0);
    for (const [index, turn] of scenario.turns.entries()) {
      expect(screen.getByText(turn.prompt.text)).toBeOnTheScreen();
      expect(screen.getByText(closed)).toBeOnTheScreen();
      const alternative = turn.acceptedOrders.at(-1)!;
      await build(turn, alternative);
      await view.rerender(<StoryStudio guideId="chase" mode="challenge" onBack={jest.fn()} />);
      const currentSituation = turn.role === 'transfer' ? scenario.transfer : scenario.story;
      expect(screen.getAllByText(currentSituation.text).length).toBeGreaterThan(0);
      expect(screen.getAllByText(storyReply(turn, alternative)).length).toBeGreaterThan(0);
      expect(screen.queryByRole('button', { name: nextLabel(index) })).not.toBeOnTheScreen();
      await press('Check my reply');
      expect(screen.getByText(turn.explanation.text)).toBeOnTheScreen();
      await press(nextLabel(index));
    }
    expect(screen.getAllByText(beforeHelp)).toHaveLength(3);
    expect(screen.getByText(disclaimer)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Check my reply' })).not.toBeOnTheScreen();
    await press('Try another story');
    const next = unit.fresh[(storyIndex + 1) % unit.fresh.length]!;
    expect(screen.getAllByText(next.story.text).length).toBeGreaterThan(0);
    expect(screen.getByText(closed)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
    await press('Reset this reply');
    expect(screen.getAllByText(next.story.text).length).toBeGreaterThan(0);
  }
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test.each(['incomplete', 'reversed', 'extra'])('%s retelling stays on the same story and cannot unlock the next turn', async kind => {
  const turn = unit.fresh[0]!.turns[0]!, accepted = turn.acceptedOrders[0]!;
  const acceptedIds = new Set(turn.acceptedOrders.flat());
  const extra = turn.tiles.find(tile => !acceptedIds.has(tile.id))!;
  const bad = kind === 'incomplete' ? accepted.slice(0, -1) : kind === 'reversed' ? [...accepted].reverse() : [...accepted, extra.id];
  await render(<StoryStudio guideId="princess" mode="challenge" onBack={jest.fn()} />);
  await check(turn, bad);
  expect(screen.getByText(turn.prompt.text)).toBeOnTheScreen();
  expect(screen.getByText(turn.hint.text)).toBeOnTheScreen();
  expect(screen.getByText(opened)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next turn' })).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('remove, undo and reset relock a checked reply without silently advancing or erasing help', async () => {
  const turn = unit.fresh[0]!.turns[0]!, order = turn.acceptedOrders[0]!;
  await render(<StoryStudio guideId="pip" mode="challenge" onBack={jest.fn()} />);
  await press('Show a hint'); await check(turn);
  expect(screen.getByRole('button', { name: 'Next turn' })).toBeOnTheScreen();
  const first = turn.tiles.find(tile => tile.id === order[0])!;
  await press(`Remove 1: ${first.text === '.' ? 'period' : first.text}`);
  expect(screen.queryByRole('button', { name: 'Next turn' })).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: addLabel(first.text) })).toBeEnabled();
  await press('Reset this reply'); expect(screen.getByText(opened)).toBeOnTheScreen();
  await check(turn); await press('Undo phrase');
  expect(screen.queryByRole('button', { name: 'Next turn' })).not.toBeOnTheScreen();
  expect(screen.getByText(opened)).toBeOnTheScreen();
  await press('Reset this reply'); expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  expect(screen.getByText(turn.prompt.text)).toBeOnTheScreen();
});

test.each(['hint', 'example', 'grown-up guide', 'retry'])('%s remains observed after word reset and clears on the next task', async support => {
  const turn = unit.fresh[0]!.turns[0]!;
  await render(<StoryStudio guideId="kpop" mode="challenge" onBack={jest.fn()} />);
  if (support === 'hint') await press('Show a hint');
  else if (support === 'example') {
    await press('Show an example');
    expect(screen.getByText(unit.model.turns[0]!.response.text)).toBeOnTheScreen();
    await press('Hear this example'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.model.turns[0]!.response.cue, 'kpop');
  } else if (support === 'grown-up guide') {
    await press('Grown-up story guide'); expect(screen.getByText(unit.adultSupport)).toBeOnTheScreen();
  } else await check(turn, turn.acceptedOrders[0]!.slice(0, -1));
  expect(screen.getByText(opened)).toBeOnTheScreen();
  await press('Reset this reply'); expect(screen.getByText(opened)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  await check(turn); await press('Next turn');
  expect(screen.getByText(closed)).toBeOnTheScreen();
  expect(screen.queryByText(unit.adultSupport)).not.toBeOnTheScreen();
  expect(screen.queryByText(unit.model.turns[0]!.response.text)).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('ending observations use help at the successful check, preserve retries, and distinguish written choices from spoken or reading evidence', async () => {
  const turns = unit.fresh[0]!.turns;
  await render(<StoryStudio guideId="pip" mode="challenge" onBack={jest.fn()} />);
  await check(turns[0]!); await press('Show an example'); await press('Next turn');
  await check(turns[1]!, turns[1]!.acceptedOrders[0]!.slice(0, -1));
  await press('Reset this reply'); await check(turns[1]!); await press('Next turn');
  await press('Grown-up story guide'); await check(turns[2]!); await press('Tell it your way');
  expect(screen.getAllByText(beforeHelp)).toHaveLength(1);
  expect(screen.getAllByText(afterRetry)).toHaveLength(1);
  expect(screen.getAllByText(afterHelp)).toHaveLength(1);
  for (const turn of turns) expect(screen.getAllByText(storyReply(turn, turn.acceptedOrders[0]!)).length).toBeGreaterThan(0);
  expect(screen.getByText(disclaimer)).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('editing and rechecking records newly opened help, while revisiting the model resets the draft', async () => {
  const turns = unit.fresh[0]!.turns, first = turns[0]!;
  await render(<StoryStudio guideId="princess" mode="challenge" onBack={jest.fn()} />);
  await check(first); await press('Show a hint'); await press('Undo phrase');
  await press(addLabel(first.tiles.find(tile => tile.id === first.acceptedOrders[0]!.at(-1))!.text));
  await press('Check my reply'); await press('Next turn');
  for (const [index, turn] of turns.slice(1).entries()) { await check(turn); await press(nextLabel(index + 1)); }
  expect(screen.getAllByText(afterHelp)).toHaveLength(1); expect(screen.getAllByText(beforeHelp)).toHaveLength(2);
  await press('See the example again');
  expect(screen.getByText(unit.model.turns[0]!.response.text)).toBeOnTheScreen();
  await press('Try a new story');
  expect(screen.getAllByText(unit.fresh[0]!.story.text).length).toBeGreaterThan(0);
  expect(screen.getByText(closed)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
});

test.each([0, 1])('fresh story %s accepts both coherent solutions for the changed situation and rejects a crossed reason', async index => {
  await render(<StoryStudio guideId="labrador" mode="challenge" onBack={jest.fn()} />);
  if (index === 1) { await finishFresh(); await press('Try another story'); }
  const scenario = unit.fresh[index]!, turn = scenario.turns[2]!;
  await enterTransfer(index);
  expect(screen.getByText(scenario.transfer.text)).toBeOnTheScreen();
  expect(scenario.transfer.text).not.toEqual(scenario.story.text);
  expect(screen.queryByText(unit.model.turns[2]!.response.text)).not.toBeOnTheScreen();
  await press('Hear the new situation'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(scenario.transfer.cue, 'labrador');
  expect(screen.getByText(closed)).toBeOnTheScreen();
  const [first, second] = turn.acceptedOrders;
  expect(first).toBeDefined(); expect(second).toBeDefined();
  const because = (order: string[]) => order.findIndex(id => turn.tiles.find(tile => tile.id === id)!.text.toLowerCase() === 'because');
  const mixed = [...first!.slice(0, because(first!) + 1), ...second!.slice(because(second!) + 1)];
  expect(turn.acceptedOrders).not.toContainEqual(mixed);
  await check(turn, mixed);
  expect(screen.getByText(turn.hint.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Tell it your way' })).not.toBeOnTheScreen();
  for (const alternative of [first!, second!]) {
    await press('Reset this reply'); await check(turn, alternative);
    expect(screen.getAllByText(storyReply(turn, alternative)).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Tell it your way' })).toBeOnTheScreen();
  }
  await press('Tell it your way');
  expect(screen.getByText(disclaimer)).toBeOnTheScreen(); expect(screen.getAllByText(afterRetry)).toHaveLength(1);
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test.each<GuideId>(['pip', 'labrador', 'chase', 'doraemon', 'princess', 'kpop'])('all %s story, prompt and feedback requests route to that guide without claiming a child spoke', async guideId => {
  const scenario = unit.fresh[0]!, turn = scenario.turns[0]!;
  await render(<StoryStudio guideId={guideId} mode="challenge" onBack={jest.fn()} />);
  await press('Hear the story'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(scenario.story.cue, guideId);
  await press('Hear this turn'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.prompt.cue, guideId);
  expect(screen.getByText(closed)).toBeOnTheScreen();
  await press('Show a hint'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.hint.cue, guideId);
  await check(turn); expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.explanation.cue, guideId);
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('guide and parent-mode changes discard old phrases and help and stop owned narration', async () => {
  const turn = unit.fresh[0]!.turns[0]!;
  const view = await render(<StoryStudio guideId="pip" mode="challenge" onBack={jest.fn()} />);
  await press('Show a hint'); await press('Grown-up story guide'); await build(turn);
  mockAudio.stop.mockClear();
  await view.rerender(<StoryStudio guideId="doraemon" mode="challenge" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled(); expect(screen.getByText(closed)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  expect(screen.queryByText(unit.adultSupport)).not.toBeOnTheScreen(); expect(screen.queryByText(turn.hint.text)).not.toBeOnTheScreen();
  mockAudio.stop.mockClear();
  await view.rerender(<StoryStudio guideId="doraemon" mode="supported" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getAllByText(unit.model.story.text).length).toBeGreaterThan(0);
  expect(screen.getByText(unit.model.turns[0]!.response.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Check my reply' })).not.toBeOnTheScreen();
});

test('muted story choices work through the ending; audio errors, pause/resume and replay preserve choices and cleanup', async () => {
  mockState.settings.sound = false;
  const back = jest.fn(), view = await render(<StoryStudio guideId="labrador" mode="challenge" onBack={back} />);
  await finishFresh(); expect(screen.getByText(disclaimer)).toBeOnTheScreen(); expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Try another story');
  const turn = unit.fresh[1]!.turns[0]!, firstId = turn.acceptedOrders[0]![0]!;
  const firstText = turn.tiles.find(tile => tile.id === firstId)!.text;
  await build(turn, [firstId]);
  mockState.settings.sound = true; mockAudio.error = 'Story audio unavailable'; mockAudio.isPlaying = true;
  await view.rerender(<StoryStudio guideId="labrador" mode="challenge" onBack={back} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Story audio unavailable');
  await press('Pause voice'); expect(mockAudio.pause).toHaveBeenCalledTimes(1);
  mockAudio.isPlaying = false; mockAudio.isPaused = true;
  await view.rerender(<StoryStudio guideId="labrador" mode="challenge" onBack={back} />);
  await press('Resume voice'); expect(mockAudio.resume).toHaveBeenCalledTimes(1);
  await press('Hear this turn'); await press('Hear this turn');
  expect(mockAudio.playCue).toHaveBeenCalledTimes(2);
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.fresh[1]!.turns[0]!.prompt.cue, 'labrador');
  expect(screen.getByRole('button', { name: `Remove 1: ${firstText}` })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: addLabel(firstText) })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Next turn' })).not.toBeOnTheScreen();
  await press('Reset this reply'); await check(turn); expect(screen.getByRole('button', { name: 'Next turn' })).toBeOnTheScreen();
  mockAudio.stop.mockClear(); await press('Back to chapter'); expect(mockAudio.stop).toHaveBeenCalled(); expect(back).toHaveBeenCalledTimes(1);
  mockAudio.stop.mockClear(); await view.unmount(); expect(mockAudio.stop).toHaveBeenCalled();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});
