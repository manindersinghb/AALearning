import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState, type GuideId } from '../src/data/model';
import { builtSentence, type WorkshopTask } from '../src/data/sentenceWorkshop';
import { sentenceCompare as lesson } from '../src/data/sentenceCompare';
import { SentenceWorkshop } from '../src/screens/SentenceWorkshop';

let mockState: AppState;
const mockDispatch = jest.fn();
const mockAudio = { playCue: jest.fn(), stop: jest.fn(), pause: jest.fn(), resume: jest.fn(), isPlaying: false, isPaused: false, error: null as string | null };
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState, dispatch: mockDispatch }) }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => mockAudio }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));

const tasks = [lesson.practice, ...lesson.fresh];
const sentences = [
  'Nia picks the larger bag because it closes.',
  'Ava puts the shorter box under the shelf.',
  'These lighter bags are easier to carry.',
];
const press = async (name: string) => { await fireEvent.press(screen.getByRole('button', { name })); };
const nextButton = (task: WorkshopTask) => task.id === lesson.practice.id ? 'Try a fresh sentence' : 'Take it into your day';
const addLabel = (task: WorkshopTask, id: string) => {
  const tile = task.tiles.find(item => item.id === id)!;
  const copies = task.tiles.filter(item => item.text === tile.text);
  return `Add ${tile.text}${copies.length > 1 ? `, option ${copies.findIndex(item => item.id === id) + 1} of ${copies.length}` : ''}`;
};
async function chooseWords(task: WorkshopTask, order = task.acceptedOrders[0]!) {
  for (const id of order) await press(addLabel(task, id));
}
async function build(task: WorkshopTask, order = task.acceptedOrders[0]!) {
  await chooseWords(task, order); await press('Check my sentence');
}
async function chooseFollowUp(task: WorkshopTask, correct: boolean) {
  const choice = task.followUp!.choices.find(item => item.correct === correct)!;
  await press(choice.text); return choice;
}
async function openTask(task: WorkshopTask, guideId: GuideId = 'doraemon') {
  const view = await render(<SentenceWorkshop lesson={lesson} guideId={guideId} mode={task.id === lesson.practice.id ? 'supported' : 'challenge'} onBack={jest.fn()} />);
  if (task.id === lesson.practice.id) await press('Build together');
  if (task.id === lesson.fresh[1]!.id) await press('Try a different sentence');
  return view;
}
beforeEach(() => {
  jest.clearAllMocks(); mockState = structuredClone(initialState);
  mockAudio.error = null; mockAudio.isPlaying = false; mockAudio.isPaused = false;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
});
afterEach(() => { expect(mockDispatch).not.toHaveBeenCalled(); });

