import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState } from '../src/data/model';
import { AudioProvider } from '../src/services/AudioProvider';
import { GuidedTutorStory } from '../src/screens/GuidedTutorStory';
import { StoryRetelling } from '../src/ui/StoryRetelling';

let mockState: AppState;
const mockPlayer = { replace: jest.fn(), play: jest.fn(), pause: jest.fn(), playing: false };
jest.mock('../src/state/AppProvider', () => ({
  useLearning: () => ({ state: mockState, dispatch: jest.fn(), saveStatus: 'saved' }),
}));
jest.mock('expo-audio', () => ({
  useAudioPlayer: () => mockPlayer,
  useAudioPlayerStatus: () => ({ playing: false }),
  setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../src/services/recordings', () => ({ releaseRecordingUrl: jest.fn() }));
// Deliberately remove the whole guide bank to exercise a missing story cue.
jest.mock('../src/data/generatedGuideBank', () => ({ guideBank: {} }));
jest.mock('../src/data/generatedNarration', () => ({ naturalNarration: {}, naturalNarrationReady: false }));
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));

beforeEach(() => {
  jest.clearAllMocks();
  mockState = structuredClone(initialState);
  mockState.settings.sound = true;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
});

test.each(['chase', 'doraemon'] as const)('a missing %s story cue offers an honest unavailable message and keeps touch choices usable', async guideId => {
  await render(<AudioProvider><GuidedTutorStory guideId={guideId} onBack={jest.fn()} onClose={jest.fn()} /></AudioProvider>);
  await fireEvent.press(screen.getByRole('button', { name: "Let's begin" }));
  expect(screen.getByRole('alert')).toHaveTextContent('This listening example is unavailable.');
  expect(mockPlayer.replace).not.toHaveBeenCalled();
  expect(mockPlayer.play).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Choose On the bench' }));
  expect(screen.getByText('Look below the seat. The ball is under the bench.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Choose Under the bench' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Continue the story' }));
  expect(screen.getByText('Mia has the ball. What can we say?')).toBeOnTheScreen();
});

test('missing retelling narration reports the problem and leaves picture ordering usable', async () => {
  await render(<AudioProvider><StoryRetelling guideId="pip" onBack={jest.fn()} /></AudioProvider>);
  for (const title of ['Find the ball', 'Ask politely', 'Help with the cup']) {
    await fireEvent.press(screen.getByRole('button', { name: new RegExp('^Choose ' + title + '\\.') }));
  }
  await fireEvent.press(screen.getByRole('button', { name: 'Check my story' }));
  expect(screen.getByRole('alert')).toHaveTextContent('This listening example is unavailable.');
  expect(screen.getByText(/Tell the story together in your own words/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Try a why question' }));
  expect(screen.getByRole('alert')).toHaveTextContent('This listening example is unavailable.');
  await fireEvent.press(screen.getByRole('button', { name: /^Choose The ball was under/ }));
  expect(screen.getByText('Try another picture')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: /^Choose Mia dropped her cup/ }));
  expect(screen.getByText(/Tell the reason together in your own words/)).toBeOnTheScreen();
  expect(mockPlayer.replace).not.toHaveBeenCalled();
  expect(mockPlayer.play).not.toHaveBeenCalled();
});
