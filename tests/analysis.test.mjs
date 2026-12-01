import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {filterRuns, groupRuns, readRuns, summarize} from "../analysis.mjs";

const csv = readFileSync(new URL("../data/pipeline-runs.csv", import.meta.url), "utf8");
const rows = readRuns(csv);

test("read the 28 synthetic runs and reject invalid dates, values and row shape", () => {
  assert.equal(rows.length, 28);
  assert.throws(() => readRuns(csv.replace("2026-11-10", "2026-11-31")), /line 2/);
  assert.throws(() => readRuns(csv.replace("16,20", ",20")), /line 2/);
  assert.throws(() => readRuns(csv.replace("16,20", "16,20,extra")), /line 2/);
});

test("filter by pipeline and include both date boundaries", () => {
  const selected = filterRuns(rows, {pipeline: "event-ingest", from: "2026-11-12", through: "2026-11-14"});
  assert.deepEqual(selected.map(row => row.duration), [29, 17, 31]);
  assert.deepEqual(summarize(selected), {runs: 3, successRate: 100 / 3, median: 29, overTarget: 3});
});

test("count duration misses separately from failed runs", () => {
  const stats = summarize(rows);
  assert.equal(stats.runs, 28);
  assert.equal(stats.successRate.toFixed(1), "89.3");
  assert.equal(stats.median, 17.5);
  assert.equal(stats.overTarget, 7);
  assert.deepEqual(groupRuns(rows, "pipeline").find(([pipeline]) => pipeline === "inventory-sync")[1],
    {runs: 7, failed: 1, overTarget: 0});
});

test("leave rates and durations undefined for an empty selection", () => {
  const selected = filterRuns(rows, {from: "2026-11-17"});
  assert.deepEqual(summarize(selected), {runs: 0, successRate: null, median: null, overTarget: 0});
});
