import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseCSV, rank } from "../src/analysis.js";
import {
  readCapacity,
  defaults,
  budget,
  optimize,
  exposure,
  suggestedSize,
  ticketCSV,
  weekly,
} from "../src/sprint.js";
const item = (name, size, count, flags = 0) => ({
  name,
  size,
  items: Array.from({ length: count }, (_, id) => ({ id })),
  flags,
});
test("planning prompt parses Hinglish and Devanagari numerals", () => {
  assert.deepEqual(
    readCapacity("Mere paas 3 developers aur 15 din hain"),
    defaults,
  );
  assert.deepEqual(readCapacity("२ डेवलपर १० दिन 25%"), {
    people: 2,
    days: 10,
    reserve: 25,
  });
  assert.equal(readCapacity("show feedback from last 7 days"), null);
});
test("budget leaves a reserve and rounds capacity down", () => {
  assert.deepEqual(budget(defaults), { total: 45, usable: 36, held: 9 });
  assert.equal(budget({ ...defaults, people: 1, days: 4 }).usable, 3);
  assert.equal(budget({ ...defaults, days: 1.2 }), null);
  assert.equal(budget({ ...defaults, people: 0 }), null);
});
test("an exact combination can beat the first ranked theme", () => {
  const r = optimize(
    [item("A", 7, 9), item("B", 5, 6), item("C", 5, 6)],
    10,
    0,
  );
  assert.deepEqual(
    r.selected.map((p) => p.name),
    ["B", "C"],
  );
  assert.equal(r.value, 12);
  assert.equal(r.left, 0);
});
test("capacity smaller than any single theme yields an empty plan", () =>
  assert.equal(optimize([item("A", 8, 1)], 7, 5).used, 0));
test("optimizer matches exhaustive search with different policies", () => {
  const cases = [
    item("A", 5, 7, 1),
    item("B", 3, 4, 2),
    item("C", 7, 8),
    item("D", 2, 3, 3),
  ];
  for (const b of [0, 2, 5])
    for (let k = 0; k <= 20; k++) {
      let best = 0;
      for (let mask = 0; mask < 16; mask++) {
        const subset = cases.filter((_, i) => mask & (1 << i));
        if (subset.reduce((n, p) => n + p.size, 0) <= k)
          best = Math.max(
            best,
            subset.reduce((n, p) => n + p.items.length + b * p.flags, 0),
          );
      }
      const r = optimize(cases, k, b);
      assert.equal(r.value, best);
      assert.equal(
        r.selected.reduce((n, p) => n + p.items.length + b * p.flags, 0),
        best,
      );
      assert.ok(r.used <= k);
    }
});
test("demo fits four tasks with seven flags and two days left", () => {
  const demo = parseCSV(fs.readFileSync("sample.csv", "utf8"));
  const themes = rank(demo.rows, 2, new Map()).map((p) => ({
    ...p,
    size: suggestedSize(p),
  }));
  const r = optimize(themes, 36, 2);
  assert.deepEqual([r.selected.length, r.flags, r.left], [4, 7, 2]);
  assert.match(weekly(demo.rows), /Dashboard speed/);
});
test("revenue deduplicates accounts but retains distinct customers", () => {
  const w = parseCSV(
    "text,account_id,mrr,competitor\nExport fails,A,125,\nExport fails,B,200,\nWe are switching to ABC,A,125,ABC",
  );
  const x = exposure(w.rows);
  assert.equal(x.mrr, 325);
  assert.equal(x.warnings.length, 1);
  assert.equal(x.competitors.get("ABC"), 1);
});
test("reject ambiguous and malformed amounts", () => {
  for (const line of ["Crash,A,-4", "Crash,,4", "Crash,A,4\nSlow,A,5"])
    assert.throws(() => parseCSV("text,account_id,mrr\n" + line), /mrr/);
});
test("ticket CSV protects spreadsheet formulas", () => {
  const csv = ticketCSV([item("=2+2", 5, 2)], { decisions: new Map() });
  assert.match(csv, /'=2\+2/);
  assert.match(csv, /Feedback IDs 0, 1/);
});
