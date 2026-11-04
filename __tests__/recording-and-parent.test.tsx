import React from 'react';
import { render, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { initialState, AppState } from '../src/data/model';
import { EnglishActivity } from '../src/screens/activities/EnglishActivity';
import { ParentModal } from '../src/screens/ParentModal';

let mockState: AppState;
let mockStorageError: string | null = null;
const mockDispatch = jest.fn();
const mockPermission = jest.fn();
const mockRecorder = { record: jest.fn(), prepareToRecordAsync: jest.fn(), stop: jest.fn().mockResolvedValue(undefined), uri: null };
jest.mock('react-native-reanimated', () => require('./support/reanimatedMock'));
jest.mock('../src/state/AppProvider', () => ({ useLearning: () => ({ state: mockState, dispatch: mockDispatch, saveStatus: 'saved', error: mockStorageError }) }));
jest.mock('../src/services/AudioProvider', () => ({ useLessonAudio: () => ({ play: jest.fn(), playUri: jest.fn(), stop: jest.fn(), error: null }) }));
jest.mock('../src/services/recordings', () => ({ keepRecording: jest.fn(), recordingUrl: jest.fn(), deleteRecordingFile: jest.fn() }));
jest.mock('expo-audio', () => ({ AudioModule: { requestRecordingPermissionsAsync: () => mockPermission() }, RecordingPresets: { HIGH_QUALITY: {} }, useAudioRecorder: () => mockRecorder, useAudioRecorderState: () => ({ isRecording: false, durationMillis: 0 }), setAudioModeAsync: jest.fn().mockResolvedValue(undefined) }));
jest.mock('expo-crypto', () => ({ CryptoDigestAlgorithm: { SHA256: 'SHA256' }, digestStringAsync: jest.fn(async (_algorithm: string, value: string) => `hash:${value}`) }));

beforeEach(() => {
  jest.clearAllMocks();
  mockState = JSON.parse(JSON.stringify(initialState));
  mockStorageError = null;
  mockPermission.mockResolvedValue({ granted: false });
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
  await waitFor(() => expect(screen.getByText(/Microphone permission was not granted/)).toBeOnTheScreen());
  expect(mockPermission).toHaveBeenCalledTimes(1);
  expect(mockRecorder.prepareToRecordAsync).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Listen to the word' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'I said it! Next word' })).toBeEnabled();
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
