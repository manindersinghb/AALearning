import { curriculumLessons } from '../src/data/curriculum';
import {
  chaptersForEnglishCourse, englishGoals, validEnglishCourse,
  type EnglishCourseSelection,
} from '../src/data/englishCourse';
import teacherOne from '../src/data/teacherLesson.json';
import teacherTwo from '../src/data/teacherLevelTwo.json';
import teacherThree from '../src/data/teacherLevelThree.json';
import { readingLessonFor } from '../src/data/readingLessons';
import { conversationPractice, conversationLines } from '../src/data/conversationPractice';
import { conversationRepairLines } from '../src/data/conversationRepair';
import { conversationLessonFor } from '../src/data/conversationLessons';
import { storyStudio, storyStudioLines } from '../src/data/storyStudio';
import { workshopById } from '../src/data/sentenceWorkshop';

const selection: EnglishCourseSelection = {
  choices: [
    { goalId: 'sentences', startChapterId: 'build-and-repair' },
    { goalId: 'sounds', startChapterId: 'word-patterns' },
  ],
};

test('every offered chapter has a specific objective and real bundled practice', () => {
  const chapters = englishGoals.flatMap(goal => goal.chapters);
  expect(new Set(englishGoals.map(goal => goal.id)).size).toBe(englishGoals.length);
  expect(new Set(chapters.map(chapter => chapter.id)).size).toBe(chapters.length);
  const teacherText = { 1: teacherOne.sentence, 2: teacherTwo.sentence, 3: teacherThree.story };
  const teacherCue = { 1: teacherOne.sentenceCue, 2: teacherTwo.sentenceCue, 3: teacherThree.storyCue };
  for (const chapter of chapters) {
    expect(chapter.title.trim().length).toBeGreaterThan(0);
    expect(chapter.objective.trim().length).toBeGreaterThan(0);
    expect(chapter.example.trim().length).toBeGreaterThan(0);
    expect(chapter.lessonIds.length > 0 || chapter.teacherLevel !== undefined || chapter.readingLessonId !== undefined || chapter.conversationLessonId !== undefined || chapter.storyLessonId !== undefined || !!chapter.workshopLessonIds?.length).toBe(true);
    for (const id of chapter.workshopLessonIds ?? []) expect(workshopById(id)?.model.narration.text.trim().length).toBeGreaterThan(0);
    if (chapter.readingLessonId) {
      const definition = readingLessonFor(chapter.readingLessonId);
      expect(definition.lesson.title.trim()).not.toBe('');
      expect(definition.lines[definition.lesson.introCue]?.trim().length).toBeGreaterThan(0);
    }
    if (chapter.conversationLessonId) {
      const unit = conversationLessonFor(chapter.conversationLessonId);
      const original = unit.id === conversationPractice.id;
      const lines = original ? conversationLines() : conversationRepairLines();
      expect(unit.id).toBe(chapter.conversationLessonId);
      expect(unit.guided.turns.map(turn => turn.role)).toEqual(original ? ['ask', 'clarify', 'explain'] : ['check', 'plan', 'repair']);
      expect(unit.model.turns).toHaveLength(3);
      expect(unit.fresh).toHaveLength(2);
      expect(lines).toHaveLength(38);
      expect(lines.every(line => line.cue.startsWith(original ? 'talk:' : 'talk2:') && line.text.trim().length > 0)).toBe(true);
    }
    if (chapter.storyLessonId) {
      expect(chapter.storyLessonId).toBe(storyStudio.id);
      expect(storyStudio.guided.turns.map(turn => turn.role)).toEqual(['retell', 'explain', 'transfer']);
      expect(storyStudio.fresh).toHaveLength(2);
      expect(storyStudioLines()).toHaveLength(42);
      expect(storyStudioLines().every(line => line.cue.startsWith('storylab:') && line.text.trim().length > 0)).toBe(true);
    }
    expect(new Set(chapter.lessonIds).size).toBe(chapter.lessonIds.length);
    for (const id of chapter.lessonIds) {
      const lesson = curriculumLessons.find(item => item.id === id);
      expect(lesson).toBeDefined();
      expect(['english', 'stories']).toContain(lesson?.subject);
      expect(lesson?.kind === 'words' ? lesson.wordIds.length : lesson?.kind === 'story' ? lesson.scenes.length : lesson?.questions.length).toBeGreaterThan(0);
    }
    if (chapter.teacherLevel !== undefined) {
      expect(teacherText[chapter.teacherLevel].trim().length).toBeGreaterThan(0);
      expect(teacherCue[chapter.teacherLevel]).toMatch(/^teacher/);
    }
  }
});

