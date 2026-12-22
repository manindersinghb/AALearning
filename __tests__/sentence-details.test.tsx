import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState, type GuideId } from '../src/data/model';
import { builtSentence, type WorkshopTask } from '../src/data/sentenceWorkshop';
import { sentenceDetails as lesson } from '../src/data/sentenceDetails';
import { SentenceWorkshop } from '../src/screens/SentenceWorkshop';

let mockState: AppState;
const mockDispatch = jest.fn();
const mockAudio = { playCue: jest.fn(), stop: jest.fn(), pause: jest.fn(), resume: jest.fn(), isPlaying: false, isPaused: false, error: null as string | null };
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState, dispatch: mockDispatch }) }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => mockAudio }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));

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

test('the complete supported route waits for each sentence and meaningful follow-up before advancing', async () => {
  const before = structuredClone(mockState);
  const view = await render(<SentenceWorkshop lesson={lesson} guideId="doraemon" mode="supported" onBack={jest.fn()} />);
  expect(screen.getByText(lesson.model.sentence)).toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: 'Check my sentence' })).not.toBeOnTheScreen();
  await press('Build together');
  expect(screen.queryByText(lesson.practice.explanation.text)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my sentence' })).toBeDisabled();
  await build(lesson.practice);
  expect(screen.getByText(lesson.practice.followUp!.prompt.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Try a fresh sentence' })).not.toBeOnTheScreen();
  const wrongPlace = await chooseFollowUp(lesson.practice, false);
  expect(screen.getByText(wrongPlace.feedback.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Try a fresh sentence' })).not.toBeOnTheScreen();
  const place = await chooseFollowUp(lesson.practice, true);
  expect(screen.getByText(place.feedback.text)).toBeOnTheScreen();
  await press('Try a fresh sentence');

  const mugs = lesson.fresh[0]!;
  expect(screen.getByText(mugs.prompt.text)).toBeOnTheScreen();
  expect(screen.queryByText(lesson.model.sentence)).not.toBeOnTheScreen();
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  await build(mugs);
  expect(screen.queryByRole('button', { name: 'Take it into your day' })).not.toBeOnTheScreen();
  const wrongNumber = await chooseFollowUp(mugs, false);
  expect(screen.getByText(wrongNumber.feedback.text)).toBeOnTheScreen();
  expect(screen.getByText('Support opened for this task.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Take it into your day' })).not.toBeOnTheScreen();
  await chooseFollowUp(mugs, true); await press('Take it into your day');
  expect(screen.getByText('The two striped mugs are on the tray.')).toBeOnTheScreen();
  expect(screen.getByText(/You used support on this fresh task/)).toBeOnTheScreen();
  expect(screen.getByText(lesson.conversation.text)).toBeOnTheScreen();

  await press('Try another fresh sentence');
  const scarf = lesson.fresh[1]!;
  expect(screen.getByText(scarf.prompt.text)).toBeOnTheScreen();
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  expect(screen.queryByText('Support opened for this task.')).not.toBeOnTheScreen();
  await build(scarf); await chooseFollowUp(scarf, true); await press('Take it into your day');
  expect(screen.getByText('The long red scarf hangs beside the coat.')).toBeOnTheScreen();
  expect(screen.getByText(/You did not open support for this task/)).toBeOnTheScreen();
  await press('Try another fresh sentence');
  expect(screen.getByText(mugs.prompt.text)).toBeOnTheScreen();
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  expect(screen.queryByText(mugs.followUp!.prompt.text)).not.toBeOnTheScreen();
  expect(mockState).toEqual(before);
  await view.unmount(); expect(mockAudio.stop).toHaveBeenCalled();
}, 20000);

test('Fresh challenge starts with its new context, and repeated narration does not reveal or construct an answer', async () => {
  const task = lesson.fresh[0]!;
  await openTask(task);
  expect(screen.getByText(task.prompt.text)).toBeOnTheScreen();
  expect(screen.queryByText(lesson.model.sentence)).not.toBeOnTheScreen();
  expect(screen.queryByText(task.explanation.text)).not.toBeOnTheScreen();
  expect(screen.queryByText(task.followUp!.prompt.text)).not.toBeOnTheScreen();
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  await press('Hear this step again'); await press('Hear this step again');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(task.prompt.cue, 'doraemon');
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Check my sentence' })).toBeDisabled();
  expect(screen.getByText('Try this task before opening support, if you like.')).toBeOnTheScreen();
});

test.each([lesson.practice, ...lesson.fresh])('$id rejects incomplete, reordered and extra-word replies without unlocking its follow-up', async task => {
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
  { task: lesson.practice, replace: 'yellow', withId: 'blue' },
  { task: lesson.practice, replace: 'on', withId: 'under' },
  { task: lesson.fresh[0]!, replace: 'are', withId: 'is' },
  { task: lesson.fresh[1]!, replace: 'long', withId: 'short' },
  { task: lesson.fresh[1]!, replace: 'hangs', withId: 'hang' },
  { task: lesson.fresh[1]!, replace: 'beside', withId: 'under' },
])('$task.id does not accept $withId in place of its stated $replace detail or matching verb', async ({ task, replace, withId }) => {
  await openTask(task);
  await build(task, task.acceptedOrders[0]!.map(id => id === replace ? withId : id));
  expect(screen.getByText(task.hint.text)).toBeOnTheScreen();
  expect(screen.queryByText('Sentence fits')).not.toBeOnTheScreen();
  expect(screen.queryByText(task.followUp!.prompt.text)).not.toBeOnTheScreen();
});

test.each(lesson.practice.acceptedOrders.map((order, index) => ({ order, index })))('both printed-identical the tiles remain distinguishable and accepted (path $index)', async ({ order }) => {
  const task = lesson.practice;
  await openTask(task);
  expect(screen.getByRole('button', { name: 'Add the, option 1 of 2' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Add the, option 2 of 2' })).toBeEnabled();
  await build(task, order);
  expect(screen.getByText('Owen puts the yellow book on the shelf.')).toBeOnTheScreen();
  expect(screen.getByText('Sentence fits')).toBeOnTheScreen();
  const firstThePosition = order.findIndex(id => task.tiles.find(tile => tile.id === id)!.text === 'the');
  await press(`Remove ${firstThePosition + 1}: the`);
  expect(screen.queryByText('Sentence fits')).not.toBeOnTheScreen();
  expect(screen.queryByText(task.followUp!.prompt.text)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: addLabel(task, order[firstThePosition]!) })).toBeEnabled();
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

test('wrong follow-up feedback counts as support even after resetting and rebuilding the fresh sentence', async () => {
  const task = lesson.fresh[0]!;
  await openTask(task); await build(task);
  await chooseFollowUp(task, false);
  expect(screen.getByText('Support opened for this task.')).toBeOnTheScreen();
  await press('Reset words');
  expect(screen.queryByText(task.followUp!.prompt.text)).not.toBeOnTheScreen();
  expect(screen.getByText('Support opened for this task.')).toBeOnTheScreen();
  await build(task); await chooseFollowUp(task, true); await press('Take it into your day');
  expect(screen.getByText(/You used support on this fresh task/)).toBeOnTheScreen();
});

test.each(['Show a hint', 'See an example'])('%s opened after a correct construction is reported without changing its words', async help => {
  const task = lesson.fresh[0]!;
  await openTask(task); await build(task); await chooseFollowUp(task, true);
  await press(help);
  expect(screen.getByText(builtSentence(task, task.acceptedOrders[0]!))).toBeOnTheScreen();
  expect(screen.getByText('Support opened for this task.')).toBeOnTheScreen();
  if (help === 'Show a hint') await chooseFollowUp(task, true);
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

test.each(['pip', 'labrador', 'chase', 'doraemon', 'princess', 'kpop'] as GuideId[])('%s receives the exact details model, task, follow-up and ending routes', async guideId => {
  await render(<SentenceWorkshop lesson={lesson} guideId={guideId} mode="supported" onBack={jest.fn()} />);
  await press('Hear this step again'); expect(mockAudio.playCue).toHaveBeenLastCalledWith('details:model', guideId);
  await press('Build together'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(lesson.practice.prompt.cue, guideId);
  await press('Show a hint'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(lesson.practice.hint.cue, guideId);
  await build(lesson.practice); expect(mockAudio.playCue).toHaveBeenLastCalledWith(lesson.practice.explanation.cue, guideId);
  await press('Hear the follow-up'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(lesson.practice.followUp!.prompt.cue, guideId);
  const guidedAnswer = await chooseFollowUp(lesson.practice, true);
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(guidedAnswer.feedback.cue, guideId);
  await press('Try a fresh sentence');
  const task = lesson.fresh[0]!;
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(task.prompt.cue, guideId);
  await build(task); await press('Hear the follow-up');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(task.followUp!.prompt.cue, guideId);
  const wrong = await chooseFollowUp(task, false);
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(wrong.feedback.cue, guideId);
  await press('Hear this step again');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(wrong.feedback.cue, guideId);
  await chooseFollowUp(task, true); await press('Take it into your day');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(lesson.conversation.cue, guideId);
  await press('Hear this step again'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(lesson.conversation.cue, guideId);
});

test('muted practice completes both fresh contexts with every follow-up and no playback or progress effect', async () => {
  mockState.settings.sound = false;
  const before = structuredClone(mockState);
  await openTask(lesson.fresh[0]!);
  expect(screen.getByText('Sound is off. Read and build together; every choice still works.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Hear this step again' })).not.toBeOnTheScreen();
  for (const [index, task] of lesson.fresh.entries()) {
    await build(task); await chooseFollowUp(task, true); await press('Take it into your day');
    expect(screen.getByText(lesson.conversation.text)).toBeOnTheScreen();
    if (index === 0) await press('Try another fresh sentence');
  }
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(mockState).toEqual(before);
});

test('failed playback leaves sentence and follow-up choices usable while pause, resume and Back retain audio ownership', async () => {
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
