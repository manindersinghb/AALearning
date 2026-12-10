import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { render, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { withRepeat } from 'react-native-reanimated';
import { AppState, initialState } from '../src/data/model';
import { lessonById } from '../src/data/curriculum';
import { QuestionActivity } from '../src/screens/activities/QuestionActivity';
import { StoryActivity } from '../src/screens/activities/StoryActivity';
import { RecapActivity } from '../src/screens/activities/RecapActivity';
import { recapQuestions } from '../src/data/revision';
import { LearningPathOverview, LessonBrowser } from '../src/screens/LearningPaths';
import { ShapePicture } from '../src/ui/ShapePicture';
import { GuideFeedback } from '../src/ui/GuideFeedback';
let mockState: AppState;
const mockPlay = jest.fn();
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState, dispatch: jest.fn(), saveStatus: 'saved', error: null }) }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => ({ play: mockPlay, stop: jest.fn(), isPlaying: false, error: null }) }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));
beforeEach(() => {
  jest.clearAllMocks(); mockState = structuredClone(initialState);
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
});

test('grammar choices permit a retry and record that the completed session is worth revisiting', async () => {
  const completed = jest.fn(); const lesson = lessonById('english-naming-words')!;
  await render(<QuestionActivity lesson={lesson} onComplete={completed} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Choose Jump' }));
  expect(screen.getByText(/try another idea/)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Try the next idea' })).not.toBeOnTheScreen();
  for (const [index, answer] of ['Apple', 'Teacher', 'Park'].entries()) {
    await fireEvent.press(screen.getByRole('button', { name: `Choose ${answer}` }));
    await fireEvent.press(screen.getByRole('button', { name: index < 2 ? 'Try the next idea' : 'A lovely little discovery!' }));
  }
  expect(completed).toHaveBeenCalledWith(true);
});

test('sentence building supports clearing an incorrect order and completing all three sentences', async () => {
  const completed = jest.fn(); const lesson = lessonById('english-sentence-builders')!;
  await render(<QuestionActivity lesson={lesson} onComplete={completed} />);
  for (const token of ['runs.', 'dog', 'The']) await fireEvent.press(screen.getByRole('button', { name: token }));
  await fireEvent.press(screen.getByRole('button', { name: 'Check my sentence' }));
  expect(screen.getByText(/starting with the capital/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Start my sentence again' }));
  for (const [index, tokens] of [['The', 'dog', 'runs.'], ['I', 'like', 'this', 'book.'], ['The', 'flowers', 'are', 'yellow.']].entries()) {
    for (const token of tokens) await fireEvent.press(screen.getByRole('button', { name: token }));
    await fireEvent.press(screen.getByRole('button', { name: 'Check my sentence' }));
    await fireEvent.press(screen.getByRole('button', { name: index < 2 ? 'Try the next idea' : 'A lovely little discovery!' }));
  }
  expect(completed).toHaveBeenCalledWith(true);
});

test('first addition plays its question and completes with the correct concrete answers', async () => {
  const completed = jest.fn();
  await render(<QuestionActivity lesson={lessonById('math-first-addition')!} onComplete={completed} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Hear the question' }));
  expect(mockPlay).toHaveBeenCalledWith('learn-math-first-addition-sum-0');
  for (const [index, answer] of [2, 3, 5].entries()) {
    await fireEvent.press(screen.getByRole('button', { name: `Choose ${answer}` }));
    await fireEvent.press(screen.getByRole('button', { name: index < 2 ? 'Try the next idea' : 'A lovely little discovery!' }));
  }
  expect(completed).toHaveBeenCalledWith(false);
});

test('a new story reads its own page audio and resets the question on each page', async () => {
  const completed = jest.fn();
  await render(<StoryActivity lesson={lessonById('story-sunny-rainy-walk')!} onComplete={completed} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Read this page to me' }));
  expect(mockPlay).toHaveBeenCalledWith('read-story-sunny-rainy-walk-0');
  for (const [index, answer] of ['Rain', 'His grown-up', 'A rainbow'].entries()) {
    await fireEvent.press(screen.getByRole('button', { name: answer }));
    await fireEvent.press(screen.getByRole('button', { name: index < 2 ? 'Turn the page' : 'What a lovely little story!' }));
  }
  expect(completed).toHaveBeenCalledWith(false);
});

test('the shadow show asks for a clue, allows a retry, and finishes all five reasoning pages', async () => {
  const completed = jest.fn();
  const lesson = lessonById('story-shadow-show')!;
  await render(<StoryActivity lesson={lesson} onComplete={completed} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Read this page to me' }));
  expect(mockPlay).toHaveBeenCalledWith('read-story-shadow-show-0');
  await fireEvent.press(screen.getByRole('button', { name: 'Pull the sheet tighter' }));
  expect(screen.queryByRole('button', { name: 'Turn the page' })).not.toBeOnTheScreen();
  for (const [index, scene] of lesson.scenes.entries()) {
    expect(screen.getByText(scene.question)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: scene.choices[scene.correct] }));
    await fireEvent.press(screen.getByRole('button', { name: index === 4 ? 'What a lovely little story!' : 'Turn the page' }));
  }
  expect(completed).toHaveBeenCalledTimes(1);
  expect(completed).toHaveBeenCalledWith(true);
});

test('the subject browser suggests the learner’s age path and lets a family browse other paths', async () => {
  const open = jest.fn();
  await render(<LessonBrowser subject="english" openActivity={open} mobile />);
  expect(screen.getByRole('button', { name: 'Start Color friends' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Start Quiet-letter mysteries' })).not.toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Browse all age paths' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Start Sentence builders' }));
  expect(open).toHaveBeenCalledWith('english-sentence-builders');
});

test('the 5-year-old path recommends The shadow show without showing it on the toddler path', async () => {
  mockState.activeProfileId = 'big-explorer';
  await render(<LearningPathOverview openActivity={jest.fn()} />);
  expect(screen.getByRole('button', { name: 'Start The shadow show' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: /Explore Little sprouts/ }));
  expect(screen.queryByRole('button', { name: 'Start The shadow show' })).not.toBeOnTheScreen();
});

test('the teaching square really has equal sides', async () => {
  const result = await render(<ShapePicture shape="square" />);
  const square = result.getByTestId('teaching-quadrilateral');
  expect(square.props.width).toBe(square.props.height);
});

test('reduced motion prevents a listening guide from starting repeating animation', async () => {
  mockState.settings.reducedMotion = true;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  await render(<GuideFeedback mood="listening" />);
  await waitFor(() => expect(AccessibilityInfo.isReduceMotionEnabled).toHaveBeenCalled());
  expect(withRepeat).not.toHaveBeenCalled();
});

test('the mixed recap renders familiar questions and completes without a score', async () => {
  mockState.completions = ['english:red', 'english:blue', 'math-shape-hunt'].map((activityId, index) => ({ id: 'recap-fixture-' + index, profileId: mockState.activeProfileId, activityId, completedAt: new Date().toISOString() }));
  const questions = recapQuestions(mockState, mockState.activeProfileId);
  const completed = jest.fn();
  await render(<RecapActivity onComplete={completed} onClose={jest.fn()} />);
  for (const [index, question] of questions.entries()) {
    await fireEvent.press(screen.getByRole('button', { name: question.choices[question.correct] }));
    await fireEvent.press(screen.getByRole('button', { name: index + 1 === questions.length ? 'What a lovely look back!' : 'Another little discovery' }));
  }
  expect(completed).toHaveBeenCalledWith(false);
});