test('the supported route keeps model, guided choice and both fresh applications separate, with meaningful follow-ups before advancing', async () => {
  const before = structuredClone(mockState);
  const view = await render(<SentenceWorkshop lesson={lesson} guideId="doraemon" mode="supported" onBack={jest.fn()} />);
  expect(screen.getByText('Leo picks the longer ribbon because it reaches around the box.')).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: 'Check my sentence' })).not.toBeOnTheScreen();
  await press('Build together');
  expect(screen.getByText(lesson.practice.prompt.text)).toBeOnTheScreen();
  expect(screen.queryByText(lesson.practice.explanation.text)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my sentence' })).toBeDisabled();
  await build(lesson.practice);
  expect(screen.getByText(sentences[0]!)).toBeOnTheScreen();
  expect(screen.getByText(lesson.practice.followUp!.prompt.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Try a fresh sentence' })).not.toBeOnTheScreen();
  const unsupportedReason = await chooseFollowUp(lesson.practice, false);
  expect(screen.getByText(unsupportedReason.feedback.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Try a fresh sentence' })).not.toBeOnTheScreen();
  const closingReason = await chooseFollowUp(lesson.practice, true);
  expect(screen.getByText(closingReason.feedback.text)).toBeOnTheScreen();
  await press('Try a fresh sentence');

  const box = lesson.fresh[0]!;
  expect(screen.getByText(box.prompt.text)).toBeOnTheScreen();
  expect(screen.queryByText(lesson.model.sentence)).not.toBeOnTheScreen();
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  await build(box);
  expect(screen.getByText(sentences[1]!)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Take it into your day' })).not.toBeOnTheScreen();
  const previousGoal = await chooseFollowUp(box, false);
  expect(screen.getByText(previousGoal.feedback.text)).toBeOnTheScreen();
  expect(screen.getByText('Support opened for this task.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Take it into your day' })).not.toBeOnTheScreen();
  await chooseFollowUp(box, true); await press('Take it into your day');
  expect(screen.getByText(sentences[1]!)).toBeOnTheScreen();
  expect(screen.getByText(/You used support on this fresh task/)).toBeOnTheScreen();
  expect(screen.getByText(lesson.conversation.text)).toBeOnTheScreen();

  await press('Try another fresh sentence');
  const bags = lesson.fresh[1]!;
  expect(screen.getByText(bags.prompt.text)).toBeOnTheScreen();
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  expect(screen.queryByText('Support opened for this task.')).not.toBeOnTheScreen();
  await build(bags); await chooseFollowUp(bags, true); await press('Take it into your day');
  expect(screen.getByText(sentences[2]!)).toBeOnTheScreen();
  expect(screen.getByText(/You did not open support for this task/)).toBeOnTheScreen();
  await press('Try another fresh sentence');
  expect(screen.getByText(box.prompt.text)).toBeOnTheScreen();
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  expect(screen.queryByText(box.followUp!.prompt.text)).not.toBeOnTheScreen();
  expect(mockState).toEqual(before);
  await view.unmount(); expect(mockAudio.stop).toHaveBeenCalled();
}, 20000);

test.each(lesson.fresh)('$id challenge starts with its fresh context, and repeated narration neither reveals nor constructs the answer', async task => {
  await openTask(task);
  expect(screen.getByText(task.prompt.text)).toBeOnTheScreen();
  expect(screen.queryByText(lesson.model.sentence)).not.toBeOnTheScreen();
  expect(screen.queryByText(task.explanation.text)).not.toBeOnTheScreen();
  expect(screen.queryByText(task.followUp!.prompt.text)).not.toBeOnTheScreen();
  mockAudio.playCue.mockClear();
  await press('Hear this step again'); await press('Hear this step again');
  expect(mockAudio.playCue).toHaveBeenNthCalledWith(1, task.prompt.cue, 'doraemon');
  expect(mockAudio.playCue).toHaveBeenNthCalledWith(2, task.prompt.cue, 'doraemon');
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my sentence' })).toBeDisabled();
  expect(screen.getByText('Try this task before opening support, if you like.')).toBeOnTheScreen();
});

test.each(tasks)('$id rejects incomplete, reordered and extra-word replies without unlocking its follow-up', async task => {
  await openTask(task);
  const target = task.acceptedOrders[0]!;
  const extra = task.tiles.find(tile => !target.includes(tile.id))!;
  const invalid = [target.slice(0, -1), [...target].reverse(), [...target.slice(0, -1), extra.id, target.at(-1)!]];
  for (const order of invalid) {
    await build(task, order);
    expect(screen.getByText(task.hint.text)).toBeOnTheScreen();
    expect(screen.queryByText('Sentence fits')).not.toBeOnTheScreen();
    expect(screen.queryByText(task.followUp!.prompt.text)).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: nextButton(task) })).not.toBeOnTheScreen();
    await press('Reset words');
    expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  }
});

