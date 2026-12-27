# Simulator experiments

All use [uet-htsim](https://github.com/ultraethernet/uet-htsim) at commit `65ea315`, 100 Gb/s links and 5 traffic patterns per row. `lesson.csv` uses the 32-host network students see; the others use a 128-host fat tree.

| File | Question | How |
|---|---|---|
| `results.csv` | Which mechanism fixes which congestion? | `run_matrix.sh` on a plain build |
| `signals.csv` | What does one sender hear? | `run_signals.sh` on a build with `teaching_probe.patch` |
| `trim_cut.csv` | Is the per-trim window cut why NSCC loses on slow links? | The `slowlinks` and `incast` commands from `run_signals.sh`, with and without `NO_TRIM_CUT=1` in the environment (same patched build) |
| `lesson.csv` | Does every beat of the lesson have a visible effect? | `run_lesson.sh` on a build with `teaching_probe.patch` |

The patch adds counters and three environment switches, all off by default: `NO_TRIM_CUT`, `NO_QUICK_ADAPT` and `SLOW_LINK_SPEED` (fraction of full speed, normally 0.25).
