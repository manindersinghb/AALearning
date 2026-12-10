import lesson from './tutorLesson.json';

export const tutorLesson = lesson;
export type TutorRoundId = keyof typeof lesson.rounds;
export const tutorRoundIds = Object.keys(lesson.rounds) as TutorRoundId[];
export type TutorTurn = 'prompt' | 'hint' | 'correct';
export type TutorCue = 'intro' | 'finish' | `${TutorRoundId}-${TutorTurn}`;
