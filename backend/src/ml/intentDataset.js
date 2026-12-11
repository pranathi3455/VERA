/**
 * VERA Conversational & Decision Intent Dataset Generator
 *
 * Generates diverse text examples across 3 classes:
 *   0 = casual   (greetings, introductions like "i am vasista", small talk, thanks, emotions)
 *   1 = factual  (short general/knowledge/how-to questions that are NOT comparing choices)
 *   2 = decision (comparisons, trade-offs, "should I...", "which is better...", "X vs Y")
 */

export const INTENT_LABELS = ['casual', 'factual', 'decision'];

const NAMES = [
  'vasista', 'pranathi', 'alex', 'sam', 'priya', 'rahul', 'maya', 'arjun',
  'elena', 'jordan', 'liam', 'zara', 'dev', 'ananya', 'kevin', 'sophia'
];

const GREETINGS = [
  'hi', 'hii', 'hello', 'hey', 'hey vera', 'hi vera', 'hello vera',
  'good morning', 'good afternoon', 'good evening', 'good night', 'yo',
  'hola', 'namaste', 'sup', 'wassup', 'whats up', "what's up", 'howdy'
];

const CASUAL_PHRASES = [
  'how are you', 'how r u', 'hru', 'wt are you doing', 'what are you doing',
  'wyd', 'how is it going', 'nice to meet you', 'thank you', 'thanks',
  'thx', 'ok', 'okay', 'cool', 'awesome', 'great', 'nice', 'lol', 'haha',
  'bye', 'see you', 'take care', 'who are you', 'what is your name',
  'are you there', 'can you hear me', 'i am fine', 'im good', 'doing well',
  'i love you', 'will you marry me', 'you are smart', 'test', 'testing',
  'just checking', 'nothing much', 'bored', 'feeling tired', 'happy today'
];

const FACTUAL_TOPICS = [
  'python', 'javascript', 'react', 'machine learning', 'kubernetes', 'docker',
  'supabase', 'postgresql', 'blockchain', 'quantum computing', 'photosynthesis',
  'gravity', 'recursion', 'rest api', 'oauth', 'jwt', 'neural network',
  'cloud computing', 'inflation', 'compound interest', 'git rebase', 'typescript'
];

const FACTUAL_TEMPLATES = [
  (t) => `what is ${t}`,
  (t) => `explain ${t}`,
  (t) => `how does ${t} work`,
  (t) => `define ${t}`,
  (t) => `tell me about ${t}`,
  (t) => `why is ${t} useful`,
  (t) => `give me a summary of ${t}`
];

const DECISION_PAIRS = [
  ['React', 'Vue'],
  ['iPhone', 'Samsung Galaxy'],
  ['MacBook Pro', 'ThinkPad'],
  ['PostgreSQL', 'MongoDB'],
  ['AWS', 'Google Cloud'],
  ['Supabase', 'Firebase'],
  ['Python', 'Node.js'],
  ['Startup offer', 'Enterprise job'],
  ['Renting', 'Buying a house'],
  ['Electric car', 'Hybrid car'],
  ['Remote work', 'Hybrid office'],
  ['MBA', 'Masters in CS'],
  ['Tailwind CSS', 'Bootstrap'],
  ['Vercel', 'Render'],
  ['Coffee', 'Green tea']
];

const DECISION_TEMPLATES = [
  (a, b) => `should i choose ${a} or ${b}`,
  (a, b) => `${a} vs ${b} which is better`,
  (a, b) => `compare ${a} and ${b}`,
  (a, b) => `help me decide between ${a} and ${b}`,
  (a, b) => `which should i pick ${a} or ${b}`,
  (a, b) => `is ${a} better than ${b} for my project`,
  (a, b) => `pros and cons of ${a} vs ${b}`,
  (a, b) => `evaluate ${a} versus ${b} based on cost and quality`
];

const SINGLE_DECISION_TEMPLATES = [
  (t) => `should i learn ${t} right now`,
  (t) => `which ${t} option is best for a small team`,
  (t) => `help me choose the best ${t} for my budget`,
  (t) => `should i switch to ${t} or stay with my current setup`,
  (t) => `recommend the best ${t} option considering cost and risk`
];

function createRng(seed = 1337) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a single labeled text example deterministically from index & RNG.
 */
export function generateIntentSample(rng) {
  const clsRoll = rng();

  if (clsRoll < 0.36) {
    // Class 0: casual
    const sub = rng();
    let text;
    if (sub < 0.28) {
      const name = NAMES[Math.floor(rng() * NAMES.length)];
      const introPrefixes = ['i am', "i'm", 'im', 'my name is', 'this is', 'call me', 'hello i am', 'hi i am'];
      const prefix = introPrefixes[Math.floor(rng() * introPrefixes.length)];
      text = `${prefix} ${name}`;
    } else if (sub < 0.58) {
      text = GREETINGS[Math.floor(rng() * GREETINGS.length)];
    } else {
      text = CASUAL_PHRASES[Math.floor(rng() * CASUAL_PHRASES.length)];
    }
    if (rng() < 0.25) text += ' vera';
    if (rng() < 0.2) text += '!';
    return { text, label: 0 };
  }

  if (clsRoll < 0.66) {
    // Class 1: factual
    const topic = FACTUAL_TOPICS[Math.floor(rng() * FACTUAL_TOPICS.length)];
    const tmpl = FACTUAL_TEMPLATES[Math.floor(rng() * FACTUAL_TEMPLATES.length)];
    let text = tmpl(topic);
    if (rng() < 0.3) text += '?';
    if (rng() < 0.15) text = `hey vera ${text}`;
    return { text, label: 1 };
  }

  // Class 2: decision
  let text;
  if (rng() < 0.72) {
    const [a, b] = DECISION_PAIRS[Math.floor(rng() * DECISION_PAIRS.length)];
    const tmpl = DECISION_TEMPLATES[Math.floor(rng() * DECISION_TEMPLATES.length)];
    text = tmpl(a.toLowerCase(), b.toLowerCase());
  } else {
    const topic = FACTUAL_TOPICS[Math.floor(rng() * FACTUAL_TOPICS.length)];
    const tmpl = SINGLE_DECISION_TEMPLATES[Math.floor(rng() * SINGLE_DECISION_TEMPLATES.length)];
    text = tmpl(topic);
  }
  if (rng() < 0.3) text += '?';
  return { text, label: 2 };
}

export function createIntentRng(seed = 2026) {
  return createRng(seed);
}
