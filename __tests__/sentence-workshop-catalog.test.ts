import { allWorkshopLessons, builtSentence, sentenceFits, sentenceWorkshopLessons, workshopLines } from '../src/data/sentenceWorkshop';
import { englishGoals, validEnglishCourse } from '../src/data/englishCourse';
import { initialState, reducer, restoreState } from '../src/data/model';

test('the three skills offer distinct modeled, practiced and fresh examples with specific feedback', () => {
  expect(sentenceWorkshopLessons.map(lesson => lesson.title)).toEqual(['Who does what?', 'Add a useful detail', 'Ask and explain']);
  const cues = sentenceWorkshopLessons.flatMap(workshopLines);
  expect(cues).toHaveLength(42);
  expect(new Set(cues.map(line => line.cue)).size).toBe(42);
  expect(cues.every(line => line.cue.startsWith('workshop:') && line.text.trim().length > 15)).toBe(true);
  const targets = [
    ['The dog runs.', 'Two cats nap.', 'The birds sing.'],
    ['Mia reads under the tree.', 'The kite floats gently.', 'Sam paints after lunch.'],
    ['Where is Nia going?', 'Leo wore a coat because it was cold.', 'The game ended because it got dark.'],
  ];
  sentenceWorkshopLessons.forEach((lesson, index) => {
    expect(lesson.fresh).toHaveLength(2);
    const tasks = [lesson.practice, ...lesson.fresh];
    expect(tasks.map(task => builtSentence(task, task.acceptedOrders[0]!))).toEqual(targets[index]);
    expect(new Set(tasks.map(task => task.id)).size).toBe(3);
    expect(tasks.every(task => builtSentence(task, task.acceptedOrders[0]!) !== lesson.model.sentence)).toBe(true);
    tasks.forEach(task => {
      task.acceptedOrders.forEach(order => expect(sentenceFits(task, order)).toBe(true));
      const order = task.acceptedOrders[0]!;
      expect(sentenceFits(task, order.slice(0, -1))).toBe(false);
      expect(sentenceFits(task, [...order].reverse())).toBe(false);
      const extra = task.tiles.find(tile => !order.includes(tile.id))!;
      expect(sentenceFits(task, [...order.slice(0, -1), extra.id, order.at(-1)!])).toBe(false);
      expect(task.hint.text).not.toBe(task.explanation.text);
    });
    expect(lesson.practice.followUp?.choices.filter(choice => choice.correct)).toHaveLength(1);
  });
  const detail = sentenceWorkshopLessons[1]!.fresh[0]!;
  expect(sentenceFits(detail, ['the', 'kite', 'gently', 'floats', 'period'])).toBe(true);
});

test('course chapter links reach authored workshops and optional parent delivery style restores independently', () => {
  const ids = new Set(allWorkshopLessons.map(lesson => lesson.id));
  for (const chapter of englishGoals.flatMap(goal => goal.chapters)) {
    for (const id of chapter.workshopLessonIds ?? []) expect(ids.has(id)).toBe(true);
  }
  const state = structuredClone(initialState);
  const choice = { choices: [{ goalId: 'sentences' as const, startChapterId: 'build-and-repair' }], workshopMode: 'challenge' as const };
  const saved = reducer(state, { type: 'set-english-course', profileId: 'big-explorer', selection: choice });
  expect(saved.profiles[0]!.englishCourse).toBeUndefined();
  expect(saved.profiles[1]!.englishCourse).toEqual(choice);
  const restored = restoreState(JSON.parse(JSON.stringify(saved)));
  expect(restoreState(JSON.parse(JSON.stringify(restored)))).toEqual(saved);
  expect(validEnglishCourse({ ...choice, workshopMode: 'automatic' })).toBe(false);
  expect(saved.completions).toEqual(state.completions);
});
