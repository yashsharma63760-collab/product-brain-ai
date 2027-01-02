import { inspect, comments, fields, mapped } from "./intake.js";
import React, { useState } from "react";
import { FileUp, Download, RotateCcw } from "lucide-react";
import { Modal } from "./ui.jsx";
import { download, plan } from "./decisions.js";
import { fromCSV } from "./workspace.js";
import sample from "../sample.csv";
const business = `feedback_id,feedback_text,segment,date,account_id,mrr,competitor
S01,Export fails when our report has charts,Enterprise,2026-12-01,A01,15000,
S02,Please add dark mode for tablets,Pro,2026-12-02,A02,900,
S03,Login is working again,Pro,2026-12-03,A03,1400,
S04,Our dashboard is slow when loading filters,Enterprise,2026-12-04,A04,25000,
S05,We need captions on training videos,Free,2026-12-05,A05,0,
S06,We cannot export invoices and are switching to Atlas,Enterprise,2026-12-08,A01,15000,Atlas
S07,I was charged twice and will cancel my plan,Pro,2026-12-09,A02,900,
S08,Payment ho gaya par order nahi mila,Pro,2026-12-10,A03,1400,
S09,Dashboard freezes and we will not renew,Enterprise,2026-12-11,A04,25000,
S10,Please add a dark theme like Beacon,Free,2026-12-12,A05,0,Beacon
S11,PDF export crashes every Monday,Enterprise,2026-12-13,A06,8500,
S12,Please add a dashboard speed indicator,Pro,2026-12-14,A07,1200,`;
export function demo() {
  const w = fromCSV(sample, "Sample dataset");
  for (const [name, stage] of [
    ["Dashboard speed", "Now"],
    ["Export issues", "Next"],
    ["Dark mode", "Later"],
  ]) {
    const [action, metric] = plan(name);
    w.decisions.set(name, { stage, action, metric, effort: 1 });
  }
  return w;
}
export function Import({ apply, close }) {
  const [paste, type] = useState(""),
    [error, fail] = useState(""),
    [draft, preview] = useState(null);
  const [plain, setPlain] = useState(false),
    [sheet, setSheet] = useState(null),
    [mapping, setMapping] = useState([]);
  function readSheet(text, name) {
    try {
      const next = inspect(text, name);
      setSheet(next);
      setMapping(next.mapping);
      fail("");
      if (next.automatic) preview(fromCSV(text, name));
    } catch (e) {
      fail(e.message);
    }
  }
  function prepare() {
    try {
      preview(sheet ? mapped(sheet, mapping) : comments(paste));
      fail("");
    } catch (e) {
      fail(e.message);
    }
  }
  function parse(text, name) {
    try {
      preview(fromCSV(text, name));
      fail("");
    } catch (e) {
      fail(e.message);
    }
  }
  async function read(file) {
    if (!file) return;
    if (file.size > 3000000)
      return fail("File too large. Choose a CSV up to 3 MB.");
    try {
      readSheet(await file.text(), file.name);
    } catch {
      fail("Could not read the file.");
    }
  }
  return (
    <Modal
      title={
        draft
          ? "Check your import"
          : sheet
            ? "Match your columns"
            : "Import feedback"
      }
      close={close}
    >
      {draft ? (
        <>
          <p className="text">
            {draft.file} · {draft.rows.length} comments · {draft.duplicates}{" "}
            duplicates · {draft.blanks} empty comments skipped
          </p>
          <div className="preview">
            {draft.rows.slice(0, 3).map((r) => (
              <article key={r.id}>
                <span className="muted">
                  {r.id} · {r.segment}
                </span>
                <p>{r.text}</p>
              </article>
            ))}
          </div>
          <p className="text">
            Importing replaces this session, including your reviews and plans.
            Any saved workspace remains on this device until you save over it or
            clear it.
          </p>
          <div className="actions">
            <button onClick={() => preview(null)}>
              {sheet ? "Edit columns" : "Back"}
            </button>
            <button className="primary" onClick={() => apply(draft)}>
              Use dataset
            </button>
          </div>
        </>
      ) : sheet ? (
        <>
          <p className="text">
            {sheet.name} · {sheet.data.length} records. Only feedback is
            required. Leave other fields blank to skip them.
          </p>
          <div className="mapCols">
            {fields.map(([key, label], i) => (
              <label key={key}>
                {label}
                {!i ? " *" : ""}
                <select
                  value={mapping[i]}
                  onChange={(e) => {
                    setMapping(
                      mapping.map((v, j) =>
                        j === i ? Number(e.target.value) : v,
                      ),
                    );
                    fail("");
                  }}
                >
                  <option value={-1}>{i ? "Skip" : "Select a column"}</option>
                  {sheet.header.map((h, j) => (
                    <option key={j} value={j}>
                      {j + 1} · {h.slice(0, 65) || "Unnamed"}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {mapping[0] >= 0 && (
            <p className="text" style={{ overflowWrap: "anywhere" }}>
              First comment · {sheet.data[0][mapping[0]].slice(0, 160)}
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            <button
              onClick={() => {
                setSheet(null);
                fail("");
              }}
            >
              Back
            </button>
            <button className="primary" onClick={prepare}>
              Preview
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="row wrap inputChoice">
            {["CSV or spreadsheet", "Plain text"].map((label, i) => (
              <button
                key={label}
                aria-pressed={plain === !!i}
                className={plain === !!i ? "primary" : ""}
                onClick={() => {
                  setPlain(!!i);
                  fail("");
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {!plain && (
            <>
              <p className="text">
                Upload a CSV or paste cells with a header row. Match your
                columns before importing. Dates use YYYY-MM-DD.
              </p>
              <label
                className="drop"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  read(e.dataTransfer.files[0]);
                }}
              >
                <FileUp />
                <strong>Choose a CSV or drop it here</strong>
                <span className="muted">
                  Up to 2,000 rows · 3 MB · Processed locally
                </span>
                <input
                  aria-label="CSV file"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => {
                    read(e.target.files[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </>
          )}
          <label>
            {plain
              ? "Paste one comment per line · up to 2,000 comments"
              : "Or paste CSV or spreadsheet cells"}
            <textarea
              rows="4"
              placeholder={
                plain
                  ? "Login fails on my phone.\nPlease add dark mode."
                  : "feedback_text,segment\nLogin fails,Pro"
              }
              value={paste}
              onChange={(e) => {
                type(e.target.value);
                fail("");
              }}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="actions wrap">
            <button
              className="quiet"
              onClick={() => download(sample, "sample.csv")}
            >
              <Download /> Sample CSV
            </button>
            <button
              className="quiet"
              onClick={() =>
                parse(business, "Business demo · synthetic INR data")
              }
            >
              Business demo
            </button>
            <button className="quiet" onClick={() => preview(demo())}>
              <RotateCcw />
              Reset demo
            </button>
            <button
              className="primary"
              disabled={!paste.trim()}
              onClick={() =>
                plain ? prepare() : readSheet(paste, "Pasted table")
              }
            >
              Preview
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
