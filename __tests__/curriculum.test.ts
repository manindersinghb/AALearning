import { curriculumLessons, expandedWords, instructionAudio, questionAudio, explanationAudio, sceneAudio, sceneQuestionAudio, learningPaths, lessonsForAge, pathForAge } from '../src/data/curriculum';
import { activities, words } from '../src/data/content';
import scripts from '../scripts/narration-scripts.json';
import { initialState, reducer, restoreState } from '../src/data/model';
import { exploredQuestions, recapQuestions, revisionSuggestions } from '../src/data/revision';
import { planProgress, weeklySummary } from '../src/data/learningInsights';
import { usage, usageNarrationCue } from '../src/data/usage';
const narration: Record<string, string> = scripts;
const completion = (id: string, activityId: string, profileId = 'little-explorer', completedAt = '2026-11-04T12:00:00Z', needsReview = false) => ({ id, activityId, profileId, completedAt, needsReview });

test.each([2, 3])('usage narration for age %s reads the visible example/context without the older grammar tip', age => {
  expect(Object.keys(usage).sort()).toEqual(words.map(word => word.id).sort());
  for (const [id, item] of Object.entries(usage)) {
    const cue = usageNarrationCue(id, age);
    expect(narration[cue]).toBe(item.example + ' ' + item.when);
    expect(narration[cue]).not.toContain(item.tip);
  }
});

test('older learners retain every existing full usage cue at the age-four boundary and beyond', () => {
  for (const age of [4, 5, 6, 7, 8, 9]) for (const id of Object.keys(usage)) {
    expect(usageNarrationCue(id, age)).toBe('use-' + id);
    expect(narration[usageNarrationCue(id, age)]).toBeTruthy();
  }
});

test('every age path has distinct English, math and story content with unique identifiers', () => {
  expect(new Set(activities.map(a => a.id)).size).toBe(activities.length);
  expect(new Set(words.map(w => w.id)).size).toBe(words.length);
  expect(pathForAge(2).id).toBe('sprouts'); expect(pathForAge(5).id).toBe('explorers'); expect(pathForAge(8).id).toBe('trailblazers');
  for (const path of learningPaths) for (const subject of ['english', 'math', 'stories'] as const) expect(lessonsForAge(path.minAge, subject).length).toBeGreaterThan(0);
  expect(lessonsForAge(2).some(l => l.id === 'english-color-friends')).toBe(true);
  expect(lessonsForAge(2).some(l => l.id === 'english-silent-letters')).toBe(false);
  expect(lessonsForAge(8).some(l => l.id === 'english-sentence-builders')).toBe(true);
});

test('the shadow show adds a multi-step reasoning story without replacing toddler stories', () => {
  expect(lessonsForAge(2, 'stories').some(l => l.id === 'story-sunny-rainy-walk')).toBe(true);
  expect(lessonsForAge(4, 'stories').some(l => l.id === 'story-shadow-show')).toBe(false);
  for (const age of [5, 8]) {
    const lesson = lessonsForAge(age, 'stories').find(l => l.id === 'story-shadow-show');
    expect(lesson?.scenes).toHaveLength(5);
    expect(new Set(lesson?.scenes.map(s => s.correct)).size).toBe(3);
  }
});

test('every authored lesson and feedback prompt has matching bundled narration text', () => {
  for (const word of expandedWords) { expect(narration[word.id]).toBe(word.word); expect(narration[`use-${word.id}`]).toContain(word.example); }
  for (const lesson of curriculumLessons) {
    expect(lesson.minAge).toBeGreaterThanOrEqual(2); expect(lesson.maxAge).toBeLessThanOrEqual(9);
    expect(narration[instructionAudio(lesson.id)]).toContain(lesson.instruction);
    for (const id of lesson.wordIds) expect(words.some(w => w.id === id)).toBe(true);
    for (const question of lesson.questions) {
      expect(narration[questionAudio(lesson.id, question.id)]).toContain(question.prompt);
      expect(narration[explanationAudio(lesson.id, question.id)]).toBe(question.explanation);
      if (question.tokens) expect([...question.tokens].sort()).toEqual(question.sentence!.split(' ').sort());
      else { expect(question.correct).toBeGreaterThanOrEqual(0); expect(question.correct).toBeLessThan(question.choices.length); expect(new Set(question.choices).size).toBe(question.choices.length); }
    }
    lesson.scenes.forEach((scene, page) => { expect(narration[sceneAudio(lesson.id, page)]).toContain(scene.text); expect(narration[sceneQuestionAudio(lesson.id, page)]).toContain(scene.question); expect(narration[explanationAudio(lesson.id, String(page))]).toBe(scene.explanation); expect(scene.choices[scene.correct]).toBeTruthy(); });
  }
});

test('arithmetic choices match the actual operations and concrete examples', () => {
  for (const lesson of curriculumLessons) for (const question of lesson.questions) if (question.operation) {
    const { left, right, sign, answer } = question.operation;
    expect(answer).toBe(sign === '+' ? left + right : left - right);
    expect(question.choices[question.correct]).toBe(String(answer));
    expect(answer).toBeGreaterThanOrEqual(0); expect(answer).toBeLessThanOrEqual(20);
  }
  const adding = curriculumLessons.find(l => l.id === 'math-adding-to-twenty')!;
  expect(adding.questions[1]!.choices[adding.questions[1]!.correct]).toBe('13');
  const subtracting = curriculumLessons.find(l => l.id === 'math-first-subtraction')!;
  expect(subtracting.questions[2]!.choices[subtracting.questions[2]!.correct]).toBe('1');
});

