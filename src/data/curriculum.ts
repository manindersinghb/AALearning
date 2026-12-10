// Authored, bundled lessons. No content is fetched or generated in child mode.
export type AgeBand = 'sprouts' | 'explorers' | 'trailblazers';
export const learningPaths = [
  { id: 'sprouts' as AgeBand, title: 'Little sprouts', ages: 'Ages 2–3', minAge: 2, maxAge: 3, emoji: '🌱', description: 'Picture words, little actions, shapes and counting together.' },
  { id: 'explorers' as AgeBand, title: 'Curious explorers', ages: 'Ages 4–6', minAge: 4, maxAge: 6, emoji: '🦋', description: 'Sounds, useful sentences, patterns and first number stories.' },
  { id: 'trailblazers' as AgeBand, title: 'Wonder makers', ages: 'Ages 7–9', minAge: 7, maxAge: 9, emoji: '🌟', description: 'Build sentences, investigate words and solve bigger number puzzles.' },
];
export function pathForAge(age: number) { return learningPaths.find(p => age >= p.minAge && age <= p.maxAge) ?? learningPaths[1]!; }
export type LearningQuestion = {
  id: string; prompt: string; visual: string; choices: string[]; correct: number; explanation: string;
  tokens?: string[]; sentence?: string;
  operation?: { left: number; right: number; sign: '+' | '−'; answer: number };
};
export type LessonWord = { id: string; word: string; emoji: string; hint: string; phrase: boolean; example: string; when: string; tip: string };
export type StoryScene = { emoji: string; title: string; text: string; question: string; choices: string[]; correct: number; explanation: string };
export type CurriculumLesson = {
  id: string; subject: 'english' | 'math' | 'stories'; title: string; subtitle: string; age: string; minAge: number; maxAge: number;
  minutes: number; emoji: string; color: string; skill: string; kind: 'words' | 'questions' | 'story'; instruction: string;
  wordIds: string[]; questions: LearningQuestion[]; scenes: StoryScene[];
};
const colors = { english: '#EAF2FF', math: '#E5F3EC', stories: '#F1EBFA' };
const word = (id: string, text: string, emoji: string, hint: string, example: string, when: string, tip: string, phrase = false): LessonWord => ({ id, word: text, emoji, hint, example, when, tip, phrase });
export const expandedWords: LessonWord[] = [
  word('red', 'Red', '🔴', 'A bright color to spot.', 'The ball is red.', 'Use red to describe a color.', 'A color word can describe a thing: a red ball.'),
  word('blue', 'Blue', '🔵', 'A color like a clear sky.', 'I have a blue cup.', 'Use blue when describing a color.', 'Say a blue cup, or the cup is blue.'),
  word('yellow', 'Yellow', '🟡', 'A sunny, cheerful color.', 'The flower is yellow.', 'Use yellow to tell someone about a color.', 'Yellow is a describing word.'),
  word('dog', 'Dog', '🐶', 'A friend with a wagging tail.', 'The dog is walking.', 'Use dog when naming this animal.', 'One dog. Two dogs. Add an s for more than one.'),
  word('rabbit', 'Rabbit', '🐰', 'Long ears and little hops.', 'The rabbit can hop.', 'Use rabbit when naming this animal.', 'Can tells us what someone is able to do.'),
  word('duck', 'Duck', '🦆', 'A bird that can paddle.', 'I see a duck.', 'Use duck when naming this bird.', 'We say a duck because duck starts with a consonant sound.'),
  word('jump', 'Jump', '🦘', 'Bend, then spring up.', 'I can jump.', 'Use jump to name an action.', 'Jump is an action word, also called a verb.'),
  word('clap', 'Clap', '👏', 'Bring your hands together.', 'Let us clap together.', 'Use clap when talking about this hand action.', 'Together means doing something with someone else.'),
  word('wave', 'Wave', '👋', 'Move your hand to say hello.', 'I wave to my friend.', 'Use wave for a greeting with your hand.', 'Wave can also name moving water. Here it is an action.'),
  word('happy', 'Happy', '😊', 'A feeling that can make you smile.', 'I feel happy.', 'Use happy to tell someone how you feel.', 'I feel is a helpful way to begin talking about feelings.'),
  word('sad', 'Sad', '😔', 'A feeling we all have sometimes.', 'I feel sad today.', 'Use sad when you want to name this feeling.', 'All feelings are okay. You can talk to a trusted grown-up.'),
  word('calm', 'Calm', '😌', 'A peaceful, settled feeling.', 'I feel calm now.', 'Use calm when describing a peaceful feeling.', 'Now tells us when we feel this way.'),
  word('chair', 'Chair', '🪑', 'A little place to sit.', 'Please sit on the chair.', 'Use chair to name a seat.', 'On tells us where someone is sitting.'),
  word('door', 'Door', '🚪', 'Open it to enter a room.', 'Please close the door.', 'Use door when talking about an entrance.', 'Please makes a request gentler.'),
  word('cup', 'Cup', '🥤', 'A little container for a drink.', 'The cup is on the table.', 'Use cup to name this drinking container.', 'The cup is tells us about one cup.'),
  word('rain', 'Rain', '🌧️', 'Little drops falling from clouds.', 'The rain helps plants grow.', 'Use rain to talk about water falling from the sky.', 'Helps tells us what the rain does.'),
  word('leaf', 'Leaf', '🍃', 'A little green part of a plant.', 'One leaf fell from the tree.', 'Use leaf when naming one of these plant parts.', 'One leaf. Two leaves. This plural changes its ending.'),
  word('cloud', 'Cloud', '☁️', 'A soft-looking shape in the sky.', 'A cloud floats across the sky.', 'Use cloud to name a group of tiny water drops in the sky.', 'Across tells us about movement from one side to another.'),
  word('join-play', 'May I join you?', '🧩', 'Ask kindly to play together.', 'May I join you?', 'Use this when you want to join a game or activity.', 'Ask first and give the other person time to answer.', true),
  word('say-again', 'Could you say that again?', '👂', 'It is okay to ask again.', 'Could you say that again, please?', 'Use this when you did not hear or understand something.', 'Again asks someone to repeat. You do not need to pretend you understood.', true),
  word('need-break', 'I need a little break.', '🧘', 'Tell a grown-up when you need to pause.', 'I need a little break, please.', 'Use this when you need a quiet pause.', 'Need helps you explain something important for you.', true),
];
const q = (id: string, prompt: string, visual: string, choices: string[], correct: number, explanation: string): LearningQuestion => ({ id, prompt, visual, choices, correct, explanation });
const lessons: CurriculumLesson[] = [];
function add(id: string, subject: CurriculumLesson['subject'], title: string, subtitle: string, minAge: number, maxAge: number, emoji: string, skill: string, instruction: string, extra: Partial<CurriculumLesson>) {
  lessons.push({ id, subject, title, subtitle, minAge, maxAge, age: `Ages ${minAge}–${maxAge}`, minutes: minAge < 4 ? 3 : 4, emoji, skill, instruction, color: colors[subject], kind: 'questions', wordIds: [], questions: [], scenes: [], ...extra });
}
function pack(id: string, title: string, subtitle: string, minAge: number, maxAge: number, emoji: string, skill: string, wordIds: string[]) {
  add(id, 'english', title, subtitle, minAge, maxAge, emoji, skill, 'Listen to each word or phrase. Try saying it your way, then hear how to use it.', { kind: 'words', wordIds });
}
pack('english-color-friends', 'Color friends', 'Three bright colors to find around you.', 2, 3, '🎨', 'Vocabulary', ['red', 'blue', 'yellow']);
pack('english-animal-neighbors', 'Animal neighbors', 'Little animal names with big personality.', 2, 3, '🐶', 'Vocabulary', ['dog', 'rabbit', 'duck']);
pack('english-little-actions', 'Little actions', 'Words you can try with your hands and feet.', 2, 3, '👏', 'Action words', ['jump', 'clap', 'wave']);
pack('english-feeling-words', 'All our feelings', 'A little word for how you feel.', 2, 6, '😊', 'Feelings', ['happy', 'sad', 'calm']);
pack('english-around-home', 'Around our home', 'Name things in a familiar little world.', 4, 6, '🏠', 'Vocabulary', ['chair', 'door', 'cup']);
pack('english-outside-wonders', 'Outside wonders', 'Little words for a walk outdoors.', 4, 6, '🌦️', 'Vocabulary', ['rain', 'leaf', 'cloud']);
pack('english-helpful-phrases', 'Kind little conversations', 'Join in, ask again and take a break.', 4, 9, '💬', 'Word use', ['join-play', 'say-again', 'need-break']);
add('english-first-sounds', 'english', 'Sound detectives', 'Listen for matching beginnings.', 4, 6, '🔎', 'Phonics', 'Listen to the beginning of a word. Choose a word that starts with the same sound.', { questions: [
  q('moon-milk', 'Which word starts with the same sound as moon?', '🌙', ['Milk', 'Sun', 'Cat'], 0, 'Moon and milk start with the same sound. Say them slowly together.'),
  q('sun-sock', 'Which word starts with the same sound as sun?', '☀️', ['Dog', 'Sock', 'Fish'], 1, 'Sun and sock begin with the same sound.'),
  q('fish-flower', 'Which word begins like fish?', '🐟', ['Tree', 'Ball', 'Flower'], 2, 'Fish and flower begin with the same sound. Listen to their beginnings.'),
] });
add('english-naming-words', 'english', 'A world of naming words', 'Meet nouns: people, places and things.', 4, 6, '🍎', 'Nouns', 'A noun names a person, place, animal or thing. Find the naming word.', { questions: [
  q('thing', 'Which word names a thing?', '🍎', ['Jump', 'Apple', 'Soft'], 1, 'Apple names a thing. A naming word is called a noun.'),
  q('person', 'Which word names a person?', '🧑‍🏫', ['Teacher', 'Quickly', 'Blue'], 0, 'Teacher names a person. Teacher is a noun.'),
  q('place', 'Which word names a place?', '🏞️', ['Clap', 'Happy', 'Park'], 2, 'Park names a place. Park is a noun.'),
] });
add('english-action-words', 'english', 'What can we do?', 'Meet verbs: words for actions.', 4, 6, '🏃', 'Verbs', 'A verb can tell us about an action. Find the word for something we can do.', { questions: [
  q('run', 'Which word is an action?', '🏃', ['Blue', 'Run', 'Chair'], 1, 'Run tells us an action. Run is a verb.'),
  q('bird', 'The bird can sing. Which word tells what it can do?', '🐦', ['Bird', 'The', 'Sing'], 2, 'Sing tells us what the bird can do.'),
  q('draw', 'Which word tells what you can do with a crayon?', '🖍️', ['Draw', 'Crayon', 'Yellow'], 0, 'Draw is the action. Crayon names a thing, and yellow describes a color.'),
] });
add('english-describing-words', 'english', 'Make a word picture', 'Meet adjectives: words that describe.', 4, 6, '🌼', 'Adjectives', 'A describing word tells us more about a person, animal, place or thing.', { questions: [
  q('yellow', 'In a yellow flower, which word tells the color?', '🌼', ['Flower', 'Yellow', 'A'], 1, 'Yellow describes the flower. It is an adjective.'),
  q('soft', 'Which word describes how a blanket feels?', '🛏️', ['Eat', 'Table', 'Soft'], 2, 'Soft tells us how the blanket feels.'),
  q('small', 'In a small dog, which word tells the size?', '🐕', ['Small', 'Dog', 'A'], 0, 'Small describes the size of the dog.'),
] });
add('english-silent-letters', 'english', 'Quiet-letter mysteries', 'Some letters are seen but not heard.', 7, 9, '🤫', 'Silent letters', 'Look carefully at each word. Some letters are written but are not pronounced in this word.', { questions: [
  q('knee', 'Which letter is silent in knee?', '🦵 knee', ['K', 'N', 'E'], 0, 'The K is silent in knee. We begin by saying the N sound.'),
  q('write', 'Which letter is silent in write?', '✍️ write', ['R', 'W', 'T'], 1, 'The W is silent in write. Write and right sound the same, but have different meanings.'),
  q('thumb', 'Which letter is silent in thumb?', '👍 thumb', ['T', 'M', 'B'], 2, 'The B at the end of thumb is silent.'),
] });
add('english-little-grammar', 'english', 'Sentences that fit', 'Choose words that agree with each other.', 7, 9, '📝', 'Grammar', 'Read or listen to the sentence. Choose the word that fits the meaning and grammar.', { questions: [
  q('is-are', 'Two cats ___ sleeping. Which word fits?', '🐱 🐱', ['Is', 'Are', 'Am'], 1, 'Two cats are sleeping. Use are when talking about more than one cat.'),
  q('goes', 'She ___ to the park. Which word fits?', '🚶‍♀️ 🌳', ['Go', 'Going', 'Goes'], 2, 'She goes to the park. In this present-tense sentence, she goes takes an S ending.'),
  q('past', 'Yesterday, I ___ with my friend. Which word fits?', '🧩', ['Played', 'Play', 'Plays'], 0, 'Yesterday tells us this happened in the past. Played fits here.'),
] });
add('english-a-and-an', 'english', 'A little a, a little an', 'Choose by the sound that comes next.', 7, 9, '🍏', 'Articles', 'Use a before a consonant sound and an before a vowel sound. Listen to the next word.', { questions: [
  q('apple', 'I see ___ apple. Which word fits?', '🍎', ['A', 'An'], 1, 'An apple. Apple begins with a vowel sound.'),
  q('banana', 'I have ___ banana. Which word fits?', '🍌', ['A', 'An'], 0, 'A banana. Banana begins with a consonant sound.'),
  q('hour', 'We waited for ___ hour. Which word fits?', '🕐', ['A', 'An'], 1, 'An hour. The H is silent, so hour begins with a vowel sound. Choose by sound, not only spelling.'),
] });
add('english-sentence-builders', 'english', 'Sentence builders', 'Put little words into a clear idea.', 7, 9, '🧱', 'Sentence building', 'Tap the words in an order that makes the sentence. Start with a capital and finish with a period.', { questions: [
  { ...q('dog', 'Build a sentence about a dog running.', '🐕', [], 0, 'The dog runs. The sentence starts with a capital and ends with a period.'), tokens: ['runs.', 'The', 'dog'], sentence: 'The dog runs.' },
  { ...q('book', 'Build a sentence about liking a book.', '📖', [], 0, 'I like this book. The words are in an order that makes the meaning clear.'), tokens: ['book.', 'this', 'I', 'like'], sentence: 'I like this book.' },
  { ...q('flowers', 'Build a sentence about yellow flowers.', '🌼 🌼', [], 0, 'The flowers are yellow. Use are with more than one flower.'), tokens: ['yellow.', 'flowers', 'The', 'are'], sentence: 'The flowers are yellow.' },
] });
add('english-words-in-the-world', 'english', 'The right words for the moment', 'Practice kind, clear everyday conversations.', 7, 9, '🤝', 'Word use', 'Think about the situation. Choose words that make your meaning clear and give others room to answer.', { questions: [
  q('turn', 'A friend is still using a crayon. What could you say?', '🖍️', ['It is already my turn.', 'May I use it when you are finished?'], 1, 'Ask about a next turn while your friend is still using the crayon.'),
  q('again', 'You did not hear an instruction. What could you say?', '👂', ['Could you say that again, please?', 'Thank you for the snack.'], 0, 'Asking someone to say it again explains what you need.'),
  q('thanks', 'Someone helped you carry your books. What fits this moment?', '📚', ['May I join your game?', 'Thank you for helping me.'], 1, 'Thank you fits when someone has helped you. Different moments call for different words.'),
] });

