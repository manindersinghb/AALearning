import { conversationPractice, type ConversationLessonId, type ConversationPracticeLesson } from './conversationPractice';
import { conversationRepair } from './conversationRepair';

const lessons: Readonly<Record<ConversationLessonId, ConversationPracticeLesson>> = {
  'ask-clarify-explain': conversationPractice,
  'check-plan-repair': conversationRepair,
};

export function conversationLessonFor(id: ConversationLessonId): ConversationPracticeLesson { return lessons[id]; }
