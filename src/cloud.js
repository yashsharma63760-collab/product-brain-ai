// The hosting gateway supplies identity. The public client never selects a user ID.
const reply = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const fail = (error, status = 400) => reply({ error }, status);
const stale = () =>
  fail("A newer copy exists. Refresh cloud status before making changes.", 409);
const goodCode = (code) =>
  typeof code === "string" && /^[a-f0-9]{32}$/.test(code);
export async function cloud(request, db) {
  const url = new URL(request.url);
  const user = request.headers.get("oai-authenticated-user-id");
  if (request.method === "GET" && url.pathname === "/api/session" && !user)
    return reply({ signedIn: false });
  if (!user) return fail("Please sign in first.", 401);
  const sql = (query, ...values) => db.prepare(query).bind(...values);
  const now = Date.now();
  if (request.method === "GET") {
    if (url.pathname === "/api/session") {
      const copy = await sql(
        "SELECT revision,updated FROM pb_snapshots WHERE owner=?",
        user,
      ).first();
      const room = await sql(
        "SELECT code FROM pb_reviews WHERE owner=? AND expires>?",
        user,
        now,
      ).first();
      return reply({ signedIn: true, copy, code: room?.code });
    }
    if (url.pathname === "/api/load") {
      const saved = await sql(
        "SELECT payload FROM pb_snapshots WHERE owner=?",
        user,
      ).first();
      return saved ? reply(saved) : fail("No cloud copy found.", 404);
    }
  }
  if (request.method !== "POST" || url.pathname !== "/api/action")
    return fail("Unsupported operation.", 405);
  if (
    request.headers.get("Origin") !== url.origin ||
    !request.headers.get("Content-Type")?.startsWith("application/json")
  )
    return fail("Same-site requests only.", 403);
  const limit = 1200000;
  if (+request.headers.get("Content-Length") > limit)
    return fail("Cloud copy too large.", 413);
  let body;
  try {
    const reader = request.body.getReader();
    let n = 0,
      raw = "";
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      n += value.length;
      if (n > limit) {
        await reader.cancel();
        return fail("Cloud copy too large.", 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    body = JSON.parse(raw + decoder.decode());
  } catch {
    return fail("Invalid request.");
  }
  if (!body || typeof body !== "object") return fail("Invalid request.");
  const { op, revision, payload, choices, code, choice } = body;
  if (op === "save" || op === "erase") {
    if (revision !== null && typeof revision !== "string")
      return fail("Invalid revision.");
    if (op === "erase") {
      const r = await sql(
        "DELETE FROM pb_snapshots WHERE owner=? AND revision=?",
        user,
        revision,
      ).run();
      return r.meta.changes ? reply({ ok: true }) : stale();
    }
    if (
      typeof payload !== "string" ||
      new TextEncoder().encode(payload).length > 1000000
    )
      return fail(
        "Use a smaller dataset. Cloud copies support up to 1 MB.",
        413,
      );
    const next = crypto.randomUUID();
    const query =
      revision === null
        ? sql(
            "INSERT OR IGNORE INTO pb_snapshots(owner,revision,payload,updated) VALUES(?,?,?,?)",
            user,
            next,
            payload,
            now,
          )
        : sql(
            "UPDATE pb_snapshots SET revision=?,payload=?,updated=? WHERE owner=? AND revision=?",
            next,
            payload,
            now,
            user,
            revision,
          );
    const r = await query.run();
    return r.meta.changes ? reply({ ok: true }) : stale();
  }
  if (op === "create") {
    if (
      !Array.isArray(choices) ||
      choices.length < 2 ||
      choices.length > 5 ||
      choices.some(
        (p) =>
          !p ||
          typeof p.name !== "string" ||
          !p.name.trim() ||
          p.name.length > 80 ||
          !Number.isInteger(p.count) ||
          p.count < 1 ||
          p.count > 2000 ||
          !Number.isInteger(p.flags) ||
          p.flags < 0 ||
          p.flags > p.count,
      )
    )
      return fail("Check the choices and counts.");
    const clean = choices.map(({ name, count, flags }) => ({
      name: name.trim(),
      count,
      flags,
    }));
    const token = crypto.randomUUID().replaceAll("-", "");
    await sql(
      "DELETE FROM pb_reviews WHERE owner=? AND expires<=?",
      user,
      now,
    ).run();
    const r = await sql(
      "INSERT OR IGNORE INTO pb_reviews(owner,code,choices,expires) VALUES(?,?,?,?)",
      user,
      token,
      JSON.stringify(clean),
      now + 86400000,
    ).run();
    return r.meta.changes
      ? reply({ code: token })
      : fail("Close your active review before starting another.", 409);
  }
  if (!goodCode(code)) return fail("Check the 32-character room code.");
  if (op === "close") {
    const r = await sql(
      "DELETE FROM pb_reviews WHERE owner=? AND code=?",
      user,
      code,
    ).run();
    return r.meta.changes
      ? reply({ ok: true })
      : fail("Review unavailable.", 404);
  }
  if (!["read", "vote", "withdraw"].includes(op))
    return fail("Unknown operation.");
  const room = await sql(
    "SELECT owner,choices,expires FROM pb_reviews WHERE code=? AND expires>?",
    code,
    now,
  ).first();
  if (!room) return fail("Review unavailable or expired.", 404);
  const options = JSON.parse(room.choices);
  if (op === "vote") {
    if (!Number.isInteger(choice) || !options[choice])
      return fail("Invalid priority.");
    await sql(
      "INSERT INTO pb_votes(code,voter,choice) VALUES(?,?,?) ON CONFLICT(code,voter) DO UPDATE SET choice=excluded.choice",
      code,
      user,
      choice,
    ).run();
  }
  if (op === "withdraw")
    await sql(
      "DELETE FROM pb_votes WHERE code=? AND voter=?",
      code,
      user,
    ).run();
  const { results } = await sql(
    "SELECT choice,COUNT(*) AS n,MAX(CASE WHEN voter=? THEN 1 ELSE 0 END) AS mine FROM pb_votes WHERE code=? GROUP BY choice",
    user,
    code,
  ).all();
  return reply({
    code,
    owner: room.owner === user,
    expires: room.expires,
    options: options.map((p, i) => ({
      ...p,
      votes: results.find((r) => r.choice === i)?.n || 0,
    })),
    mine: results.find((r) => r.mine)?.choice ?? null,
  });
}
