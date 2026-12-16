import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState, type GuideId } from '../src/data/model';
import { builtSentence, sentenceWorkshopLessons, type WorkshopTask } from '../src/data/sentenceWorkshop';
import { SentenceWorkshop } from '../src/screens/SentenceWorkshop';

let mockState: AppState;
const mockDispatch = jest.fn();
const mockAudio = { playCue: jest.fn(), stop: jest.fn(), pause: jest.fn(), resume: jest.fn(), isPlaying: false, isPaused: false, error: null as string | null };
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState, dispatch: mockDispatch }) }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => mockAudio }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
async function build(task: WorkshopTask) {
  for (const id of task.acceptedOrders[0]!) await press('Add ' + task.tiles.find(tile => tile.id === id)!.text);
  await press('Check my sentence');
}
beforeEach(() => {
  jest.clearAllMocks(); mockState = structuredClone(initialState);
  mockAudio.error = null; mockAudio.isPlaying = false; mockAudio.isPaused = false;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
});

test.each(sentenceWorkshopLessons)('$title moves through construction, a meaningful follow-up and a different fresh task', async lesson => {
  const view = await render(<SentenceWorkshop lesson={lesson} guideId="doraemon" mode="supported" onBack={jest.fn()} />);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  expect(screen.getByText(lesson.model.sentence)).toBeOnTheScreen();
  await press('Hear this step again');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(lesson.model.narration.cue, 'doraemon');
  await press('Build together');
  expect(screen.queryByText(lesson.practice.explanation.text)).not.toBeOnTheScreen();
  await press('Add ' + lesson.practice.tiles[0]!.text);
  await press('Check my sentence');
  expect(screen.getByText(lesson.practice.hint.text)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Try a fresh sentence' })).not.toBeOnTheScreen();
  await press('Undo word');
  await build(lesson.practice);
  expect(screen.getByText(lesson.practice.explanation.text)).toBeOnTheScreen();
  const follow = lesson.practice.followUp!;
  await press(follow.choices.find(choice => !choice.correct)!.text);
  expect(screen.queryByRole('button', { name: 'Try a fresh sentence' })).not.toBeOnTheScreen();
  await press(follow.choices.find(choice => choice.correct)!.text);
  await press('Try a fresh sentence');
  expect(screen.getByText(lesson.fresh[0]!.prompt.text)).toBeOnTheScreen();
  expect(screen.queryByText(lesson.fresh[0]!.explanation.text)).not.toBeOnTheScreen();
  await build(lesson.fresh[0]!);
  await press('Take it into your day');
  expect(screen.getByText(lesson.conversation.text)).toBeOnTheScreen();
  expect(screen.getByText(builtSentence(lesson.fresh[0]!, lesson.fresh[0]!.acceptedOrders[0]!))).toBeOnTheScreen();
  await press('Hear this step again');
  expect(mockAudio.playCue).toHaveBeenLastCalledWith(lesson.conversation.cue, 'doraemon');
  expect(screen.getByText(/You did not open support for this task/)).toBeOnTheScreen();
  await press('Try another fresh sentence');
  expect(screen.getByText(lesson.fresh[1]!.prompt.text)).toBeOnTheScreen();
  await build(lesson.fresh[1]!);
  await press('Undo word');
  expect(screen.queryByText('Sentence fits')).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Take it into your day' })).not.toBeOnTheScreen();
  expect(mockDispatch).not.toHaveBeenCalled(); expect(mockState.completions).toEqual([]);
  await view.unmount(); expect(mockAudio.stop).toHaveBeenCalled();
});

test('fresh challenge support stays honest after hint, example and word reset; changing the variant resets its draft', async () => {
  const lesson = sentenceWorkshopLessons[0]!;
  await render(<SentenceWorkshop lesson={lesson} guideId="princess" mode="challenge" onBack={jest.fn()} />);
  expect(screen.queryByText(lesson.model.sentence)).not.toBeOnTheScreen();
  expect(screen.getByText(lesson.fresh[0]!.prompt.text)).toBeOnTheScreen();
  await press('See an example');
  expect(screen.getByText(lesson.model.sentence)).toBeOnTheScreen();
  await press('Show a hint'); await press('Reset words'); await build(lesson.fresh[0]!);
  await press('Take it into your day');
  expect(screen.getByText(/You used support on this fresh task/)).toBeOnTheScreen();
  await press('Try another fresh sentence');
  expect(screen.queryByText(lesson.model.sentence)).not.toBeOnTheScreen();
  expect(screen.getByText('Your sentence goes here.')).toBeOnTheScreen();
});

test.each(['pip','labrador','chase','doraemon','princess','kpop'] as GuideId[])('%s receives its exact authored prompt, hint and feedback cues', async guideId => {
  const lesson = sentenceWorkshopLessons[1]!;
  await render(<SentenceWorkshop lesson={lesson} guideId={guideId} mode="challenge" onBack={jest.fn()} />);
  await press('Hear this step again'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(lesson.fresh[0]!.prompt.cue, guideId);
  await press('Show a hint'); expect(mockAudio.playCue).toHaveBeenLastCalledWith(lesson.fresh[0]!.hint.cue, guideId);
  await build(lesson.fresh[0]!); expect(mockAudio.playCue).toHaveBeenLastCalledWith(lesson.fresh[0]!.explanation.cue, guideId);
});

test('muted and failed playback leave every tile usable, with pause/resume and owned cleanup', async () => {
  const lesson = sentenceWorkshopLessons[2]!; const back = jest.fn();
  mockState.settings.sound = false;
  const view = await render(<SentenceWorkshop lesson={lesson} guideId="chase" mode="challenge" onBack={back} />);
  await press('Show a hint'); await build(lesson.fresh[0]!);
  expect(mockAudio.playCue).not.toHaveBeenCalled();
  mockState.settings.sound = true; mockAudio.error = 'Playback unavailable'; mockAudio.isPlaying = true;
  await view.rerender(<SentenceWorkshop lesson={lesson} guideId="chase" mode="challenge" onBack={back} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Playback unavailable');
  await press('Pause voice'); expect(mockAudio.pause).toHaveBeenCalled();
  mockAudio.isPlaying = false; mockAudio.isPaused = true;
  await view.rerender(<SentenceWorkshop lesson={lesson} guideId="chase" mode="challenge" onBack={back} />);
  await press('Resume voice'); expect(mockAudio.resume).toHaveBeenCalled();
  await press('Back to chapter'); expect(back).toHaveBeenCalledTimes(1);
  await view.unmount(); expect(mockDispatch).not.toHaveBeenCalled();
});
