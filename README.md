# Pipeline Run Health

A small browser dashboard for exploring failed pipeline runs and missed duration targets. The included CSV contains 28 synthetic runs across four pipelines from 10 to 16 November 2026.

## Run

From this directory, serve the files with Python 3 and open [the dashboard](http://127.0.0.1:8761).

```shell
python -m http.server 8761 --bind 127.0.0.1
```

No packages or accounts are needed. The browser loads the fixture from the same local server. Filter by pipeline and inclusive dates. Reset restores all 28 rows.

## Verify

With Node.js 20 or later, run:

```shell
node --test tests/analysis.test.mjs
```

The full fixture shows 28 runs, 89.3% success, 17.5 minutes median duration, and seven runs over target. From 12 to 14 November, Event Ingest shows three runs, 33.3% success, a 29-minute median, and three runs over target. Dates later than 16 November give an empty result.

The CSV schema is `date,pipeline,status,duration_minutes,target_minutes`. Dates are UTC calendar dates. The fixture uses unquoted fields and whole-minute durations. A run exceeds its target when its duration is strictly greater than its target. Success and duration misses are counted independently. The small, fixed fixture is suitable for a local demonstration.
