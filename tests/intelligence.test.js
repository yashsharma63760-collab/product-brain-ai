import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fromCSV, encode, restore, reviewRow } from "../src/workspace.js";
import { answer, scenario, movements, draftPRD } from "../src/intelligence.js";
const fixture = () =>
  fromCSV(
    "feedback_text\n" +
      [
        "The new dark mode is perfect",
        "I love dark mode",
        "Dark mode looks amazing",
        "Great dark mode thanks",
        "Cannot log in after changing password",
        "I was charged twice for my subscription",
        "Export works perfectly now",
        "The dashboard no longer freezes",
        "Please add captions to videos",
        "I need subtitles for videos",
        "Payment ho gaya par order nahi mila",
      ].join("\n"),
    "Review",
  );
const ranked = (w) => scenario(w.rows, w.bonus, w.decisions);
const ask = (w, q) => answer(q, w.rows, ranked(w), w);
const single = (text) => fromCSV("text\n" + text, "Edge").rows[0];
test("compliments and resolved reports add no points to the queue", () => {
  const w = fixture();
  assert.equal(w.rows.filter((r) => r.intent === "Praise").length, 5);
  assert.equal(w.rows.filter((r) => r.intent === "Resolved").length, 1);
  assert.deepEqual(
    ranked(w).map((p) => [p.name, p.score]),
    [
      ["Billing", 6],
      ["Account access", 3],
      ["Accessibility", 2],
    ],
  );
});
test("duplicate billing is a possible blocker, resolution clears it", () => {
  let r = single("My card was billed twice");
  assert.deepEqual([r.intent, r.theme, r.blocker], ["Issue", "Billing", true]);
  assert.equal(single("I am no longer being charged twice").blocker, false);
  assert.equal(single("The export is not fixed").intent, "Issue");
});
test("Hindi and Hinglish signals with Latin and Devanagari text", () => {
  for (const msg of ["लॉगिन नहीं हो रहा है", "Login nahi ho raha hai"])
    assert.equal(single(msg).blocker, true);
  assert.equal(single("मुझे उपशीर्षक चाहिए").theme, "Accessibility");
  assert.equal(single("Paise kat gaye").theme, "Billing");
});
test("a new failure after a compliment takes precedence", () => {
  const r = single("I love dark mode but export crashes");
  assert.deepEqual(
    [r.intent, r.theme, r.blocker],
    ["Issue", "Export issues", true],
  );
});
test("changing intent to Praise clears an old blocker flag", () => {
  const w = fixture(),
    r = w.rows[4];
  const edited = reviewRow(w, { ...r, intent: "Praise" });
  assert.equal(edited.rows[4].blocker, false);
  assert.ok(!ranked(edited).some((p) => p.name === "Account access"));
});
test("changing effort is reversible and leaves saved plans alone", () => {
  const w = fixture();
  assert.equal(
    scenario(w.rows, w.bonus, w.decisions, ["Billing", 3])[0].name,
    "Account access",
  );
  assert.equal(w.decisions.size, 0);
  assert.equal(ranked(w)[0].name, "Billing");
});
test("completed work stays out of active recommendations", () => {
  const w = fixture();
  w.decisions.set("Billing", {
    stage: "Done",
    effort: 1,
    action: "Fix retries",
    metric: "Charge count",
  });
  assert.equal(ranked(w)[0].name, "Account access");
  assert.match(ask(w, "What should we fix first?").summary, /Account access/);
  assert.equal(restore(encode(w)).decisions.get("Billing").stage, "Done");
});
test("requests, praise and blockers return real rows and no unrelated matches", () => {
  const w = fixture();
  assert.equal(ask(w, "Show blockers").sources.length, 3);
  assert.equal(ask(w, "Feature requests").sources.length, 2);
  assert.equal(ask(w, "What do users love?").sources.length, 5);
  assert.deepEqual(ask(w, "What about a bicycle?").sources, []);
  assert.deepEqual(
    ask(w, "subtitles")
      .sources.map((s) => s.id)
      .sort(),
    ["Row 10", "Row 9"],
  );
});
test("a named segment reranks its own comments and limits retrieved quotes", () => {
  const w = fromCSV(
    "text,segment\nExport broken,Team A\nDownload failed,Team A\nCannot login,Pro",
    "scope",
  );
  const a = ask(w, "What should we fix first for Pro?");
  assert.match(a.summary, /Account access ranks first in Pro/);
  assert.equal(a.sources.length, 1);
  assert.equal(ask(w, "Team A downloads").sources.length, 2);
  assert.equal(ask(w, "Pro exports").sources.length, 0);
});
test("an all-praise view has no active recommendation", () => {
  const w = fromCSV("text\nDark mode is awesome", "Empty");
  assert.equal(ranked(w).length, 0);
  assert.deepEqual(ask(w, "What should we fix first?").sources, []);
});
test("week windows compare share, exclude undated rows and require both periods", () => {
  const w = fromCSV(
    "text,date\nLogin fails,2026-01-01\nGreat dashboard,2026-01-02\nCannot login,2026-01-08\nCannot log in,",
    "Dated",
  );
  assert.deepEqual(movements(w.rows), [
    { name: "Account access", before: 1, b: 1, now: 1, n: 2, change: -50 },
  ]);
  assert.deepEqual(movements(w.rows.slice(2)), []);
});
test("billing requirements use editable metrics and include IDs without quotes", () => {
  const w = fixture();
  w.decisions.set("Billing", {
    stage: "Now",
    effort: 1,
    action: "Check retries",
    metric: "Receipts per charge",
  });
  const text = draftPRD(ranked(w)[0], w);
  assert.match(text, /Receipts per charge/);
  assert.match(text, /single charge/);
  assert.match(text, /Row 6, Row 11/);
  assert.ok(!text.includes(w.rows[5].text));
});
test("updated detection keeps manual reviews in earlier snapshots", () => {
  const w = fixture();
  const edited = reviewRow(w, { ...w.rows[0], intent: "Request" });
  delete edited.analysisVersion;
  assert.equal(restore(encode(edited)).rows[0].intent, "Request");
});
test("public demo illustrates three distinct scoring policies", () => {
  const w = fromCSV(
    readFileSync(new URL("../sample.csv", import.meta.url), "utf8"),
    "Demo",
  );
  assert.deepEqual(
    [0, 2, 5].map((weight) => scenario(w.rows, weight, w.decisions)[0].name),
    ["Dark mode", "Dashboard speed", "Export issues"],
  );
});
