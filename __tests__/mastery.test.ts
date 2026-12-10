import { initialState, reducer, restoreState } from '../src/data/model';
import { masteryLevels, masteryPassed, masteryScore } from '../src/data/mastery';
import { activities } from '../src/data/content';
import { weeklySummary } from '../src/data/learningInsights';

const profileId = 'big-explorer';
const completedAt = '2026-12-03T16:00:00Z';
const correct = (level: number) => masteryLevels[level - 1]!.questions.map(q => q[3]);
const miss = (answers: number[], index: number) => answers.map((value, i) => i === index ? (value + 1) % 3 : value);
const finish = (state: typeof initialState, level: number, answers: number[], id = profileId) =>
  reducer(state, { type: 'complete-mastery', profileId: id, level, answers, completedAt });

test('each level has five valid questions and real linked practice activities', () => {
  expect(masteryLevels).toHaveLength(3);
  for (const [index, level] of masteryLevels.entries()) {
    expect(level.questions).toHaveLength(5);
    expect(masteryScore(index + 1, correct(index + 1))).toBe(5);
    expect(level.lessons.every(id => activities.some(a => a.id === id))).toBe(true);
  }
});

test('four correct unlocks a level once; three correct or skipping a level does not', () => {
  const four = miss(correct(1), 0);
  const three = miss(four, 1);
  expect(finish(initialState, 1, three)).toBe(initialState);
  expect(finish(initialState, 2, correct(2))).toBe(initialState);
  const one = finish(initialState, 1, four);
  expect(masteryPassed(one.completions, profileId)).toBe(1);
  expect(finish(one, 1, correct(1))).toBe(one);
  const two = finish(one, 2, correct(2));
  expect(masteryPassed(two.completions, profileId)).toBe(2);
  expect(masteryPassed(finish(two, 3, correct(3)).completions, profileId)).toBe(3);
});

test('restoring, resetting, profile age and summary preserve privacy and rules', () => {
  expect(finish(initialState, 1, correct(1), 'little-explorer')).toBe(initialState);
  expect(finish(initialState, 1, [0, 1])).toBe(initialState);
  expect(finish(initialState, 1, [0, 1, 2, 0, 99])).toBe(initialState);
  let state = finish(initialState, 1, correct(1));
  state = restoreState(JSON.parse(JSON.stringify(state)));
  expect(masteryPassed(state.completions, profileId)).toBe(1);
  expect(masteryPassed(state.completions, 'little-explorer')).toBe(0);
  expect(weeklySummary(state, profileId, new Date(completedAt)).sessions).toBe(0);
  expect(reducer(state, { type: 'reset-progress', profileId }).completions).toEqual([]);
  expect(reducer(state, { type: 'delete-profile', profileId }).completions).toEqual([]);
  expect(reducer(initialState, { type: 'complete', completion: { id:'inject',activityId:'mastery:1',profileId,completedAt } })).toBe(initialState);
});
