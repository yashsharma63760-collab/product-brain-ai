import test from "node:test";
import assert from "node:assert/strict";
import { comments, inspect, mapped } from "../src/intake.js";
const read = (t) => {
  const f = inspect(t, "sheet");
  return mapped(f, f.mapping);
};
test("paste without a header preserves commas, quotes, and Hindi", () => {
  const d = comments('Payment, "failed"\r\nपैसे कट गए\n\nPayment, "failed"');
  assert.equal(d.rows[0].text, 'Payment, "failed"');
  assert.equal(d.rows[1].text, "पैसे कट गए");
  assert.equal(d.duplicates, 1);
});
test("tab-separated spreadsheet cells support user column names", () => {
  const w = read(
    "Customer message\tPlan\tTicket ID\nExport fails, again\tPaid\tT4",
  );
  assert.deepEqual(
    [w.rows[0].segment, w.rows[0].id, w.rows[0].text],
    ["Paid", "T4", "Export fails, again"],
  );
});
test("semicolon delimited data preserves account revenue", () =>
  assert.equal(
    read("Body;Company ID;Monthly revenue\nDashboard freezes;AC2;300").rows[0]
      .mrr,
    300,
  ));
test("standard comma files stay on fast path", () =>
  assert.equal(
    inspect("feedback_text,segment\nCannot log in,Pro").automatic,
    true,
  ));
test("unknown labels can be mapped and reused columns fail", () => {
  const f = inspect("Notes,License\nLogin fails,Paid");
  assert.throws(() => mapped(f, f.mapping), /Select/);
  assert.throws(() => mapped(f, [0, 0]), /different/);
  assert.equal(mapped(f, [0, 1]).rows[0].segment, "Paid");
});
test("invalid date can be explicitly skipped", () => {
  const f = inspect("Review,Date\nExport failed,2026-02-30");
  assert.throws(() => mapped(f, f.mapping), /Invalid date/);
  assert.equal(mapped(f, [0]).rows[0].date, "");
});
test("reject oversized paste and malformed tables", () => {
  assert.throws(() => comments("x\n".repeat(2001)), /2,000/);
  assert.throws(() => inspect("Feedback,Plan\nHi,there,Pro"), /mismatch/);
});
test("quoted multiline feedback is one record", () =>
  assert.equal(read('Review,Plan\n"One\ntwo",Pro').rows[0].text, "One\ntwo"));
