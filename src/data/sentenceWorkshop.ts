import data from './sentenceWorkshop.json';
import { sentenceDetails } from './sentenceDetails';
import { sentenceCompare } from './sentenceCompare';
export type WorkshopLine = { cue: string; text: string };
export type WorkshopTask = {
  id: string;
  kind: string;
  prompt: WorkshopLine;
  tiles: { id: string; text: string }[];
  acceptedOrders: string[][];
  hint: WorkshopLine;
  explanation: WorkshopLine;
  followUp?: { prompt: WorkshopLine; choices: { id: string; text: string; correct: boolean; feedback: WorkshopLine }[] };
};
export type WorkshopLesson = {
  id: string; title: string; objective: string;
  model: { sentence: string; narration: WorkshopLine };
  practice: WorkshopTask; fresh: WorkshopTask[]; conversation: WorkshopLine;
};
export const sentenceWorkshopLessons: WorkshopLesson[] = data.lessons;
export const allWorkshopLessons: WorkshopLesson[] = [...sentenceWorkshopLessons, sentenceDetails, sentenceCompare];
export const workshopById = (id: string) => allWorkshopLessons.find(lesson => lesson.id === id);
export const sentenceFits = (task: WorkshopTask, order: string[]) => task.acceptedOrders.some(answer => answer.length === order.length && answer.every((id, index) => id === order[index]));
export const builtSentence = (task: WorkshopTask, order: string[]) => order.map(id => task.tiles.find(tile => tile.id === id)?.text ?? '').join(' ').replace(/\s+([.?!,])/g, '$1');
export function workshopLines(lesson: WorkshopLesson): WorkshopLine[] {
  return [lesson.model.narration, ...[lesson.practice, ...lesson.fresh].flatMap(task => [task.prompt, task.hint, task.explanation,
    ...(task.followUp ? [task.followUp.prompt, ...task.followUp.choices.map(choice => choice.feedback)] : [])]), lesson.conversation];
}
