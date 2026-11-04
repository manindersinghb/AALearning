import { initialState, reducer } from '../src/data/model';
import { saveState } from '../src/services/storage';
import { deleteRecordingFile } from '../src/services/recordings';

let mockSaved: string | null;
const mockPending = new Set<string>();
const mockDb = {
  execAsync: jest.fn(async () => {}),
  withTransactionAsync: jest.fn(async (operation: () => Promise<void>) => operation()),
  getFirstAsync: jest.fn(async () => mockSaved ? { data: mockSaved } : null),
  getAllAsync: jest.fn(async () => [...mockPending].map(uri => ({ uri }))),
  runAsync: jest.fn(async (sql: string, value: string) => {
    if (sql.startsWith('INSERT OR IGNORE INTO recording_deletions')) mockPending.add(value);
    else if (sql.startsWith('DELETE FROM recording_deletions')) mockPending.delete(value);
    else if (sql.startsWith('INSERT INTO app_state')) mockSaved = value;
  }),
};
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn(async () => mockDb) }));
jest.mock('../src/services/recordings', () => ({ deleteRecordingFile: jest.fn() }));
const mockedDelete = jest.mocked(deleteRecordingFile);
beforeEach(() => { jest.clearAllMocks(); mockSaved = null; mockPending.clear(); mockedDelete.mockResolvedValue(undefined); });

test('profile deletion cleans only its files after persisting the removal and retry work', async () => {
  const saved = { ...initialState, recordings: initialState.profiles.map(p => ({ id: p.id, profileId: p.id, uri: `file:///practice-recordings/${p.id}.m4a`, wordId: 'apple', createdAt: '2026-11-04' })) };
  mockSaved = JSON.stringify(saved);
  const next = reducer(saved, { type: 'delete-profile', profileId: 'little-explorer' });
  mockedDelete.mockImplementation(async uri => {
    expect(JSON.parse(mockSaved!).profiles).toEqual([initialState.profiles[1]]);
    expect(mockPending.has(uri)).toBe(true);
  });
  await saveState(next);
  expect(mockedDelete).toHaveBeenCalledTimes(1);
  expect(mockedDelete).toHaveBeenCalledWith(saved.recordings[0]!.uri);
  expect(mockPending.size).toBe(0);
});

test('a failed file deletion remains queued and retries even after profile metadata is already gone', async () => {
  const saved = { ...initialState, recordings: [{ id: 'clip', profileId: 'little-explorer', uri: 'file:///practice-recordings/clip.m4a', wordId: 'apple', createdAt: '2026-11-04' }] };
  mockSaved = JSON.stringify(saved);
  const next = reducer(saved, { type: 'delete-profile', profileId: 'little-explorer' });
  mockedDelete.mockRejectedValueOnce(new Error('File busy'));
  await expect(saveState(next)).rejects.toThrow('File busy');
  expect(mockPending.has(saved.recordings[0]!.uri)).toBe(true);
  expect(JSON.parse(mockSaved!).recordings).toEqual([]);
  await saveState(next);
  expect(mockedDelete).toHaveBeenCalledTimes(2);
  expect(mockPending.size).toBe(0);
});
