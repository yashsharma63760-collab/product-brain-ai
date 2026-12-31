import { sensitivity, review } from "./analysis.js";
const plans = {
  Accessibility: [
    "Test the affected task with people who use accessibility features. Verify captions, keyboard controls or screen-reader behavior as appropriate.",
    "Successful completions using the requested accommodation",
  ],
  Billing: [
    "Trace a failed transaction from the first customer action to the final receipt. Check retry behavior before changing any payment flow.",
    "Share of attempted billing tasks completed successfully",
  ],
  "Account access": [
    "Reproduce an affected sign-in or recovery flow using a test account. Identify the first failed step and retest the fix.",
    "Successful account recoveries per attempt",
  ],
  Search: [
    "Collect examples of unsuccessful queries and compare the top results with what customers expected.",
    "Share of searches followed by a relevant result click",
  ],
  Stability: [
    "Find the smallest reproduction for the reported crash and add it to the release checks.",
    "Crash-free sessions",
  ],
  Performance: [
    "Measure the slowest reported action on a representative dataset before and after one targeted optimization.",
    "95th percentile duration of the affected action",
  ],
  Notifications: [
    "Trace one expected alert from the trigger to delivery. Check channel preferences and duplicate sends.",
    "Share of expected notifications delivered once and on time",
  ],
  Integrations: [
    "Replay the affected exchange in a test environment and verify retries and error handling.",
    "Successful syncs per attempted sync",
  ],

  "Dashboard speed": [
    "Reproduce the slowest dashboard workflow using a large workspace. Compare load times before and after one targeted fix.",
    "95th percentile dashboard load time",
  ],
  "Dark mode": [
    "Prototype a dark theme for one frequently used screen. Run a contrast check and observe a night-time usability session.",
    "Share of trial users still using dark mode after seven days",
  ],
  "Export issues": [
    "Reproduce the failed exports using the formats in the reports. Add regression cases for each confirmed failure.",
    "Successful exports per attempted export",
  ],
  "Live collaboration": [
    "Test a shared editing prototype with two teammates working on one document.",
    "Shared sessions completed without a conflict",
  ],
  Onboarding: [
    "Observe a first-time user completing setup without assistance. Fix the first confusing step.",
    "Share of new workspaces completing setup",
  ],
  "Offline access": [
    "Test reading and editing a saved file without connectivity, then reconnect.",
    "Share of offline sessions synced without data loss",
  ],
};
export function plan(name) {
  return Object.hasOwn(plans, name)
    ? plans[name]
    : [
        "Read the reports together and confirm a common customer task. Reproduce the obstacle with an affected user before estimating a fix.",
        "Share of participants completing the affected task without help",
      ];
}
export function download(text, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export const stages = ["Backlog", "Now", "Next", "Later", "Done"];
export const modes = ["Volume", "Balanced", "Blockers first"];
export const points = [0, 2, 5];
export const fmt = (n) => Number(n.toFixed(2));
export function describe({ name, items, flags, cost, score }, bonus) {
  return (
    "(" +
    items.length +
    " comments + " +
    flags +
    " flags × " +
    bonus +
    ") ÷ " +
    cost +
    " effort = " +
    fmt(score) +
    (score === 1 ? " pt" : " pts")
  );
}
export function buildBrief({
  file,
  rows,
  priorities,
  bonus,
  segment,
  decisions,
  raw,
}) {
  const top = priorities[0];
  return [
    "PRODUCT BRAIN  /  DECISION BRIEF",
    file + "  ·  " + (segment || "All segments"),
    rows.length +
      " comments in scope. " +
      rows.filter((r) => r.theme === review).length +
      " unmatched.",
    rows.filter((r) => ["Praise", "Resolved"].includes(r.intent)).length +
      " positive or resolved comments excluded. Completed themes are omitted.",
    "Score = (comments + " +
      bonus +
      " × potential blockers) / relative effort. Estimates require human review.",
    "Suggested experiments are templates unless edited. This ranking measures reported demand, not predicted revenue.",
    "",
    "Highest score: " + (top?.name || "No ranked themes"),
    sensitivity(priorities, bonus),
    ...priorities.flatMap((p, i) => {
      const decision = decisions.get(p.name) || {};
      return [
        "",
        i + 1 + ". " + p.name + "  [" + (decision.stage || "Backlog") + "]",
        describe(p, bonus),
        "Experiment: " + (decision.action || plan(p.name)[0]),
        "Track: " + (decision.metric || plan(p.name)[1]),
        "Source IDs: " + p.items.map((r) => r.id).join(", "),
      ];
    }),
    ...(raw
      ? [
          "",
          "SOURCE COMMENTS",
          ...rows.map(
            (r) =>
              "[" +
              r.id +
              " · " +
              r.theme +
              " · " +
              r.segment +
              " · " +
              r.intent +
              (r.blocker ? " · potential blocker" : "") +
              "] " +
              r.text,
          ),
        ]
      : []),
  ].join("\n");
}
const day = 86400000;
export function timeline(rows) {
  const dates = rows
    .filter((r) => r.date)
    .map((r) => ({ ...r, time: Date.parse(r.date) }));
  if (!dates.length) return [];
  const start = Math.min(...dates.map((r) => r.time)),
    end = Math.max(...dates.map((r) => r.time));
  const step = Math.ceil(((end - start) / day + 1) / 14);
  const bins = Array.from(
    { length: Math.floor((end - start) / day / step) + 1 },
    (_, i) => ({
      start: start + day * i * step,
      end: Math.min(end, start + day * ((i + 1) * step - 1)),
      count: 0,
      flags: 0,
    }),
  );
  for (const r of dates) {
    const b = bins[Math.floor((r.time - start) / day / step)];
    b.count++;
    b.flags += Number(r.blocker);
  }
  return bins;
}
