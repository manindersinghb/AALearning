import { curriculumLessons, expandedWords } from './curriculum';
import type narrationScripts from '../../scripts/narration-scripts.json';
export type Subject = 'english' | 'math' | 'stories' | 'recap';
export type Word = { id: string; word: string; emoji: string; hint: string; phrase: boolean };

export const words: Word[] = [
  { id: 'apple', word: 'Apple', emoji: '🍎', hint: 'A crunchy, colorful fruit.', phrase: false },
  { id: 'sun', word: 'Sun', emoji: '☀️', hint: 'It makes the day bright.', phrase: false },
  { id: 'cat', word: 'Cat', emoji: '🐱', hint: 'A furry friend that says meow.', phrase: false },
  { id: 'ball', word: 'Ball', emoji: '⚽', hint: 'Round and ready to roll.', phrase: false },
  { id: 'tree', word: 'Tree', emoji: '🌳', hint: 'Look at its lovely green leaves.', phrase: false },
  { id: 'bird', word: 'Bird', emoji: '🐦', hint: 'A little friend with wings.', phrase: false },
  { id: 'fish', word: 'Fish', emoji: '🐟', hint: 'A friend that swims.', phrase: false },
  { id: 'book', word: 'Book', emoji: '📚', hint: 'Open it to find a story.', phrase: false },
  { id: 'moon', word: 'Moon', emoji: '🌙', hint: 'Look for it in the night sky.', phrase: false },
  { id: 'flower', word: 'Flower', emoji: '🌼', hint: 'A lovely little bloom.', phrase: false },
  { id: 'hello', word: 'Hello, friend!', emoji: '👋', hint: 'A warm way to say hello.', phrase: true },
  { id: 'please', word: 'Please and thank you.', emoji: '💛', hint: 'Little words that show kindness.', phrase: true },
  { id: 'red-apple', word: 'I see a red apple.', emoji: '🍎', hint: 'Tell your guide what you can see.', phrase: true },
  { id: 'my-turn', word: 'It is my turn.', emoji: '🙋', hint: 'A gentle way to take a turn.', phrase: true },
  { id: 'help', word: 'Can you help me?', emoji: '🤝', hint: 'It is always okay to ask for help.', phrase: true },
  ...expandedWords,
];

export const activities = [
  { id: 'english-first-words', subject: 'english' as Subject, title: 'My first words', subtitle: 'Listen, say it, make it yours.', age: 'Ages 2–3', minutes: 3, emoji: '🍎', color: '#EAF2FF' },
  { id: 'english-little-phrases', subject: 'english' as Subject, title: 'Little things to say', subtitle: 'Big ideas in little sentences.', age: 'Ages 4–6', minutes: 4, emoji: '💬', color: '#EAF2FF' },
  { id: 'math-counting', subject: 'math' as Subject, title: 'Count with Pip', subtitle: 'A little garden of numbers.', age: 'Ages 2–3', minutes: 3, emoji: '🍓', color: '#E5F3EC' },
  { id: 'math-number-match', subject: 'math' as Subject, title: 'Number explorers', subtitle: 'Find the number. See it grow.', age: 'Ages 4–6', minutes: 4, emoji: '🦋', color: '#E5F3EC' },
  { id: 'story-little-seed', subject: 'stories' as Subject, title: 'The little seed', subtitle: 'A small seed. A wonderful adventure.', age: 'Ages 2–6', minutes: 4, emoji: '🌱', color: '#F1EBFA' },
  { id: 'recap-garden', subject: 'recap' as Subject, title: 'A little look back', subtitle: 'Play with things you already know.', age: 'Your own pace', minutes: 3, emoji: '✨', color: '#FFF0E3' },
  ...curriculumLessons,
];

