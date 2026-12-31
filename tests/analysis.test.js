import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rank, parseCSV, review } from "../src/analysis.js";
const demo = parseCSV(fs.readFileSync("sample.csv", "utf8")).rows;
const first = (w, e = new Map()) => rank(demo, w, e)[0];
test("preserve quoted commas, line breaks, IDs and UTF-8", () => {
  const r = parseCSV(
    '\ufefffeedback_text,feedback_id\r\n"रिपोर्ट, slow\nagain",007',
  ).rows[0];
  assert.equal(r.id, "007");
  assert.equal(r.text, "रिपोर्ट, slow\nagain");
});
test("case and space variants removed only within a segment", () => {
  const result = parseCSV(
    "segment,text\npro,Login fails\nPro,LOGIN  FAILS\nFree,Login fails\npro,  ",
  );
  assert.equal(result.blanks, 1);
  assert.equal(result.duplicates, 1);
  assert.equal(result.rows.length, 2);
});
test("reject unexpected schema", () =>
  assert.throws(() => parseCSV("id,content\n1,fine"), /feedback_text/));
test("reject unclosed quote", () =>
  assert.throws(() => parseCSV('text\n"broken'), /quotation/));
test("reject conflicting IDs", () =>
  assert.throws(() => parseCSV("feedback_id,text\na,one\na,two"), /Repeated/));
test("reject unquoted comma in comment", () =>
  assert.throws(() => parseCSV("text\nhello,there"), /Column/));
test("reject empty dataset", () =>
  assert.throws(() => parseCSV("text\n"), /No usable/));
test("limit import size", () =>
  assert.throws(() => parseCSV("text\n" + "hello\n".repeat(2001)), /2,000/));
test("cluster unfamiliar topic without a dictionary hit", () => {
  const rows = parseCSV(
    "text\nNeed printer margins option\nPrinter margins too narrow\nBetter colors",
  ).rows;
  assert.equal(rows[0].method, "TF-IDF");
  assert.equal(rows[0].theme, rows[1].theme);
  assert.equal(rows[2].theme, review);
  assert.equal(rank(rows, 2, new Map()).length, 1);
});
test("demo changes leader across three policies", () => {
  assert.equal(demo.length, 30);
  assert.equal(first(0).name, "Dark mode");
  assert.equal(first(2).name, "Dashboard speed");
  assert.equal(first(2).score, 13);
  assert.equal(first(5).name, "Export issues");
});
test("relative effort can change the decision", () =>
  assert.equal(
    first(2, new Map([["Dashboard speed", 3]])).name,
    "Export issues",
  ));
test("unassigned comments do not generate a recommendation", () =>
  assert.deepEqual(rank(parseCSV("text\nSomething").rows, 2, new Map()), []));
test("manual flag review updates scoring", () => {
  const rows = demo.map((r) =>
    r.id === "F-104" ? { ...r, blocker: false } : r,
  );
  assert.equal(rank(rows, 2, new Map())[0].name, "Export issues");
});
import { sensitivity } from "../src/analysis.js";
test("highlight a reversible lead", () =>
  assert.match(
    sensitivity(rank(demo, 2, new Map()), 2),
    /Removing one blocker/,
  ));
test("ties are explicit", () =>
  assert.match(
    sensitivity(
      rank(
        demo,
        0,
        new Map([
          ["Dark mode", 3],
          ["Dashboard speed", 3],
          ["Live collaboration", 5],
          ["Export issues", 2],
        ]),
      ),
      0,
    ),
    /Tied/,
  ));
