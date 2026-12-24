import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState, type GuideId } from '../src/data/model';
import { conversationPractice as originalUnit, conversationSentence, type ConversationTurn } from '../src/data/conversationPractice';
import { conversationRepair as unit } from '../src/data/conversationRepair';
import { ConversationPractice } from '../src/screens/ConversationPractice';

let mockState: AppState;
const mockDispatch = jest.fn();
const mockAudio = { playCue: jest.fn(), stop: jest.fn(), pause: jest.fn(), resume: jest.fn(), isPlaying: false, isPaused: false, error: null as string | null };
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState, dispatch: mockDispatch }) }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => mockAudio }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const roleNames = ['Ask a useful question', 'Tell the plan', 'Clear up a mix-up'];
const closed = 'Examples and hints are still closed for this reply.';
const opened = 'Help or a retry used for this reply.';
const beforeHelp = 'Reply checked before opening help.';
const afterHelp = 'Reply checked after opening help.';
const afterRetry = 'Reply checked after a retry.';

async function build(turn: ConversationTurn, order = turn.acceptedOrders[0]!) {
  for (const id of order) { const text = turn.tiles.find(tile => tile.id === id)!.text; await press(`Add ${text === '.' ? 'period' : text}`); }
}
async function check(turn: ConversationTurn, order = turn.acceptedOrders[0]!) {
  await build(turn, order); await press('Check my reply');
}
const nextLabel = (index: number, guided = false) => index < 2 ? 'Next turn' : guided ? 'Try a new scene' : 'Talk it through together';
async function finishFresh(index = 0) {
  for (const [turnIndex, turn] of unit.fresh[index]!.turns.entries()) {
    await check(turn); await press(nextLabel(turnIndex));
  }
}
async function enterGuided() {
  await press('Next example turn'); await press('Next example turn'); await press('Try it together');
}

async function enterScenario(index: number) {
  if (index === -1) await enterGuided();
  else if (index === 1) { await finishFresh(); await press('Try another conversation'); }
}

beforeEach(() => {
  jest.clearAllMocks(); mockState = structuredClone(initialState);
  mockAudio.error = null; mockAudio.isPlaying = false; mockAudio.isPaused = false;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
});