test.each([
  { task: lesson.practice, replace: 'larger', withId: 'smaller' },
  { task: lesson.practice, replace: 'closes', withId: 'close' },
  { task: lesson.fresh[0]!, replace: 'shorter', withId: 'taller' },
  { task: lesson.fresh[0]!, replace: 'under', withId: 'over' },
  { task: lesson.fresh[1]!, replace: 'lighter', withId: 'heavier' },
  { task: lesson.fresh[1]!, replace: 'are', withId: 'is' },
])('$task.id rejects $withId in place of the context-appropriate $replace comparison or verb', async ({ task, replace, withId }) => {
  await openTask(task);
  await build(task, task.acceptedOrders[0]!.map(id => id === replace ? withId : id));
  expect(screen.getByText(task.hint.text)).toBeOnTheScreen();
  expect(screen.queryByText('Sentence fits')).not.toBeOnTheScreen();
  expect(screen.queryByText(task.followUp!.prompt.text)).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: nextButton(task) })).not.toBeOnTheScreen();
});

test.each([
  ['ava', 'puts', 'the-box', 'shorter', 'box', 'under', 'the-shelf', 'shelf', 'period'],
  ['ava', 'puts', 'the-shelf', 'shorter', 'box', 'under', 'the-box', 'shelf', 'period'],
].map((order, index) => ({ order, index })))('both interchangeable the tiles work in the shorter-box sentence (path $index)', async ({ order }) => {
  const task = lesson.fresh[0]!;
  await openTask(task);
  expect(screen.getByRole('button', { name: 'Add the, option 1 of 2' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Add the, option 2 of 2' })).toBeEnabled();
  await build(task, order);
  expect(screen.getByText('Ava puts the shorter box under the shelf.')).toBeOnTheScreen();
  expect(screen.getByText('Sentence fits')).toBeOnTheScreen();
  await chooseFollowUp(task, true);
  expect(screen.getByRole('button', { name: 'Take it into your day' })).toBeOnTheScreen();
  await press('Remove 3: the');
  expect(screen.queryByText('Sentence fits')).not.toBeOnTheScreen();
  expect(screen.queryByText(task.followUp!.prompt.text)).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Take it into your day' })).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: addLabel(task, order[2]!) })).toBeEnabled();
});

test.each([
  { task: lesson.practice, choices: ['It closes with the book inside.', 'It keeps the book dry.'], correctIndex: 0 },
  { task: lesson.fresh[0]!, choices: ['The shorter box, because it was the answer before.', 'The taller box, because it holds more.'], correctIndex: 1 },
  { task: lesson.fresh[1]!, choices: ['This lighter bag is easier to carry.', 'This lighter bag are easier to carry.'], correctIndex: 0 },
])('$task.id checks the stated reason, changed goal or singular agreement, then relocks after a later wrong choice', async ({ task, choices, correctIndex }) => {
  await openTask(task); await build(task);
  const choiceButtons = screen.getAllByRole('button').filter(button => choices.includes(button.props.accessibilityLabel));
  expect(choiceButtons.map(button => button.props.accessibilityLabel)).toEqual(choices);
  const wrong = task.followUp!.choices.find(choice => choice.text === choices[1 - correctIndex])!;
  const right = task.followUp!.choices.find(choice => choice.text === choices[correctIndex])!;
  await press(wrong.text);
  expect(screen.getByText(wrong.feedback.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: nextButton(task) })).not.toBeOnTheScreen();
  await press(right.text);
  expect(screen.getByText(right.feedback.text)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: nextButton(task) })).toBeOnTheScreen();
  await press(wrong.text);
  expect(screen.queryByRole('button', { name: nextButton(task) })).not.toBeOnTheScreen();
  expect(screen.queryByText(right.feedback.text)).not.toBeOnTheScreen();
  await press(right.text);
  expect(screen.getByRole('button', { name: nextButton(task) })).toBeOnTheScreen();
});

