import { actionable } from "./signals.js";
import { predict } from "./intent.js";
import { parseCSV, review } from "./analysis.js";
import { stages, points } from "./decisions.js";
import { intents } from "./intent.js";
export const storageKey = "product-brain.workspace.v3";
export function fromCSV(source, file) {
  if (new Blob([source]).size > 3000000)
    throw Error("File too large. Use a CSV up to 3 MB.");
  return {
    ...parseCSV(source),
    file,
    bonus: 2,
    segment: "",
    decisions: new Map(),
    analysisVersion: 4,
  };
}
export function encode(w) {
  return JSON.stringify({ ...w, decisions: [...w.decisions], version: 3 });
}
export function restore(json) {
  const w = JSON.parse(json);
  const string = (x, max) => typeof x === "string" && x.length <= max;
  if (
    !w ||
    w.version !== 3 ||
    !Array.isArray(w.rows) ||
    !w.rows.length ||
    w.rows.length > 2000 ||
    !points.includes(w.bonus) ||
    !string(w.file, 500) ||
    !Array.isArray(w.decisions)
  )
    throw Error("Invalid workspace");
  const ids = new Set();
  for (const r of w.rows) {
    if (
      !string(r.text, 2500) ||
      !string(r.id, 80) ||
      ids.has(r.id) ||
      !string(r.segment, 80) ||
      !string(r.theme, 5010) ||
      !r.theme ||
      !intents.includes(r.intent) ||
      typeof r.blocker !== "boolean" ||
      !string(r.method, 40) ||
      !string(r.date, 10) ||
      (r.date && !Number.isFinite(Date.parse(r.date)))
    )
      throw Error("Invalid row");
    ids.add(r.id);
  }
  w.decisions = new Map(w.decisions);
  for (const [name, d] of w.decisions)
    if (
      !string(name, 5010) ||
      !stages.includes(d.stage) ||
      ![1, 2, 3, 5, 8].includes(d.effort) ||
      !string(d.action, 800) ||
      !string(d.metric, 250)
    )
      throw Error("Invalid decision");
  if (!w.rows.some((r) => r.segment === w.segment)) w.segment = "";
  if (w.analysisVersion !== 4) {
    for (const r of w.rows) {
      if (r.method !== "Reviewed") r.intent = predict(r.text);
      if (!actionable(r)) r.blocker = false;
    }
    w.analysisVersion = 4;
  }
  return w;
}
export function reviewRow(workspace, edit) {
  const theme = edit.theme.trim();
  if (!theme) throw Error("Give this comment a theme or use “Needs review”.");
  const original = workspace.rows.find((r) => r.id === edit.id);
  const rows = workspace.rows.map((r) =>
    r === original
      ? {
          ...r,
          theme,
          blocker: actionable(edit) && edit.blocker,
          intent: edit.intent,
          method: "Reviewed",
          match: "",
        }
      : r,
  );
  const decisions = new Map(workspace.decisions);
  // Preserve work on a rename, but never silently merge two decision records.
  if (
    original.theme !== theme &&
    !rows.some((r) => r.theme === original.theme) &&
    decisions.has(original.theme)
  ) {
    if (theme === review || decisions.has(theme))
      throw Error(
        "This is the final comment on a planned theme. Clear its plan in the theme details before merging or unassigning.",
      );
    decisions.set(theme, decisions.get(original.theme));
    decisions.delete(original.theme);
  }
  return { ...workspace, rows, decisions };
}