test('recap eligibility never uses another learner’s sessions or unexplored lesson targets', () => {
  let state = reducer(initialState, { type: 'complete', completion: completion('one', 'english-first-sounds') });
  state = reducer(state, { type: 'complete', completion: completion('two', 'math-first-addition', 'big-explorer') });
  const available = exploredQuestions(state, 'little-explorer');
  expect(available).toHaveLength(3);
  expect(available.every(q => q.lessonId === 'english-first-sounds')).toBe(true);
  const recap = recapQuestions(state, 'little-explorer', new Date('2026-11-04T12:00:00Z'));
  expect(recap.length).toBeLessThanOrEqual(3);
  for (const question of recap) {
    const original = available.find(q => q.id === question.id)!;
    expect(question.choices[question.correct]).toBe(original.choices[original.correct]);
  }
  expect(recapQuestions(initialState, 'little-explorer')).toEqual([]);
});

test('revision suggestions use the latest attempt without treating a retry as an ability score', () => {
  const state = { ...initialState, completions: [completion('old', 'math-first-addition', 'little-explorer', '2026-11-01', true), completion('new', 'math-first-addition', 'little-explorer', '2026-11-04', false), completion('retry', 'english-first-sounds', 'little-explorer', '2026-11-03', true)] };
  const suggestions = revisionSuggestions(state, 'little-explorer');
  expect(suggestions[0]?.activityId).toBe('english-first-sounds');
  expect(suggestions.find(s => s.activityId === 'math-first-addition')?.needsReview).toBe(false);
});

test('seven-day summaries exclude old, future, per-word bookkeeping and other-profile events', () => {
  const state = { ...initialState, completions: [completion('one', 'math-counting'), completion('two', 'word:apple', 'little-explorer', '2026-11-01T12:00:00Z'), completion('raw', 'english:apple'), completion('old', 'story-little-seed', 'little-explorer', '2026-10-20'), completion('future', 'story-little-seed', 'little-explorer', '2026-11-05'), completion('other', 'math-counting', 'big-explorer')] };
  const summary = weeklySummary(state, 'little-explorer', new Date('2026-11-04T18:00:00Z'));
  expect(summary).toMatchObject({ sessions: 2, differentActivities: 2, daysExplored: 2, subjects: { english: 1, math: 1, stories: 0, recap: 0 } });
  expect(summary.days).toHaveLength(7);
});

test('plans start from assignment and profile deletion removes owned plans and private notes', () => {
  let state = reducer(initialState, { type: 'complete', completion: completion('before', 'math-counting') });
  state = reducer(state, { type: 'set-learning-plan', profileId: 'little-explorer', lessonIds: ['math-counting', 'english-color-friends'], createdAt: '2026-11-04T12:01:00Z' });
  expect(planProgress(state, 'little-explorer').every(item => !item.explored)).toBe(true);
  state = reducer(state, { type: 'complete', completion: completion('after', 'math-counting') });
  expect(planProgress(state, 'little-explorer')[0]?.explored).toBe(true);
  state = reducer(state, { type: 'add-feedback-note', note: { id: 'private-one', profileId: 'little-explorer', text: 'Revisit cloud together.', createdAt: '2026-11-04' } });
  state = reducer(state, { type: 'add-feedback-note', note: { id: 'private-two', profileId: 'big-explorer', text: 'Try the next story.', createdAt: '2026-11-04' } });
  expect(restoreState(JSON.parse(JSON.stringify(state)))).toEqual(state);
  state = reducer(state, { type: 'delete-profile', profileId: 'little-explorer' });
  expect(state.learningPlans).toEqual([]);
  expect(state.feedbackNotes.map(n => n.id)).toEqual(['private-two']);
});

test('version-two data gains empty planning fields while preserving existing rewards and notes reject malformed input', () => {
  const { learningPlans: _plans, feedbackNotes: _notes, ...old } = initialState;
  const loaded = restoreState({ ...old, version: 2 });
  expect(loaded.version).toBe(3); expect(loaded.learningPlans).toEqual([]); expect(loaded.feedbackNotes).toEqual([]);
  expect(reducer(initialState, { type: 'set-learning-plan', profileId: 'little-explorer', lessonIds: ['unknown-lesson'], createdAt: '2026-11-04' })).toBe(initialState);
  expect(() => restoreState({ ...initialState, feedbackNotes: [{ id: 'bad', profileId: 'unknown', text: 'Note', createdAt: '2026-11-04' }] })).toThrow();
});

test('word recap pictures stay aligned after shuffling and never introduce another learner’s words', () => {
  const state = { ...initialState, completions: [completion('red', 'english:red'), completion('blue', 'english:blue'), completion('other', 'english:yellow', 'big-explorer')] };
  const questions = recapQuestions(state, 'little-explorer', new Date('2026-11-04T12:00:00Z'));
  const pictures: Record<string, string> = { Red: '🔴', Blue: '🔵' };
  expect(questions).toHaveLength(2);
  for (const question of questions) for (const [index, choice] of question.choices.entries()) {
    expect(choice in pictures).toBe(true);
    expect(question.choiceVisuals?.[index]).toBe(pictures[choice]);
  }
});
