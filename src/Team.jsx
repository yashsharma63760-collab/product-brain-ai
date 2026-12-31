import React, { useState, useEffect } from "react";
import { Cloud, Users, Check, RefreshCw } from "lucide-react";
import { Modal } from "./ui.jsx";
import { encode, restore } from "./workspace.js";
async function api(path = "session", body) {
  const r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  if (!r.headers.get("content-type")?.includes("application/json"))
    throw Error("Open the hosted version to use cloud features.");
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Could not complete the request.");
  return data;
}
export function Team({ workspace, ranked, close, load, open }) {
  const [session, setSession] = useState(null),
    [busy, working] = useState(false),
    [error, fail] = useState(""),
    [status, tell] = useState("");
  const [room, show] = useState(null),
    [code, type] = useState(""),
    [page, go] = useState(0);
  const [choices, edit] = useState(() =>
    ranked
      .slice(0, 5)
      .map((p) => ({
        name: p.name.slice(0, 80),
        count: p.items.length,
        flags: p.flags,
      })),
  );
  const refresh = async () => setSession(await api());
  async function run(fn) {
    working(true);
    fail("");
    tell("");
    try {
      await fn();
    } catch (e) {
      fail(e.message);
    } finally {
      working(false);
    }
  }
  useEffect(() => {
    run(refresh);
  }, []);
  const active = room?.code;
  useEffect(() => {
    if (!active || busy) return;
    let live = true;
    const id = setInterval(async () => {
      if (document.hidden) return;
      try {
        const data = await api("action", { op: "read", code: active });
        if (live) {
          show(data);
          fail("");
        }
      } catch (e) {
        if (live) fail(e.message);
      }
    }, 10000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [active, busy]);
  function action(op, token = code, choice) {
    run(async () => {
      const result = await api("action", {
        op,
        code: token,
        choice,
        choices: op === "create" ? choices : undefined,
      });
      if (op === "create") {
        await refresh();
        show(await api("action", { op: "read", code: result.code }));
      } else if (op === "close") {
        show(null);
        type("");
        await refresh();
        tell("Review closed. Votes removed.");
      } else show(result);
    });
  }
  function copy(op) {
    if (
      op === "save" &&
      !confirm(
        "Upload this entire workspace, including all feedback, customer fields and plans, to your private cloud slot? This replaces the previous cloud copy.",
      )
    )
      return;
    if (
      op === "erase" &&
      !confirm(
        "Permanently delete the private cloud copy? Your browser session will remain.",
      )
    )
      return;
    if (
      op === "load" &&
      !confirm("Replace your current session with this private cloud copy?")
    )
      return;
    run(async () => {
      if (op === "load") {
        load(restore((await api("load")).payload));
        return;
      }
      await api("action", {
        op,
        revision: session.copy?.revision ?? null,
        payload: op === "save" ? encode(workspace) : undefined,
      });
      await refresh();
      tell(op === "save" ? "Private copy saved." : "Cloud copy deleted.");
    });
  }
  const count = room?.options.reduce((n, p) => n + p.votes, 0);
  return (
    <Modal wide title="Cloud & team" close={close}>
      <div className="team">
        <div className="switch">
          {["Private backup", "Team review"].map((name, i) => (
            <button
              key={name}
              aria-pressed={i === page}
              onClick={() => {
                go(i);
                tell("");
              }}
            >
              {i ? <Users /> : <Cloud />}
              {name}
            </button>
          ))}
        </div>
        {session?.offline && (
          <p>Open the hosted app for cloud backups and voting.</p>
        )}
        {session?.signedIn === false && !session.offline && (
          <section className="teamIntro">
            <h3>
              {page
                ? "Choose a priority together"
                : "Pick up on another device"}
            </h3>
            <p>
              {page
                ? "Share a shortlist with a one-day code. Each signed-in teammate can cast one vote and see updated totals. Customer comments stay out of the review."
                : "Save one private workspace to the cloud and restore it from another device. Nothing uploads automatically."}
            </p>
            <p>
              Signing in reloads the app. Save any unsaved work on this device
              first. Use Saved workspace to load it after signing in.
            </p>
            <div className="row wrap">
              <a
                className="teamLink"
                href="/signin-with-chatgpt?return_to=%2F%3Fcloud%3D1"
                target="_top"
              >
                Sign in with ChatGPT
              </a>
              <button onClick={() => open("storage")}>Device storage</button>
            </div>
          </section>
        )}
        {session?.signedIn && (
          <fieldset disabled={busy}>
            {!page ? (
              <>
                <h3>
                  {session.copy
                    ? "Private backup available"
                    : "Save a private backup"}
                </h3>
                {session.copy && (
                  <p>
                    Last saved ·{" "}
                    {new Date(session.copy.updated).toLocaleString()}
                  </p>
                )}
                <p>
                  Current session · {workspace.file} · {workspace.rows.length}{" "}
                  comments across all segments
                </p>
                <p>
                  Saving uploads all comments, account fields, reviews and
                  roadmap decisions. Only your account can load this copy. One
                  snapshot up to 1 MB. Sprint inputs and unsaved report edits
                  stay in this tab.
                </p>
                <div className="row wrap">
                  <button className="primary" onClick={() => copy("save")}>
                    {session.copy ? "Replace backup" : "Save to cloud"}
                  </button>
                  {session.copy && (
                    <>
                      <button onClick={() => copy("load")}>
                        Restore backup
                      </button>
                      <button onClick={() => copy("erase")}>
                        Delete backup
                      </button>
                    </>
                  )}
                </div>
              </>
            ) : room ? (
              <>
                <div className="between">
                  <h3>Priority vote</h3>
                  <button
                    onClick={() => {
                      show(null);
                      type("");
                    }}
                  >
                    Leave view
                  </button>
                </div>
                <p>
                  Share this code privately. Anyone signed in with the code can
                  vote and view the results until{" "}
                  {new Date(room.expires).toLocaleString()}.
                </p>
                <div className="between token">
                  <code>{room.code}</code>
                  <button
                    onClick={() =>
                      run(async () => {
                        await navigator.clipboard.writeText(room.code);
                        tell("Code copied.");
                      })
                    }
                  >
                    Copy code
                  </button>
                </div>
                <p>
                  {count} votes · Choose one priority. Totals refresh every 10
                  seconds.
                </p>
                {room.options.map((p, i) => (
                  <button
                    className="vote"
                    key={i}
                    aria-pressed={room.mine === i}
                    onClick={() => action("vote", room.code, i)}
                  >
                    <span className="between">
                      <b>{p.name}</b>
                      <span className="row">
                        {room.mine === i && <Check />}
                        {p.votes} votes
                      </span>
                    </span>
                    <small>
                      {p.count} comments · {p.flags} possible blockers
                    </small>
                    <span className="meter">
                      <span
                        style={{
                          width: (count ? (100 * p.votes) / count : 0) + "%",
                        }}
                      />
                    </span>
                  </button>
                ))}
                <div className="row wrap">
                  {room.mine !== null && (
                    <button onClick={() => action("withdraw", room.code)}>
                      Withdraw vote
                    </button>
                  )}
                  {room.owner && (
                    <button
                      onClick={() =>
                        confirm("Close this review and delete its votes?") &&
                        action("close", room.code)
                      }
                    >
                      Close review
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <h3>Join a review</h3>
                <div className="row">
                  <input
                    aria-label="Room code"
                    placeholder="Paste a 32-character code"
                    value={code}
                    onChange={(e) => type(e.target.value.trim().toLowerCase())}
                  />
                  <button
                    disabled={!/^[0-9a-f]{32}$/.test(code)}
                    onClick={() => action("read")}
                  >
                    Join
                  </button>
                </div>
                {session.code ? (
                  <button
                    className="primary"
                    onClick={() => action("read", session.code)}
                  >
                    Open my active review
                  </button>
                ) : (
                  <>
                    <h3>Start a priority vote</h3>
                    <p>
                      Check the names below for sensitive details. Only these
                      titles and counts will be shared. Anyone signed in with
                      the code can see them. Access expires after 24 hours. One
                      active review per owner.
                    </p>
                    {choices.map((p, i) => (
                      <div className="row choice" key={i}>
                        <input
                          maxLength={80}
                          aria-label={"Priority " + (i + 1)}
                          value={p.name}
                          onChange={(e) =>
                            edit(
                              choices.map((x, j) =>
                                i === j ? { ...x, name: e.target.value } : x,
                              ),
                            )
                          }
                        />
                        <small>
                          {p.count} comments · {p.flags} flagged
                        </small>
                      </div>
                    ))}
                    {choices.length < 2 ? (
                      <p>Import at least two open themes to create a review.</p>
                    ) : (
                      <button
                        className="primary"
                        disabled={
                          choices.some((p) => !p.name.trim()) ||
                          new Set(
                            choices.map((p) => p.name.trim().toLowerCase()),
                          ).size !== choices.length
                        }
                        onClick={() => action("create")}
                      >
                        Create 24-hour review
                      </button>
                    )}
                  </>
                )}
                <p>
                  Votes are linked to your sign-in to prevent duplicates. Other
                  participants see aggregate totals. The owner can close a
                  review early. Expired reviews are removed when the owner
                  creates another.
                </p>
              </>
            )}
          </fieldset>
        )}
        {busy && <p role="status">Connecting…</p>}
        {error && (
          <p role="alert">
            {error}{" "}
            <button onClick={() => run(refresh)}>
              <RefreshCw />
              Refresh status
            </button>
          </p>
        )}
        {status && <p role="status">{status}</p>}
        {session?.signedIn && (
          <p>
            <a target="_top" href="/signout-with-chatgpt?return_to=%2F">
              Sign out and reload
            </a>
          </p>
        )}
      </div>
    </Modal>
  );
}
