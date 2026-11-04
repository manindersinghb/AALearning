import { initialState, reducer, restoreState } from '../src/data/model';

describe('a learning guide for each child', () => {
  test('choosing Sunny for one child leaves the other child’s guide unchanged', () => {
    const selected = reducer(initialState, { type: 'select-guide', profileId: 'little-explorer', guideId: 'labrador' });
    expect(selected.profiles.find(p => p.id === 'little-explorer')?.guideId).toBe('labrador');
    expect(selected.profiles.find(p => p.id === 'big-explorer')?.guideId).toBe('pip');
    const switched = reducer(selected, { type: 'select-profile', id: 'big-explorer' });
    expect(switched.profiles.find(p => p.id === switched.activeProfileId)?.guideId).toBe('pip');
  });
  test('the guide choice survives saving and reloading', () => {
    const selected = reducer(initialState, { type: 'select-guide', profileId: 'big-explorer', guideId: 'labrador' });
    expect(restoreState(JSON.parse(JSON.stringify(selected))).profiles.find(p => p.id === 'big-explorer')?.guideId).toBe('labrador');
  });
  test('older saved profiles receive Pip without losing their progress', () => {
    const legacy = { ...initialState, profiles: initialState.profiles.map(({ guideId: _guide, ...profile }) => profile), completions: [{ id: 'old-session', profileId: 'little-explorer', activityId: 'math-counting', completedAt: '2026-10-29T15:00:00Z' }] };
    const restored = restoreState(legacy);
    expect(restored.profiles.every(p => p.guideId === 'pip')).toBe(true);
    expect(restored.completions).toEqual(legacy.completions);
  });
});