add('math-shape-hunt', 'math', 'A little shape hunt', 'Find circles, triangles and squares.', 2, 6, '🔺', 'Shapes', 'Look at the shape. Choose its name. Trace its edges in the air if you like.', { questions: [
  q('circle', 'Which shape is round with no corners?', '⚪', ['Circle', 'Triangle', 'Square'], 0, 'A circle is round and has no corners.'),
  q('triangle', 'Which shape has three straight sides?', '🔺', ['Circle', 'Square', 'Triangle'], 2, 'A triangle has three straight sides and three corners.'),
  q('square', 'Which shape has four equal sides and four square corners?', '🟦', ['Triangle', 'Square', 'Circle'], 1, 'A square has four equal sides and four square corners.'),
] });
add('math-pattern-play', 'math', 'Pattern parade', 'Find what comes next.', 4, 6, '🔴', 'Patterns', 'Say the pattern together. Find the part that repeats, then choose what comes next.', { questions: [
  q('colors', 'Red, blue, red, blue. What comes next?', '🔴 🔵 🔴 🔵 ❓', ['Blue', 'Yellow', 'Red'], 2, 'Red and blue repeat in that order. Red comes next.'),
  q('animals', 'Cat, dog, cat, dog. What comes next?', '🐱 🐶 🐱 🐶 ❓', ['Cat', 'Dog', 'Duck'], 0, 'Cat and dog repeat. The next animal is a cat.'),
  q('double', 'Star, star, moon. Star, star, what comes next?', '⭐ ⭐ 🌙 ⭐ ⭐ ❓', ['Star', 'Moon', 'Sun'], 1, 'Two stars and one moon make the repeating part. A moon comes next.'),
] });
add('math-more-and-fewer', 'math', 'More, fewer, the same', 'Compare two little groups.', 4, 6, '🍓', 'Comparisons', 'Count each group. Compare how many things there are.', { questions: [
  q('more', 'Which group has more: three apples or five apples?', '🍎🍎🍎   |   🍎🍎🍎🍎🍎', ['Three apples', 'Five apples'], 1, 'Five is more than three.'),
  q('fewer', 'Which group has fewer: two berries or four berries?', '🍓🍓   |   🍓🍓🍓🍓', ['Two berries', 'Four berries'], 0, 'Two is fewer than four.'),
  q('same', 'There are three stars and three moons. How do the groups compare?', '⭐⭐⭐   |   🌙🌙🌙', ['More stars', 'More moons', 'The same number'], 2, 'Both groups have three. They have the same number.'),
] });
function arithmetic(id: string, title: string, min: number, max: number, sign: '+' | '−', sums: [number, number][]) {
  add(id, 'math', title, sign === '+' ? 'Put groups together and find the total.' : 'Start with a group and take some away.', min, max, sign === '+' ? '➕' : '➖', sign === '+' ? 'Addition' : 'Subtraction', sign === '+' ? 'Count the first group, then add the second group. How many altogether?' : 'Count the whole group, then take some away. How many are left?', { questions: sums.map(([left, right], i) => {
    const answer = sign === '+' ? left + right : left - right;
    const options = [Math.max(0, answer - 1), answer, answer + 1];
    const correct = i % 3;
    const choices = [String(answer), String(options[0]), String(options[2])];
    [choices[0], choices[correct]] = [choices[correct]!, choices[0]!];
    return { ...q(`sum-${i}`, sign === '+' ? `What is ${left} plus ${right}?` : `What is ${left} minus ${right}?`, `${left} ${sign} ${right} = ?`, choices, correct, sign === '+' ? `${left} plus ${right} equals ${answer}. The two groups make ${answer} altogether.` : `${left} minus ${right} equals ${answer}. There are ${answer} left.`), operation: { left, right, sign, answer } };
  }) });
}
arithmetic('math-first-addition', 'Little adding stories', 4, 6, '+', [[1, 1], [2, 1], [2, 3]]);
arithmetic('math-first-subtraction', 'Little take-away stories', 4, 6, '−', [[3, 1], [5, 2], [4, 3]]);
add('math-growing-patterns', 'math', 'Patterns that grow', 'Investigate repeating and number patterns.', 7, 9, '🌀', 'Patterns', 'Look for a repeating group or a steady change. Explain the pattern to your grown-up if you like.', { questions: [
  q('twos', 'Two, four, six. Which number comes next?', '2 → 4 → 6 → ?', ['7', '8', '10'], 1, 'Add two each time. Two, four, six, eight.'),
  q('fives', 'Five, ten, fifteen. Which number comes next?', '5 → 10 → 15 → ?', ['16', '25', '20'], 2, 'Add five each time. Five, ten, fifteen, twenty.'),
  q('abc', 'Circle, triangle, square. Circle, triangle, what comes next?', '⚪ 🔺 🟦 ⚪ 🔺 ❓', ['Square', 'Circle', 'Triangle'], 0, 'The group circle, triangle, square repeats. Square comes next.'),
] });
add('math-number-comparisons', 'math', 'Bigger number detective', 'Compare numbers and understand their size.', 7, 9, '🔢', 'Comparisons', 'Read each number carefully. Think about how many tens and ones it has.', { questions: [
  q('larger', 'Which number is greater: fourteen or seventeen?', '14   |   17', ['14', '17'], 1, 'Seventeen is greater than fourteen. Both have one ten, and seven ones is more than four ones.'),
  q('smaller', 'Which number is smaller: twelve or twenty?', '12   |   20', ['12', '20'], 0, 'Twelve is smaller than twenty.'),
  q('equal', 'Ten plus five and fifteen. How do they compare?', '10 + 5   |   15', ['The left is greater', 'The right is greater', 'They are equal'], 2, 'Ten plus five equals fifteen. The two values are equal.'),
] });
arithmetic('math-adding-to-twenty', 'Build numbers to twenty', 7, 9, '+', [[7, 3], [8, 5], [11, 6]]);
arithmetic('math-subtracting-to-twenty', 'Number stories to twenty', 7, 9, '−', [[12, 4], [15, 5], [18, 7]]);
add('math-shape-clues', 'math', 'Shape clue club', 'Use sides and corners to explain a shape.', 7, 9, '📐', 'Shapes', 'Use the clues about sides and corners. There may be more than one true fact about a shape.', { questions: [
  q('rectangle', 'A rectangle has how many corners?', '▭', ['3', '4', '5'], 1, 'A rectangle has four square corners.'),
  q('triangle', 'Can a triangle have four sides?', '△', ['Yes', 'No'], 1, 'No. A triangle always has three straight sides.'),
  q('square', 'Which fact is true about every square?', '□', ['It has no corners', 'It has three sides', 'Its four sides are equal'], 2, 'Every square has four equal sides and four square corners.'),
] });

