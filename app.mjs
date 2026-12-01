import {filterRuns, groupRuns, readRuns, summarize} from "./analysis.mjs";

const id = name => document.getElementById(name);
const locale = new Intl.DateTimeFormat("en", {day: "numeric", month: "short", timeZone: "UTC"});
const pipelineLabel = slug => slug.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join(" ");

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function bar(label, success, failed, max, counts) {
  const item = node("li");
  const track = node("div", undefined, "track");
  track.setAttribute("aria-hidden", "true");
  for (const [value, className] of [[success, "pass"], [failed, "failure"]]) {
    const segment = node("span", undefined, className);
    segment.style.width = `${100 * value / max}%`;
    track.append(segment);
  }
  item.append(node("span", label), track, node("span", counts, "bar-value"));
  return item;
}

async function start() {
  const response = await fetch("./data/pipeline-runs.csv");
  if (!response.ok) throw new Error(`CSV request returned HTTP ${response.status}.`);
  const rows = readRuns(await response.text());
  const dateRange = rows.map(row => row.date).sort();
  for (const [pipeline] of groupRuns(rows, "pipeline")) {
    id("pipeline").add(new Option(pipelineLabel(pipeline), pipeline));
  }

  function render() {
    const filter = {pipeline: id("pipeline").value, from: id("from").value, through: id("through").value};
    const selected = filterRuns(rows, filter);
    const invalidRange = filter.from && filter.through && filter.from > filter.through;
    id("results").hidden = selected.length === 0;
    if (invalidRange) {
      id("scope").textContent = "Choose a start date on or before the end date.";
      return;
    }
    id("scope").textContent = selected.length
      ? `Showing ${selected.length} of ${rows.length} synthetic runs.`
      : "No runs match these filters.";
    if (!selected.length) return;

    const stats = summarize(selected);
    id("count").textContent = stats.runs;
    id("success").textContent = `${stats.successRate.toFixed(1)}%`;
    id("median").textContent = `${stats.median} min`;
    id("late").textContent = stats.overTarget;

    const byDay = groupRuns(selected, "date");
    const dayMaximum = Math.max(...byDay.map(([, group]) => group.runs));
    id("days").replaceChildren(...byDay.map(([date, group]) =>
      bar(locale.format(new Date(date)), group.runs - group.failed, group.failed, dayMaximum,
        `${group.runs} · ${group.failed} failed`)));
    id("pipelines").replaceChildren(...groupRuns(selected, "pipeline").map(([pipeline, group]) =>
      bar(pipelineLabel(pipeline), 0, group.overTarget, group.runs, `${group.overTarget} / ${group.runs} over`)));

    const newestFirst = [...selected].sort((a, b) => b.date.localeCompare(a.date) || a.pipeline.localeCompare(b.pipeline));
    id("runs").replaceChildren(...newestFirst.map(row => {
      const tr = node("tr");
      tr.append(
        node("td", row.date),
        node("td", pipelineLabel(row.pipeline)),
        node("td", row.status === "failed" ? "Failed" : "Success", row.status),
        node("td", `${row.duration} min`),
        node("td", `${row.target} min`),
      );
      return tr;
    }));
  }

  function reset() {
    id("pipeline").value = "";
    id("from").value = dateRange[0];
    id("through").value = dateRange.at(-1);
    render();
  }

  id("filters").addEventListener("submit", event => event.preventDefault());
  id("filters").addEventListener("change", render);
  id("reset").addEventListener("click", reset);
  reset();
}

start().catch(error => {
  id("scope").textContent = `The run data could not be loaded. ${error.message}`;
});