test('support-first models one exchange at a time, with separate guide and example-reply playback before explicit practice', async () => {
  await render(<ConversationPractice lessonId="check-plan-repair" guideId="doraemon" mode="supported" onBack={jest.fn()} />);
  expect(screen.getByText(unit.model.context)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Check my reply' })).not.toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  for (const [index, turn] of unit.model.turns.entries()) {
    expect(screen.getByText(turn.prompt.text)).toBeOnTheScreen();
    expect(screen.getByText(turn.response.text)).toBeOnTheScreen();
    await press('Hear the guide'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.prompt.cue, 'doraemon');
    await press('Hear this turn'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.response.cue, 'doraemon');
    if (index < 2) await press('Next example turn');
  }
  expect(screen.queryByRole('button', { name: 'Next example turn' })).not.toBeOnTheScreen();
  await press('Try it together');
  expect(screen.getByText(unit.guided.context.text)).toBeOnTheScreen();
  expect(screen.getByText(unit.guided.turns[0]!.prompt.text)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('guided questions, ordered plans and message repairs require a checked reply and give useful help for incomplete attempts', async () => {
  await render(<ConversationPractice lessonId="check-plan-repair" guideId="pip" mode="supported" onBack={jest.fn()} />);
  await enterGuided();
  for (const [index, turn] of unit.guided.turns.entries()) {
    expect(screen.getByText(turn.prompt.text)).toBeOnTheScreen();
    expect(screen.getByText(roleNames[index]!)).toBeOnTheScreen();
    expect(screen.getByText(closed)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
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
    expect(screen.getByText(conversationSentence(turn, turn.acceptedOrders[0]!))).toBeOnTheScreen();
    await press(nextLabel(index, true));
  }
  expect(screen.getByText(unit.fresh[0]!.context.text)).toBeOnTheScreen();
  expect(screen.getByText(closed)).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('explicit navigation narrates the next guide prompt while replay leaves the current reply and help status unchanged', async () => {
  await render(<ConversationPractice lessonId="check-plan-repair" guideId="kpop" mode="supported" onBack={jest.fn()} />);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Next example turn');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.model.turns[1]!.prompt.cue, 'kpop');
  expect(screen.getByText(unit.model.turns[1]!.response.text)).toBeOnTheScreen();
  await press('Hear the guide');
  expect(screen.getByText(unit.model.turns[1]!.response.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Try it together' })).not.toBeOnTheScreen();
  await press('Next example turn');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.model.turns[2]!.prompt.cue, 'kpop');
  await press('Try it together');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.guided.turns[0]!.prompt.cue, 'kpop');
  for (const [index, turn] of unit.guided.turns.entries()) {
    expect(screen.getByText(closed)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
    await check(turn); await press(nextLabel(index, true));
    const nextPrompt = index < 2 ? unit.guided.turns[index + 1]!.prompt : unit.fresh[0]!.turns[0]!.prompt;
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(nextPrompt.cue, 'kpop');
  }
  expect(screen.getByText(unit.fresh[0]!.context.text)).toBeOnTheScreen();
  await press('Hear this turn');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.fresh[0]!.turns[0]!.prompt.cue, 'kpop');
  expect(screen.getByText(closed)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Next turn' })).not.toBeOnTheScreen();
  await finishFresh(); await press('Try another conversation');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.fresh[1]!.turns[0]!.prompt.cue, 'kpop');
  expect(screen.getByText(unit.fresh[1]!.context.text)).toBeOnTheScreen();
  expect(screen.getByText(closed)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('both fresh scenes keep their actual replies stable through rerenders, then rotate only on the explicit ending action', async () => {
  const view = await render(<ConversationPractice lessonId="check-plan-repair" guideId="chase" mode="challenge" onBack={jest.fn()} />);
  expect(screen.queryByRole('button', { name: 'Next example turn' })).not.toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  for (const [sceneIndex, scenario] of unit.fresh.entries()) {
    expect(screen.getByText(scenario.context.text)).toBeOnTheScreen();
    for (const [index, turn] of scenario.turns.entries()) {
      expect(screen.getByText(turn.prompt.text)).toBeOnTheScreen();
      expect(screen.getByText(closed)).toBeOnTheScreen();
      const alternatives = turn.acceptedOrders;
      await build(turn, alternatives.at(-1)!);
      await view.rerender(<ConversationPractice lessonId="check-plan-repair" guideId="chase" mode="challenge" onBack={jest.fn()} />);
      expect(screen.getByText(scenario.context.text)).toBeOnTheScreen();
      expect(screen.getByText(conversationSentence(turn, alternatives.at(-1)!))).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: nextLabel(index) })).not.toBeOnTheScreen();
      await press('Check my reply');
      expect(screen.getByText(turn.explanation.text)).toBeOnTheScreen();
      expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.explanation.cue, 'chase');
      await press(nextLabel(index));
    }
    expect(screen.getAllByText(beforeHelp)).toHaveLength(3);
    expect(screen.getByText('These are written-choice observations, not a measure of speech or fluency.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Check my reply' })).not.toBeOnTheScreen();
    await press('Try another conversation');
    expect(screen.getByText(unit.fresh[(sceneIndex + 1) % unit.fresh.length]!.context.text)).toBeOnTheScreen();
    expect(screen.getByText(closed)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  }
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test.each([
  ['guided green box', -1], ['fresh small folder', 0], ['fresh striped tray', 1],
] as const)('%s accepts both useful questions, all four ordered plans and both ways to repair a message', async (_name, scenarioIndex) => {
  const scenario = scenarioIndex === -1 ? unit.guided : unit.fresh[scenarioIndex]!;
  await render(<ConversationPractice lessonId="check-plan-repair" guideId="pip" mode={scenarioIndex === -1 ? 'supported' : 'challenge'} onBack={jest.fn()} />);
  await enterScenario(scenarioIndex);
  expect(scenario.turns.map(turn => turn.acceptedOrders.length)).toEqual([2, 4, 2]);
  for (const [index, turn] of scenario.turns.entries()) {
    expect(screen.getByText(roleNames[index]!)).toBeOnTheScreen();
    for (const order of turn.acceptedOrders) {
      await check(turn, order);
      expect(screen.getByText(conversationSentence(turn, order))).toBeOnTheScreen();
      expect(screen.getByText(turn.explanation.text)).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: nextLabel(index, scenarioIndex === -1) })).toBeOnTheScreen();
      expect(screen.getByText(turn.prompt.text)).toBeOnTheScreen();
      expect(screen.getByText(closed)).toBeOnTheScreen();
      await press('Reset this reply');
      expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
      expect(screen.queryByRole('button', { name: nextLabel(index, scenarioIndex === -1) })).not.toBeOnTheScreen();
      expect(screen.queryByText(turn.explanation.text)).not.toBeOnTheScreen();
    }
    await check(turn, turn.acceptedOrders.at(-1)!);
    await press(nextLabel(index, scenarioIndex === -1));
  }
  if (scenarioIndex !== -1) {
    expect(screen.getAllByText(beforeHelp)).toHaveLength(3);
    for (const label of roleNames) expect(screen.getByRole('header', { name: label })).toBeOnTheScreen();
  }
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test.each([0, 1])('fresh scene %s rejects reversed action order, reversed repair contrast and a repair missing not', async scenarioIndex => {
  const scenario = unit.fresh[scenarioIndex]!;
  await render(<ConversationPractice lessonId="check-plan-repair" guideId="chase" mode="challenge" onBack={jest.fn()} />);
  await enterScenario(scenarioIndex);
  await check(scenario.turns[0]!); await press('Next turn');
  const plan = scenario.turns[1]!, planOrder = plan.acceptedOrders[0]!;
  await check(plan, [planOrder[0]!, planOrder[3]!, planOrder[2]!, planOrder[1]!]);
  expect(screen.getByText(plan.hint.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next turn' })).not.toBeOnTheScreen();
  await press('Reset this reply'); await check(plan); await press('Next turn');
  const repair = scenario.turns[2]!, repairOrder = repair.acceptedOrders[0]!;
  for (const invalid of [
    [repairOrder[0]!, repairOrder[3]!, repairOrder[2]!, repairOrder[1]!],
    [repairOrder[0]!, repairOrder[1]!, repairOrder[3]!],
  ]) {
    await check(repair, invalid);
    expect(screen.getByText(repair.prompt.text)).toBeOnTheScreen();
    expect(screen.getByText(repair.hint.text)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Talk it through together' })).not.toBeOnTheScreen();
    await press('Reset this reply');
  }
  await check(repair); await press('Talk it through together');
  expect(screen.getAllByText(beforeHelp)).toHaveLength(1);
  expect(screen.getAllByText(afterRetry)).toHaveLength(2);
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test.each(['incomplete', 'reversed', 'extra'])('%s phrase drafts remain on the same turn and do not unlock continuation', async kind => {
  const turn = unit.fresh[0]!.turns[0]!, accepted = turn.acceptedOrders[0]!;
  const acceptedIds = new Set(turn.acceptedOrders.flat());
  const extra = turn.tiles.find(tile => !acceptedIds.has(tile.id))!;
  const bad = kind === 'incomplete' ? accepted.slice(0, -1) : kind === 'reversed' ? [...accepted].reverse() : [...accepted, extra.id];
  await render(<ConversationPractice lessonId="check-plan-repair" guideId="princess" mode="challenge" onBack={jest.fn()} />);
  await check(turn, bad);
  expect(screen.getByText(turn.prompt.text)).toBeOnTheScreen();
  expect(screen.getByText(turn.hint.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next turn' })).not.toBeOnTheScreen();
  await press('Reset this reply'); expect(screen.getByText(opened)).toBeOnTheScreen();
  await check(turn);
  expect(screen.getByRole('button', { name: 'Next turn' })).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('undoing or removing a checked phrase relocks the reply until it is checked again', async () => {
  const turn = unit.fresh[0]!.turns[0]!, accepted = turn.acceptedOrders[0]!;
  await render(<ConversationPractice lessonId="check-plan-repair" guideId="labrador" mode="challenge" onBack={jest.fn()} />);
  await check(turn);
  expect(screen.getByRole('button', { name: 'Next turn' })).toBeOnTheScreen();
  await press('Undo phrase');
  expect(screen.queryByRole('button', { name: 'Next turn' })).not.toBeOnTheScreen();
  expect(screen.queryByText(turn.explanation.text)).not.toBeOnTheScreen();
  const last = turn.tiles.find(tile => tile.id === accepted.at(-1))!;
  await press(`Add ${last.text}`);
  expect(screen.queryByRole('button', { name: 'Next turn' })).not.toBeOnTheScreen();
  await press('Check my reply');
  const first = turn.tiles.find(tile => tile.id === accepted[0])!;
  await press(`Remove 1: ${first.text}`);
  expect(screen.queryByRole('button', { name: 'Next turn' })).not.toBeOnTheScreen();
  await press('Reset this reply'); await check(turn); await press('Next turn');
  expect(screen.getByText(unit.fresh[0]!.turns[1]!.prompt.text)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
});

test.each(['hint', 'example', 'grown-up guide', 'wrong check'])('%s support survives reply reset and is closed for the next turn', async support => {
  const turn = unit.fresh[0]!.turns[0]!;
  await render(<ConversationPractice lessonId="check-plan-repair" guideId="kpop" mode="challenge" onBack={jest.fn()} />);
  if (support === 'hint') await press('Show a hint');
  else if (support === 'example') {
    await press('Show an example');
    expect(screen.getByText(unit.model.turns[0]!.response.text)).toBeOnTheScreen();
    await press('Hear this example');
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.model.turns[0]!.response.cue, 'kpop');
  } else if (support === 'grown-up guide') {
    await press('Grown-up conversation guide'); expect(screen.getByText(unit.coachText)).toBeOnTheScreen();
  } else await check(turn, turn.acceptedOrders[0]!.slice(0, -1));
  expect(screen.getByText(opened)).toBeOnTheScreen();
  await press('Reset this reply');
  expect(screen.getByText(opened)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  await check(turn); await press('Next turn');
  expect(screen.getByText(closed)).toBeOnTheScreen();
  expect(screen.queryByText(unit.coachText)).not.toBeOnTheScreen();
  expect(screen.queryByText(unit.model.turns[0]!.response.text)).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled();
});

test('the ending records help at the successful check, preserves a retry and keeps spoken practice distinct', async () => {
  const turns = unit.fresh[0]!.turns;
  await render(<ConversationPractice lessonId="check-plan-repair" guideId="pip" mode="challenge" onBack={jest.fn()} />);
  await press('Hear this turn'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(turns[0]!.prompt.cue, 'pip');
  await press('Hear the scene'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.fresh[0]!.context.cue, 'pip');
  await press('Hear instructions'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.intro.cue, 'pip');
  expect(screen.getByText(closed)).toBeOnTheScreen();
  await check(turns[0]!); await press('Show a hint'); await press('Next turn');
  await check(turns[1]!, turns[1]!.acceptedOrders[0]!.slice(0, -1));
  await press('Reset this reply'); await check(turns[1]!); await press('Next turn');
  await press('Grown-up conversation guide'); await check(turns[2]!); await press('Talk it through together');
  expect(screen.getAllByText(beforeHelp)).toHaveLength(1);
  expect(screen.getAllByText(afterRetry)).toHaveLength(1);
  expect(screen.getAllByText(afterHelp)).toHaveLength(1);
  for (const turn of turns) expect(screen.getByText(conversationSentence(turn, turn.acceptedOrders[0]!))).toBeOnTheScreen();
  expect(screen.getByText('These are written-choice observations, not a measure of speech or fluency.')).toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('editing and rechecking captures newly opened help without changing the current fresh scene', async () => {
  const turns = unit.fresh[0]!.turns, first = turns[0]!;
  await render(<ConversationPractice lessonId="check-plan-repair" guideId="princess" mode="challenge" onBack={jest.fn()} />);
  await check(first); await press('Show a hint'); await press('Undo phrase');
  const last = first.tiles.find(tile => tile.id === first.acceptedOrders[0]!.at(-1))!;
  await press(`Add ${last.text}`); await press('Check my reply'); await press('Next turn');
  for (const [index, turn] of turns.slice(1).entries()) { await check(turn); await press(nextLabel(index + 1)); }
  expect(screen.getAllByText(afterHelp)).toHaveLength(1);
  expect(screen.getAllByText(beforeHelp)).toHaveLength(2);
  await press('See the example again');
  expect(screen.getByText(unit.model.turns[0]!.response.text)).toBeOnTheScreen();
  await press('Try a new scene');
  expect(screen.getByText(unit.fresh[0]!.context.text)).toBeOnTheScreen();
  expect(screen.getByText(closed)).toBeOnTheScreen();
});

test.each<GuideId>(['pip', 'labrador', 'chase', 'doraemon', 'princess', 'kpop'])('all %s turn and feedback requests use that guide without adding speech or completion evidence', async guideId => {
  await render(<ConversationPractice lessonId="check-plan-repair" guideId={guideId} mode="challenge" onBack={jest.fn()} />);
  for (const [index, turn] of unit.fresh[0]!.turns.entries()) {
    await press('Hear this turn'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.prompt.cue, guideId);
    expect(screen.getByText(closed)).toBeOnTheScreen();
    await press('Show a hint'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.hint.cue, guideId);
    await check(turn); expect(mockAudio.playCue).toHaveBeenLastCalledWith(turn.explanation.cue, guideId);
    await press(nextLabel(index));
  }
  await press('Hear the invitation'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.ending.cue, guideId);
  expect(screen.getAllByText(afterHelp)).toHaveLength(3);
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('guide and parent-mode changes discard the old draft and help, and stop owned narration', async () => {
  const turn = unit.fresh[0]!.turns[0]!;
  const view = await render(<ConversationPractice lessonId="check-plan-repair" guideId="pip" mode="challenge" onBack={jest.fn()} />);
  await press('Show a hint'); await press('Grown-up conversation guide'); await build(turn);
  mockAudio.stop.mockClear();
  await view.rerender(<ConversationPractice lessonId="check-plan-repair" guideId="doraemon" mode="challenge" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(unit.fresh[0]!.context.text)).toBeOnTheScreen();
  expect(screen.getByText(closed)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  expect(screen.queryByText(unit.coachText)).not.toBeOnTheScreen();
  expect(screen.queryByText(turn.hint.text)).not.toBeOnTheScreen();
  mockAudio.stop.mockClear();
  await view.rerender(<ConversationPractice lessonId="check-plan-repair" guideId="doraemon" mode="supported" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(unit.model.context)).toBeOnTheScreen();
  expect(screen.getByText(unit.model.turns[0]!.response.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Check my reply' })).not.toBeOnTheScreen();
});

test('switching between this lesson and the original default discards drafts, checks and help in both directions', async () => {
  const view = await render(<ConversationPractice lessonId="check-plan-repair" guideId="pip" mode="challenge" onBack={jest.fn()} />);
  const newTurn = unit.fresh[0]!.turns[0]!, oldTurn = originalUnit.fresh[0]!.turns[0]!;
  await press('Show a hint'); await press('Show an example'); await press('Grown-up conversation guide'); await check(newTurn);
  mockAudio.stop.mockClear();
  await view.rerender(<ConversationPractice guideId="pip" mode="challenge" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(originalUnit.fresh[0]!.context.text)).toBeOnTheScreen();
  expect(screen.getByText(oldTurn.prompt.text)).toBeOnTheScreen();
  expect(screen.getByText(closed)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Next turn' })).not.toBeOnTheScreen();
  expect(screen.queryByText(newTurn.explanation.text)).not.toBeOnTheScreen();
  expect(screen.queryByText(unit.coachText)).not.toBeOnTheScreen();
  expect(screen.queryByText(unit.model.turns[0]!.response.text)).not.toBeOnTheScreen();
  await press('Show a hint'); await press('Grown-up conversation guide'); await check(oldTurn);
  mockAudio.stop.mockClear();
  await view.rerender(<ConversationPractice lessonId="check-plan-repair" guideId="pip" mode="challenge" onBack={jest.fn()} />);
  expect(mockAudio.stop).toHaveBeenCalled();
  expect(screen.getByText(unit.fresh[0]!.context.text)).toBeOnTheScreen();
  expect(screen.getByText(newTurn.prompt.text)).toBeOnTheScreen();
  expect(screen.getByText(closed)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Next turn' })).not.toBeOnTheScreen();
  expect(screen.queryByText(originalUnit.coachText)).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});

test('named touch phrases have large targets and can be removed and reused without audio or a speech input', async () => {
  mockState.settings.sound = false;
  const turn = unit.fresh[0]!.turns[0]!, first = turn.tiles.find(tile => tile.id === turn.acceptedOrders[0]![0])!;
  await render(<ConversationPractice lessonId="check-plan-repair" guideId="princess" mode="challenge" onBack={jest.fn()} />);
  for (const tile of turn.tiles) {
    const button = screen.getByRole('button', { name: `Add ${tile.text}` });
    expect(button).toHaveStyle({ minHeight: 54, minWidth: 58 });
  }
  for (const name of ['Check my reply', 'Undo phrase', 'Reset this reply', 'Show a hint', 'Show an example', 'Back to chapter']) {
    expect(screen.getByRole('button', { name })).toHaveStyle({ minHeight: 54 });
  }
  await press(`Add ${first.text}`);
  expect(screen.getByRole('button', { name: `Add ${first.text}` })).toBeDisabled();
  await press(`Remove 1: ${first.text}`);
  expect(screen.getByRole('button', { name: `Add ${first.text}` })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Check my reply' })).toBeDisabled();
  await check(turn);
  expect(screen.getByRole('button', { name: 'Next turn' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /record|microphone|speech score|pronunciation score/i })).not.toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled(); expect(mockDispatch).not.toHaveBeenCalled();
});

test('muted conversations remain complete and playback errors preserve choices, with pause/resume, replay and back cleanup', async () => {
  mockState.settings.sound = false;
  const back = jest.fn();
  const view = await render(<ConversationPractice lessonId="check-plan-repair" guideId="labrador" mode="challenge" onBack={back} />);
  await finishFresh();
  expect(screen.getByText('These are written-choice observations, not a measure of speech or fluency.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /record|microphone|speech score|pronunciation score/i })).not.toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Try another conversation');
  mockState.settings.sound = true; mockAudio.error = 'Conversation audio unavailable'; mockAudio.isPlaying = true;
  await view.rerender(<ConversationPractice lessonId="check-plan-repair" guideId="labrador" mode="challenge" onBack={back} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Conversation audio unavailable');
  await press('Pause voice'); expect(mockAudio.pause).toHaveBeenCalledTimes(1);
  mockAudio.isPlaying = false; mockAudio.isPaused = true;
  await view.rerender(<ConversationPractice lessonId="check-plan-repair" guideId="labrador" mode="challenge" onBack={back} />);
  await press('Resume voice'); expect(mockAudio.resume).toHaveBeenCalledTimes(1);
  await press('Hear this turn'); await press('Hear this turn');
  expect(mockAudio.playCue).toHaveBeenCalledTimes(2);
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(unit.fresh[1]!.turns[0]!.prompt.cue, 'labrador');
  await check(unit.fresh[1]!.turns[0]!);
  expect(screen.getByRole('button', { name: 'Next turn' })).toBeOnTheScreen();
  mockAudio.stop.mockClear(); await press('Back to chapter'); expect(mockAudio.stop).toHaveBeenCalled(); expect(back).toHaveBeenCalledTimes(1);
  mockAudio.stop.mockClear(); await view.unmount(); expect(mockAudio.stop).toHaveBeenCalled();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
});
