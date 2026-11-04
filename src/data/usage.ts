import { expandedWords } from './curriculum';
export type Usage = { example: string; when: string; tip: string };
export const usage: Record<string, Usage> = {
  apple: { example: 'I see an apple.', when: 'When you spot this crunchy fruit.', tip: 'Say “an apple.” We use “an” before a vowel sound.' },
  sun: { example: 'The sun is bright.', when: 'When talking about the sun in our sky.', tip: 'We usually say “the sun” when we mean our sun.' },
  cat: { example: 'The cat is sleeping.', when: 'When telling someone what a cat is doing.', tip: 'One cat is sleeping. Two cats are sleeping.' },
  ball: { example: 'May I play with the ball, please?', when: 'When you would like a turn with a ball.', tip: 'A kind question gives the other person a chance to answer.' },
  tree: { example: 'There is one tree. There are two trees.', when: 'When describing what you can see outside.', tip: 'Use “is” with one tree and “are” with two trees.' },
  bird: { example: 'The bird is singing.', when: 'When you hear a bird making a song.', tip: '“Is singing” tells us what the bird is doing now.' },
  fish: { example: 'I see one fish. I see two fish.', when: 'When counting fish in a picture or a pond.', tip: '“Fish” is a common word for both one fish and more than one fish.' },
  book: { example: 'One book. Two books.', when: 'When choosing or counting books to read.', tip: 'Add an “s” to “book” when you mean more than one.' },
  moon: { example: 'I can see the moon.', when: 'When you spot the moon in the sky.', tip: '“I can see” is a way to tell someone what you notice.' },
  flower: { example: 'The flower is yellow.', when: 'When describing a flower’s color.', tip: '“Yellow” is a describing word. It tells us about the flower.' },
  hello: { example: 'Hello, friend!', when: 'When you meet or greet someone.', tip: 'Say “hello” when you arrive. When you leave, try “goodbye.”' },
  please: { example: 'May I have a turn, please? Thank you!', when: 'Use “please” to make a kind request and “thank you” after someone helps.', tip: 'Instead of “Give me that,” try “May I have a turn, please?”' },
  'red-apple': { example: 'I see a red apple.', when: 'When telling someone about an apple you notice.', tip: 'Both “a red apple” and “the apple is red” describe the apple’s color.' },
  'my-turn': { example: 'It is my turn.', when: 'When it is your agreed turn in a game.', tip: 'If someone is still playing, try “Can I have a turn next?”' },
  help: { example: 'Can you help me, please?', when: 'When something is tricky and you need a little help.', tip: 'It is always okay to ask a trusted grown-up for help.' },
  ...Object.fromEntries(expandedWords.map(word => [word.id, { example: word.example, when: word.when, tip: word.tip }])),
};
