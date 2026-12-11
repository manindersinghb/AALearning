import { discardTemporaryRecording as discardNative } from '../src/services/recordings';
import { discardTemporaryRecording as discardWeb } from '../src/services/recordings.web';

const mockDelete = jest.fn();
jest.mock('expo-file-system', () => ({
  Directory: class { uri = 'file:///qa-documents/practice-recordings'; },
  File: class { uri: string; exists = true; constructor(uri: string) { this.uri = uri; } delete() { mockDelete(this.uri); } },
  Paths: { document: {}, cache: { uri: 'file:///qa-cache/' } },
}));
jest.mock('../src/services/database.web', () => ({ readValue: jest.fn(), writeValue: jest.fn() }));
beforeEach(() => jest.clearAllMocks());

test.each(['Audio', 'ExpoAudio'])('only the generated %s capture under app cache can be discarded', async directory => {
  const uri = `file:///qa-cache/${directory}/recording-synthetic-123.m4a`;
  await discardNative(uri);
  expect(mockDelete).toHaveBeenCalledWith(uri);
});

test.each([
  'file:///qa-documents/practice-recordings/keep.m4a',
  'file:///qa-cache/Audio/../recording-other.m4a',
  'file:///qa-cache/Audio/%2e%2e/recording-other.m4a',
  'file:///qa-cache/Other/recording-other.m4a',
  'idb:retained-clip',
])('unexpected temporary native URI %s is rejected without deletion', async uri => {
  await expect(discardNative(uri)).rejects.toThrow('Unexpected temporary');
  expect(mockDelete).not.toHaveBeenCalled();
});

test('web temporary discard revokes a blob but cannot delete a retained clip', async () => {
  const original = URL.revokeObjectURL;
  URL.revokeObjectURL = jest.fn();
  try {
    await discardWeb('blob:synthetic-qa');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:synthetic-qa');
    await expect(discardWeb('idb:retained')).rejects.toThrow('Unexpected temporary');
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
  } finally { URL.revokeObjectURL = original; }
});
