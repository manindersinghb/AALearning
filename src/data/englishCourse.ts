import type { ReadingKind } from './readingPilot';
import type { ConversationLessonId } from './conversationPractice';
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
  readingLessonId?: ReadingKind;
  conversationLessonId?: ConversationLessonId;
  storyLessonId?: 'retell-explain-transfer';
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
// Cumulative reading units are included; further spelling patterns remain.
// Choosing or opening chapters does not award mastery.
export const englishGoals: EnglishGoal[] = [
  {
    id: 'sounds',
    title: 'Sounds & word patterns',
    description: 'Explore sound and letter links, change short words, read connected lines and notice silent letters.',
    chapters: [
      {
        id: 'beginning-sounds',
        title: 'Sounds and letters',
        objective: 'Link m, a, s and t to sounds in short words with a grown-up.',
        example: 'Find m at the start of mat and t at the end of at.',
        lessonIds: ['english-first-sounds'],
        readingLessonId: 'sound-links',
      },
      {
        id: 'blend-and-build',
        title: 'Blend and build words',
        objective: 'Build short words with m, a, s, t, p, i and n, then read them together.',
        example: 'Build pan with p, a and n, then build pin with p, i and n.',
        lessonIds: [],
        readingLessonId: 'blend-and-build',
      },
      {
        id: 'short-text',
        title: 'Read short lines',
        objective: 'Read two tiny texts with m, a, s, t, p, i and n and talk about what happens.',
        example: 'Sit, Sam. Sam sat.',
        lessonIds: [],
        readingLessonId: 'short-text',
      },
      {
        id: 'more-sound-links',
        title: 'More sounds and letters',
        objective: 'Add short-o, hard-c, d and hard-g to the first seven letter links with a grown-up.',
        example: 'Find o in the middle of pot and c at the start of cat.',
        lessonIds: [],
        readingLessonId: 'more-sound-links',
      },
      {
        id: 'change-short-words',
        title: 'Change one letter',
        objective: 'Change one letter to build eight short words, then blend and explain them together.',
        example: 'Change cot into cat, then change cat into cap.',
        lessonIds: [],
        readingLessonId: 'more-blend-and-build',
      },
      {
        id: 'read-for-meaning',
        title: 'Read for meaning',
        objective: 'Read two short texts using the eleven introduced letters and find who can do each action.',
        example: 'Dan can dig. Sam can mop.',
        lessonIds: [],
        readingLessonId: 'more-short-text',
      },
      {
        id: 'read-and-match',
        title: 'Read and match',
        objective: 'Try printed words before their references, match pictures and talk about meaning.',
        example: 'Read map, then find the picture that shows a place.',
        lessonIds: [],
        readingLessonId: 'print-first-words',
      },
      {
        id: 'read-little-scenes',
        title: 'Read little scenes',
        objective: 'Read three short scenes and find details about place, order and who can do an action.',
        example: 'Sam sat on a mat. A cat sat on Sam.',
        lessonIds: [],
        readingLessonId: 'scene-texts',
      },
      {
        id: 'short-e-b-h',
        title: 'Short e, b and h',
        objective: 'Add short e, b and h to the earlier letter links with a grown-up.',
        example: 'Find e in the middle of pen, b at the start of bin and h at the start of hat.',
        lessonIds: [],
        readingLessonId: 'short-e-links',
      },
      {
        id: 'short-e-word-changes',
        title: 'Change and blend more words',
        objective: 'Change one letter at a time across eight words using fourteen introduced links.',
        example: 'Change hen into pen, then change pen into pin.',
        lessonIds: [],
        readingLessonId: 'short-e-build',
      },
      {
        id: 'short-e-stories',
        title: 'Read with new letter links',
        objective: 'Read two short texts with the new links and find who had or hid an object.',
        example: 'Ben had a pen. Pam had a hat.',
        lessonIds: [],
        readingLessonId: 'short-e-text',
      },
      {
        id: 'short-u-f-l',
        title: 'Short u, f and l',
        objective: 'Add short u, f and l to the earlier fourteen links with a grown-up.',
        example: 'Find u in the middle of sun, f at the start of fun and l at the start of log.',
        lessonIds: [],
        readingLessonId: 'short-u-links',
      },
      {
        id: 'short-u-word-steps',
        title: 'From sun to log',
        objective: 'Spell eight heard words, changing one letter at a time with seventeen introduced links.',
        example: 'Change sun into fun, then change fun into fan.',
        lessonIds: [],
        readingLessonId: 'short-u-build',
      },
      {
        id: 'short-u-scenes',
        title: 'Read with short u',
        objective: 'Try two short printed scenes and find the stated place or object.',
        example: 'Gus had a fan. Gus set it on a mat.',
        lessonIds: [],
        readingLessonId: 'short-u-text',
      },
      {
        id: 'r-k-v',
        title: 'Add r, k and v',
        objective: 'Add r, k and v to seventeen earlier sound-letter links with a grown-up.',
        example: 'Listen to the first sounds in ram, kit and van; explore their written letters.',
        lessonIds: [],
        readingLessonId: 'r-k-v-links',
      },
      {
        id: 'r-k-v-word-steps',
        title: 'From ram to kid',
        objective: 'Change one letter at a time across eight heard words using twenty introduced links.',
        example: 'Change ram into ran, then change ran into van.',
        lessonIds: [],
        readingLessonId: 'r-k-v-build',
      },
      {
        id: 'r-k-v-scenes',
        title: 'Read with r, k and v',
        objective: 'Try two cumulative printed scenes and find their stated place or object.',
        example: 'Kim had a red van. Rob hid a bag in it.',
        lessonIds: [],
        readingLessonId: 'r-k-v-text',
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
      {
        id: 'describe-clearly',
        title: 'Describe it clearly',
        objective: 'Choose useful details, give an exact place and match words to one or more objects.',
        example: 'The two striped mugs are on the tray. The long red scarf hangs beside the coat.',
        lessonIds: [],
        workshopLessonIds: ['describe-clearly'],
      },
      {
        id: 'compare-and-choose',
        title: 'Compare and choose',
        objective: 'Compare options for a purpose, explain a useful reason and adapt when the goal changes.',
        example: 'Nia picks the larger bag because it closes. These lighter bags are easier to carry.',
        lessonIds: [],
        workshopLessonIds: ['compare-and-choose'],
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
        id: 'ask-clarify-explain',
        title: 'Ask, clarify and explain',
        objective: 'Take turns making a request, adding a useful detail and explaining a reason.',
        example: 'Could I borrow a pencil, please? Which pencil? The blue pencil, please.',
        lessonIds: [],
        conversationLessonId: 'ask-clarify-explain',
      },
      {
        id: 'check-plan-repair',
        title: 'Check, plan and repair',
        objective: 'Ask for a missing detail, explain two steps in order and clear up a misunderstanding.',
        example: "Which envelope do you mean? First, I'll put the heart in it. I meant the blue envelope, not the red one.",
        lessonIds: [],
        conversationLessonId: 'check-plan-repair',
      },
      {
        id: 'explain-stories',
        title: 'Explain stories',
        objective: 'Use details from a story to explain what happened and support a reason.',
        example: 'Leaves blew across the path. That is a clue that it was windy.',
        lessonIds: ['story-missing-paintbrush', 'story-shadow-show'],
        teacherLevel: 3,
      },
      {
        id: 'retell-explain-transfer',
        title: 'Tell, explain and imagine',
        objective: 'Retell three story events, explain a reason with a clue and try an idea in a new situation.',
        example: 'What happened first? Why did the character change the plan? What could work in a different situation?',
        lessonIds: [],
        storyLessonId: 'retell-explain-transfer',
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