const scene = (emoji: string, title: string, text: string, question: string, choices: string[], correct: number, explanation: string): StoryScene => ({ emoji, title, text, question, choices, correct, explanation });
add('story-sunny-rainy-walk', 'stories', 'Sunny’s rainy-day walk', 'A little Labrador finds a bright side.', 2, 3, '🐶', 'Listening', 'Listen to a little story about Sunny. Look at the pictures and choose what happens.', { kind: 'story', scenes: [
  scene('🌧️', 'Pitter-patter', 'Sunny looked out of the window. Pitter-patter went the rain. His grown-up found a raincoat for their walk.', 'What was falling outside?', ['Rain', 'Leaves'], 0, 'Rain was falling outside the window.'),
  scene('💧', 'A little puddle', 'Sunny and his grown-up walked together. Sunny spotted a little puddle. He watched a raindrop make a tiny circle.', 'Who walked with Sunny?', ['His grown-up', 'A fish'], 0, 'Sunny walked with his grown-up.'),
  scene('🌈', 'A bright surprise', 'The rain stopped. A rainbow stretched across the sky. Sunny wagged his tail. A rainy walk could hold a little wonder.', 'What did Sunny see in the sky?', ['A book', 'A rainbow'], 1, 'Sunny saw a rainbow after the rain.'),
] });
add('story-missing-paintbrush', 'stories', 'The missing paintbrush', 'Kind questions help friends solve a problem.', 4, 6, '🎨', 'Comprehension', 'Listen for what the friends notice, ask and do. Use the story to answer each question.', { kind: 'story', scenes: [
  scene('🖌️', 'One brush missing', 'Luna set out paper and paint for her friends. One paintbrush was missing. She looked beside the cups, but it was not there.', 'What was Luna looking for?', ['A paintbrush', 'A hat', 'A cup'], 0, 'Luna was looking for the missing paintbrush.'),
  scene('💬', 'A helpful question', 'Luna asked, “Has anyone seen the little brush?” Nova remembered using it to paint a leaf. “Let us look near the plant,” she said.', 'Why did Nova suggest looking near the plant?', ['She wanted a drink', 'She remembered painting a leaf', 'She heard a bird'], 1, 'Nova used what she remembered to suggest a place to look.'),
  scene('🪴', 'Ready to make art', 'The brush was behind the plant pot. “Thank you for helping,” Luna said. The friends made a bright picture together, with room for everyone’s ideas.', 'Which words fit when someone helps?', ['Go away', 'It is my turn', 'Thank you'], 2, 'Thank you is a kind way to respond when someone helps.'),
] });
add('story-bridge-of-ideas', 'stories', 'The bridge of ideas', 'Try, notice and improve together.', 7, 9, '🌉', 'Inference', 'Listen for clues about why things happen. Think about how a new idea can improve a plan.', { kind: 'story', scenes: [
  scene('🧱', 'A gap to cross', 'Sunny and Nova wanted to build a toy bridge across a gap between two boxes. Their first bridge was a flat sheet of paper. It sagged when they placed a toy on it.', 'What problem did they notice?', ['The paper sagged under the toy', 'The boxes disappeared', 'The toy was too colorful'], 0, 'The toy made the flat paper sag. That gave them a problem to investigate.'),
  scene('📄', 'A folded idea', 'Nova folded the paper back and forth. “These folds might help it hold its shape,” she said. Sunny kept the gap the same so they could compare the two bridges.', 'Why did they keep the gap the same?', ['To make the bridge longer', 'To compare the paper designs fairly', 'To hide the toy'], 1, 'Keeping the gap the same made the comparison more useful.'),
  scene('🔎', 'Try and notice', 'The folded bridge held the toy. The friends noticed that changing the paper’s shape changed how it carried the load. They tried another fold and watched carefully.', 'What helped the friends learn?', ['Guessing and never checking', 'Changing every part at once', 'Trying a change and observing it'], 2, 'They tested a change and observed what happened.'),
  scene('🤝', 'Room for another idea', 'Sunny drew their bridge designs in a notebook. Nova added what they had noticed. “Our first try helped us find a better idea,” Sunny said. They invited Luna to try a new design too.', 'What is the story’s main idea?', ['A first try can help us improve', 'Only one person can have ideas', 'Every bridge must look the same'], 0, 'The friends used their first attempt to notice, learn and improve together.'),
] });
add('story-library-clues', 'stories', 'A library full of clues', 'Follow details to make a sensible inference.', 7, 9, '📚', 'Reading clues', 'Use details from the story. An inference is an idea supported by clues, not just a guess.', { kind: 'story', scenes: [
  scene('📖', 'An empty space', 'Nova returned to the library shelf for a book about the moon. Its place was empty. A librarian pointed to a sign: “Space books are on display by the window this week.”', 'Where should Nova look next?', ['By the window', 'In a lunchbox', 'Under her bed'], 0, 'The display sign is a clue that the space book may be by the window.'),
  scene('🌙', 'A useful detail', 'At the display, Nova found three books. One cover showed ocean fish, another showed the moon, and the third showed garden plants. She remembered that her book explained craters.', 'Which cover best matches her remembered topic?', ['Garden plants', 'The moon', 'Ocean fish'], 1, 'The moon cover matches a book about craters on the moon.'),
  scene('🧑‍🏫', 'Check the idea', 'Nova checked the title with the librarian. It was the book she wanted. “The sign and the cover helped,” she said. Then she found a cozy chair to read.', 'What made Nova’s idea stronger?', ['Ignoring the title', 'Choosing a book at random', 'Using clues and checking the title'], 2, 'She used clues and checked her idea against the title.'),
] });
add('story-shadow-show', 'stories', 'The shadow show', 'Use clues to solve two problems before the curtain goes up.', 5, 9, '🎭', 'Prediction and inference', 'Listen for clues. Think about what changed, how to test one idea, and what a friend might need.', { kind: 'story', scenes: [
  scene("🔦", "A light for the show", "Mia and Ravi built a shadow theater from a sheet and one lamp. Right before their show, the paper rabbit’s shadow stretched across the whole sheet. Ravi reached for the lamp. Mia noticed the rabbit’s stand had slid much closer to it.", "What should they try first to get the old shadow back?", ["Move the rabbit stand back to its mark","Pull the sheet tighter","Cut a smaller paper rabbit"], 0, "The rabbit stand had moved. Moving it back tests the clue without changing anything else."),
  scene("🐇", "One thing at a time", "Mia moved the rabbit back. The shadow shrank, but now it was too faint to see clearly. A beam of daylight crossed the sheet. They could move the lamp, close the curtain, or try both.", "Which test best shows whether daylight is causing the faint shadow?", ["Move the lamp closer and close the curtain","Close just the curtain, leaving the lamp and rabbit where they are","Move the rabbit and compare its shadow with a different puppet"], 1, "Changing only the curtain lets them see what blocking daylight does."),
  scene("🎭", "A quiet teammate", "With the curtain closed, the shadow looked sharp. Everyone cheered except Ravi. He held the story cards tightly and kept mouthing his first line. Earlier, he had asked Mia what would happen if he forgot a word.", "What clues suggest Ravi is worried about speaking?", ["He helped set up the theater and the shadow now looks sharp","He was quiet after everyone cheered, and the theater was darker","He kept practicing the first line and had asked about forgetting a word"], 2, "Being quiet can mean many things. Practicing the line and asking what happens if he forgets are stronger clues together."),
  scene("🗣️", "A plan for both friends", "Mia wanted Ravi to have a choice. She could read his lines, let him practice alone, or start the first line with him and let him choose when to take over. Ravi still wanted to be the narrator.", "Which plan lets Ravi keep his role and get help if he needs it?", ["Start the first line together and let Ravi take over when ready","Read all his lines so he never has to worry","Ask him to practice alone right before the show"], 0, "Starting together gives Ravi support without taking his part away."),
  scene("🌟", "What saved the show?", "The rabbit hopped across the sheet. Ravi started with Mia, then read the last lines by himself. After the show, Mia put two notes in their theater box: one about the light, and one about helping a teammate.", "What idea connects the two notes?", ["The fastest plan is the one that changes the most","Look for clues about the problem before deciding what to do","The first idea always works if you try it with a friend"], 1, "They noticed the light and Ravi’s worries before choosing what to change. Now retell what happened first, next, and last."),
] });
export const curriculumLessons = lessons;
export const knownLessonIds = new Set(['english-first-words', 'english-little-phrases', 'math-counting', 'math-number-match', 'story-little-seed', 'recap-garden', ...lessons.map(lesson => lesson.id)]);
export function lessonsForAge(age: number, subject?: CurriculumLesson['subject']) { return curriculumLessons.filter(l => age >= l.minAge && age <= l.maxAge && (!subject || l.subject === subject)); }
export function lessonById(id: string) { return curriculumLessons.find(l => l.id === id); }
export function questionAudio(lessonId: string, questionId: string) { return `learn-${lessonId}-${questionId}`; }
export function explanationAudio(lessonId: string, questionId: string) { return `explain-${lessonId}-${questionId}`; }
export function instructionAudio(lessonId: string) { return `intro-${lessonId}`; }
export function sceneAudio(lessonId: string, page: number) { return `read-${lessonId}-${page}`; }
export function sceneQuestionAudio(lessonId: string, page: number) { return `ask-${lessonId}-${page}`; }