test('editing a checked sentence clears its follow-up selection and requires both checks again', async () => {
  const task = lesson.fresh[0]!;
  await openTask(task); await build(task); await chooseFollowUp(task, true);
  expect(screen.getByRole('button', { name: 'Take it into your day' })).toBeOnTheScreen();
  await press('Undo word');
  expect(screen.queryByText('Sentence fits')).not.toBeOnTheScreen();
  expect(screen.queryByText(task.followUp!.prompt.text)).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Take it into your day' })).not.toBeOnTheScreen();
  await press('Add .'); await press('Check my sentence');
  expect(screen.getByText(task.followUp!.prompt.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Take it into your day' })).not.toBeOnTheScreen();
  await chooseFollowUp(task, true); await press('Take it into your day');
  expect(screen.getByText(/You did not open support for this task/)).toBeOnTheScreen();
});

test.each(lesson.fresh.flatMap(task => ['sentence', 'follow-up'].map(support => ({ task, support }))))('$task.id retains honest $support support history after reset and successful retry', async ({ task, support }) => {
  await openTask(task);
  if (support === 'sentence') await build(task, task.acceptedOrders[0]!.slice(0, -1));
  else { await build(task); await chooseFollowUp(task, false); }
  expect(screen.getByText('Support opened for this task.')).toBeOnTheScreen();
  await press('Reset words');
  expect(screen.queryByText(task.followUp!.prompt.text)).not.toBeOnTheScreen();
  expect(screen.getByText('Support opened for this task.')).toBeOnTheScreen();
  await build(task); await chooseFollowUp(task, true); await press('Take it into your day');
  expect(screen.getByText(/You used support on this fresh task/)).toBeOnTheScreen();
});

test.each(['Show a hint', 'See an example'])('%s after a correct construction reports support without changing its words', async help => {
  const task = lesson.fresh[0]!;
  await openTask(task); await build(task); await chooseFollowUp(task, true);
  await press(help);
  expect(screen.getByText(builtSentence(task, task.acceptedOrders[0]!))).toBeOnTheScreen();
  expect(screen.getByText('Support opened for this task.')).toBeOnTheScreen();
  if (help === 'Show a hint') {
    expect(screen.queryByRole('button', { name: 'Take it into your day' })).not.toBeOnTheScreen();
    await chooseFollowUp(task, true);
  }
  await press('Take it into your day');
  expect(screen.getByText(/You used support on this fresh task/)).toBeOnTheScreen();
});

test('changing the fresh variant clears its example, words, choices and support history', async () => {
  const task = lesson.fresh[0]!;
  await openTask(task); await press('See an example'); await press('Show a hint');
  await build(task); await chooseFollowUp(task, false);
  await press('Try a different sentence');
  expect(screen.getByText(lesson.fresh[1]!.prompt.text)).toBeOnTheScreen();
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  expect(screen.queryByText(lesson.model.sentence)).not.toBeOnTheScreen();
  expect(screen.queryByText(task.followUp!.prompt.text)).not.toBeOnTheScreen();
  expect(screen.queryByText(task.hint.text)).not.toBeOnTheScreen();
  expect(screen.getByText('Try this task before opening support, if you like.')).toBeOnTheScreen();
});

test.each(['pip', 'labrador', 'chase', 'doraemon', 'princess', 'kpop'] as GuideId[])('%s receives all twenty exact compare cues, including retries and ending replay', async guideId => {
  await render(<SentenceWorkshop lesson={lesson} guideId={guideId} mode="supported" onBack={jest.fn()} />);
  await press('Hear this step again'); expect(mockAudio.playCue).toHaveBeenLastCalledWith('compare:model', guideId);
  await press('Build together');
  for (const [index, task] of tasks.entries()) {
    expect(mockAudio.playCue).toHaveBeenLastCalledWith(`compare:${task.id}:prompt`, guideId);
    await press('Show a hint'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(`compare:${task.id}:hint`, guideId);
    await build(task); expect(mockAudio.playCue).toHaveBeenLastCalledWith(`compare:${task.id}:explanation`, guideId);
    await press('Hear the follow-up'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(`compare:${task.id}:followup-prompt`, guideId);
    await chooseFollowUp(task, false); expect(mockAudio.playCue).toHaveBeenLastCalledWith(`compare:${task.id}:followup-retry`, guideId);
    await press('Hear this step again'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(`compare:${task.id}:followup-retry`, guideId);
    await chooseFollowUp(task, true); expect(mockAudio.playCue).toHaveBeenLastCalledWith(`compare:${task.id}:followup-fit`, guideId);
    await press(nextButton(task));
    if (index > 0) {
      expect(mockAudio.playCue).toHaveBeenLastCalledWith('compare:conversation', guideId);
      await press('Hear this step again'); expect(mockAudio.playCue).toHaveBeenLastCalledWith('compare:conversation', guideId);
      if (index < tasks.length - 1) await press('Try another fresh sentence');
    }
  }
  const expectedCues = ['compare:model', 'compare:conversation', ...tasks.flatMap(task =>
    ['prompt', 'hint', 'explanation', 'followup-prompt', 'followup-fit', 'followup-retry'].map(part => `compare:${task.id}:${part}`))];
  expect(new Set(mockAudio.playCue.mock.calls.map(([cue]) => cue))).toEqual(new Set(expectedCues));
  expect(mockAudio.playCue.mock.calls.every(([, guide]) => guide === guideId)).toBe(true);
}, 15000);

test('muted practice completes the guided and both fresh contexts without playback, completion or progress changes', async () => {
  mockState.settings.sound = false;
  const before = structuredClone(mockState);
  await openTask(lesson.practice);
  expect(screen.getByText('Sound is off. Read and build together; every choice still works.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Hear this step again' })).not.toBeOnTheScreen();
  for (const [index, task] of tasks.entries()) {
    await build(task); await chooseFollowUp(task, true); await press(nextButton(task));
    if (index > 0) {
      expect(screen.getByText(lesson.conversation.text)).toBeOnTheScreen();
      if (index < tasks.length - 1) await press('Try another fresh sentence');
    }
  }
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(mockState).toEqual(before);
  expect(screen.queryByRole('button', { name: /record|microphone|complete|unlock|score/i })).not.toBeOnTheScreen();
  expect(screen.queryByText(/pronunciation score|speech score|you mastered|you said|lesson complete/i)).not.toBeOnTheScreen();
});

test('failed playback keeps both checks usable while pause, resume and Back retain audio ownership', async () => {
  const task = lesson.fresh[0]!, back = jest.fn();
  mockAudio.error = 'Playback unavailable'; mockAudio.isPlaying = true;
  const view = await render(<SentenceWorkshop lesson={lesson} guideId="chase" mode="challenge" onBack={back} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Playback unavailable');
  await press('Pause voice'); expect(mockAudio.pause).toHaveBeenCalledTimes(1);
  mockAudio.isPlaying = false; mockAudio.isPaused = true;
  await view.rerender(<SentenceWorkshop lesson={lesson} guideId="chase" mode="challenge" onBack={back} />);
  await press('Resume voice'); expect(mockAudio.resume).toHaveBeenCalledTimes(1);
  await build(task); await chooseFollowUp(task, true);
  expect(screen.getByRole('button', { name: 'Take it into your day' })).toBeOnTheScreen();
  await press('Back to chapter'); expect(back).toHaveBeenCalledTimes(1);
  await view.unmount(); expect(mockAudio.stop).toHaveBeenCalled();
});

test('the keyed guide entry stops old audio and starts with a clean draft for the new guide', async () => {
  const view = await render(<SentenceWorkshop key="chase" lesson={lesson} guideId="chase" mode="challenge" onBack={jest.fn()} />);
  await press('See an example'); await chooseWords(lesson.fresh[0]!, lesson.fresh[0]!.acceptedOrders[0]!.slice(0, 3));
  const stops = mockAudio.stop.mock.calls.length;
  await view.rerender(<SentenceWorkshop key="princess" lesson={lesson} guideId="princess" mode="challenge" onBack={jest.fn()} />);
  expect(mockAudio.stop.mock.calls.length).toBeGreaterThan(stops);
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  expect(screen.queryByText(lesson.model.sentence)).not.toBeOnTheScreen();
  expect(screen.getByText('Try this task before opening support, if you like.')).toBeOnTheScreen();
  await press('Hear this step again'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(lesson.fresh[0]!.prompt.cue, 'princess');
});
