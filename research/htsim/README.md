# Simulator experiments

All use [uet-htsim](https://github.com/ultraethernet/uet-htsim) at commit `65ea315`, a 128-host fat tree at 100 Gb/s, and 5 traffic patterns per row.

| File | Question | How |
|---|---|---|
| `results.csv` | Which mechanism fixes which congestion? | `run_matrix.sh` on a plain build |
| `signals.csv` | What does one sender hear? | `run_signals.sh` on a build with `teaching_probe.patch` |
| `trim_cut.csv` | Is the per-trim window cut why NSCC loses on slow links? | The `slowlinks` and `incast` commands from `run_signals.sh`, with and without `NO_TRIM_CUT=1` in the environment (same patched build) |

The patch only adds counters, plus the `NO_TRIM_CUT` switch, which is off by default.
