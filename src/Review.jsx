import { related } from "./related.js";
import React, { useState } from "react";
import { Pencil, Search, NotebookPen } from "lucide-react";
import { Modal, Select, shortDate } from "./ui.jsx";
import { plan, describe, stages } from "./decisions.js";
import { review } from "./analysis.js";
import { intents } from "./intent.js";
import { reviewRow } from "./workspace.js";
export function Comments({ items, edit }) {
  const [size, setSize] = useState(15);
  return (
    <div className="comments">
      {items.slice(0, size).map((r) => (
        <article key={r.id}>
          <div className="between">
            <div className="row wrap meta">
              <b>{r.id}</b>
              <span>{r.segment}</span>
              {r.date && <span>{shortDate(r.date)}</span>}
              <span className="badge">{r.intent}</span>
              {r.blocker && (
                <span className="badge warning">Possible blocker</span>
              )}
            </div>
            <button
              className="icon"
              aria-label={"Edit " + r.id}
              title="Review comment"
              onClick={() => edit(r)}
            >
              <Pencil />
            </button>
          </div>
          <p>{r.text}</p>
          <div className="muted">
            {r.theme} · {r.method}
            {r.match ? " · “" + r.match + "”" : ""}
          </div>
        </article>
      ))}
      {size < items.length && (
        <button onClick={() => setSize(size + 20)}>Show more comments</button>
      )}
      {!items.length && (
        <p className="text">No comments match these filters.</p>
      )}
    </div>
  );
}
export function Inbox({ rows, edit, initial }) {
  const [term, search] = useState(""),
    [filter, setFilter] = useState(initial || ""),
    [theme, setTheme] = useState("");
  const visible = rows.filter(
    (r) =>
      (!theme || r.theme === theme) &&
      (!filter ||
        (filter === "flags"
          ? r.blocker
          : filter === "review"
            ? r.theme === review
            : r.intent === filter)) &&
      [r.text, r.theme, r.id, r.segment]
        .join(" ")
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
  );
  return (
    <section className="panel">
      <div className="between tools">
        <label className="search">
          <Search />
          <input
            aria-label="Search comments"
            placeholder="Search comments or IDs"
            value={term}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <Select
          aria-label="Filter by theme"
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
        >
          <option value="">All themes</option>
          {[...new Set(rows.map((r) => r.theme))].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </Select>
        <Select
          aria-label="Filter by type"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All comments</option>
          <option value="flags">Potential blockers</option>
          <option value="review">Needs review</option>
          {intents.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </Select>
      </div>
      <p className="text">
        {visible.length} of {rows.length} comments. Use the pencil to correct a
        theme, intent or blocker flag and check related comments.
      </p>
      <Comments items={visible} edit={edit} />
    </section>
  );
}
export function Edit({ row, workspace, close, apply }) {
  const suggestions = React.useMemo(
    () =>
      related(
        row,
        workspace.rows.filter(
          (r) => !workspace.segment || r.segment === workspace.segment,
        ),
      ),
    [row, workspace],
  );
  const [draft, change] = useState(row),
    [error, fail] = useState("");
  return (
    <Modal title={"Review " + row.id} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            apply(reviewRow(workspace, draft));
          } catch (err) {
            fail(err.message);
          }
        }}
      >
        <p className="text">{row.text}</p>
        {suggestions.length > 0 && (
          <details className="similar">
            <summary>Related feedback · {suggestions.length}</summary>
            <p className="sub">
              Based on English word vectors. Check the context before grouping.
              Use a theme to preview it, then save to confirm.
            </p>
            {suggestions.map(({ candidate: r }) => (
              <article key={r.id}>
                <small>
                  {r.id} · {r.segment} · {r.theme}
                </small>
                <p>{r.text}</p>
                {r.theme !== review && r.theme !== draft.theme && (
                  <button
                    type="button"
                    onClick={() => change({ ...draft, theme: r.theme })}
                  >
                    Use {r.theme}
                  </button>
                )}
              </article>
            ))}
          </details>
        )}
        <label>
          Theme
          <input
            required
            maxLength={140}
            list="themes"
            value={draft.theme}
            onChange={(e) => change({ ...draft, theme: e.target.value })}
          />
        </label>
        <datalist id="themes">
          {[...new Set([...workspace.rows.map((r) => r.theme), review])].map(
            (n) => (
              <option key={n} value={n} />
            ),
          )}
        </datalist>
        <p className="sub">
          Choose an existing theme or type a new one. “Needs review” removes
          this comment from ranking.
        </p>
        <div className="between">
          <Select
            aria-label="Intent"
            value={draft.intent}
            onChange={(e) => change({ ...draft, intent: e.target.value })}
          >
            {intents.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </Select>
          <label className="row">
            <input
              type="checkbox"
              disabled={["Praise", "Resolved"].includes(draft.intent)}
              checked={
                draft.blocker && !["Praise", "Resolved"].includes(draft.intent)
              }
              onChange={(e) => change({ ...draft, blocker: e.target.checked })}
            />
            Possible blocker
          </label>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button className="primary">Save review</button>
        </div>
      </form>
    </Modal>
  );
}
export function Details({ theme, decision, bonus, close, update, edit }) {
  const [action, metric] = plan(theme.name);
  const [draft, change] = useState({
    action,
    metric,
    effort: 1,
    stage: "Backlog",
    ...decision,
  });
  const dirty = !!decision;
  const sorted = [...theme.items].sort(
    (a, b) => Number(b.blocker) - Number(a.blocker),
  );
  const [tab, setTab] = useState("Evidence");
  return (
    <Modal title={theme.name} wide close={close}>
      <p className="formula">{describe(theme, bonus)}</p>
      <div className="switch">
        <button
          aria-pressed={tab === "Evidence"}
          onClick={() => setTab("Evidence")}
        >
          Evidence ({theme.items.length})
        </button>
        <button aria-pressed={tab === "Plan"} onClick={() => setTab("Plan")}>
          <NotebookPen />
          Plan & effort
        </button>
      </div>
      {tab === "Evidence" ? (
        <Comments items={sorted} edit={edit} />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({
              ...draft,
              action: draft.action.trim() || action,
              metric: draft.metric.trim() || metric,
            });
          }}
        >
          <p className="text">
            Edit the suggested experiment and metric. Effort and roadmap changes
            apply across segments.
          </p>
          <div className="between">
            <label>
              Roadmap stage
              <Select
                value={draft.stage}
                onChange={(e) => change({ ...draft, stage: e.target.value })}
              >
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </label>
            <label>
              Relative effort
              <Select
                aria-label="Relative effort"
                value={draft.effort}
                onChange={(e) => change({ ...draft, effort: +e.target.value })}
              >
                {[1, 2, 3, 5, 8].map((n) => (
                  <option key={n} value={n}>
                    {n}×
                  </option>
                ))}
              </Select>
            </label>
          </div>
          <label>
            Experiment
            <textarea
              rows="4"
              maxLength={800}
              value={draft.action}
              onChange={(e) => change({ ...draft, action: e.target.value })}
            />
          </label>
          <label>
            Success metric
            <input
              maxLength={250}
              value={draft.metric}
              onChange={(e) => change({ ...draft, metric: e.target.value })}
            />
          </label>
          <div className="actions">
            {dirty && (
              <button
                type="button"
                onClick={() => {
                  if (confirm("Clear this plan and reset effort to 1?"))
                    update(null);
                }}
              >
                Clear plan
              </button>
            )}
            <button className="primary">Save plan</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
