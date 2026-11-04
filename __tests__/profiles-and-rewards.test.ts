import { initialState, reducer, restoreState, rewardProgress } from '../src/data/model';

const first = initialState.profiles[0]!;
const second = initialState.profiles[1]!;
const completion = (id: string, activityId: string, profileId = first.id) => ({ id, activityId, profileId, completedAt: '2026-11-04T12:00:00Z' });

test('version-one profiles, guides, progress, recordings and consent migrate without resetting them', () => {
  const { rewards: _rewards, ...legacy } = initialState;
  const saved = { ...legacy, version: 1, profiles: [{ ...first, guideId: 'labrador' }, second], completions: [completion('old', 'math-counting')], recordings: [{ id: 'voice', profileId: first.id, wordId: 'apple', uri: 'idb:voice', createdAt: '2026-11-04' }], settings: { ...initialState.settings, recordingConsent: { [first.id]: true } } };
  const loaded = restoreState(JSON.parse(JSON.stringify(saved)));
  expect(loaded.version).toBe(3);
  expect(loaded.profiles).toEqual(saved.profiles);
  expect(loaded.completions).toEqual(saved.completions);
  expect(loaded.recordings).toEqual(saved.recordings);
  expect(loaded.settings.recordingConsent).toEqual(saved.settings.recordingConsent);
  expect(loaded.rewards).toEqual([]);
});

test('editing a nickname and age keeps the guide, progress, and other learner intact', () => {
  const saved = { ...initialState, completions: [completion('old', 'math-counting')] };
  const next = reducer(saved, { type: 'edit-profile', profileId: first.id, patch: { name: 'Little Owl', age: 4, avatar: 'fox' } });
  expect(next.profiles[0]).toEqual({ ...first, name: 'Little Owl', age: 4, avatar: 'fox' });
  expect(next.profiles[1]).toEqual(second);
  expect(next.completions).toEqual(saved.completions);
  expect(restoreState(JSON.parse(JSON.stringify(next)))).toEqual(next);
});

test('deleting a learner removes only their data and selects a remaining learner', () => {
  let state = { ...initialState, completions: [completion('one', 'math-counting'), completion('two', 'story-pip', second.id)], recordings: [first, second].map(p => ({ id: `voice-${p.id}`, profileId: p.id, wordId: 'apple', uri: `idb:voice-${p.id}`, createdAt: '2026-11-04' })), settings: { ...initialState.settings, recordingConsent: { [first.id]: true, [second.id]: true } } };
  state = reducer(state, { type: 'set-reward', profileId: first.id, ideaId: 'story', target: 1 });
  const next = reducer(state, { type: 'delete-profile', profileId: first.id });
  expect(next.activeProfileId).toBe(second.id);
  expect(next.profiles).toEqual([second]);
  expect(next.completions).toEqual([state.completions[1]]);
  expect(next.recordings).toEqual([state.recordings[1]]);
  expect(next.rewards).toEqual([]);
  expect(next.settings.recordingConsent).toEqual({ [second.id]: true });
  expect(restoreState(JSON.parse(JSON.stringify(next)))).toEqual(next);
});

test('all profiles can be deleted, persist empty, and a new profile starts without old permissions', () => {
  let state = reducer(initialState, { type: 'delete-profile', profileId: first.id });
  state = reducer(state, { type: 'delete-profile', profileId: second.id });
  expect(state.activeProfileId).toBe('');
  expect(restoreState(JSON.parse(JSON.stringify(state))).profiles).toEqual([]);
  state = reducer(state, { type: 'add-profile', profile: { ...first, id: 'new-learner', name: 'New Explorer' } });
  expect(state.activeProfileId).toBe('new-learner');
  expect(state.settings.recordingConsent['new-learner']).not.toBe(true);
  expect(state.completions).toEqual([]);
});

test('invalid ages, blank nicknames, duplicate identifiers and duplicate stored profiles are rejected', () => {
  expect(reducer(initialState, { type: 'add-profile', profile: first })).toBe(initialState);
  expect(reducer(initialState, { type: 'edit-profile', profileId: first.id, patch: { name: ' ', age: 2, avatar: 'bunny' } })).toBe(initialState);
  expect(reducer(initialState, { type: 'edit-profile', profileId: first.id, patch: { name: 'Explorer', age: 12, avatar: 'fox' } })).toBe(initialState);
  expect(() => restoreState({ ...initialState, profiles: [first, first] })).toThrow();
});

test('a family moment counts new, different sessions for its learner rather than old work or per-word events', () => {
  let state = { ...initialState, completions: [completion('before', 'math-counting')] };
  state = reducer(state, { type: 'set-reward', profileId: first.id, ideaId: 'game', target: 3 });
  expect(rewardProgress(state, first.id)?.count).toBe(0);
  for (const entry of [completion('one', 'math-counting'), completion('repeat', 'math-counting'), completion('word', 'english:apple'), completion('other', 'story-pip', second.id)]) state = reducer(state, { type: 'complete', completion: entry });
  expect(rewardProgress(state, first.id)?.count).toBe(1);
  expect(rewardProgress(state, second.id)).toBeUndefined();
  expect(reducer(state, { type: 'enjoy-reward', profileId: first.id })).toBe(state);
  state = reducer(state, { type: 'complete', completion: completion('two', 'word:apple') });
  state = reducer(state, { type: 'complete', completion: completion('three', 'story-pip') });
  expect(rewardProgress(state, first.id)).toMatchObject({ count: 3, ready: true, enjoyed: false });
  state = reducer(state, { type: 'enjoy-reward', profileId: first.id });
  expect(rewardProgress(restoreState(JSON.parse(JSON.stringify(state))), first.id)?.enjoyed).toBe(true);
});

test('resetting progress clears the learner’s family moment without changing another learner’s plan', () => {
  let state = reducer(initialState, { type: 'set-reward', profileId: first.id, ideaId: 'story', target: 1 });
  state = reducer(state, { type: 'set-reward', profileId: second.id, ideaId: 'art', target: 3 });
  state = reducer(state, { type: 'reset-progress', profileId: first.id });
  expect(rewardProgress(state, first.id)).toBeUndefined();
  expect(rewardProgress(state, second.id)?.ideaId).toBe('art');
});
