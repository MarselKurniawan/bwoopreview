import { test } from "node:test";
import assert from "node:assert/strict";
import { createSingleFlight } from "./singleFlight";

test("concurrent requests for the same account perform one read", async () => {
  const run = createSingleFlight();
  let calls = 0;
  const task = async () => { calls++; return "fresh profile"; };
  const [a, b] = await Promise.all([run("member-a", task), run("member-a", task)]);
  assert.equal(calls, 1);
  assert.equal(a, b);
  await run("member-a", task);
  assert.equal(calls, 2, "a later refresh must read fresh data");
});

test("different accounts never share results", async () => {
  const run = createSingleFlight();
  const results = await Promise.all([run("a", async () => "profile-a"), run("b", async () => "profile-b")]);
  assert.deepEqual(results, ["profile-a", "profile-b"]);
});

test("a failed read does not block a later retry", async () => {
  const run = createSingleFlight();
  await assert.rejects(run("a", async () => { throw new Error("offline"); }), /offline/);
  assert.equal(await run("a", async () => "recovered"), "recovered");
});