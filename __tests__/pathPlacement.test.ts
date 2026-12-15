import { initialState, reducer, restoreState } from '../src/data/model';
import { lessonsForPathTopic, recommendedAgePath, topicsForPath } from '../src/data/pathPlacement';
import type { CurriculumLesson } from '../src/data/curriculum';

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
