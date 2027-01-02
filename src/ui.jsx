import React, { useState, useRef, useEffect } from "react";
import {
  X,
  ChevronDown,
  Gauge,
  Moon,
  Download,
  Users,
  Compass,
  CloudOff,
  Layers,
  Receipt,
  KeyRound,
  MessagesSquare,
  CalendarDays,
} from "lucide-react";
import { timeline } from "./decisions.js";

export function Modal({ title, close, children, wide }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
    return () => ref.current?.close();
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      ref={ref}
      onCancel={close}
      aria-label={title}
    >
      <div className="between modalhead">
        <h2>{title}</h2>
        <button className="icon" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Select({ children, icon: Icon, ...props }) {
  return (
    <span className="select">
      {Icon && <Icon />}
      <select {...props}>{children}</select>
      <ChevronDown />
    </span>
  );
}
const marks = new Map([
  ["Dashboard speed", [Gauge, "violet"]],
  ["Export issues", [Download, "orange"]],
  ["Dark mode", [Moon, "blue"]],
  ["Live collaboration", [Users, "teal"]],
  ["Onboarding", [Compass, "rose"]],
  ["Offline access", [CloudOff, "blue"]],
  ["Account access", [KeyRound, "orange"]],
  ["Billing", [Receipt, "teal"]],
]);
export function ThemeIcon({ name }) {
  const [Icon, color] = marks.get(name) || [Layers, "violet"];
  return (
    <span className={"mark " + color}>
      <Icon />
    </span>
  );
}
export function Waves() {
  return (
    <svg className="waves" viewBox="0 0 420 176" aria-hidden="true">
      {Array.from({ length: 31 }, (_, i) => (
        <path
          key={i}
          d={
            "M-5 " +
            (115 + i * 4) +
            " Q 80 " +
            (28 + i * 5) +
            " 160 " +
            (76 + i * 2) +
            " T 306 " +
            (53 + i * 3) +
            " T 435 " +
            (26 + i * 4)
          }
          fill="none"
          stroke="currentColor"
          strokeWidth=".9"
        />
      ))}
    </svg>
  );
}
const dateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
export function shortDate(d) {
  return dateFmt.format(new Date(d));
}
function dateRange(first, last) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    (new Date(first).getUTCFullYear() === new Date(last).getUTCFullYear()
      ? shortDate(first)
      : fmt.format(first)) +
    " – " +
    fmt.format(last)
  );
}
function binName(bin) {
  return (
    shortDate(bin.start) +
    (bin.end !== bin.start ? " – " + shortDate(bin.end) : "")
  );
}
export function ActivityChart({ rows, onInspect }) {
  const bins = timeline(rows),
    [index, hover] = useState(null);
  if (bins.length < 2) {
    const counts = [...new Set(rows.map((r) => r.intent))].map((name) => ({
      name,
      count: rows.filter((r) => r.intent === name).length,
    }));
    return (
      <div className="panel chart">
        <div className="between">
          <h2>Feedback by intent</h2>
          <MessagesSquare />
        </div>
        <p className="sub">
          Include multiple dates in your CSV for a timeline.
        </p>
        {counts.map(({ name, count }) => (
          <button
            key={name}
            className="intentLine"
            onClick={() =>
              onInspect({
                title: name,
                items: rows.filter((r) => r.intent === name),
              })
            }
          >
            <span>{name}</span>
            <div className="track">
              <div style={{ width: (100 * count) / rows.length + "%" }} />
            </div>
            {count}
          </button>
        ))}
      </div>
    );
  }
  const max = Math.max(...bins.map((b) => b.count)),
    step = Math.max(1, Math.ceil(max / 4));
  const peak = 4 * step,
    focus = bins[index],
    dated = bins.reduce((sum, b) => sum + b.count, 0);
  const x = (i) => (i * 100) / (bins.length - 1),
    y = (v) => 100 - (100 * v) / peak;
  function path(key) {
    return bins
      .map((b, i) => (i ? "L" : "M") + x(i) + " " + y(b[key]))
      .join(" ");
  }
  return (
    <section className="panel chart">
      <div className="between">
        <div>
          <h2>Feedback activity</h2>
          <small className="muted">Select a date to read comments</small>
        </div>
        <span className="muted dateRange">
          <CalendarDays />
          {dateRange(bins[0].start, bins.at(-1).end)}
          {dated !== rows.length ? " · " + dated + " dated" : ""}
        </span>
      </div>
      <div className="legend">
        <span>Comments</span>
        <span>Potential blockers</span>
      </div>
      <div className="plot" onMouseLeave={() => hover(null)}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="gridline" style={{ top: 25 * i + "%" }}>
            <span>{peak - i * step}</span>
          </div>
        ))}
        <svg
          role="img"
          aria-label="Comments and potential blockers by date"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6463ed" stopOpacity=".19" />
              <stop offset="100%" stopColor="#6463ed" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={path("count") + " L100 100 L0 100Z"} fill="url(#fill)" />
          {["count", "flags"].map((key, i) => (
            <path
              key={key}
              d={path(key)}
              stroke={i ? "#ed8052" : "#625be0"}
              vectorEffect="non-scaling-stroke"
              strokeWidth={i ? 2 : 2.6}
              strokeLinejoin="round"
              fill="none"
            />
          ))}
        </svg>
        {bins.map((b, i) => (
          <button
            key={i}
            className="chartPoint"
            style={{ left: x(i) + "%", width: 100 / (bins.length - 1) + "%" }}
            tabIndex={0}
            aria-label={
              binName(b) +
              ", " +
              b.count +
              (b.count === 1 ? " comment, " : " comments, ") +
              b.flags +
              (b.flags === 1 ? " potential blocker" : " potential blockers")
            }
            onFocus={() => hover(i)}
            onBlur={() => hover(null)}
            onMouseEnter={() => hover(i)}
            onClick={() =>
              onInspect({
                title: binName(b),
                items: rows.filter(
                  (r) =>
                    r.date &&
                    Date.parse(r.date) >= b.start &&
                    Date.parse(r.date) <= b.end,
                ),
              })
            }
          >
            {(i === 0 ||
              i === bins.length - 1 ||
              (i % Math.ceil(bins.length / 5) === 0 &&
                i <= bins.length - 1 - Math.ceil(bins.length / 8))) && (
              <span>{shortDate(b.start)}</span>
            )}
            {index === i && <i style={{ top: y(b.count) + "%" }} />}
          </button>
        ))}
        {focus && (
          <div
            className="tip"
            style={{ left: "clamp(65px, " + x(index) + "%, 100% - 65px)" }}
          >
            <b>{binName(focus)}</b>
            <br />
            {focus.count} comments
            <br />
            {focus.flags} possible blockers
          </div>
        )}
      </div>
    </section>
  );
}
