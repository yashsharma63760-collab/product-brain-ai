import data from "./vectors.json" with { type: "json" };
// Domain vocabulary from wink-embeddings-sg-100d. Remove the common direction
// and normalize each 100-dimensional vector before averaging comment tokens.
function normalize(v) {
  const size = Math.hypot(...v) || 1;
  return v.map((x) => x / size);
}
const words = new Map(
  Object.entries(data.vectors).map(([word, bytes]) => [
    word,
    Float32Array.from(atob(bytes), (c) => c.charCodeAt(0) - 128),
  ]),
);
const mean = new Float32Array(100);
for (const v of words.values())
  v.forEach((x, i) => (mean[i] += x / words.size));
for (const [word, v] of words)
  words.set(word, normalize(v.map((x, i) => x - mean[i])));
function vector(text) {
  const tokens = new Set(text.toLowerCase().match(/[a-z]+/g) || []);
  const sum = new Float32Array(100);
  let matches = 0;
  for (const t of tokens) {
    const v = words.get(t);
    if (!v) continue;
    v.forEach((x, i) => (sum[i] += x));
    if (++matches === 50) break;
  }
  return matches ? normalize(sum) : null;
}
const cache = new WeakMap();
function embedding(row) {
  if (!cache.has(row)) cache.set(row, vector(row.text));
  return cache.get(row);
}
export function related(row, rows) {
  const q = embedding(row);
  if (!q) return [];
  const ranked = [];
  for (const candidate of rows) {
    if (candidate.id === row.id) continue;
    const other = embedding(candidate);
    if (!other) continue;
    const score = q.reduce((s, x, i) => s + x * other[i], 0);
    if (score >= 0.38) ranked.push({ candidate, score });
  }
  return ranked.sort((a, b) => b.score - a.score).slice(0, 3);
}
