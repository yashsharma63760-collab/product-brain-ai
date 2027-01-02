import Papa from "papaparse";
import { fromCSV } from "./workspace.js";

export const fields = [
  [
    "feedback_text",
    "Feedback",
    "text",
    "review",
    "comment",
    "message",
    "customer_message",
    "comments",
    "description",
    "body",
    "review_text",
  ],
  ["segment", "Segment", "plan", "tier", "customer_segment"],
  ["date", "Date", "created_date", "review_date"],
  ["feedback_id", "Feedback ID", "id", "ticket_id", "review_id"],
  ["account_id", "Account ID", "company_id"],
  ["mrr", "Monthly revenue", "monthly_revenue"],
  ["competitor", "Competitor"],
];
function limit(text) {
  if (new Blob([text]).size > 3000000)
    throw Error("File too large. Use up to 3 MB.");
}
export function comments(text) {
  limit(text);
  const rows = text.split(/\r\n?|\n/).filter((s) => s.trim());
  if (!rows.length) throw Error("Paste at least one comment.");
  if (rows.length > 2000) throw Error("Use up to 2,000 comments at a time.");
  return fromCSV(
    Papa.unparse([["feedback_text"], ...rows.map((s) => [s])]),
    "Pasted comments",
  );
}
export function inspect(text, name) {
  limit(text);
  const options = {
    skipEmptyLines: "greedy",
    delimitersToGuess: [",", "\t", ";"],
  };
  let parsed = Papa.parse(text, options);
  if (parsed.errors.some((e) => e.code === "UndetectableDelimiter"))
    parsed = Papa.parse(text, { ...options, delimiter: "," });
  const { data, errors } = parsed;
  if (errors.length) throw Error("Invalid CSV. Check quotation marks.");
  const header = data.shift() || [];
  if (!data.length)
    throw Error(
      "Include a header and at least one record, or choose Plain text.",
    );
  if (data.length > 2000)
    throw Error("Split the file into batches of up to 2,000 comments.");
  if (header.length > 250)
    throw Error("Please keep only the columns you need (up to 250).");
  const bad = data.findIndex((a) => a.length !== header.length);
  if (bad >= 0)
    throw Error(
      "Column count mismatch in record " +
        (bad + 1) +
        ". Quote comments containing separators.",
    );
  const keys = header.map((h) =>
    h.normalize("NFKC").trim().toLowerCase().replace(/[ -]+/g, "_"),
  );
  const mapping = fields.map(([key, label, ...aliases]) => {
    const exact = keys.indexOf(key);
    if (exact !== -1) return exact;
    return keys.findIndex((h) => aliases.includes(h));
  });
  const automatic =
    keys.every((k, i) => k === header[i].trim().toLowerCase()) &&
    mapping[0] >= 0 &&
    mapping.every((i, j) => i < 0 || keys[i] === fields[j][0]) &&
    new Set(keys).size === keys.length &&
    parsed.meta.delimiter === ",";
  return { name, header, data, mapping, automatic };
}
export function mapped(sheet, mapping) {
  if (mapping[0] < 0)
    throw Error("Select the column containing customer feedback.");
  const selected = mapping.filter((i) => i >= 0);
  if (new Set(selected).size !== selected.length)
    throw Error("Use a different column for each field.");
  const header = fields.filter((_, i) => mapping[i] >= 0).map((f) => f[0]);
  const csv = Papa.unparse([
    header,
    ...sheet.data.map((row) => selected.map((i) => row[i])),
  ]);
  return fromCSV(csv, sheet.name);
}