test('a parent can start at a later chapter and keep their chosen goal order', () => {
  const planned = chaptersForEnglishCourse(selection);
  expect(planned.map(chapter => [chapter.goalId, chapter.id])).toEqual([
    ['sentences', 'build-and-repair'],
    ['sentences', 'connect-ideas'],
    ['sentences', 'describe-clearly'],
    ['sentences', 'compare-and-choose'],
    ['sounds', 'word-patterns'],
  ]);
  expect(planned[0]?.lessonIds[0]).toBe('english-sentence-builders');
  expect(planned[1]?.teacherLevel).toBe(2);
  expect(planned[0]?.goalTitle).toBe('Sentences & grammar');
  expect(planned.map(chapter => chapter.id)).not.toContain('word-jobs');
  expect(planned.map(chapter => chapter.id)).not.toContain('beginning-sounds');
});

test('every visible starting chapter yields a nonempty plan beginning at that choice', () => {
  for (const goal of englishGoals) {
    for (const chapter of goal.chapters) {
      const choice: EnglishCourseSelection = { choices: [{ goalId: goal.id, startChapterId: chapter.id }] };
      expect(validEnglishCourse(choice)).toBe(true);
      const planned = chaptersForEnglishCourse(choice);
      expect(planned[0]?.id).toBe(chapter.id);
      expect(planned.every(item => item.goalId === goal.id)).toBe(true);
    }
  }
});

test('a saved story-language entry can skip earlier conversation practice without adding other goals', () => {
  const chosen: EnglishCourseSelection = { choices: [{ goalId: 'conversation', startChapterId: 'explain-stories' }] };
  expect(chaptersForEnglishCourse(chosen).map(chapter => chapter.id)).toEqual(['explain-stories', 'retell-explain-transfer']);
  expect(chaptersForEnglishCourse(chosen)[0]?.teacherLevel).toBe(3);
  expect(chaptersForEnglishCourse(chosen)[0]?.lessonIds).toEqual(['story-missing-paintbrush', 'story-shadow-show']);
});

test('serialization preserves choices and planning does not mutate saved choices or the shared catalog', () => {
  const saved = JSON.parse(JSON.stringify(selection)) as EnglishCourseSelection;
  const before = structuredClone(saved);
  const planned = chaptersForEnglishCourse(saved);
  expect(validEnglishCourse(saved)).toBe(true);
  expect(planned).toEqual(chaptersForEnglishCourse(selection));
  planned[0]!.lessonIds.push('unrelated-lesson');
  expect(chaptersForEnglishCourse(saved)[0]?.lessonIds).not.toContain('unrelated-lesson');
  expect(saved).toEqual(before);
});

test.each([
  ['missing selection', undefined],
  ['null selection', null],
  ['primitive selection', 'sentences'],
  ['array instead of selection', []],
  ['missing choices', {}],
  ['non-array choices', { choices: 'sentences' }],
  ['empty choices', { choices: [] }],
  ['missing choice fields', { choices: [{}] }],
  ['primitive choice', { choices: ['sentences'] }],
  ['array choice', { choices: [['sentences', 'word-jobs']] }],
  ['unknown goal', { choices: [{ goalId: 'unknown', startChapterId: 'word-jobs' }] }],
  ['unknown starting chapter', { choices: [{ goalId: 'sentences', startChapterId: 'unknown' }] }],
  ['chapter from another goal', { choices: [{ goalId: 'sounds', startChapterId: 'word-jobs' }] }],
  ['duplicate goal', { choices: [{ goalId: 'sentences', startChapterId: 'word-jobs' }, { goalId: 'sentences', startChapterId: 'connect-ideas' }] }],
  ['oversized choices', { choices: [...selection.choices, ...selection.choices] }],
  ['sparse choices', { choices: new Array(1) }],
])('rejects %s instead of guessing a chapter', (_description, candidate) => {
  expect(validEnglishCourse(candidate)).toBe(false);
  expect(chaptersForEnglishCourse(candidate as EnglishCourseSelection)).toEqual([]);
});
