import React from 'react';
import { act, render, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { AppState as NativeAppState, type AppStateStatus } from 'react-native';
import { recordingUrl, releaseRecordingUrl } from '../src/services/recordings';
import { initialState, AppState } from '../src/data/model';
import { EnglishActivity } from '../src/screens/activities/EnglishActivity';
import { ParentModal } from '../src/screens/ParentModal';
import { usage } from '../src/data/usage';

let mockState: AppState;
let mockStorageError: string | null = null;
let mockAudioError: string | null = null;
const mockDispatch = jest.fn();
const mockPermission = jest.fn();
const mockPlayUri = jest.fn();
const mockPlay = jest.fn();
const mockRecorder = { record: jest.fn(), prepareToRecordAsync: jest.fn(), stop: jest.fn().mockResolvedValue(undefined), getStatus: jest.fn(() => ({ canRecord: true })), uri: null };
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState, dispatch: mockDispatch, saveStatus: 'saved', error: mockStorageError }) }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => ({ play: mockPlay, playUri: mockPlayUri, stop: jest.fn(), error: mockAudioError }) }));
jest.mock('../src/services/recordings', () => ({ keepRecording: jest.fn(), recordingUrl: jest.fn(), deleteRecordingFile: jest.fn(), discardTemporaryRecording: jest.fn(), releaseRecordingUrl: jest.fn() }));
jest.mock('expo-audio', () => ({ AudioModule: { requestRecordingPermissionsAsync: () => mockPermission() }, RecordingPresets: { HIGH_QUALITY: {} }, useAudioRecorder: () => mockRecorder, useAudioRecorderState: () => ({ isRecording: false, durationMillis: 0 }), setAudioModeAsync: jest.fn().mockResolvedValue(undefined) }));
jest.mock('expo-crypto', () => ({ CryptoDigestAlgorithm: { SHA256: 'SHA256' }, digestStringAsync: jest.fn(async (_algorithm: string, value: string) => `hash:${value}`) }));

beforeEach(() => {
  jest.clearAllMocks();
  mockState = JSON.parse(JSON.stringify(initialState));
  mockStorageError = null;
  mockAudioError = null;
  mockPermission.mockResolvedValue({ granted: false });
  jest.mocked(recordingUrl).mockReset();
  NativeAppState.currentState = 'active';
  jest.spyOn(NativeAppState, 'addEventListener').mockReturnValue({ remove: jest.fn() });
});

test('unavailable narration is visible while reference and touch controls stay usable', async () => {
  mockAudioError = 'This listening example is unavailable.';
  await render(<EnglishActivity phrases={false} singleWordId="apple" onComplete={jest.fn()} onParent={jest.fn()} />);
  expect(screen.getByRole('alert')).toHaveTextContent(mockAudioError);
  expect(screen.getByRole('button', { name: 'Hear how to use it' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'I explored them all!' })).toBeEnabled();
  expect(mockPermission).not.toHaveBeenCalled();
});

