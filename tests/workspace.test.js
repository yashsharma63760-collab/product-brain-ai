import test from "node:test";
import assert from "node:assert/strict";
import { predict } from "../src/intent.js";
import { fromCSV, encode, restore, reviewRow } from "../src/workspace.js";
import { buildBrief, timeline } from "../src/decisions.js";
import { rank, review } from "../src/analysis.js";
const fixture = () =>
  fromCSV(
    "feedback_id,text,date\nA,Password reset fails,2026-09-01\nB,Please add a dark theme,2026-09-03",
    "sample",
  );
const plan = {
  stage: "Now",
  action: "Reproduce reset failure",
  metric: "Success rate",
  effort: 3,
};
test("unknown intent abstains", () =>
  assert.equal(predict("xyzzy 12345"), "Unclear"));
test("suggest common intents", () => {
  assert.equal(predict("Please add a toggle"), "Request");
  assert.equal(predict("The page is stuck and it crashes"), "Issue");
  assert.equal(predict("Thank you! Excellent work"), "Praise");
});
test("dates keep repeat reports on distinct days", () =>
  assert.equal(
    fromCSV("text,date\nSlow,2026-01-01\nSlow,2026-01-02", "a").rows.length,
    2,
  ));
test("reject invalid calendar dates", () =>
  assert.throws(() => fromCSV("text,date\nSlow,2026-02-29", "a"), /date/));
test("timeline fills gaps without inventing feedback", () =>
  assert.deepEqual(
    timeline(fixture().rows).map((b) => [b.count, b.flags]),
    [
      [1, 1],
      [0, 0],
      [1, 0],
    ],
  ));
test("undated feedback never gets an invented timestamp", () =>
  assert.deepEqual(timeline(fromCSV("text\nhello", "a").rows), []));
test("persist workspace and restore plan", () => {
  const w = fixture();
  w.decisions.set("Account access", plan);
  assert.deepEqual(restore(encode(w)).decisions.get("Account access"), plan);
});
test("reject invalid saved plan", () => {
  const w = fixture();
  w.decisions.set("Account access", { ...plan, effort: 0 });
  assert.throws(() => restore(encode(w)), /Invalid decision/);
});
test("rename retains a plan and original text", () => {
  const w = fixture();
  w.decisions.set("Account access", plan);
  const after = reviewRow(w, {
    ...w.rows[0],
    theme: "Reset",
    text: "modified",
  });
  assert.equal(after.rows[0].text, w.rows[0].text);
  assert.equal(after.decisions.get("Reset"), plan);
});
test("prevent accidental loss of planned work", () => {
  const w = fixture();
  w.decisions.set("Account access", plan);
  assert.throws(() => reviewRow(w, { ...w.rows[0], theme: review }), /clear/i);
});
test("brief includes IDs, only exports verbatim feedback on request", () => {
  const w = fixture(),
    args = { ...w, priorities: rank(w.rows, 2, new Map()) };
  const brief = buildBrief(args);
  assert.ok(brief.includes("Source IDs: A"));
  assert.ok(!brief.includes("Password reset fails"));
  assert.ok(
    buildBrief({ ...args, raw: true }).includes("Password reset fails"),
  );
});
test("a sample plan changes rank with effort", () => {
  const w = fixture();
  assert.equal(
    rank(w.rows, 2, new Map([["Account access", 8]]))[0].name,
    "Dark mode",
  );
});
test("no longer crashes does not flag a blocker", () =>
  assert.equal(
    fromCSV("text\nApp no longer crashes", "a").rows[0].blocker,
    false,
  ));
test("prototype-like user labels are valid map keys", () => {
  const w = fixture();
  const next = reviewRow(w, { ...w.rows[0], theme: "constructor" });
  assert.equal(rank(next.rows, 2, new Map())[0].name, "constructor");
});
