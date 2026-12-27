# Simulator experiments

All use [uet-htsim](https://github.com/ultraethernet/uet-htsim) at commit `65ea315`, 100 Gb/s links and 5 traffic patterns per row. `lesson.csv` uses the 32-host network students see; the others use a 128-host fat tree.

| File | Question | How |
|---|---|---|
| `results.csv` | Which mechanism fixes which congestion? | `run_matrix.sh` on a plain build |
| `signals.csv` | What does one sender hear? | `run_signals.sh` on a build with `teaching_probe.patch` |
| `lesson.csv` | Does every beat of the lesson have a visible effect? | `run_lesson.sh` on a build with `teaching_probe.patch` |
| `lesson_bundled_acks.csv` | Same, when about four clean packets share an ACK | `ACK_BYTES=16384 CSV=lesson_bundled_acks.csv run_lesson.sh …` |
| `failure.csv` | A spine dies mid-run. When does freezing matter? | `run_failure.sh`, after `run_lesson.sh` |
| `review.csv` | Do the opening, the finale's votes, the vote slider and *Two safety nets* behave as taught? | `run_review.sh`, after `run_lesson.sh` |

All runs use one ACK per packet unless the table says otherwise.

The patch adds counters and environment switches, all off by default: `NO_TRIM_CUT`, `NO_QUICK_ADAPT`, `NO_FREEZE`, `KILL_SPINE0` ("from,to" in µs) and `SLOW_LINK_SPEED` (fraction of full speed, normally 0.25).
