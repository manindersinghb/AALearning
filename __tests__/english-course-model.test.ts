import { initialState, reducer, restoreState } from '../src/data/model';
import type { EnglishCourseSelection } from '../src/data/englishCourse';

const sentenceChoice = (): EnglishCourseSelection => ({ choices: [{ goalId: 'sentences', startChapterId: 'build-and-repair' }] });
test('a parent can configure a different child without changing the active child or existing plans/progress', () => {
  const state = structuredClone(initialState);
  state.completions = [{ id: 'qa-session', profileId: 'big-explorer', activityId: 'english-sentence-builders', completedAt: '2026-12-15T19:00:00Z' }];
  state.learningPlans = [{ profileId: 'big-explorer', lessonIds: ['english-little-grammar'], baselineIds: [], createdAt: '2026-12-15T19:00:00Z' }];
  const choice = sentenceChoice();
  const configured = reducer(state, { type: 'set-english-course', profileId: 'big-explorer', selection: choice });
  expect(configured.activeProfileId).toBe('little-explorer');
  expect(configured.profiles[0]!.englishCourse).toBeUndefined();
  expect(configured.profiles[1]!.englishCourse).toEqual(sentenceChoice());
  expect(configured.profiles[1]!.learningPath).toBeUndefined();
  expect(configured.completions).toEqual(state.completions);
  expect(configured.learningPlans).toEqual(state.learningPlans);
  choice.choices[0]!.startChapterId = 'word-jobs';
  expect(configured.profiles[1]!.englishCourse).toEqual(sentenceChoice());
  const restored = restoreState(JSON.parse(JSON.stringify(configured)));
  expect(restoreState(JSON.parse(JSON.stringify(restored)))).toEqual(restored);
  expect(restored).toEqual(configured);
});

test('invalid or missing-profile course updates are ignored, and removal retains progress and other child choices', () => {
  const first = reducer(structuredClone(initialState), { type: 'set-english-course', profileId: 'big-explorer', selection: sentenceChoice() });
  const both = reducer(first, { type: 'set-english-course', profileId: 'little-explorer', selection: { choices: [{ goalId: 'sounds', startChapterId: 'beginning-sounds' }] } });
  expect(reducer(both, { type: 'set-english-course', profileId: 'deleted-child', selection: sentenceChoice() })).toBe(both);
  expect(reducer(both, { type: 'set-english-course', profileId: 'big-explorer', selection: { choices: [{ goalId: 'sounds', startChapterId: 'build-and-repair' }] } })).toBe(both);
  const removed = reducer(both, { type: 'set-english-course', profileId: 'big-explorer', selection: null });
  expect(removed.profiles[1]!.englishCourse).toBeUndefined();
  expect(removed.profiles[0]!.englishCourse).toEqual(both.profiles[0]!.englishCourse);
  expect(removed.completions).toEqual(both.completions);
  expect(reducer(both, { type: 'reset-progress', profileId: 'big-explorer' }).profiles[1]!.englishCourse).toEqual(sentenceChoice());
});

test.each([1, 2, 3])('version %i data restores without inventing a course or losing existing completions', version => {
  const fixture = { ...structuredClone(initialState), version, completions: [{ id: 'old-qa-session', profileId: 'big-explorer', activityId: 'english-naming-words', completedAt: '2026-12-15T19:00:00Z' }] };
  const restored = restoreState(fixture);
  expect(restored.profiles.every(profile => profile.englishCourse === undefined)).toBe(true);
  expect(restored.completions).toEqual(fixture.completions);
  expect(restoreState(JSON.parse(JSON.stringify(restored)))).toEqual(restored);
});

test('a malformed stored course fails closed without replacing existing data', () => {
  const state = structuredClone(initialState);
  (state.profiles[1] as { englishCourse?: unknown }).englishCourse = { choices: [] };
  expect(() => restoreState(state)).toThrow('Your existing data has not been overwritten.');
});
