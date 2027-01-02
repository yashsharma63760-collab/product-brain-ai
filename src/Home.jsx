import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Download,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Flag,
  Plus,
  Pause,
  Play,
  MousePointerClick,
  MessagesSquare,
  CalendarDays,
  ChartColumnIncreasing,
  Github,
  AudioLines,
  ShieldCheck,
  Upload,
  HardDrive,
} from "lucide-react";
import { reviewRow } from "./workspace.js";
import { ThemeIcon } from "./ui.jsx";
import { modes, points } from "./decisions.js";
import { scenario } from "./intelligence.js";
import { demo } from "./Import.jsx";

// Draw translucent strands between two cubic splines. Only the groups move.
const Fabric = React.memo(function Fabric() {
  const layers = [
    [
      [-50, 100, 215, 48, 263, 550, 680, 533, 1120, 510, 1180, 84, 1490, 123],
      [-50, 376, 194, 542, 380, 316, 696, 558, 1065, 806, 1270, 187, 1490, 420],
      ["#6350fa", "#968aff", "#dbabfc", "#ff9c83", "#ffb979"],
    ],
    [
      [-50, 235, 246, 15, 206, 588, 735, 545, 1124, 546, 1180, 450, 1490, 185],
      [-50, 527, 182, 157, 405, 495, 710, 486, 1090, 488, 1240, 64, 1490, 315],
      ["#4322da", "#7b4cfa", "#eb95da", "#f780be", "#fc945c"],
    ],
    [
      [-50, 322, 215, 665, 420, 434, 710, 492, 1120, 650, 1185, 453, 1490, 339],
      [-50, 532, 129, 204, 377, 416, 710, 514, 1056, 625, 1273, 138, 1490, 473],
      ["#577fff", "#886afa", "#d6b8ff", "#9746ef", "#6a58ff"],
    ],
  ];
  return (
    <svg
      className="fabric"
      aria-hidden="true"
      viewBox="0 0 1440 640"
      preserveAspectRatio="none"
    >
      {layers.map(([a, b, colors], k) => (
        <g key={k} className={"silk silk" + k}>
          <defs>
            <linearGradient id={"silk" + k}>
              {colors.map((c, i) => (
                <stop key={c} offset={i / 4} stopColor={c} />
              ))}
            </linearGradient>
          </defs>
          {Array.from({ length: 94 }, (_, i) => {
            const t = i / 93,
              v = a.map((x, j) => +(x + t * (b[j] - x)).toFixed(1));
            return (
              <path
                key={i}
                d={"M" + v.slice(0, 2).join(" ") + " C" + v.slice(2).join(" ")}
                fill="none"
                stroke={"url(#silk" + k + ")"}
                strokeWidth={k === 0 ? 4 : 1.55}
                opacity={
                  (k === 0 ? 0.2 : 0.72) *
                  (0.19 + 0.81 * Math.sin(Math.PI * (t * 0.85 + 0.14)) ** 2)
                }
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
});
const walkthrough = [
  [
    MessagesSquare,
    "Explore the evidence",
    "Ask about blockers and check the comments behind the answer.",
    "Ask Product Brain",
    "ask",
  ],
  [
    ChartColumnIncreasing,
    "Challenge the ranking",
    "Increase the effort for the leading theme and see which problem takes its place.",
    "Test a decision",
    "simulate",
  ],
  [
    CalendarDays,
    "Plan the sprint",
    "Enter your team size and available days, compare trade-offs and download a plan.",
    "Plan a sprint",
    "sprint",
  ],
];
const questions = [
  [
    "What can I import?",
    "Paste one comment per line, copy spreadsheet cells with headers, or upload a UTF-8 CSV. Match the feedback column and optionally add segments, dates (YYYY-MM-DD) and IDs. Import up to 2,000 comments or 3 MB at a time.",
  ],
  [
    "Why does the ranking change?",
    "Volume counts scored comments. Balanced adds two points per potential blocker and Blockers first adds five. The workspace divides these points by relative effort. Praise and resolved issues stay out of the ranking.",
  ],
  [
    "Can I correct the AI?",
    "Yes. Open Feedback and edit a comment to change its theme, intent or blocker flag. Review related feedback to find similar reports. English works best, with support for selected Hindi and Hinglish phrases.",
  ],
  [
    "Where does my data go?",
    "Analysis runs in your browser. Saving a private cloud backup uploads the full workspace. Team votes share the labels and counts you review, without the original comments. You can use the local tools without signing in.",
  ],
];
export function Landing({ started, enter, open, available }) {
  const [sample, setSample] = useState(demo),
    [choice, pick] = useState(""),
    [cursor, seek] = useState(0),
    [paused, pause] = useState(false);
  const { bonus, rows, decisions } = sample;
  const leaders = useMemo(
    () => scenario(rows, bonus, decisions).slice(0, 3),
    [sample],
  );
  const active = leaders.find((p) => p.name === choice) || leaders[0];
  const current = active.items[cursor % active.items.length];
  const changed = rows.some((r) => r.method === "Reviewed");
  function choose(name = "") {
    pick(name);
    seek(0);
  }
  function jump(id) {
    document
      .getElementById(id)
      ?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }
  function move(e) {
    if (e.pointerType !== "mouse" || paused) return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty(
      "--drift",
      ((e.clientX - box.left) / box.width - 0.5) * 40 + "px",
    );
  }
  return (
    <div className={"landing" + (paused ? " still" : "")}>
      <header>
        <div className="shell between">
          <div className="brand row">
            <span className="logo">
              <AudioLines />
            </span>
            Product Brain <span>AI</span>
          </div>
          <nav aria-label="Page sections">
            {[
              ["Live demo", "demo"],
              ["How it works", "workflow"],
              ["FAQ", "questions"],
            ].map(([label, id]) => (
              <button key={id} onClick={() => jump(id)}>
                {label}
              </button>
            ))}
          </nav>
          <div className="row">
            <button
              className="quiet savedBtn"
              aria-label="Saved workspace"
              title="Saved workspace"
              onClick={() => open("storage")}
            >
              <HardDrive />
              Saved workspace
            </button>
            <button className="primary" onClick={() => enter(sample)}>
              {started ? "Resume" : "Open workspace"}
              <ArrowUpRight />
            </button>
          </div>
        </div>
      </header>
      <main>
        <section className="showcase" onPointerMove={move}>
          <div className="art">
            <Fabric />
          </div>
          <div className="headline">
            <div className="eyebrow">
              <AudioLines />
              AI feedback analysis
            </div>
            <h1>
              What should you
              <br />
              <em>build next?</em>
            </h1>
            <p>
              Turn customer feedback into a ranked roadmap.
              <br className="wideBreak" /> See what’s blocking users and what
              fits your next sprint.
            </p>
            <div className="heroButtons row">
              <button className="primary" onClick={() => open("import")}>
                <Upload />
                Import feedback
              </button>
              <button onClick={() => enter(sample)}>
                {started ? "Resume workspace" : "Explore sample data"}
                <ArrowRight />
              </button>
            </div>
            <div className="trust row">
              <ShieldCheck />
              Local analysis by default · No sign-up required
            </div>
          </div>
          <button
            className="motionToggle"
            aria-label={paused ? "Play motion" : "Pause motion"}
            title={paused ? "Play motion" : "Pause motion"}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          <section
            className="playground"
            id="demo"
            aria-label="Interactive ranking demo"
          >
            <div className="between demoHeader">
              <div className="row">
                <span className="liveDot" /> <h2>Priority lab</h2>
                <span className="sampleCount">30 sample comments</span>
              </div>
              <div className="switch" aria-label="Ranking policy">
                {modes.map((label, i) => (
                  <button
                    key={label}
                    aria-pressed={bonus === points[i]}
                    onClick={() => {
                      setSample({ ...sample, bonus: points[i] });
                      choose();
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="demoBody">
              <div className="rankPanel">
                <div className="between miniLabel">
                  <span>Top themes</span>
                  <span>Score</span>
                </div>
                <div className="rankList">
                  {leaders.map((p, i) => (
                    <button
                      key={p.name}
                      className="rankChoice"
                      aria-pressed={p.name === active.name}
                      style={{ "--slot": i }}
                      onClick={() => choose(p.name)}
                    >
                      <span className="place">0{i + 1}</span>
                      <ThemeIcon name={p.name} />
                      <span className="rankMid">
                        <span className="between">
                          <b>{p.name}</b>
                          <strong>{p.score} pts</strong>
                        </span>
                        <span className="rankTrack">
                          <i
                            style={{
                              width: (p.score / leaders[0].score) * 100 + "%",
                            }}
                          />
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
                <div className="explain" aria-live="polite">
                  {leaders[0].name} leads · {leaders[0].items.length} comments
                  {bonus > 0
                    ? " + " + leaders[0].flags + " flags × " + bonus
                    : ""}{" "}
                  = {leaders[0].score} pts
                </div>
              </div>
              <div className="evidencePanel">
                <div className="between">
                  <span className="miniLabel">Customer voice</span>
                  <span className="row quoteNav">
                    <button
                      aria-label="Previous comment"
                      onClick={() =>
                        seek(
                          (cursor + active.items.length - 1) %
                            active.items.length,
                        )
                      }
                    >
                      <ChevronLeft />
                    </button>
                    {cursor + 1} / {active.items.length}
                    <button
                      aria-label="Next comment"
                      onClick={() => seek((cursor + 1) % active.items.length)}
                    >
                      <ChevronRight />
                    </button>
                  </span>
                </div>
                <div key={current.id} className="demoQuote" aria-live="polite">
                  <blockquote>“{current.text}”</blockquote>
                  <small>
                    {current.segment} · {current.id}
                  </small>
                </div>
                <div className="between quoteFoot">
                  <button
                    onClick={() => {
                      pick(active.name);
                      setSample(
                        reviewRow(sample, {
                          ...current,
                          blocker: !current.blocker,
                        }),
                      );
                    }}
                    data-flag={current.blocker}
                  >
                    <Flag />
                    {current.blocker
                      ? "Remove blocker flag"
                      : "Flag as blocker"}
                  </button>
                  <button
                    className="quiet"
                    disabled={!changed && bonus === 2 && !cursor && !choice}
                    onClick={() => {
                      setSample(demo());
                      choose();
                    }}
                  >
                    <RotateCcw />
                    Reset
                  </button>
                </div>
              </div>
            </div>
            <div className="demoFoot between">
              <span className="row">
                <MousePointerClick />
                {started
                  ? "This demo is separate from your current workspace."
                  : bonus === 0
                    ? "Volume ignores flags. Try Balanced to weight blockers."
                    : "Choose a theme or change a flag to see how priorities move."}
              </span>
              <button className="quiet" onClick={() => enter(sample)}>
                {started ? "Resume workspace" : "Open this analysis"}
                <ArrowRight />
              </button>
            </div>
          </section>
        </section>
        <section id="workflow" className="workflow shell">
          <h2>
            From comments to <em>a plan.</em>
          </h2>
          <div className="walkGrid">
            {walkthrough.map(([Icon, label, body, cta, tool], i) => (
              <section key={label}>
                <div className="between">
                  <Icon />
                  <span>0{i + 1}</span>
                </div>
                <h3>{label}</h3>
                <p>{body}</p>
                <button className="quiet" onClick={() => enter(sample, tool)}>
                  {started && !available && i ? "Review feedback" : cta}
                  <ArrowRight />
                </button>
              </section>
            ))}
          </div>
        </section>
        <section id="questions" className="faq shell">
          <div>
            <h2>Questions?</h2>
            <button className="quiet" onClick={() => open("import")}>
              Get the sample CSV <Download />
            </button>
          </div>
          <div>
            {questions.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="shell between">
        <span>Product Brain AI · Yash Sharma</span>
        <a href="https://github.com/yashsharma63760-collab/product-brain-ai">
          <Github />
          Source code
        </a>
      </footer>
    </div>
  );
}
