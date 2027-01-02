import React from "react";
import {
  MessageSquareText,
  Layers,
  Flag,
  ScanSearch,
  ChartNoAxesColumn,
  Info,
  ClipboardList,
} from "lucide-react";
import { Comments } from "./Review.jsx";
import { Modal, ActivityChart, ThemeIcon, Waves, Select } from "./ui.jsx";
import { modes, points, fmt, stages, plan } from "./decisions.js";
import { review, sensitivity } from "./analysis.js";
export function Summary({ rows, ranked, inbox, open }) {
  const stats = [
    [MessageSquareText, "Comments", rows.length, () => inbox(""), "blue"],
    [
      Layers,
      "Themes",
      ranked.length,
      () =>
        document
          .getElementById("priorities")
          .scrollIntoView({ behavior: "smooth" }),
      "violet",
    ],
    [
      Flag,
      "Possible blockers",
      rows.filter((r) => r.blocker).length,
      () => inbox("flags"),
      "orange",
    ],
    [
      ScanSearch,
      "Needs review",
      rows.filter((r) => r.theme === review).length,
      () => inbox("review"),
      "teal",
    ],
  ];
  return (
    <div className="summary">
      {stats.map(([Icon, title, n, click, color]) => (
        <button key={title} onClick={click}>
          <span className={"mark " + color}>
            <Icon />
          </span>
          <span>
            {title}
            <strong>{n}</strong>
          </span>
        </button>
      ))}
    </div>
  );
}
export function Overview({
  workspace,
  ranked,
  rows,
  open,
  inbox,
  patch,
  detail,
  edit,
}) {
  const [range, setRange] = React.useState(null);
  const top = ranked[0],
    bonus = workspace.bonus;
  return (
    <>
      <Summary rows={rows} ranked={ranked} inbox={inbox} open={open} />
      <div className="duo">
        <ActivityChart rows={rows} onInspect={setRange} />
        {range && (
          <Modal title={range.title} close={() => setRange(null)} wide>
            {range.items.length ? (
              <Comments
                items={range.items}
                edit={(r) => {
                  setRange(null);
                  edit(r);
                }}
              />
            ) : (
              <p>No comments on these dates.</p>
            )}
          </Modal>
        )}
        <section className="spot">
          <Waves />
          <div className="kicker">
            <ChartNoAxesColumn />
            Highest priority
          </div>
          {top ? (
            <>
              <h2>{top.name}</h2>
              <p>
                {top.items.length}{" "}
                {top.items.length === 1 ? "comment" : "comments"} · {top.flags}{" "}
                potential {top.flags === 1 ? "blocker" : "blockers"} ·{" "}
                {fmt(top.score)} {top.score === 1 ? "pt" : "pts"}
              </p>
              <p className="reason">{sensitivity(ranked, bonus)}</p>
              <button onClick={() => detail(top.name)}>
                <ClipboardList /> Review evidence
              </button>
            </>
          ) : (
            <>
              <h2>No open priorities</h2>
              <p className="reason">
                Check the inbox for unmatched feedback, completed work or
                positive comments.
              </p>
              <button onClick={() => inbox("")}>Review comments</button>
            </>
          )}
        </section>
      </div>
      <section className="panel rankings" id="priorities">
        <div className="between tableHead">
          <div className="row">
            <h2>Priority ranking</h2>
            <button
              className="icon"
              title="Scoring method"
              aria-label="Scoring method"
              onClick={() => open("help")}
            >
              <Info />
            </button>
          </div>
          <div className="switch">
            {modes.map((name, i) => (
              <button
                key={name}
                aria-pressed={bonus === points[i]}
                onClick={() => patch({ bonus: points[i] })}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="tableRow labels">
          <span>Theme</span>
          <span>Comments</span>
          <span>Blockers</span>
          <span>Effort</span>
          <span>Score</span>
          <span>Roadmap</span>
        </div>
        {ranked.map((p) => (
          <button
            className="tableRow"
            key={p.name}
            onClick={() => detail(p.name)}
          >
            <span className="row topic">
              <ThemeIcon name={p.name} />
              <span>{p.name}</span>
            </span>
            <span>{p.items.length}</span>
            <span>{p.flags}</span>
            <span>{p.cost}×</span>
            <span className="score">
              <span className="track">
                <span style={{ width: (p.score / top.score) * 100 + "%" }} />
              </span>
              {fmt(p.score)}
            </span>
            <span className="stage">
              <span
                className={
                  "badge " +
                  (workspace.decisions.get(p.name)?.stage || "Backlog")
                }
              >
                {workspace.decisions.get(p.name)?.stage || "Backlog"}
              </span>
            </span>
          </button>
        ))}
        {!top && (
          <p className="text">No active scored themes in this segment.</p>
        )}
        <div className="tableFoot">
          Score = (scored comments + {bonus} × potential blockers) ÷ relative
          effort. Select a theme to inspect its sources and plan work.
        </div>
      </section>
    </>
  );
}
export function Roadmap({ ranked, workspace, detail, update }) {
  const [drag, setDrag] = React.useState(null),
    [target, highlight] = React.useState(null);
  function finish() {
    setDrag(null);
    highlight(null);
  }
  return (
    <>
      <div className="notice">
        Plans apply to all segments. Drag a card, use its stage menu or open it
        to edit the experiment and success metric.
      </div>
      <div className="board">
        {stages.map((stage) => {
          const list = ranked.filter(
            (p) =>
              (workspace.decisions.get(p.name)?.stage || "Backlog") === stage,
          );
          return (
            <section
              key={stage}
              className={target === stage ? "dragOver" : ""}
              onDragOver={(e) => {
                if (drag) {
                  e.preventDefault();
                  highlight(stage);
                }
              }}
              onDrop={(e) => {
                if (!drag) return;
                e.preventDefault();
                if (stage !== drag.decision.stage)
                  update(drag.name, { ...drag.decision, stage });
                finish();
              }}
            >
              <div className="row">
                <h2>{stage}</h2>
                <span className="badge">{list.length}</span>
              </div>
              {list.map((p) => {
                const [action, metric] = plan(p.name),
                  decision = workspace.decisions.get(p.name) || {
                    action,
                    metric,
                    effort: 1,
                    stage,
                  };
                return (
                  <article
                    className="card"
                    key={p.name}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", p.name);
                      e.dataTransfer.effectAllowed = "move";
                      setDrag({ name: p.name, decision });
                    }}
                    onDragEnd={finish}
                  >
                    <button
                      className="cardTitle"
                      onClick={() => detail(p.name)}
                    >
                      <ThemeIcon name={p.name} />
                      {p.name}
                    </button>
                    <p>{decision.action}</p>
                    <div className="muted">Track · {decision.metric}</div>
                    <div className="between">
                      <strong>
                        {fmt(p.score)} {p.score === 1 ? "pt" : "pts"}
                      </strong>
                      <Select
                        aria-label={"Move " + p.name}
                        value={stage}
                        onChange={(e) =>
                          update(p.name, { ...decision, stage: e.target.value })
                        }
                      >
                        {stages.map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </Select>
                    </div>
                  </article>
                );
              })}
              {!list.length && <div className="empty">No themes here</div>}
            </section>
          );
        })}
      </div>
    </>
  );
}
