import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { cloud } from "../src/cloud.js";
function fixture() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(readFileSync("drizzle/0000_reviews.sql", "utf8"));
  const db = {
    prepare(query) {
      const stmt = sqlite.prepare(query);
      return {
        bind(...args) {
          return {
            first: () => stmt.get(...args) ?? null,
            run: () => ({ meta: stmt.run(...args) }),
            all: () => ({ results: stmt.all(...args) }),
          };
        },
      };
    },
  };
  async function send(id, data = "session", origin = "https://test.example") {
    const post = typeof data !== "string";
    const req = new Request(
      "https://test.example/api/" + (post ? "action" : data),
      {
        method: post ? "POST" : "GET",
        headers: {
          ...(id ? { "oai-authenticated-user-id": id } : {}),
          "Content-Type": "application/json",
          Origin: origin,
        },
        body: post ? JSON.stringify(data) : undefined,
      },
    );
    const r = await cloud(req, db);
    return { status: r.status, ...(await r.json()) };
  }
  return { send, sqlite };
}
const create = {
  op: "create",
  choices: [
    { name: "Billing", count: 5, flags: 2, text: "private" },
    { name: "Login", count: 2, flags: 2 },
  ],
};
test("anonymous session is public and protected operations require identity", async () => {
  const { send } = fixture();
  assert.equal((await send(null)).signedIn, false);
  for (const task of [
    "load",
    create,
    { op: "save", payload: "test", revision: null },
  ])
    assert.equal((await send(null, task)).status, 401);
  assert.equal(
    (await send("user", create, "https://other.example")).status,
    403,
  );
});
test("private copy is isolated, version checked and removable", async () => {
  const { send } = fixture();
  const save = { op: "save", revision: null, payload: "local data" };
  assert.equal((await send("A", save)).status, 200);
  assert.equal((await send("B", "load")).status, 404);
  assert.equal((await send("A", save)).status, 409);
  const { copy } = await send("A");
  assert.equal(
    (await send("A", { ...save, revision: copy.revision, payload: "changed" }))
      .status,
    200,
  );
  assert.equal(
    (await send("A", { op: "erase", revision: copy.revision })).status,
    409,
  );
  assert.equal((await send("A", "load")).payload, "changed");
  assert.equal(
    (
      await send("A", {
        op: "erase",
        revision: (await send("A")).copy.revision,
      })
    ).status,
    200,
  );
  assert.equal((await send("A", "load")).status, 404);
});
test("team review returns aggregates only, one vote per member and owner-only closure", async () => {
  const { send, sqlite } = fixture();
  const { code } = await send("A", create);
  assert.ok(code);
  assert.equal((await send("A", create)).status, 409);
  const vote = { op: "vote", code, choice: 0 };
  assert.equal((await send("B", { ...vote, choice: 5 })).status, 400);
  await send("B", vote);
  await send("A", vote);
  const result = await send("B", { ...vote, choice: 1 });
  assert.deepEqual(
    result.options.map((p) => p.votes),
    [1, 1],
  );
  assert.equal(result.mine, 1);
  assert.equal(result.options[0].text, undefined);
  assert.equal(result.owner, false);
  await send("B", { op: "withdraw", code });
  assert.equal((await send("A", { op: "read", code })).options[1].votes, 0);
  assert.equal((await send("B", { op: "close", code })).status, 404);
  assert.equal((await send("A", { op: "close", code })).status, 200);
  assert.equal((await send("B", vote)).status, 404);
  assert.equal(
    sqlite.prepare("select count(*) as total from pb_votes").get().total,
    0,
  );
});
test("expired room refuses reads and votes and can be replaced", async () => {
  const { send, sqlite } = fixture(),
    { code } = await send("A", create);
  sqlite.exec("UPDATE pb_reviews SET expires=0");
  assert.equal((await send("B", { op: "read", code })).status, 404);
  assert.equal((await send("B", { op: "vote", code, choice: 1 })).status, 404);
  assert.ok((await send("A", create)).code);
});
import { related } from "../src/related.js";
test("word vectors link reimbursement and refund without keyword overlap", () => {
  const items = [
    { id: "a", text: "Reimbursement" },
    { id: "b", text: "Refund requested" },
    { id: "c", text: "Please add dark mode" },
  ];
  assert.deepEqual(
    related(items[0], items).map((x) => x.candidate.id),
    ["b"],
  );
});
test("unknown terms abstain and a comment never recommends itself", () => {
  assert.deepEqual(related({ text: "xyzxyz" }, [{ text: "login", id: 1 }]), []);
  const row = { id: "a", text: "export failed" };
  assert.deepEqual(related(row, [row]), []);
});
