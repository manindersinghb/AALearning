import { createWebVoiceCapture } from '../src/services/useVoicePracticeCapture.web';

const deferred = <T,>() => { let resolve!: (value: T) => void; const promise = new Promise<T>(yes => { resolve = yes; }); return { promise, resolve }; };
class FakeRecorder {
  state = 'inactive'; mimeType = 'audio/webm';
  events = new Map<string, Set<(event: any) => void>>();
  start = jest.fn(() => { this.state = 'recording'; });
  stop = jest.fn(() => {
    this.state = 'inactive';
    queueMicrotask(() => { this.emit('dataavailable', { data: new Blob(['synthetic QA audio']) }); this.emit('stop', {}); });
  });
  addEventListener(name: string, listener: any) { if (!this.events.has(name)) this.events.set(name, new Set()); this.events.get(name)!.add(listener); }
  removeEventListener(name: string, listener: any) { this.events.get(name)?.delete(listener); }
  emit(name: string, event: any) { for (const listener of this.events.get(name) ?? []) listener(event); }
}
function fixture() {
  const track = { stop: jest.fn() };
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  const recorder = new FakeRecorder();
  const environment = {
    acquire: jest.fn<Promise<MediaStream>, []>().mockResolvedValue(stream),
    recorder: jest.fn(() => recorder as unknown as MediaRecorder),
    objectUrl: jest.fn(() => 'blob:qa-result'), revokeUrl: jest.fn(),
  };
  return { track, stream, recorder, environment, driver: createWebVoiceCapture(environment), abort: new AbortController() };
}

test('late getUserMedia after cancel releases every track without constructing or starting a recorder', async () => {
  const f = fixture(); const acquisition = deferred<MediaStream>(); f.environment.acquire.mockReturnValue(acquisition.promise);
  const pending = f.driver.begin(f.abort.signal);
  f.abort.abort(); acquisition.resolve(f.stream);
  await expect(pending).rejects.toThrow('canceled');
  expect(f.track.stop).toHaveBeenCalled();
  expect(f.environment.recorder).not.toHaveBeenCalled();
  expect(f.recorder.start).not.toHaveBeenCalled();
});

test('cancel between acquisition and start never starts an inactive recorder', async () => {
  const f = fixture(); f.environment.recorder.mockImplementation(() => { f.abort.abort(); return f.recorder as unknown as MediaRecorder; });
  await expect(f.driver.begin(f.abort.signal)).rejects.toThrow('canceled');
  expect(f.track.stop).toHaveBeenCalled();
  expect(f.recorder.start).not.toHaveBeenCalled();
  expect(f.recorder.stop).not.toHaveBeenCalled();
});

test('explicit stop releases tracks and returns one local blob; cancel later revokes it', async () => {
  const f = fixture(); const session = await f.driver.begin(f.abort.signal);
  expect(f.recorder.start).toHaveBeenCalledTimes(1);
  await expect(session.stop()).resolves.toBe('blob:qa-result');
  expect(f.track.stop).toHaveBeenCalled();
  expect(f.environment.objectUrl).toHaveBeenCalledTimes(1);
  await session.cancel();
  expect(f.environment.revokeUrl).toHaveBeenCalledWith('blob:qa-result');
});

test('abort during capture releases tracks and produces no retained URL or audio result', async () => {
  const f = fixture(); const session = await f.driver.begin(f.abort.signal);
  f.abort.abort(); await session.cancel();
  expect(f.track.stop).toHaveBeenCalled();
  expect(f.environment.objectUrl).not.toHaveBeenCalled();
  await expect(session.stop()).resolves.toBeNull();
});

test('constructor or recorder start failures release the acquired stream', async () => {
  const f = fixture(); f.environment.recorder.mockImplementation(() => { throw new Error('unsupported codec'); });
  await expect(f.driver.begin(f.abort.signal)).rejects.toThrow('unsupported codec');
  expect(f.track.stop).toHaveBeenCalled();
  const g = fixture(); g.recorder.start.mockImplementation(() => { throw new Error('start failed'); });
  await expect(g.driver.begin(g.abort.signal)).rejects.toThrow('start failed');
  expect(g.track.stop).toHaveBeenCalled();
});

test('a failed object URL creation settles neutrally instead of leaving capture busy', async () => {
  const f = fixture(); f.environment.objectUrl.mockImplementation(() => { throw new Error('allocation failed'); });
  const session = await f.driver.begin(f.abort.signal);
  await expect(session.stop()).resolves.toBeNull();
  expect(f.track.stop).toHaveBeenCalled();
});

test('missing stop events release the microphone immediately and settle as discarded after a bounded wait', async () => {
  jest.useFakeTimers();
  try {
    const f = fixture(); f.recorder.stop.mockImplementation(() => { f.recorder.state = 'inactive'; });
    const session = await f.driver.begin(f.abort.signal); const stopping = session.stop();
    expect(f.track.stop).toHaveBeenCalled();
    jest.advanceTimersByTime(2000);
    await expect(stopping).resolves.toBeNull();
    expect(f.environment.objectUrl).not.toHaveBeenCalled();
  } finally { jest.useRealTimers(); }
});

test.each(['error', 'stop'])('unexpected %s ends capture neutrally and notifies the owning controller', async event => {
  const f = fixture(); const ended = jest.fn();
  const session = await f.driver.begin(f.abort.signal, ended);
  f.recorder.emit(event, {});
  await expect(session.stop()).resolves.toBeNull();
  expect(ended).toHaveBeenCalledTimes(1);
  expect(f.track.stop).toHaveBeenCalled();
  expect(f.environment.objectUrl).not.toHaveBeenCalled();
});

test('an unconfirmed microphone release blocks even a newly created web factory until reload', async () => {
  const f = fixture(); f.track.stop.mockImplementation(() => { throw new Error('release failed'); });
  const session = await f.driver.begin(f.abort.signal);
  await expect(session.cancel()).rejects.toThrow();
  const fresh = fixture();
  await expect(fresh.driver.begin(fresh.abort.signal)).rejects.toThrow();
  expect(fresh.environment.acquire).not.toHaveBeenCalled();
});
