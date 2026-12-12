import { readFileSync, writeFileSync } from 'node:fs';
import { projectPath } from './check-boundary.mjs';
import { curriculumLessons, expandedWords, questionAudio, explanationAudio, instructionAudio, sceneAudio, sceneQuestionAudio } from '../src/data/curriculum.ts';
const scripts = JSON.parse(readFileSync(projectPath('scripts/legacy-narration-scripts.json'), 'utf8'));
const baseUsage = JSON.parse(readFileSync(projectPath('src/data/usageBase.json'), 'utf8'));
function add(key, text) {
  if (!/^[a-z0-9-]+$/.test(key) || typeof text !== 'string' || !text.trim()) throw new Error(`Invalid narration: ${key}`);
  if (key in scripts && scripts[key] !== text) throw new Error(`Conflicting narration: ${key}`);
  scripts[key] = text;
}
for (const [id, item] of Object.entries({ ...baseUsage, ...Object.fromEntries(expandedWords.map(word => [word.id, word])) })) {
  add(`use-simple-${id}`, `${item.example} ${item.when}`);
}
for (const word of expandedWords) {
  add(word.id, word.word);
  add(`use-${word.id}`, `${word.example} ${word.when} ${word.tip}`);
}
for (const lesson of curriculumLessons) {
  add(instructionAudio(lesson.id), `${lesson.title}. ${lesson.instruction}`);
  for (const question of lesson.questions) {
    add(questionAudio(lesson.id, question.id), question.choices.length ? `${question.prompt} Choose ${question.choices.join(', or ')}.` : question.prompt);
    add(explanationAudio(lesson.id, question.id), question.explanation);
  }
  lesson.scenes.forEach((scene, page) => {
    add(sceneAudio(lesson.id, page), `${scene.title}. ${scene.text}`);
    add(sceneQuestionAudio(lesson.id, page), `${scene.question} Choose ${scene.choices.join(', or ')}.`);
    add(explanationAudio(lesson.id, String(page)), scene.explanation);
  });
}
writeFileSync(projectPath('scripts/narration-scripts.json'), JSON.stringify(scripts, null, 2) + '\n');
console.log(JSON.stringify({ lessons: curriculumLessons.length, newWordsAndPhrases: expandedWords.length, scripts: Object.keys(scripts).length, voiceClips: Object.keys(scripts).length * 2 }));
