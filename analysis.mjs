const header = "date,pipeline,status,duration_minutes,target_minutes";

export function readRuns(csv) {
  const [fields, ...lines] = csv.trim().split(/\r?\n/);
  if (fields !== header || lines.length === 0) throw new Error("Unexpected CSV columns or empty file.");

  return lines.map((line, index) => {
    const [date, pipeline, status, durationText, targetText, ...extra] = line.split(",");
    const duration = Number(durationText);
    const target = Number(targetText);
    const days = Date.parse(date);
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
      && Number.isFinite(days) && new Date(days).toISOString().slice(0, 10) === date;
    if (extra.length || !validDate || !/^[a-z][a-z-]+$/.test(pipeline ?? "")
        || !["success", "failed"].includes(status)
        || !/^\d+$/.test(durationText ?? "") || !Number.isSafeInteger(duration) || duration < 1
        || !/^\d+$/.test(targetText ?? "") || !Number.isSafeInteger(target) || target < 1) {
      throw new Error(`Invalid run at CSV line ${index + 2}.`);
    }
    return {date, pipeline, status, duration, target};
  });
}

export function filterRuns(rows, {pipeline, from, through}) {
  return rows.filter(row => (!pipeline || row.pipeline === pipeline)
    && (!from || row.date >= from) && (!through || row.date <= through));
}

export function groupRuns(rows, key) {
  const groups = new Map();
  for (const row of rows) {
    const group = groups.get(row[key]) ?? {runs: 0, failed: 0, overTarget: 0};
    group.runs += 1;
    if (row.status === "failed") group.failed += 1;
    if (row.duration > row.target) group.overTarget += 1;
    groups.set(row[key], group);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}

export function summarize(rows) {
  if (!rows.length) return {runs: 0, successRate: null, median: null, overTarget: 0};
  const durations = rows.map(row => row.duration).sort((a, b) => a - b);
  const low = durations[Math.floor((durations.length - 1) / 2)];
  const high = durations[Math.floor(durations.length / 2)];
  return {
    runs: rows.length,
    successRate: 100 * rows.filter(row => row.status === "success").length / rows.length,
    median: (low + high) / 2,
    overTarget: rows.filter(row => row.duration > row.target).length,
  };
}
