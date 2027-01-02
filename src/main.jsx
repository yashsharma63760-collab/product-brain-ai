import { Team } from "./Team.jsx";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Undo2,
  AudioLines,
  MessageCircleQuestion,
  SlidersHorizontal,
  LayoutDashboard,
  MessagesSquare,
  Columns3,
  Upload,
  Download,
  Users,
  HardDrive,
  HelpCircle,
  ShieldCheck,
  Database,
  Check,
  Github,
} from "lucide-react";
import { rank } from "./analysis.js";
import { Landing } from "./Home.jsx";
import { Report, Ask, Simulator, Changes } from "./Studio.jsx";
import { storageKey, encode, restore } from "./workspace.js";
import { Overview, Roadmap } from "./Overview.jsx";
import { Details, Inbox, Edit } from "./Review.jsx";
import { Import, demo } from "./Import.jsx";
import { Modal, Select } from "./ui.jsx";
const nav = [
  ["Overview", LayoutDashboard],
  ["Feedback", MessagesSquare],
  ["Roadmap", Columns3],
];
import { Sprint } from "./Sprint.jsx";
import { defaults } from "./sprint.js";
function App() {
  const [settings, setSettings] = useState({
    opts: defaults,
    sizes: new Map(),
  });
  function startSprint(opts) {
    if (opts) setSettings((old) => ({ ...old, opts }));
    open("sprint");
  }
  const [w, set] = useState(demo),
    [page, go] = useState(0),
    [dialog, open] = useState(
      new URLSearchParams(location.search).has("cloud") ? "team" : "",
    ),
    [focus, choose] = useState(""),
    [row, review] = useState(null),
    [filter, show] = useState(""),
    [home, landing] = useState(true),
    [started, start] = useState(false),
    [message, notify] = useState(""),
    [saved, mark] = useState(false);
  const rows = w.rows.filter((r) => !w.segment || r.segment === w.segment);
  const effort = new Map([...w.decisions].map(([name, d]) => [name, d.effort]));
  const allRanks = rank(rows, w.bonus, effort),
    ranked = allRanks.filter((p) => w.decisions.get(p.name)?.stage !== "Done"),
    active = allRanks.find((p) => p.name === focus);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => notify(""), 3500);
      return () => clearTimeout(t);
    }
  }, [message]);
  const [previous, remember] = useState(null);
  function snapshot(label) {
    remember({ label, w, settings, page, filter });
  }
  function undo() {
    set(previous.w);
    setSettings(previous.settings);
    go(previous.page);
    show(previous.filter);
    mark(false);
    remember(null);
    notify("Previous state restored");
  }
  function patch(obj) {
    if (started && !Object.hasOwn(obj, "segment"))
      snapshot(
        obj.rows ? "review" : obj.decisions ? "plan change" : "ranking change",
      );
    set({ ...w, ...obj });
    mark(false);
  }
  function close() {
    open("");
  }
  function navigate(i, f = "") {
    start(true);
    landing(false);
    go(i);
    show(f);
    close();
    window.scrollTo(0, 0);
  }
  function detail(name) {
    choose(name);
    open("detail");
  }
  function edit(r) {
    review(r);
    open("edit");
  }
  function update(name, decision) {
    const decisions = new Map(w.decisions);
    if (decision) decisions.set(name, decision);
    else decisions.delete(name);
    patch({ decisions });
    close();
    notify(decision ? "Plan updated · " + decision.stage : "Plan cleared");
  }
  function load(workspace, stored = false) {
    snapshot("dataset change");
    setSettings({ opts: defaults, sizes: new Map() });
    set(workspace);
    mark(stored);
    navigate(0);
    notify(stored ? "Saved workspace loaded" : "Dataset loaded");
  }
  const props = {
    workspace: w,
    ranked,
    rows,
    open,
    detail,
    update,
    patch,
    inbox: (f) => navigate(1, f),
  };
  return (
    <>
      {home ? (
        <Landing
          started={started}
          open={open}
          available={ranked.length > 0}
          enter={(sample, tool) => {
            if (!started) patch(sample);
            if (
              started &&
              !ranked.length &&
              (tool === "simulate" || tool === "sprint")
            )
              return navigate(1);
            navigate(0);
            if (tool) open(tool);
          }}
        />
      ) : (
        <>
          <header>
            <div className="shell between">
              <button className="brand" onClick={() => landing(true)}>
                <span className="logo">
                  <AudioLines />
                </span>
                Product Brain <span>AI</span>
              </button>
              <nav>
                {nav.map(([title, Icon], i) => (
                  <button
                    aria-current={i === page ? "page" : undefined}
                    onClick={() => navigate(i)}
                    key={title}
                  >
                    <Icon />
                    {title}
                  </button>
                ))}
              </nav>
              <div className="row utilities">
                <button
                  className="icon"
                  title="How it works"
                  aria-label="How it works"
                  onClick={() => open("help")}
                >
                  <HelpCircle />
                </button>
                <button
                  className="icon"
                  title="Save or load workspace"
                  aria-label="Save or load workspace"
                  onClick={() => open("storage")}
                >
                  <HardDrive />
                </button>
                <button className="primary" onClick={() => open("import")}>
                  <Upload /> Import feedback
                </button>
              </div>
            </div>
          </header>
          <main className="shell">
            <div className="between heading">
              <div>
                <div className="dataset">
                  <Database />
                  {w.file}
                  <span>·</span>
                  {w.rows.length} rows
                </div>
                <h1>
                  {
                    ["Feedback overview", "Feedback inbox", "Product roadmap"][
                      page
                    ]
                  }
                </h1>
              </div>
              <div className="row scope">
                <Select
                  icon={Users}
                  aria-label="Customer segment"
                  value={w.segment}
                  onChange={(e) => {
                    patch({ segment: e.target.value });
                    show("");
                  }}
                >
                  <option value="">All segments</option>
                  {[...new Set(w.rows.map((r) => r.segment))].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
                <button onClick={() => open("team")}>
                  <Users />
                  Team
                </button>
                <button onClick={() => open("brief")}>
                  <Download /> Reports
                </button>
              </div>
            </div>
            <div className="between deskTools">
              <span>
                {previous && (
                  <button className="quiet revert" onClick={undo}>
                    <Undo2 />
                    Undo {previous.label}
                  </button>
                )}
                {rows.filter((r) => r.intent === "Praise").length} praise ·{" "}
                {rows.filter((r) => r.intent === "Resolved").length} resolved ·
                excluded from scoring
              </span>
              <div className="row wrap">
                {ranked.length > 0 && (
                  <button onClick={() => open("simulate")}>
                    <SlidersHorizontal />
                    Test a decision
                  </button>
                )}
                {ranked.length > 0 && (
                  <button className="primary" onClick={() => startSprint()}>
                    Plan a sprint
                  </button>
                )}
                <button className="ask" onClick={() => open("ask")}>
                  <MessageCircleQuestion />
                  Ask Product Brain
                </button>
              </div>
            </div>
            {page === 0 && <Changes rows={rows} />}
            {page === 0 && <Overview {...props} edit={edit} />}
            {page === 1 && (
              <Inbox
                key={w.segment + "|" + filter}
                rows={rows}
                edit={edit}
                initial={filter}
              />
            )}
            {page === 2 && <Roadmap {...props} ranked={allRanks} />}
          </main>
          <footer className="shell between">
            <button className="quiet" onClick={() => open("storage")}>
              <ShieldCheck />
              {saved
                ? "Saved on this device"
                : "Local session · Save workspace"}
            </button>
            <a
              href="https://github.com/yashsharma63760-collab/product-brain-ai"
              target="_blank"
              rel="noreferrer"
            >
              <Github />
              Source code
            </a>
          </footer>
        </>
      )}
      {dialog === "import" && <Import apply={load} close={close} />}
      {dialog === "team" && <Team {...props} close={close} load={load} />}
      {dialog === "storage" && (
        <Storage open={open} w={w} close={close} load={load} mark={mark} />
      )}
      {dialog === "help" && <Help close={close} />}
      {dialog === "sprint" && (
        <Sprint
          {...props}
          close={close}
          settings={settings}
          setSettings={setSettings}
        />
      )}
      {dialog === "ask" && (
        <Ask startSprint={startSprint} {...props} close={close} edit={edit} />
      )}
      {dialog === "simulate" && (
        <Simulator
          {...props}
          close={close}
          apply={(bonus, decisions) => {
            patch({ bonus, decisions });
            close();
            notify("Scenario applied");
          }}
        />
      )}
      {dialog === "brief" && <Report {...props} close={close} />}
      {dialog === "detail" && active && (
        <Details
          theme={active}
          decision={w.decisions.get(focus)}
          bonus={w.bonus}
          close={close}
          edit={edit}
          update={(d) => update(focus, d)}
        />
      )}
      {dialog === "edit" && (
        <Edit
          row={row}
          workspace={w}
          close={close}
          apply={(next) => {
            patch(next);
            close();
            notify("Review saved · Ranking recalculated");
          }}
        />
      )}
      {message && (
        <div className="toast" role="status">
          <Check />
          {message}
        </div>
      )}
    </>
  );
}
function Storage({ open, w, close, load, mark }) {
  const [error, fail] = useState(""),
    [state, setState] = useState(""),
    [existing, setExisting] = useState(null);
  useEffect(() => {
    try {
      setExisting(localStorage.getItem(storageKey));
    } catch {
      fail("Browser storage unavailable. You can still export a brief.");
    }
  }, []);
  function change(action) {
    try {
      if (action === "load") {
        load(restore(existing), true);
        return;
      }
      if (action === "save") {
        const value = encode(w);
        localStorage.setItem(storageKey, value);
        setExisting(value);
        mark(true);
        setState("Saved on this device.");
      } else {
        localStorage.removeItem(storageKey);
        setExisting(null);
        mark(false);
        setState("Saved copy removed. Your current session is unchanged.");
      }
      fail("");
    } catch {
      fail(
        "Cannot complete this action. Check browser storage or export a brief instead.",
      );
    }
  }
  return (
    <Modal title="Saved workspace" close={close}>
      <button className="cloudDoor" onClick={() => open("team")}>
        <Users /> Cloud backup & team review →
      </button>
      <h3>On this device</h3>
      <p className="text">
        Local saves stay in this browser. Save a snapshot to keep your comments,
        reviews and roadmap, then load it here. Changes after saving require
        another save.
      </p>
      <p className="text">
        One snapshot per browser. Anyone with access to this browser profile can
        read it. Avoid saving sensitive data on a shared computer.
      </p>
      <p className="text">
        {existing ? "A saved copy is available." : "No saved copy yet."}
      </p>
      {error && <p role="alert">{error}</p>}
      {state && <p role="status">{state}</p>}
      <div className="actions wrap">
        {existing && (
          <>
            <button
              onClick={() =>
                confirm("Remove the saved copy from this browser?") &&
                change("clear")
              }
            >
              Clear copy
            </button>
            <button
              onClick={() =>
                confirm("Replace this session with the saved copy?") &&
                change("load")
              }
            >
              Load copy
            </button>
          </>
        )}
        <button
          className="primary"
          onClick={() => {
            if (
              !existing ||
              confirm("Overwrite the saved copy with this session?")
            )
              change("save");
          }}
        >
          Save snapshot
        </button>
      </div>
    </Modal>
  );
}
function Help({ close }) {
  return (
    <Modal title="How Product Brain works" close={close}>
      <h3>Start with customer feedback</h3>
      <p className="text">
        The sample contains 30 synthetic comments. Import your own CSV to
        replace them. Repeated text in the same segment on the same date is
        counted once. Counts represent comments, not unique people.
      </p>
      <h3>Check the evidence</h3>
      <p className="text">
        English keywords and selected Hindi and Hinglish phrases identify common
        themes and flag possible blockers. Other comments are grouped by TF-IDF
        cosine similarity. Unmatched comments wait for review. A small naïve
        Bayes model trained on synthetic examples suggests intent. Praise and
        resolved comments stay in the inbox without adding points. Unclear
        comments count when a theme is assigned.
      </p>
      <h3>Test the trade-off</h3>
      <p className="text">
        Each scored comment adds one point. Volume adds no bonus, Balanced adds
        two and Blockers first adds five per flag. Divide by relative effort.
        Ties use volume, then alphabetical order. This score is a planning aid,
        not a prediction.
      </p>
      <h3>Decide what to ship</h3>
      <p className="text">
        Open a theme to verify sources, set effort and record a plan. Ranking
        excludes completed themes, which remain on the roadmap. Review
        suggestions before acting. Save a snapshot on your device or export the
        brief.
      </p>
      <button className="primary" onClick={close}>
        Got it
      </button>
    </Modal>
  );
}
createRoot(document.getElementById("root")).render(<App />);
