export type TeacherLesson = {
  readonly id: string;
  readonly sentence: string;
  readonly sentenceCue: string;
  readonly words: readonly string[];
  readonly clues: readonly { id: string; cue: string; wordIndex: number; word: string; text: string }[];
};
