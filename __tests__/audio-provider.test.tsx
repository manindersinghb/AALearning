import React from 'react';
import { Pressable, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { initialState, type AppState } from '../src/data/model';
import { AudioProvider, useLessonAudio } from '../src/services/AudioProvider';

const mockPlayer = { replace: jest.fn(), play: jest.fn(), pause: jest.fn(), playing: false };
const mockRelease = jest.fn();
let mockState: AppState;
let delayedResume: ReturnType<typeof useLessonAudio>['resume'];
let delayedReplay: ReturnType<typeof useLessonAudio>['playUri'];
const syntheticUri = 'blob:qa-synthetic-clip';

jest.mock('expo-audio', () => ({
  useAudioPlayer: () => mockPlayer,
  useAudioPlayerStatus: () => ({ playing: mockPlayer.playing }),
  setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState }) }));
jest.mock('../src/services/recordings', () => ({ releaseRecordingUrl: (uri: string) => mockRelease(uri) }));
jest.mock('../src/data/generatedGuideBank', () => ({
  guideBank: {
    pip: { apple: 'pip-apple.mp3', 'use-simple-apple': 'pip-apple-example.mp3', 'tutor:pip-hint': 'pip-hint.mp3' },
    chase: { apple: 'chase-apple.mp3', 'drawer:clue': 'chase-clue.mp3' },
    doraemon: { 'story:bench-hint': 'doraemon-bench-hint.mp3' },
  },
}));

function Controls() {
  const a = useLessonAudio();
  return <>
    <Pressable accessibilityRole="button" onPress={() => a.play('apple')}><Text>Word</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => a.play('use-simple-apple')}><Text>Young usage</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => a.playCue('tutor:pip-hint', 'pip')}><Text>Hint</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => a.playCue('story:bench-hint', 'doraemon', 'old-story.wav')}><Text>Story</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => a.playCue('drawer:clue', 'chase')}><Text>Drawer</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => a.playUri(syntheticUri)}><Text>Replay</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => { delayedReplay = a.playUri; }}><Text>Capture replay</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => delayedReplay('blob:qa-delayed-clip')}><Text>Late replay</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={a.pause}><Text>Pause</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={a.resume}><Text>Resume</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => { delayedResume = a.resume; }}><Text>Capture resume</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => delayedResume()}><Text>Late resume</Text></Pressable>
    {a.isPaused && <Text>Paused</Text>}
    {a.error && <Text>{a.error}</Text>}
  </>;
}

const view = () => <AudioProvider><Controls /></AudioProvider>;
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.clearAllMocks();
  mockPlayer.playing = false;
  mockPlayer.play.mockImplementation(() => { mockPlayer.playing = true; });
  mockPlayer.pause.mockImplementation(() => { mockPlayer.playing = false; });
  mockState = structuredClone(initialState);
  mockState.activeProfileId = mockState.profiles[0]!.id;
  mockState.profiles[0]!.guideId = 'pip';
  mockState.profiles[1]!.guideId = 'chase';
  mockState.settings.sound = true;
});

test('lesson words follow the learner, while hints, story and drawer honor the speaker', async () => {
  const result = await render(view());
  await press('Word');
  await press('Young usage');
  await press('Hint');
  await press('Story');
  await press('Drawer');
  expect(mockPlayer.replace.mock.calls).toEqual([
    ['pip-apple.mp3'], ['pip-apple-example.mp3'], ['pip-hint.mp3'], ['doraemon-bench-hint.mp3'], ['chase-clue.mp3'],
  ]);
  mockPlayer.pause.mockClear();
  mockState = { ...mockState, activeProfileId: mockState.profiles[1]!.id };
  await result.rerender(view());
  expect(mockPlayer.pause).toHaveBeenCalledTimes(1);
  await press('Word');
  expect(mockPlayer.replace).toHaveBeenLastCalledWith('chase-apple.mp3');
});

