import { initialState, reducer, restoreState } from '../src/data/model';
import { lessonsForPathTopic, recommendedAgePath, topicsForPath } from '../src/data/pathPlacement';
import type { CurriculumLesson } from '../src/data/curriculum';
import type { PathTopic } from '../src/data/pathPlacement';

function lesson(id: string, subject: CurriculumLesson['subject'], minAge: number, maxAge: number): CurriculumLesson {
  return { id, subject, minAge, maxAge, title: id, subtitle: '', age: '', minutes: 3, emoji: '', color: '', skill: '', kind: 'questions', instruction: '', wordIds: [], questions: [], scenes: [] };
}
const catalog = [
  lesson('count-shapes', 'math', 2, 3),
  lesson('repair-repeat', 'math', 4, 6),
  lesson('read-clues', 'stories', 7, 9),
  lesson('grow-pattern', 'math', 7, 9),
  lesson('compare-rules', 'math', 8, 9),
];

test('recommends the actual age band at both boundaries without guessing missing ages', () => {
  expect([2, 3, 4, 6, 7, 9, 10, undefined, NaN].map(age => recommendedAgePath(age)?.id))
    .toEqual(['sprouts', 'sprouts', 'explorers', 'explorers', 'trailblazers', 'trailblazers', undefined, undefined, undefined]);
});

test('only returns the selected topic and placement, with finer age filtering', () => {
  expect(lessonsForPathTopic(catalog, 'sprouts', 'math', 3).map(l => l.id)).toEqual(['count-shapes']);
  expect(lessonsForPathTopic(catalog, 'explorers', 'math', 5).map(l => l.id)).toEqual(['repair-repeat']);
  expect(lessonsForPathTopic(catalog, 'trailblazers', 'math', 7).map(l => l.id)).toEqual(['grow-pattern']);
  expect(lessonsForPathTopic(catalog, 'trailblazers', 'math', 8).map(l => l.id)).toEqual(['grow-pattern', 'compare-rules']);
});

test('hides topics without eligible lessons', () => {
  expect(topicsForPath(catalog, 'explorers', 5)).toEqual(['math']);
  expect(topicsForPath(catalog, 'trailblazers', 8)).toEqual(['math', 'stories']);
});



test('keeps the saved placement with its own profile through restoration', () => {
  const old = restoreState(initialState);
  expect(old.profiles.every(profile => profile.learningPath === undefined)).toBe(true);
  const placed = reducer(old, { type: 'select-learning-path', profileId: 'little-explorer', path: 'sprouts' });
  const switched = reducer(placed, { type: 'select-profile', id: 'big-explorer' });
  expect(reducer(switched, { type: 'select-learning-path', profileId: 'little-explorer', path: 'trailblazers' })).toBe(switched);
  const final = reducer(switched, { type: 'select-learning-path', profileId: 'big-explorer', path: 'explorers' });
  expect(restoreState(JSON.parse(JSON.stringify(final))).profiles.map(profile => profile.learningPath))
    .toEqual(['sprouts', 'explorers']);
});

test('remembers independent topics, rejects stale actions and clears the topic on a new placement', () => {
  const placed = reducer(structuredClone(initialState), { type: 'select-learning-path', profileId: 'little-explorer', path: 'sprouts' });
  const math = reducer(placed, { type: 'select-learning-topic', profileId: 'little-explorer', topic: 'math' });
  const switched = reducer(math, { type: 'select-profile', id: 'big-explorer' });
  expect(reducer(switched, { type: 'select-learning-topic', profileId: 'little-explorer', topic: 'stories' })).toBe(switched);
  expect(reducer(switched, { type: 'select-learning-topic', profileId: 'big-explorer', topic: 'math' })).toBe(switched);
  const older = reducer(switched, { type: 'select-learning-path', profileId: 'big-explorer', path: 'explorers' });
  expect(reducer(older, { type: 'select-learning-topic', profileId: 'big-explorer', topic: 'invalid' as PathTopic })).toBe(older);
  const selected = reducer(older, { type: 'select-learning-topic', profileId: 'big-explorer', topic: 'english' });
  expect(reducer(selected, { type: 'select-learning-topic', profileId: 'big-explorer', topic: 'english' })).toBe(selected);
  const restored = restoreState(JSON.parse(JSON.stringify(selected)));
  expect(restored.profiles.map(profile => profile.lastTopic)).toEqual(['math', 'english']);
  const samePath = reducer(restored, { type: 'select-learning-path', profileId: 'big-explorer', path: 'explorers' });
  expect(samePath.profiles[1]!.lastTopic).toBe('english');
  const newPath = reducer(samePath, { type: 'select-learning-path', profileId: 'big-explorer', path: 'trailblazers' });
  expect(newPath.profiles.map(profile => profile.lastTopic)).toEqual(['math', undefined]);
});

test.each([1, 2, 3])('restores version %i without inventing topics or losing progress, including a second restoration', version => {
  const fixture = { ...structuredClone(initialState), version, completions: [{ id: 'qa-completion', profileId: 'little-explorer', activityId: 'math-count', completedAt: '2026-12-15T12:00:00Z' }] };
  const restored = restoreState(fixture);
  expect(restored.profiles.every(profile => profile.lastTopic === undefined && profile.learningPath === undefined)).toBe(true);
  expect(restored.completions).toEqual(fixture.completions);
  expect(restoreState(JSON.parse(JSON.stringify(restored)))).toEqual(restored);
});

test('rejects a malformed saved topic without overwriting existing data', () => {
  const fixture = structuredClone(initialState);
  (fixture.profiles[0] as { lastTopic?: string }).lastTopic = 'invalid';
  expect(() => restoreState(fixture)).toThrow('Your existing data has not been overwritten.');
});
