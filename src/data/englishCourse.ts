export type EnglishGoalId = 'sounds' | 'sentences' | 'conversation';
export type WorkshopMode = 'supported' | 'challenge';
export type EnglishCourseSelection = {
  choices: { goalId: EnglishGoalId; startChapterId: string }[];
  workshopMode?: WorkshopMode;
};
export type EnglishChapter = {
  id: string;
  title: string;
  objective: string;
  example: string;
  lessonIds: string[];
  teacherLevel?: 1 | 2 | 3;
  workshopLessonIds?: string[];
};
export type EnglishGoal = {
  id: EnglishGoalId;
  title: string;
  description: string;
  chapters: EnglishChapter[];
};
export type EnglishCourseChapter = EnglishChapter & {
  goalId: EnglishGoalId;
  goalTitle: string;
};

// Chapters connect reviewed lessons, recorded teachers and the authored workshop.
// The systematic sound/spelling sequence remains separate curriculum work.
// Choosing or opening chapters does not award mastery.
export const englishGoals: EnglishGoal[] = [
  {
    id: 'sounds',
    title: 'Sounds & word patterns',
    description: 'Explore beginning sounds and written words with silent letters.',
    chapters: [
      {
        id: 'beginning-sounds',
        title: 'Beginning sounds',
        objective: 'Listen for words that begin with the same sound.',
        example: 'Moon and milk begin with the same sound.',
        lessonIds: ['english-first-sounds'],
      },
      {
        id: 'word-patterns',
        title: 'Word patterns',
        objective: 'Notice letters that are written but not heard in familiar words.',
        example: 'Write and right sound the same, but have different meanings.',
        lessonIds: ['english-silent-letters'],
      },
    ],
  },
  {
    id: 'sentences',
    title: 'Sentences & grammar',
    description: 'Explore word jobs, build sentences and connect an idea to its reason.',
    chapters: [
      {
        id: 'word-jobs',
        title: 'Word jobs',
        objective: 'Explore how nouns, verbs, adjectives and pronouns help a sentence make sense.',
        example: 'In “Mia rolls the red ball,” red describes the ball.',
        lessonIds: ['english-naming-words', 'english-action-words', 'english-describing-words'],
        teacherLevel: 1,
        workshopLessonIds: ['who-does-what'],
      },
      {
        id: 'build-and-repair',
        title: 'Build and repair sentences',
        objective: 'Put words in order and choose forms that fit the sentence.',
        example: 'The dog runs. Two cats are sleeping.',
        lessonIds: ['english-sentence-builders', 'english-little-grammar', 'english-a-and-an'],
        workshopLessonIds: ['who-does-what', 'useful-detail'],
      },
      {
        id: 'connect-ideas',
        title: 'Connect ideas',
        objective: 'Use a short story to explore pronouns, results and reasons with so and because.',
        example: 'Luna kept the book in her bag because the rain could make it wet.',
        lessonIds: [],
        teacherLevel: 2,
        workshopLessonIds: ['ask-and-explain'],
      },
    ],
  },
  {
    id: 'conversation',
    title: 'Conversation & stories',
    description: 'Use words for everyday moments and explain ideas from a short story.',
    chapters: [
      {
        id: 'everyday-conversations',
        title: 'Everyday conversations',
        objective: 'Practice kind requests, asking for clarification and thanking someone.',
        example: 'Could you say that again, please?',
        lessonIds: ['english-helpful-phrases', 'english-words-in-the-world'],
        workshopLessonIds: ['ask-and-explain'],
      },
      {
        id: 'explain-stories',
        title: 'Explain stories',
        objective: 'Use details from a story to explain what happened and support a reason.',
        example: 'Leaves blew across the path. That is a clue that it was windy.',
        lessonIds: ['story-missing-paintbrush', 'story-shadow-show'],
        teacherLevel: 3,
      },
    ],
  },
];

export function validEnglishCourse(value: unknown): value is EnglishCourseSelection {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const mode = (value as { workshopMode?: unknown }).workshopMode;
  if (mode !== undefined && mode !== 'supported' && mode !== 'challenge') return false;
  const choices = (value as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length < 1 || choices.length > englishGoals.length) return false;
  const seen = new Set<EnglishGoalId>();
  for (const choice of choices) {
    if (!choice || typeof choice !== 'object' || Array.isArray(choice)) return false;
    const goal = englishGoals.find(item => item.id === choice.goalId);
    if (!goal || seen.has(goal.id) || !goal.chapters.some(chapter => chapter.id === choice.startChapterId)) return false;
    seen.add(goal.id);
  }
  return true;
}

/** Parent choice determines entry and order; age and prior completion do not. */
export function chaptersForEnglishCourse(selection: EnglishCourseSelection): EnglishCourseChapter[] {
  if (!validEnglishCourse(selection)) return [];
  return selection.choices.flatMap(choice => {
    const goal = englishGoals.find(item => item.id === choice.goalId)!;
    const start = goal.chapters.findIndex(chapter => chapter.id === choice.startChapterId);
    return goal.chapters.slice(start).map(chapter => ({
      ...chapter,
      lessonIds: [...chapter.lessonIds],
      ...(chapter.workshopLessonIds ? { workshopLessonIds: [...chapter.workshopLessonIds] } : {}),
      goalId: goal.id,
      goalTitle: goal.title,
    }));
  });
}
