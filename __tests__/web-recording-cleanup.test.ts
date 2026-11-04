import { initialState, reducer } from '../src/data/model';
import { saveState } from '../src/services/storage.web';
import { getDatabase } from '../src/services/database.web';

jest.mock('../src/services/database.web', () => ({ getDatabase: jest.fn() }));
const mockedDb = jest.mocked(getDatabase);

test('web profile deletion includes state and only that learner’s audio blobs in one write transaction', async () => {
  const previous = { ...initialState, recordings: initialState.profiles.map(p => ({ id: p.id, profileId: p.id, wordId: 'apple', uri: `idb:${p.id}`, createdAt: '2026-11-04' })) };
  const removedBlobs: string[] = [];
  let written: unknown;
  const tx: any = {
    objectStore: (name: string) => name === 'state' ? {
      get: () => {
        const request: any = { result: previous };
        void Promise.resolve().then(() => { request.onsuccess(); tx.oncomplete(); });
        return request;
      },
      put: (value: unknown) => { written = value; },
    } : { delete: (key: string) => removedBlobs.push(key) },
  };
  const transaction = jest.fn(() => tx);
  mockedDb.mockResolvedValue({ transaction } as unknown as IDBDatabase);
  const next = reducer(previous, { type: 'delete-profile', profileId: 'little-explorer' });
  await saveState(next);
  expect(transaction).toHaveBeenCalledWith(['state', 'recordings'], 'readwrite');
  expect(removedBlobs).toEqual(['little-explorer']);
  expect(written).toEqual(next);
  expect(next.recordings[0]?.profileId).toBe('big-explorer');
});