test.each([2, 3, 4, 5])('the age-%s usage button selects the matching depth of explanation', async age => {
  mockState.profiles[0]!.age = age;
  await render(<EnglishActivity phrases={false} singleWordId="apple" onComplete={jest.fn()} onParent={jest.fn()} />);
  expect(screen.getByText(usage.apple!.example)).toBeOnTheScreen();
  expect(screen.getByText(usage.apple!.when)).toBeOnTheScreen();
  if (age < 4) expect(screen.queryByText(usage.apple!.tip)).not.toBeOnTheScreen();
  else expect(screen.getByText(usage.apple!.tip)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Hear how to use it' }));
  expect(mockPlay).toHaveBeenLastCalledWith(age < 4 ? 'use-simple-apple' : 'use-apple');
  expect(mockPermission).not.toHaveBeenCalled();
});

function retainedAdultFixture() {
  mockState.recordings = [{ id: 'adult-fixture', profileId: 'little-explorer', wordId: 'apple', uri: 'idb:adult-fixture', createdAt: '2026-12-11T20:00:00Z' }];
}

test('closing practice discards a delayed playback URL instead of starting audio afterward', async () => {
  retainedAdultFixture();
  let resolve!: (value: string) => void;
  jest.mocked(recordingUrl).mockReturnValue(new Promise(done => { resolve = done; }));
  const view = await render(<EnglishActivity phrases={false} onComplete={jest.fn()} onParent={jest.fn()} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Hear my voice' }));
  await view.unmount();
  await act(() => resolve('blob:adult-closed'));
  expect(mockPlayUri).not.toHaveBeenCalled();
  expect(releaseRecordingUrl).toHaveBeenCalledWith('blob:adult-closed');
});

test('changing the practice word rejects the previous word delayed replay', async () => {
  retainedAdultFixture();
  let resolve!: (value: string) => void;
  jest.mocked(recordingUrl).mockReturnValue(new Promise(done => { resolve = done; }));
  await render(<EnglishActivity phrases={false} onComplete={jest.fn()} onParent={jest.fn()} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Hear my voice' }));
  await fireEvent.press(screen.getByRole('button', { name: 'I said it! Next word' }));
  await act(() => resolve('blob:adult-old-word'));
  expect(mockPlayUri).not.toHaveBeenCalled();
  expect(releaseRecordingUrl).toHaveBeenCalledWith('blob:adult-old-word');
});

test('backgrounding invalidates pending replay even when the app returns before it settles', async () => {
  retainedAdultFixture();
  let resolve!: (value: string) => void;
  const listeners: ((next: AppStateStatus) => void)[] = [];
  const subscribe = jest.spyOn(NativeAppState, 'addEventListener').mockImplementation((event, listener) => {
    if (event === 'change') listeners.push(listener as (next: AppStateStatus) => void);
    return { remove: jest.fn() };
  });
  try {
    jest.mocked(recordingUrl).mockReturnValue(new Promise(done => { resolve = done; }));
    await render(<EnglishActivity phrases={false} onComplete={jest.fn()} onParent={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Hear my voice' }));
    await act(() => { listeners.forEach(listener => listener('background')); listeners.forEach(listener => listener('active')); });
    await act(() => resolve('blob:adult-background'));
    expect(mockPlayUri).not.toHaveBeenCalled();
    expect(releaseRecordingUrl).toHaveBeenCalledWith('blob:adult-background');
  } finally { subscribe.mockRestore(); }
});

test('a current retained recording still reaches the separate playback route', async () => {
  retainedAdultFixture();
  jest.mocked(recordingUrl).mockResolvedValue('blob:adult-current');
  await render(<EnglishActivity phrases={false} onComplete={jest.fn()} onParent={jest.fn()} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Hear my voice' }));
  await waitFor(() => expect(mockPlayUri).toHaveBeenCalledWith('blob:adult-current'));
  expect(mockPermission).not.toHaveBeenCalled();
});

test.each(['Listen to the word', 'Hear how to use it'])('a newer %s request supersedes a delayed saved recording', async button => {
  retainedAdultFixture();
  let resolve!: (value: string) => void;
  jest.mocked(recordingUrl).mockReturnValue(new Promise(done => { resolve = done; }));
  await render(<EnglishActivity phrases={false} onComplete={jest.fn()} onParent={jest.fn()} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Hear my voice' }));
  await fireEvent.press(screen.getByRole('button', { name: button }));
  await act(() => resolve('blob:adult-superseded'));
  expect(mockPlayUri).not.toHaveBeenCalled();
  expect(releaseRecordingUrl).toHaveBeenCalledWith('blob:adult-superseded');
});

test('mute invalidates delayed replay even if sound is turned on again before it settles', async () => {
  retainedAdultFixture();
  let resolve!: (value: string) => void;
  jest.mocked(recordingUrl).mockReturnValue(new Promise(done => { resolve = done; }));
  const view = await render(<EnglishActivity phrases={false} onComplete={jest.fn()} onParent={jest.fn()} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Hear my voice' }));
  mockState.settings.sound = false;
  await view.rerender(<EnglishActivity phrases={false} onComplete={jest.fn()} onParent={jest.fn()} />);
  mockState.settings.sound = true;
  await view.rerender(<EnglishActivity phrases={false} onComplete={jest.fn()} onParent={jest.fn()} />);
  await act(() => resolve('blob:adult-muted'));
  expect(mockPlayUri).not.toHaveBeenCalled();
  expect(releaseRecordingUrl).toHaveBeenCalledWith('blob:adult-muted');
});
test('recording without parent consent never requests device microphone access', async () => {
  await render(<EnglishActivity phrases={false} onComplete={jest.fn()} onParent={jest.fn()} />);
  expect(mockPermission).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Record my voice' }));
  expect(mockPermission).not.toHaveBeenCalled();
  expect(mockRecorder.prepareToRecordAsync).not.toHaveBeenCalled();
  expect(screen.getByText(/A grown-up needs to allow recording first/)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'I said it! Next word' })).toBeEnabled();
});
test('permission denial leaves listening and the rest of the lesson available', async () => {
  mockState.settings.recordingConsent['little-explorer'] = true;
  await render(<EnglishActivity phrases={false} onComplete={jest.fn()} onParent={jest.fn()} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Record my voice' }));
  await waitFor(() => expect(screen.getByText(/Microphone access was unavailable/)).toBeOnTheScreen());
  expect(mockPermission).toHaveBeenCalledTimes(1);
  expect(mockRecorder.prepareToRecordAsync).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Listen to the word' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'I said it! Next word' })).toBeEnabled();
});

test('canceling pending permission keeps new capture locked but allows the touch lesson to continue', async () => {
  mockState.settings.recordingConsent['little-explorer'] = true;
  let resolve!: (value: { granted: boolean }) => void;
  mockPermission.mockReturnValue(new Promise(done => { resolve = done; }));
  await render(<EnglishActivity phrases={false} onComplete={jest.fn()} onParent={jest.fn()} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Record my voice' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel recording' }));
  expect(screen.getByRole('button', { name: 'One moment…' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'I said it! Next word' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Listen to the word' })).toBeEnabled();
  await fireEvent.press(screen.getByRole('button', { name: 'I said it! Next word' }));
  await act(() => resolve({ granted: true }));
  expect(mockRecorder.prepareToRecordAsync).not.toHaveBeenCalled();
  expect(mockRecorder.record).not.toHaveBeenCalled();
  expect(mockDispatch.mock.calls.filter(([action]) => action.type === 'add-recording')).toHaveLength(0);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Record my voice' })).toBeEnabled());
});
test('recording is unavailable when local persistence cannot save it', async () => {
  mockState.settings.recordingConsent['little-explorer'] = true;
  mockStorageError = 'Storage full';
  await render(<EnglishActivity phrases={false} onComplete={jest.fn()} onParent={jest.fn()} />);
  expect(screen.getByRole('button', { name: 'Record my voice' })).toBeDisabled();
  expect(mockPermission).not.toHaveBeenCalled();
});
test('five wrong PIN attempts impose a delay without revealing parent controls', async () => {
  mockState.settings.pinHash = 'hash:salt:2468';
  mockState.settings.pinSalt = 'salt';
  mockState.settings.failedAttempts = 4;
  await render(<ParentModal onClose={jest.fn()} />);
  await fireEvent.changeText(screen.getByLabelText('Parent PIN'), '0000');
  await fireEvent.press(screen.getByRole('button', { name: 'Open parent area' }));
  await waitFor(() => expect(mockDispatch).toHaveBeenCalled());
  expect(mockDispatch.mock.calls[0]?.[0]).toMatchObject({ type: 'settings', patch: { failedAttempts: 5, lockedUntil: expect.any(Number) } });
  expect(mockDispatch.mock.calls[0]?.[0].patch.lockedUntil).toBeGreaterThan(Date.now());
  expect(screen.queryByRole('switch', { name: /Allow microphone practice/ })).not.toBeOnTheScreen();
});
test('a valid parent PIN exposes per-child consent without requesting microphone access', async () => {
  mockState.settings.pinHash = 'hash:salt:2468';
  mockState.settings.pinSalt = 'salt';
  await render(<ParentModal onClose={jest.fn()} />);
  await fireEvent.changeText(screen.getByLabelText('Parent PIN'), '2468');
  await fireEvent.press(screen.getByRole('button', { name: 'Open parent area' }));
  await waitFor(() => expect(screen.getByRole('switch', { name: 'Allow microphone practice for Little Explorer' })).toBeOnTheScreen());
  expect(mockPermission).not.toHaveBeenCalled();
});