test('muting pauses playback and suppresses both narration and local replay', async () => {
  const result = await render(view());
  await press('Word');
  jest.clearAllMocks();
  mockState = { ...mockState, settings: { ...mockState.settings, sound: false } };
  await result.rerender(view());
  expect(mockPlayer.pause).toHaveBeenCalledTimes(1);
  await press('Word');
  await press('Replay');
  await press('Young usage');
  expect(mockPlayer.replace).not.toHaveBeenCalled();
  expect(mockPlayer.play).not.toHaveBeenCalled();
  expect(mockRelease).toHaveBeenCalledWith(syntheticUri);
  expect(screen.getByText('Sound is off. Tap the sound button to listen.')).toBeOnTheScreen();

  mockState = { ...mockState, settings: { ...mockState.settings, sound: true } };
  await result.rerender(view());
  expect(screen.queryByText('Sound is off. Tap the sound button to listen.')).not.toBeOnTheScreen();
  expect(mockPlayer.play).not.toHaveBeenCalled();
  await press('Word');
  expect(mockPlayer.replace).toHaveBeenLastCalledWith('pip-apple.mp3');
});

test('a missing young usage clip reports unavailable rather than playing an older grammar example', async () => {
  mockState.activeProfileId = mockState.profiles[1]!.id;
  await render(view());
  await press('Young usage');
  expect(mockPlayer.replace).not.toHaveBeenCalled();
  expect(mockPlayer.play).not.toHaveBeenCalled();
  expect(screen.getByText('This listening example is unavailable.')).toBeOnTheScreen();
});

test('profile switching releases local replay and rejects a late replay from the previous learner', async () => {
  const result = await render(view());
  await press('Replay');
  expect(mockPlayer.replace).toHaveBeenLastCalledWith({ uri: syntheticUri });
  await press('Capture replay');
  jest.clearAllMocks();
  // Same guide deliberately: profile ownership must not depend on voice identity.
  mockState.profiles[1]!.guideId = 'pip';
  mockState = { ...mockState, activeProfileId: mockState.profiles[1]!.id };
  await result.rerender(view());
  expect(mockRelease).toHaveBeenCalledWith(syntheticUri);
  await press('Late replay');
  expect(mockRelease).toHaveBeenLastCalledWith('blob:qa-delayed-clip');
  expect(mockPlayer.replace).not.toHaveBeenCalled();
  expect(mockPlayer.play).not.toHaveBeenCalled();
});

test('pause resumes the same source, while mute cancels the paused session', async () => {
  const result = await render(view());
  await press('Word');
  await press('Pause');
  expect(screen.getByText('Paused')).toBeOnTheScreen();
  mockPlayer.play.mockClear();
  mockPlayer.replace.mockClear();
  await press('Resume');
  expect(mockPlayer.play).toHaveBeenCalledTimes(1);
  expect(mockPlayer.replace).not.toHaveBeenCalled();
  expect(screen.queryByText('Paused')).not.toBeOnTheScreen();
  await press('Pause');
  mockPlayer.play.mockClear();
  mockState = { ...mockState, settings: { ...mockState.settings, sound: false } };
  await result.rerender(view());
  await press('Resume');
  expect(mockPlayer.play).not.toHaveBeenCalled();
  expect(screen.queryByText('Paused')).not.toBeOnTheScreen();
  mockState = { ...mockState, settings: { ...mockState.settings, sound: true } };
  await result.rerender(view());
  await press('Resume');
  expect(mockPlayer.play).not.toHaveBeenCalled();
});

test('a delayed resume from a previous learner cannot restart the new learner audio', async () => {
  const result = await render(view());
  await press('Word');
  await press('Pause');
  await press('Capture resume');
  mockState.profiles[1]!.guideId = 'pip';
  mockState = { ...mockState, activeProfileId: mockState.profiles[1]!.id };
  await result.rerender(view());
  await press('Word');
  await press('Pause');
  mockPlayer.play.mockClear();
  await press('Late resume');
  expect(mockPlayer.play).not.toHaveBeenCalled();
  await press('Resume');
  expect(mockPlayer.play).toHaveBeenCalledTimes(1);
});
