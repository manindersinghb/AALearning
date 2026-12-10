import { activities, AudioKey, story, words } from './content';
import { curriculumLessons, explanationAudio, questionAudio, sceneAudio, sceneQuestionAudio } from './curriculum';
import type { AppState } from './model';
import { isMasteryActivity } from './mastery';
import { tutorStoryActivityId } from './tutorStory';

export type RevisionQuestion = { id: string; lessonId: string; subject: 'english' | 'math' | 'stories'; prompt: string; visual: string; choices: string[]; correct: number; audio: AudioKey; explanation?: string; explanationKey?: AudioKey; choiceVisuals?: string[]; shape?: string; passage?: string; passageAudio?: AudioKey };
export function exploredQuestions(state: AppState, profileId: string): RevisionQuestion[] {
  const completed = new Set(state.completions.filter(c => c.profileId === profileId).map(c => c.activityId));
  const questions: RevisionQuestion[] = [];
  for (const word of words) {
    if (!completed.has(`english:${word.id}`) && !completed.has(`word:${word.id}`)) continue;
    const distractors = words.filter(w => w.id !== word.id && w.phrase === word.phrase && (completed.has(`english:${w.id}`) || completed.has(`word:${w.id}`))).slice(0, 2);
    const choices = [word.word, ...distractors.map(w => w.word)];
    // Here the audio says the target; this is a listening-and-picture recognition task.
    questions.push({ id: `word-${word.id}`, lessonId: `word:${word.id}`, subject: 'english', prompt: 'Listen to the word or phrase. Which one did you hear?', visual: word.emoji, choices, choiceVisuals: [word.emoji, ...distractors.map(w => w.emoji)], correct: 0, audio: word.id as AudioKey });
  }
  if (completed.has('math-counting') || completed.has('math-number-match')) questions.push({ id: 'legacy-count', lessonId: 'math-counting', subject: 'math', prompt: 'How many berries can you see?', visual: '🍓 🍓 🍓', choices: ['2', '3', '4'], correct: 1, audio: 'recap-count' });
  if (completed.has('story-little-seed')) questions.push({ id: 'legacy-seed', lessonId: 'story-little-seed', subject: 'stories', prompt: story[3]!.question, visual: '🌱 → ?', choices: story[3]!.choices, correct: story[3]!.correct, audio: 'story-question-3' });
  for (const lesson of curriculumLessons) {
    if (!completed.has(lesson.id)) continue;
    for (const question of lesson.questions) {
      // Sentence builders are revisited in their full interactive activity.
      if (question.tokens) continue;
      questions.push({ id: `${lesson.id}-${question.id}`, lessonId: lesson.id, subject: lesson.subject, prompt: question.prompt, visual: question.visual, choices: question.choices, shape: lesson.skill === 'Shapes' ? question.id : undefined, correct: question.correct, audio: questionAudio(lesson.id, question.id) as AudioKey, explanation: question.explanation, explanationKey: explanationAudio(lesson.id, question.id) as AudioKey });
    }
    lesson.scenes.forEach((scene, page) => questions.push({ id: `${lesson.id}-page-${page}`, lessonId: lesson.id, subject: 'stories', prompt: scene.question, visual: scene.emoji, passage: scene.text, passageAudio: sceneAudio(lesson.id, page) as AudioKey, choices: scene.choices, correct: scene.correct, audio: sceneQuestionAudio(lesson.id, page) as AudioKey, explanation: scene.explanation, explanationKey: explanationAudio(lesson.id, String(page)) as AudioKey }));
  }
  return questions;
}
function weekSeed(now: Date) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return `${monday.getFullYear()}-${monday.getMonth()}-${monday.getDate()}`;
}
function hash(value: string) { let result = 2166136261; for (const char of value) result = Math.imul(result ^ char.charCodeAt(0), 16777619); return result >>> 0; }
export function recapQuestions(state: AppState, profileId: string, now = new Date()) {
  const age = state.profiles.find(p => p.id === profileId)?.age ?? 4;
  const seed = `${profileId}-${weekSeed(now)}`;
  const ordered = exploredQuestions(state, profileId).sort((a, b) => hash(`${seed}-${a.id}`) - hash(`${seed}-${b.id}`));
  const selected: RevisionQuestion[] = [];
  for (const subject of ['english', 'math', 'stories']) { const question = ordered.find(q => q.subject === subject); if (question) selected.push(question); }
  for (const question of ordered) { if (!selected.some(q => q.id === question.id)) selected.push(question); if (selected.length >= (age < 4 ? 3 : 5)) break; }
  // Vary answer positions without losing the mapping to the correct answer.
  return selected.slice(0, age < 4 ? 3 : 5).map(question => {
    const shift = hash(`${seed}-${question.id}-choices`) % question.choices.length;
    return { ...question, choices: [...question.choices.slice(shift), ...question.choices.slice(0, shift)], choiceVisuals: question.choiceVisuals ? [...question.choiceVisuals.slice(shift), ...question.choiceVisuals.slice(0, shift)] : undefined, correct: (question.correct - shift + question.choices.length) % question.choices.length };
  });
}
export function revisionSuggestions(state: AppState, profileId: string) {
  const latest = new Map<string, typeof state.completions[number]>();
  for (const completion of state.completions.filter(c => c.profileId === profileId && !isMasteryActivity(c.activityId) && !c.activityId.startsWith('english:') && c.activityId !== 'recap-garden' && c.activityId !== tutorStoryActivityId)) {
    const previous = latest.get(completion.activityId);
    if (!previous || completion.completedAt > previous.completedAt) latest.set(completion.activityId, completion);
  }
  return [...latest.values()].sort((a, b) => Number(!!b.needsReview) - Number(!!a.needsReview) || a.completedAt.localeCompare(b.completedAt)).slice(0, 3).map(completion => ({ ...completion, title: activities.find(a => a.id === completion.activityId)?.title ?? words.find(w => `word:${w.id}` === completion.activityId)?.word ?? 'A little discovery' }));
}
