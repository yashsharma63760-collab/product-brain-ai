import { rank } from "./analysis.js";
import { plan, describe, fmt } from "./decisions.js";

const concepts = [
  [
    /\b(subtitles?|closed captions?|captions?|transcripts?)\b|उपशीर्षक/gu,
    "captions",
  ],
  [
    /\b(log[ -]?in|sign[ -]?in|passwords?|otp|locked out|authentication)\b|लॉगिन/gu,
    "login",
  ],
  [
    /\b(payments?|charges?|charged|billed|billing|invoices?|refunds?|reimbursements?|paisa|paise)\b|भुगतान|पैसे/gu,
    "billing",
  ],
  [/\b(laggy|sluggish|latency|slowly|slow)\b|धीमा/gu, "slow"],
  [/\b(teamwork|collaboration|co-editing|edit together)\b/gu, "collaboration"],
  [/\b(downloads?|exports?|exporting)\b/gu, "export"],
  [/\b(dark theme|dark mode|night mode)\b/gu, "darkmode"],
];
const noise = new Set(
  "a an about all are any at there did who see were was having experiencing team teams right now and can could do does for from get has have in is it i me of on our please show tell that the their this to users user what which why with we they by would fix build first next should prioritize priority top most main issues issue problems problem feature features requests request feedback customers customer saying say how many do people need want asking reported comments comment blockers blocking blocked blocker".split(
    " ",
  ),
);
function terms(s) {
  let clean = s.normalize("NFKC").toLowerCase();
  for (const [re, key] of concepts) clean = clean.replace(re, " " + key + " ");
  return (clean.match(/[\p{L}\p{N}\p{M}]+/gu) || []).filter(
    (t) => !noise.has(t),
  );
}
// BM25 over comments, source IDs and themes after concept expansion.
function retrieve(q, rows, filter) {
  const tokens = [
    ...new Set(
      terms(q).filter(
        (t) =>
          ![
            "praise",
            "positive",
            "resolved",
            "fixed",
            "love",
            "happy",
          ].includes(t),
      ),
    ),
  ];
  if (!tokens.length) return filter ? rows : [];
  const docs = rows.map((r) => ({
    r,
    t: terms(r.text + " " + r.theme + " " + r.id),
  }));
  const avg = docs.reduce((s, d) => s + d.t.length, 0) / docs.length || 1;
  const weights = tokens.map((t) => [
    t,
    Math.log(
      (docs.length + 1) / (docs.filter((d) => d.t.includes(t)).length + 0.5),
    ),
  ]);
  return docs
    .map(({ r, t }) => {
      let score = 0;
      for (const [word, idf] of weights) {
        const f = t.filter((w) => w === word).length;
        score += (idf * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * t.length) / avg));
      }
      return { r, score };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score || b.r.blocker - a.r.blocker)
    .map((m) => m.r);
}
export function answer(query, rows, ranked, workspace) {
  const q = query.trim().toLowerCase();
  const full = " " + q.replace(/[^\p{L}\p{N}\p{M}]+/gu, " ") + " ";
  const label = (s) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}]+/gu, " ")
      .trim();
  const segment = [...new Set(rows.map((r) => r.segment))]
    .sort((a, b) => b.length - a.length)
    .find((s) => label(s) && full.includes(" " + label(s) + " "));
  const topic = segment ? full.replace(" " + label(segment) + " ", " ") : q;
  const subset = rows.filter((r) => !segment || r.segment === segment);
  const blockers = /\b(blockers?|blocked|blocking)\b/.test(q);
  const filter = /\b(praise|love|happy|positive)\b/.test(q)
    ? "Praise"
    : /\b(resolved|fixed)\b/.test(q)
      ? "Resolved"
      : /\b(requests?|asking)\b/.test(q)
        ? "Request"
        : null;
  const filtered = subset.filter(
    (r) => (!blockers || r.blocker) && (!filter || r.intent === filter),
  );
  if (
    !terms(topic).length &&
    !blockers &&
    !filter &&
    /\b(prioriti[sz]e|first|next|top|priority)\b/.test(q)
  ) {
    const p =
      segment && workspace
        ? scenario(subset, workspace.bonus, workspace.decisions)[0]
        : !segment
          ? ranked[0]
          : null;
    if (!p)
      return {
        summary:
          "No open priorities in this view. Check unmatched comments in Feedback.",
        sources: [],
      };
    return {
      summary:
        p.name +
        " ranks first" +
        (segment ? " in " + segment : "") +
        " with " +
        fmt(p.score) +
        (p.score === 1 ? " point" : " points") +
        " from " +
        p.items.length +
        " scored " +
        (p.items.length === 1 ? "comment" : "comments") +
        ". " +
        p.flags +
        " possible " +
        (p.flags === 1 ? "blocker." : "blockers."),
      sources: [...p.items].sort((a, b) => b.blocker - a.blocker).slice(0, 5),
    };
  }
  const matches = retrieve(topic, filtered, filter || blockers || segment);
  if (!matches.length)
    return {
      summary:
        "No matching evidence in this view. Try a shorter question or change the segment.",
      sources: [],
    };
  const counts = new Map();
  for (const r of matches) counts.set(r.theme, 1 + (counts.get(r.theme) || 0));
  const topics = [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([n, c]) => n + " (" + c + ")")
    .join(", ");
  return {
    summary:
      matches.length +
      " matching " +
      (matches.length === 1 ? "comment" : "comments") +
      (segment ? " in " + segment : "") +
      ". " +
      matches.filter((r) => r.blocker).length +
      " possible blockers. Main themes include " +
      topics +
      ".",
    sources: matches.slice(0, 5),
  };
}
export function scenario(rows, bonus, decisions, override) {
  const effort = new Map([...decisions].map(([k, v]) => [k, v.effort]));
  if (override) effort.set(...override);
  return rank(rows, bonus, effort).filter(
    (p) => decisions.get(p.name)?.stage !== "Done",
  );
}
const checks = new Map([
  [
    "Billing",
    "Retry the same payment after a timeout. Check for a single charge and a matching receipt. Confirm that a declined payment has a safe recovery path.",
  ],
  [
    "Account access",
    "Complete sign-in and recovery with a test account. Check that expired links offer a fresh request and used links cannot be reused.",
  ],
  [
    "Export issues",
    "Open the downloaded file, verify row counts and formatting against the source, then retry an interrupted export.",
  ],
  [
    "Dashboard speed",
    "Load a large dashboard with a cold cache. Verify the agreed time budget and confirm that filters still return accurate totals.",
  ],
  [
    "Dark mode",
    "Verify contrast on text, charts and controls in both themes. Check that the chosen theme survives a reload.",
  ],
  [
    "Accessibility",
    "Use the requested accommodation to complete the task independently. For video, verify timing and coverage of captions.",
  ],
  [
    "Live collaboration",
    "Edit the same document in two sessions. Both edits must persist after reconnecting or trigger an explicit conflict resolution.",
  ],
  [
    "Offline access",
    "Edit offline, reconnect twice and verify that each change syncs once. Confirm the last saved version remains recoverable.",
  ],
  [
    "Search",
    "Compare results against expected matches for each reported query, including an empty result and an applied filter.",
  ],
  [
    "Onboarding",
    "Have a first-time user complete setup without prompting. Confirm progress survives a page refresh.",
  ],
]);
export function draftPRD(theme, workspace) {
  const { name, items } = theme,
    d = workspace.decisions.get(name),
    [action, metric] = plan(name);
  const segments = [...new Set(items.map((r) => r.segment))];
  const relevant = items
    .slice()
    .sort((a, b) => b.blocker - a.blocker)
    .slice(0, 3);
  return [
    "Product requirements · " + name,
    "Draft for review · " + (d?.stage || "Backlog"),
    "",
    "Problem and audience",
    items.length +
      (items.length === 1 ? " scored comment." : " scored comments.") +
      " Potential blockers · " +
      theme.flags +
      "\nSegments · " +
      segments.join(", "),
    "Priority calculation: " + describe(theme, workspace.bonus),
    "",
    "Proposed experiment",
    d?.action || action,
    "",
    "Success metric",
    d?.metric || metric,
    "Record the baseline and agree on a target before rollout.",
    "",
    "Proposed acceptance criteria",
    "- Reproduce the reported tasks from " +
      relevant.map((r) => r.id).join(", ") +
      ". Confirm each can be completed without a workaround.",
    "- " +
      (checks.get(name) ||
        "Record the expected result for each task. Test one failure path and confirm that progress can be recovered."),
    "- Verify the workflow on a second device and check adjacent tasks.",
    "",
    "Rollout and risk",
    "Pilot with affected users. If the target metric worsens, pause rollout and review the source reports.",
    "",
    "Out of scope",
    "Other themes and unverified revenue estimates.",
    "",
    "Source IDs",
    items.map((r) => r.id).join(", "),
  ].join("\n");
}
// Compare shares across equal 7-day windows, with the latest dated record as anchor.
export function movements(rows) {
  const dated = rows.filter((r) => r.date);
  if (!dated.length) return [];
  const end = Math.max(...dated.map((r) => Date.parse(r.date)));
  const windows = [[], []];
  for (const r of dated) {
    const index = Math.floor((end - Date.parse(r.date)) / 604800000);
    if (index <= 1) windows[index].push(r);
  }
  if (windows.some((arr) => !arr.length)) return [];
  const counts = windows.map((arr) => {
    const m = new Map();
    for (const row of arr)
      if (row.blocker) m.set(row.theme, (m.get(row.theme) || 0) + 1);
    return m;
  });
  return [...new Set(counts.flatMap((m) => [...m.keys()]))]
    .map((name) => {
      const [[now, n], [before, b]] = counts.map((m, i) => [
        m.get(name) || 0,
        windows[i].length,
      ]);
      return {
        name,
        now,
        n,
        before,
        b,
        change: Math.round(1000 * (now / n - before / b)) / 10,
      };
    })
    .sort((x, y) => y.change - x.change);
}
