import { createAndroidOfflinePracticeAdapter } from '../src/services/androidOfflinePracticeAdapter';

async function flush() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

test.each([null, 'red', ['matched'], { transcript: 'red' }, 'use-taps', 'matched'])(
  'exposes only a bounded result even for an unexpected native value: %p',
  async value => {
    const start = jest.fn(async () => value);
    const finish = jest.fn();
    createAndroidOfflinePracticeAdapter({ start, cancel: jest.fn() }).begin(new AbortController().signal, finish);
    expect(start).not.toHaveBeenCalled();
    await flush();
    expect(start).toHaveBeenCalledTimes(1);
    expect(start.mock.calls[0]).toHaveLength(1);
    expect(finish).toHaveBeenCalledTimes(1);
    expect(finish).toHaveBeenCalledWith(value === 'matched' ? 'matched' : 'use-taps');
  },
);

test('missing native module falls back to taps', async () => {
  const finish = jest.fn();
  createAndroidOfflinePracticeAdapter(null).begin(new AbortController().signal, finish);
  await flush();
  expect(finish).toHaveBeenCalledWith('use-taps');
});

test('abort before start does not call native', async () => {
  const start = jest.fn(async () => 'matched');
  const finish = jest.fn();
  const abort = new AbortController();
  createAndroidOfflinePracticeAdapter({ start, cancel: jest.fn() }).begin(abort.signal, finish);
  abort.abort();
  await flush();
  expect(start).not.toHaveBeenCalled();
  expect(finish).not.toHaveBeenCalled();
});

test('abort cancels the matching attempt exactly once and drops its later result', async () => {
  let resolve!: (value: string) => void;
  const oldResult = new Promise<string>(r => { resolve = r; });
  const start = jest.fn((_id: string) => oldResult);
  const cancel = jest.fn();
  const firstResult = jest.fn();
  const adapter = createAndroidOfflinePracticeAdapter({ start, cancel });
  const abort = new AbortController();
  const handle = await adapter.begin(abort.signal, firstResult);
  abort.abort();
  handle.cancel();
  handle.dispose();
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(cancel).toHaveBeenCalledWith(start.mock.calls[0]![0]);
  const secondAbort = new AbortController();
  adapter.begin(secondAbort.signal, jest.fn());
  await flush();
  expect(start.mock.calls[1]![0]).not.toBe(start.mock.calls[0]![0]);
  resolve('matched');
  await flush();
  expect(firstResult).not.toHaveBeenCalled();
});

test('rejected start attempts cancel and fall back without reporting native errors', async () => {
  const start = jest.fn(async (_id: string) => { throw Error('internal details'); });
  const cancel = jest.fn();
  const finish = jest.fn();
  createAndroidOfflinePracticeAdapter({ start, cancel }).begin(new AbortController().signal, finish);
  await flush();
  expect(cancel).toHaveBeenCalledWith(start.mock.calls[0]![0]);
  expect(finish).toHaveBeenCalledWith('use-taps');
});
