import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  dataset,
  counts,
  groupOf,
  selectJobs,
  clientRisk,
} from "../src/model.js";
const { today, items } = JSON.parse(
  readFileSync(new URL("../data/work-items.json", import.meta.url)),
);
const { people, clients } = JSON.parse(
  readFileSync(new URL("../data/people-and-clients.json", import.meta.url)),
);
const byOwner = Object.fromEntries(people.map((p) => [p.initials, p]));
const blank = {
  search: "",
  client: "",
  status: "",
  priority: "",
  owner: "",
  focus: "",
};
test("real starter dataset and overlap", () =>
  assert.deepEqual(counts(items, today), {
    total: 50,
    overdue: 10,
    blocked: 4,
    today: 5,
    attention: 13,
    done: 9,
  }));
test("groups partition data without duplicating jobs", () => {
  const buckets = items.reduce((acc, job) => {
    (acc[groupOf(job, today)] ||= []).push(job);
    return acc;
  }, {});
  assert.equal(buckets.attention.length, 13);
  assert.equal(Object.values(buckets).flat().length, 50);
  assert.equal(buckets.done.length, 9);
});
test("empty and overloaded are derived; IDs remain unique", () => {
  assert.equal(dataset(items, "empty").length, 0);
  const big = dataset(items, "overloaded");
  assert.equal(big.length, 250);
  assert.equal(new Set(big.map((j) => j.id)).size, 250);
  assert.equal(counts(big, today).attention, 65);
  assert.equal(items.length, 50);
});
test("filters combine and match owner names", () => {
  const list = selectJobs(
    items,
    today,
    { ...blank, client: "Sunrise Foods", focus: "overdue", search: "Sunrise" },
    byOwner,
  );
  assert.ok(list.length);
  assert.ok(
    list.every(
      (j) =>
        j.client === "Sunrise Foods" && j.due < today && j.status !== "done",
    ),
  );
  assert.ok(
    selectJobs(items, today, { ...blank, search: "Riya Menon" }, byOwner).every(
      (j) => j.owners.includes("RM"),
    ),
  );
});
test("client risk totals match global distinct risk", () =>
  assert.equal(
    clientRisk(items, clients, today).reduce((n, c) => n + c.attention, 0),
    13,
  ));
