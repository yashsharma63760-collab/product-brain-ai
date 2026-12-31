import { cues } from "./signals.js";
// Small transparent baseline. These editorial examples are synthetic, never customer records.
const examples = {
  Issue: [
    "It fails every time I try to save",
    "The page crashes when loading",
    "We are blocked because the report is broken",
    "I cannot open it",
    "I can't use the app anymore",
    "It is slow and unresponsive",
    "I keep losing my work",
    "The download doesn't work",
    "There is an error on startup",
    "My screen freezes constantly",
    "This is confusing and hard to understand",
    "It takes too long to load",
    "The setup skips a step",
    "It is sluggish on my device",
    "The system times out every day",
    "We cannot share without conflicts",
    "Our work is blocked by a failure",
    "I got lost during setup",
    "This crashes every morning",
    "The refresh takes ten seconds",
    "I can't find the menu",
    "Unable to finish my task",
    "It keeps failing",
    "The page is stuck",
  ],
  Request: [
    "Please add another option",
    "I wish we could customize this",
    "A shortcut would help",
    "Can you add support for tablets",
    "We want more options",
    "Could you allow multiple users",
    "I need a new feature",
    "Let me change the settings",
    "I would like to have this",
    "Please support my device",
    "We need support for other languages",
    "Is it possible to add a button",
    "A toggle would be useful",
    "Could it follow my preferences",
    "I would love a way to do this",
    "Give us the option please",
    "It would make editing easier",
    "I want to access this on my phone",
    "Please allow our team to work together",
    "Show me who is active",
    "It would be great to have shortcuts",
    "We need more control",
    "A new theme please",
    "Can we also have this",
  ],
  Praise: [
    "I love how fast this is",
    "This works perfectly",
    "Excellent work thanks",
    "Very happy with this update",
    "This is great",
    "It works so well",
    "Thank you for fixing the problem",
    "This is brilliant",
    "I really like this design",
    "The new interface is amazing",
    "The team did a great job",
    "Setup was easy and smooth",
    "Great experience overall",
    "This saves me so much time",
    "We love it",
    "Super helpful thank you",
    "The app feels fast and reliable",
    "Fantastic improvement",
    "Very useful and easy to use",
    "I am impressed",
    "The issue is fixed now",
    "Much better than before",
    "It is working again thanks",
    "Nice job",
  ],
};
export const intents = [...Object.keys(examples), "Resolved", "Unclear"];
const terms = (s) =>
  (
    s
      .toLowerCase()
      .replaceAll("’", "'")
      .match(/[a-z']+/g) || []
  ).filter((w) => !stop.has(w));
const stop = new Set(
  "the a an and i it to we is my our this are that in for on with of as when".split(
    " ",
  ),
);
const vocabulary = new Set();
const models = Object.entries(examples).map(([name, docs]) => {
  const counts = new Map(),
    tokens = docs.flatMap(terms);
  for (const word of tokens) {
    vocabulary.add(word);
    counts.set(word, 1 + (counts.get(word) || 0));
  }
  return { name, counts, total: tokens.length };
});
// Multinomial naive Bayes, equal priors, Laplace smoothing. Abstain on a small log margin.
export function predict(text) {
  const cue = cues(text);
  if (cue) return cue;
  const words = terms(text).filter((w) => vocabulary.has(w));
  if (!words.length) return "Unclear";
  const scores = models
    .map(({ name, counts, total }) => ({
      name,
      value: words.reduce(
        (s, w) =>
          s + Math.log(((counts.get(w) || 0) + 1) / (total + vocabulary.size)),
        0,
      ),
    }))
    .sort((a, b) => b.value - a.value);
  return scores[0].value - scores[1].value < 0.48 ? "Unclear" : scores[0].name;
}