export const story = [
  { emoji: '🌱', title: 'A tiny beginning', text: 'Pip found a tiny seed in the garden. “Hello, little seed,” said Pip. “Let’s find a cozy spot for you.”', question: 'Where can the seed grow?', choices: ['In the soil', 'In a shoe'], correct: 0 },
  { emoji: '💧', title: 'A little drink', text: 'Pip tucked the seed into the soft soil. The soil felt dry. “Every little seed needs a drink,” said Pip.', question: 'What shall we give the seed?', choices: ['A little water', 'A little hat'], correct: 0 },
  { emoji: '☀️', title: 'Hello, sunshine', text: 'The warm sun peeked out. Pip waited patiently. Under the soil, a little root began to grow.', question: 'What warms the garden?', choices: ['The moon', 'The sun'], correct: 1 },
  { emoji: '🌼', title: 'Room to bloom', text: 'One morning, a green shoot appeared. Then a beautiful flower opened. “Little steps can grow into wonderful things,” smiled Pip.', question: 'What did our seed become?', choices: ['A flower', 'A ball'], correct: 0 },
];

export const audio = {
  apple: require('../../assets/audio/apple.wav'), sun: require('../../assets/audio/sun.wav'),
  cat: require('../../assets/audio/cat.wav'), ball: require('../../assets/audio/ball.wav'),
  tree: require('../../assets/audio/tree.wav'), bird: require('../../assets/audio/bird.wav'),
  fish: require('../../assets/audio/fish.wav'), book: require('../../assets/audio/book.wav'),
  moon: require('../../assets/audio/moon.wav'), flower: require('../../assets/audio/flower.wav'),
  hello: require('../../assets/audio/hello.wav'), please: require('../../assets/audio/please.wav'),
  'red-apple': require('../../assets/audio/red-apple.wav'), 'my-turn': require('../../assets/audio/my-turn.wav'),
  help: require('../../assets/audio/help.wav'),
  welcome: require('../../assets/audio/welcome.wav'),
  'count-prompt': require('../../assets/audio/count-prompt.wav'),
  'count-1': require('../../assets/audio/count-1.wav'), 'count-2': require('../../assets/audio/count-2.wav'),
  'count-3': require('../../assets/audio/count-3.wav'), 'count-4': require('../../assets/audio/count-4.wav'),
  'count-5': require('../../assets/audio/count-5.wav'), 'count-6': require('../../assets/audio/count-6.wav'),
  'count-7': require('../../assets/audio/count-7.wav'), 'count-8': require('../../assets/audio/count-8.wav'),
  'count-9': require('../../assets/audio/count-9.wav'), 'count-10': require('../../assets/audio/count-10.wav'),
  'story-0': require('../../assets/audio/story-0.wav'), 'story-1': require('../../assets/audio/story-1.wav'),
  'story-2': require('../../assets/audio/story-2.wav'), 'story-3': require('../../assets/audio/story-3.wav'),
  'story-question-0': require('../../assets/audio/story-question-0.wav'),
  'story-question-1': require('../../assets/audio/story-question-1.wav'),
  'story-question-2': require('../../assets/audio/story-question-2.wav'),
  'story-question-3': require('../../assets/audio/story-question-3.wav'),
  'recap-apple': require('../../assets/audio/recap-apple.wav'),
  'recap-count': require('../../assets/audio/recap-count.wav'),
  encouragement: require('../../assets/audio/encouragement.wav'),
  'use-apple': require('../../assets/audio/use-apple.wav'), 'use-sun': require('../../assets/audio/use-sun.wav'),
  'use-cat': require('../../assets/audio/use-cat.wav'), 'use-ball': require('../../assets/audio/use-ball.wav'),
  'use-tree': require('../../assets/audio/use-tree.wav'), 'use-bird': require('../../assets/audio/use-bird.wav'),
  'use-fish': require('../../assets/audio/use-fish.wav'), 'use-book': require('../../assets/audio/use-book.wav'),
  'use-moon': require('../../assets/audio/use-moon.wav'), 'use-flower': require('../../assets/audio/use-flower.wav'),
  'use-hello': require('../../assets/audio/use-hello.wav'), 'use-please': require('../../assets/audio/use-please.wav'),
  'use-red-apple': require('../../assets/audio/use-red-apple.wav'), 'use-my-turn': require('../../assets/audio/use-my-turn.wav'),
  'use-help': require('../../assets/audio/use-help.wav'),
};
export type AudioKey = keyof typeof narrationScripts;
