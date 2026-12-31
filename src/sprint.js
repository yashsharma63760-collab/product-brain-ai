import Papa from "papaparse";
import { plan } from "./decisions.js";
import { draftPRD, movements } from "./intelligence.js";
export const defaults = { people: 3, days: 15, reserve: 20 };
export const limits = {
  people: [1, 30],
  days: [1, 90],
  reserve: [0, 80],
  size: [1, 2700],
};
export function valid(key, value) {
  const [lo, hi] = limits[key];
  return (
    String(value).trim() !== "" &&
    Number.isInteger(+value) &&
    +value >= lo &&
    +value <= hi
  );
}
export function readCapacity(text) {
  const s = text.toLowerCase().replace(/[०-९]/g, (c) => c.charCodeAt(0) - 2406);
  const staff = s.match(
    /(-?\d+(?:\.\d+)?)\s*(?:devs?\b|developers?|engineers?|people|डेवलपर)/,
  );
  const days = s.match(
    /(-?\d+(?:\.\d+)?)\s*(?:working\s*)?(?:days?|din\b|दिन)/,
  );
  const reserve = s.match(/(\d+(?:\.\d+)?)\s*%/);
  if (!staff && (!days || !/(?:plan|sprint|build|team|banana|बनाना)/i.test(s)))
    return null;
  return {
    people: staff ? Number(staff[1]) : defaults.people,
    days: days ? Number(days[1]) : defaults.days,
    reserve: reserve ? Number(reserve[1]) : defaults.reserve,
  };
}
const examples = new Map([
  ["Billing", 10],
  ["Export issues", 8],
  ["Dark mode", 9],
  ["Dashboard speed", 12],
  ["Live collaboration", 18],
  ["Account access", 6],
  ["Accessibility", 7],
  ["Onboarding", 5],
  ["Offline access", 15],
]);
export function suggestedSize(p) {
  return (examples.get(p.name) || 8) * p.cost;
}
export function budget(opts) {
  if (!Object.keys(defaults).every((key) => valid(key, opts[key]))) return null;
  const total = opts.people * opts.days;
  const usable = Math.floor((total * (100 - opts.reserve)) / 100);
  return { total, usable, held: total - usable };
}
// Each theme can be picked once. Optimize raw value, since size already consumes capacity.
export function optimize(candidates, capacity, bonus) {
  const scores = new Float64Array(capacity + 1);
  const take = candidates.map(() => new Uint8Array(capacity + 1));
  candidates.forEach((p, i) => {
    const value = p.items.length + bonus * p.flags;
    for (let c = capacity; c >= p.size; c--) {
      const proposed = scores[c - p.size] + value;
      if (proposed > scores[c]) {
        scores[c] = proposed;
        take[i][c] = 1;
      }
    }
  });
  let left = capacity;
  const chosen = new Set();
  for (let i = candidates.length - 1; i >= 0; i--) {
    if (take[i][left]) {
      chosen.add(candidates[i]);
      left -= candidates[i].size;
    }
  }
  const selected = candidates.filter((p) => chosen.has(p));
  return {
    selected,
    deferred: candidates.filter((p) => !chosen.has(p)),
    left,
    used: capacity - left,
    value: scores[capacity],
    flags: selected.reduce((n, p) => n + p.flags, 0),
  };
}
export function exposure(rows) {
  const accounts = new Map();
  const warnings = [];
  const competitors = new Map();
  for (const r of rows) {
    if (r.account && Number.isFinite(r.mrr)) accounts.set(r.account, r.mrr);
    if (
      /\b(cancel(?:ling|ing)? (?:my |our )?(?:plan|subscription|account)|switch(?:ing)? to|won't renew|will not renew|churn|leaving for|moving to|renew nahi)\b/i.test(
        r.text,
      )
    )
      warnings.push(r);
    if (r.competitor)
      competitors.set(r.competitor, (competitors.get(r.competitor) || 0) + 1);
  }
  return {
    warnings,
    competitors,
    accounts: accounts.size,
    mrr: [...accounts.values()].reduce((a, b) => a + b, 0),
  };
}
export const valueOf = (p, bonus) => p.items.length + bonus * p.flags;
export function ticketCSV(selected, workspace) {
  return Papa.unparse(
    selected.map((p) => ({
      Summary: p.name,
      "Issue Type": "Task",
      Description:
        (workspace.decisions.get(p.name)?.action || plan(p.name)[0]) +
        "\nMeasure " +
        (workspace.decisions.get(p.name)?.metric || plan(p.name)[1]) +
        "\nFeedback IDs " +
        p.items.map((r) => r.id).join(", "),
      "Developer days": p.size,
    })),
    { escapeFormulae: /^[\s]*[=+\-@\t\r]/ },
  );
}
export function weekly(rows) {
  const shifts = movements(rows);
  return shifts.length
    ? [
        "Weekly blocker share through " +
          rows
            .map((r) => r.date)
            .sort()
            .at(-1),
        ...shifts.map(
          (x) =>
            x.name +
            " · " +
            x.before +
            "/" +
            x.b +
            " → " +
            x.now +
            "/" +
            x.n +
            " (" +
            x.change +
            " percentage points)",
        ),
      ].join("\n")
    : "Weekly comparison requires dated feedback in both seven-day windows and a blocker flag.";
}
export function sprintBrief({
  opts,
  capacity,
  result,
  alternative,
  workspace,
  rows,
}) {
  const { selected, deferred } = result;
  const reach = exposure(selected.flatMap((p) => p.items));
  return [
    "SPRINT PROPOSAL · " + (workspace.segment || "All segments"),
    workspace.file,
    opts.people +
      " developers × " +
      opts.days +
      " working days · " +
      capacity.held +
      " reserved · " +
      result.used +
      " planned · " +
      result.left +
      " spare",
    "Assumptions · Estimates are provisional. Work can be split across the team. Check dependencies, staffing and delivery risk before scheduling.",
    "Method · Maximize scored comments plus " +
      workspace.bonus +
      " points per possible blocker within the available developer-days.",
    "Selected · " +
      selected.map((p) => p.name + " (" + p.size + "d)").join(", "),
    "Deferred · " + (deferred.map((p) => p.name).join(", ") || "None"),
    "Alternative · " + alternative,
    "Possible cancellation or switching signals · " +
      (reach.warnings.map((r) => r.id).join(", ") || "None detected"),
    reach.accounts
      ? "Monthly revenue represented · " +
        reach.mrr.toFixed(2) +
        " across " +
        reach.accounts +
        " accounts with supplied data. This measures exposure only."
      : "Monthly revenue unknown.",
    weekly(rows),
    ...selected.map(
      (p) =>
        "\n" +
        p.name +
        " · " +
        p.size +
        " developer-days\n" +
        draftPRD(p, workspace),
    ),
  ].join("\n\n");
}
