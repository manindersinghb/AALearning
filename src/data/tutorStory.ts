import data from './tutorStory.json';

export type StoryGuide = 'chase' | 'doraemon';
export type StoryTurn = 'prompt' | 'hint' | 'correct';
export type StorySceneId = 'bench' | 'ask' | 'help';
export type StoryCue = 'intro' | 'finish' | 'practice' | 'direct' | `${StorySceneId}-${StoryTurn}`;
export type StoryOption = { id: string; label: string; emoji: string; audio?: StoryCue };
export type StoryScene = {
  id: StorySceneId;
  picture: StorySceneId;
  description: string;
  prompt: string;
  hint: string;
  correct: string;
  answer: string;
  options: StoryOption[];
};
export type TutorStory = {
  id: string;
  title: string;
  intro: string;
  finish: string;
  practice: string;
  direct: string;
  scenes: StoryScene[];
};

export const tutorStory: TutorStory = data as TutorStory;
export const tutorStoryActivityId = `guided-story:${tutorStory.id}`;
export const storyCaptions: Record<StoryCue, string> = {
  intro: data.intro,
  finish: data.finish,
  practice: data.practice,
  direct: data.direct,
  'bench-prompt': data.scenes[0]!.prompt,
  'bench-hint': data.scenes[0]!.hint,
  'bench-correct': data.scenes[0]!.correct,
  'ask-prompt': data.scenes[1]!.prompt,
  'ask-hint': data.scenes[1]!.hint,
  'ask-correct': data.scenes[1]!.correct,
  'help-prompt': data.scenes[2]!.prompt,
  'help-hint': data.scenes[2]!.hint,
  'help-correct': data.scenes[2]!.correct,
};
