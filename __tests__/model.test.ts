import { initialState, progressFor, reducer, restoreState } from '../src/data/model';

describe('independent child progress', () => {
  const completion = { id: 'session-1', profileId: 'little-explorer', activityId: 'math-counting', completedAt: '2026-10-29T15:00:00Z' };
  test('switching profiles does not expose the other child’s completed activities', () => {
    const first = reducer(initialState, { type: 'complete', completion });
    const switched = reducer(first, { type: 'select-profile', id: 'big-explorer' });
    expect(progressFor(switched, 'big-explorer').size).toBe(0);
    expect(progressFor(switched, 'little-explorer').has('math-counting')).toBe(true);
  });
  test('refresh round-trip preserves both profiles and saved progress', () => {
    const state = reducer(initialState, { type: 'complete', completion });
    const restored = restoreState(JSON.parse(JSON.stringify(state)));
    expect(restored).toEqual(state);
    expect(progressFor(restored, 'little-explorer').size).toBe(1);
  });
  test('a double completion event is counted once', () => {
    const first = reducer(initialState, { type: 'complete', completion });
    const second = reducer(first, { type: 'complete', completion });
    expect(second.completions).toHaveLength(1);
  });
  test('resetting one child preserves the other child’s progress and recordings', () => {
    const state = { ...initialState, completions: [completion, { ...completion, id: 'session-2', profileId: 'big-explorer' }], recordings: [{ id: 'voice-1', profileId: 'big-explorer', wordId: 'apple', uri: 'idb:voice-1', createdAt: '2026-10-29' }] };
    const reset = reducer(state, { type: 'reset-progress', profileId: 'little-explorer' });
    expect(progressFor(reset, 'little-explorer').size).toBe(0);
    expect(progressFor(reset, 'big-explorer').size).toBe(1);
    expect(reset.recordings).toEqual(state.recordings);
  });
  test('unknown profile IDs cannot receive progress or become active', () => {
    expect(reducer(initialState, { type: 'select-profile', id: 'unknown' })).toBe(initialState);
    expect(reducer(initialState, { type: 'complete', completion: { ...completion, profileId: 'unknown' } })).toBe(initialState);
  });
});

describe('local data and recording consent', () => {
  test('neither child starts with recording permission', () => {
    expect(initialState.settings.recordingConsent['little-explorer']).not.toBe(true);
    expect(initialState.settings.recordingConsent['big-explorer']).not.toBe(true);
  });
  test('consent can be given independently for one child', () => {
    const state = reducer(initialState, { type: 'settings', patch: { recordingConsent: { 'little-explorer': true } } });
    expect(state.settings.recordingConsent['little-explorer']).toBe(true);
    expect(state.settings.recordingConsent['big-explorer']).not.toBe(true);
  });
  test('malformed stored state produces an error instead of silently clearing saved data', () => {
    expect(() => restoreState({ version: 999 })).toThrow();
    expect(() => restoreState({ ...initialState, completions: [{ id: 'bad', profileId: 'unknown' }] })).toThrow();
    expect(() => restoreState({ ...initialState, settings: { ...initialState.settings, pinHash: 123 } })).toThrow();
  });
});
