#!/usr/bin/env bash
# One spine dies for good at 100 us, mid-run. Does REPS cope, and when does freezing matter?
# Usage: run_failure.sh <uet-htsim built with teaching_probe.patch applied> <output dir of run_lesson.sh>
# Tested with ultraethernet/uet-htsim @ 65ea315. Takes about 10 seconds on 4 cores.
set -euo pipefail
HT=$(realpath "$1"); IN=$(realpath "$2"); HERE=$(cd "$(dirname "$0")" && pwd); OUT="$IN/failure"; mkdir -p "$OUT"
cd "$HT/htsim/sim/datacenter"; export HERE OUT
run() { local env=$1 n=$2; shift 2
  env ${env//%/ } ../build/datacenter/htsim_uec -topo "$HERE/lesson_32hosts_8paths.topo" -end 40000 -sender_cc_algo nscc -paths 256 -o "$OUT/$n.dat" "$@" > "$OUT/$n.txt" 2>&1 \
    || { echo "FAILED: $n" >&2; return 1; }
  rm -f "$OUT/$n.dat"; }
export -f run
for s in 1 2 3 4 5; do for ack in "per_packet 1" "bundled 16384"; do
  A="-tm $IN/perm_$s.cm -seed $s -sack_threshold ${ack#* }"
  echo "KILL_SPINE0=100,40000 ${ack% *},spray,$s $A -load_balancing_algo oblivious"
  echo "KILL_SPINE0=100,40000 ${ack% *},reps_freezing,$s $A -load_balancing_algo reps"
  echo "KILL_SPINE0=100,40000%NO_FREEZE=1 ${ack% *},reps_no_freezing,$s $A -load_balancing_algo reps"
done; done | xargs -P"$(nproc)" -I{} bash -c 'run {}'
python3 -I - "$OUT" <<'PY' | tee "$HERE/failure.csv"
import collections, glob, os, re, statistics as st, sys
rows = collections.defaultdict(list)
for p in glob.glob(sys.argv[1] + "/*.txt"):
    text = open(p).read(); t = [float(x) for x in re.findall(r"finished at ([\d.]+)", text)]
    assert len(t) == 32, p
    rows[tuple(os.path.basename(p)[:-4].split(",")[:2])].append((max(t), int(re.search(r"Rtx: (\d+)", text)[1])))
print("acks,load_balancer,runs,slowest_flow_us_median,min,max,packets_resent_median")
for k in sorted(rows):
    v = rows[k]; t = [x[0] for x in v]
    print(*k, len(v), f"{st.median(t):.0f}", f"{min(t):.0f}", f"{max(t):.0f}", f"{st.median(x[1] for x in v):.0f}", sep=",")
PY
