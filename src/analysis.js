import { actionable, urgent, additionalTopics } from "./signals.js";
import Papa from "papaparse";
import { predict } from "./intent.js";
const norm = (s) =>
  s.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
export function parseCSV(csv) {
  const { data, errors } = Papa.parse(csv, {
    skipEmptyLines: "greedy",
    delimiter: ",",
  });
  if (errors.length) throw Error("Invalid CSV. Check quotation marks.");
  const header = (data.shift() || []).map(norm);
  if (new Set(header).size !== header.length)
    throw Error("Duplicate column names.");
  const ix = header.findIndex((h) =>
    ["feedback_text", "text", "feedback", "review", "comment"].includes(h),
  );
  if (ix < 0)
    throw Error("Add a feedback_text column to your comma-separated CSV.");
  if (data.length > 2000)
    throw Error("Split the file into batches of up to 2,000 comments.");
  const amounts = new Map();
  const ids = new Set(),
    seen = new Set(),
    rows = [];
  let blanks = 0,
    duplicates = 0;
  data.forEach((a, i) => {
    if (a.length !== header.length)
      throw Error(
        "Column count mismatch in record " +
          (i + 1) +
          ". Quote text containing commas.",
      );
    const text = a[ix].trim();
    if (!text) {
      blanks++;
      return;
    }
    if (text.length > 2500)
      throw Error("Record " + (i + 1) + " exceeds 2,500 characters.");
    const segment = a[header.indexOf("segment")]?.trim() || "Unspecified";
    const id = a[header.indexOf("feedback_id")]?.trim() || "Row " + (i + 1);
    if (id.length > 80 || segment.length > 80)
      throw Error("Keep IDs and segments under 81 characters.");
    const date = a[header.indexOf("date")]?.trim() || "";
    if (
      date &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date)
    )
      throw Error("Invalid date in record " + (i + 1) + ". Use YYYY-MM-DD.");
    const account = a[header.indexOf("account_id")]?.trim() || "";
    const amount = a[header.indexOf("mrr")]?.trim() || "";
    const competitor = a[header.indexOf("competitor")]?.trim() || "";
    if (account.length > 80 || competitor.length > 80)
      throw Error("Keep account and competitor labels under 81 characters.");
    if (amount) {
      if (!account || !/^\d{1,10}(?:\.\d{1,2})?$/.test(amount))
        throw Error(
          "Use account_id and a nonnegative monthly amount in mrr at row " +
            (i + 1),
        );
      if (amounts.has(account) && amounts.get(account) !== Number(amount))
        throw Error(
          "Different mrr amounts for the same account at row " + (i + 1),
        );
      amounts.set(account, Number(amount));
    }
    const key = JSON.stringify([
      norm(text),
      norm(segment),
      date,
      account,
      competitor,
    ]);
    if (seen.has(key)) {
      duplicates++;
      return;
    }
    if (ids.has(id))
      throw Error("Repeated ID with different data at record " + (i + 1));
    ids.add(id);
    seen.add(key);
    rows.push({ id, text, segment, date, account, competitor });
  });
  if (!rows.length) throw Error("No usable feedback found.");
  return {
    rows: classify(
      rows.map((r) => ({
        ...r,
        mrr: amounts.get(r.account) ?? null,
        intent: predict(r.text),
      })),
    ),
    blanks,
    duplicates,
  };
}
const categories = [
  ...additionalTopics,
  ["Dark mode", /\b(dark (?:mode|theme)|night mode)\b/],
  ["Export issues", /\b(export\w*|download\w*)\b/],
  [
    "Dashboard speed",
    /\bdashboard\b.*\b(slow\w*|load\w*|freez\w*|sluggish|times? out|seconds|lag\w*)\b|\b(slow|laggy|sluggish) dashboard\b/,
  ],
  [
    "Live collaboration",
    /\b(collaborat\w*|simultaneous editing|multiple editors|edit together|real[ -]time|co-edit\w*)\b/,
  ],
  ["Onboarding", /\b(onboard\w*|setup guide|getting started|tutorial\w*)\b/],
  ["Offline access", /\boffline\b/],
  ["Account access", /\b(login|sign[ -]?in|password|otp|log in|locked out)\b/],
  [
    "Billing",
    /\b(refund\w*|bill(?:ing|ed|s)?|subscription\w*|invoice\w*|charg(?:ed|es?)|payment\w*)\b/,
  ],
  ["Stability", /\b(crash\w*|freezes|unresponsive)\b/],
  ["Performance", /\b(slow\w*|laggy|latency|sluggish|timeout\w*)\b/],
  ["Search", /\b(search\w*|filter\w*)\b/],
  ["Notifications", /\b(notification\w*|alerts?|reminders?)\b/],
  ["Integrations", /\b(integration\w*|webhook\w*|api)\b/],
];
const stop = new Set(
  "i the my we in a an at our or to of is are was it they be not have and as on can cannot do could please there us for with this that would like you more when so need from should how me every has but very just want add get app really will make after all your their about out still into using".split(
    " ",
  ),
);
export const review = "Needs review";
function classify(rows) {
  const df = new Map();
  const words = rows.map((r) => {
    const terms = new Set(
      (norm(r.text).match(/[\p{L}\p{N}]+/gu) || [])
        .filter((t) => t.length > 1 && t.length <= 48 && !stop.has(t))
        .slice(0, 80),
    );
    for (const t of terms) df.set(t, 1 + (df.get(t) || 0));
    return [...terms];
  });
  const vectors = words.map((tokens) => {
    const v = new Map(
      tokens.map((t) => [t, 1 + Math.log((1 + rows.length) / (1 + df.get(t)))]),
    );
    const length = Math.hypot(...v.values()) || 1;
    for (const [t, w] of v) v.set(t, w / length);
    return v;
  });
  // Greedy clustering around the first unresolved comment in each group.
  const centers = [],
    index = new Map(),
    groups = [];
  const result = rows.map((r, i) => {
    const text = norm(r.text).replaceAll("’", "'");
    const blocker =
      actionable(r) &&
      (urgent(text) ||
        (!/\b(no longer|never|used to|stopped) (?:fails?|crash(?:es|ing)?|freez(?:es|ing)|broken|blocked)\b/.test(
          text,
        ) &&
          /\b(block(?:s|ed|ing)?|can'?t|cannot|unable|fail(?:s|ed|ure)?|crash\w*|broken|lost data|data loss|locked out|freezes|stopped working|won'?t|doesn'?t work|times? out)\b/.test(
            text,
          )));
    // A contrast can introduce a different problem after a compliment.
    const contrast = text
      .split(/\b(?:but|however|except)\b|लेकिन/)
      .at(-1)
      .trim();
    const subject =
      r.intent === "Issue" && contrast && predict(contrast) === "Issue"
        ? contrast
        : text;
    const hit =
      categories.find(([, re]) => re.test(subject)) ||
      categories.find(([, re]) => re.test(text));
    if (hit)
      return {
        ...r,
        blocker,
        theme: hit[0],
        method: "Keyword",
        match: text.match(hit[1])[0].slice(0, 60),
      };
    let best = -1,
      score = 0;
    const dots = new Map();
    for (const [t, w] of vectors[i])
      for (const c of index.get(t) || [])
        dots.set(c, (dots.get(c) || 0) + w * vectors[c].get(t));
    for (const [c, d] of dots)
      if (
        d >= 0.27 &&
        d > score &&
        words[i].filter((t) => vectors[c].has(t)).length >= 2
      ) {
        best = c;
        score = d;
      }
    if (best === -1) {
      best = i;
      centers.push(i);
      groups[i] = [];
      for (const t of words[i]) {
        if (!index.has(t)) index.set(t, []);
        index.get(t).push(i);
      }
    }
    groups[best].push(i);
    return { ...r, blocker, theme: review, method: "Unmatched" };
  });
  const labels = new Set();
  for (const c of centers) {
    const g = groups[c];
    if (g.length < 2) continue;
    const label = words[c]
      .map((t) => [t, g.filter((j) => vectors[j].has(t)).length])
      .sort((a, b) => b[1] - a[1] || df.get(a[0]) - df.get(b[0]))
      .slice(0, 2)
      .map((x) => x[0])
      .join(" · ");
    let unique = label;
    if (labels.has(label)) unique = label + " #" + (c + 1);
    labels.add(unique);
    for (const i of g)
      Object.assign(result[i], { theme: unique, method: "TF-IDF" });
  }
  return result;
}
export function rank(rows, weight, effort) {
  const groups = new Map();
  for (const r of rows) {
    if (r.theme === review || !actionable(r)) continue;
    if (!groups.has(r.theme)) groups.set(r.theme, []);
    groups.get(r.theme).push(r);
  }
  return [...groups]
    .map(([name, items]) => {
      const flags = items.filter((r) => r.blocker).length;
      const cost = effort.get(name) || 1;
      return {
        name,
        items,
        flags,
        cost,
        score: (items.length + weight * flags) / cost,
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.items.length - a.items.length ||
        a.name.localeCompare(b.name),
    );
}

// Check a single counterfactual while holding effort and all other flags fixed.
export function sensitivity(priorities, weight) {
  const [winner, second] = priorities;
  if (!winner) return "No ranked themes yet.";
  if (!second) return "Only one ranked theme in this view.";
  const margin = winner.score - second.score;
  if (margin === 0)
    return (
      "Tied with " +
      second.name +
      ". Ties use comment count, then alphabetical order."
    );
  const gap = Number(margin.toFixed(2));
  const reason =
    "Lead over " +
    second.name +
    ": " +
    (gap || "<0.01") +
    (gap === 1 ? " point. " : " points. ");
  if (
    weight > 0 &&
    winner.flags > 0 &&
    winner.score - weight / winner.cost < second.score
  )
    return (
      reason +
      "Removing one blocker flag from the leader would put " +
      second.name +
      " first."
    );
  if (
    weight > 0 &&
    second.flags < second.items.length &&
    second.score + weight / second.cost > winner.score
  )
    return (
      reason +
      "One additional blocker flag on " +
      second.name +
      " would put it first."
    );
  return reason + "Review the evidence before committing engineering time.";
}
