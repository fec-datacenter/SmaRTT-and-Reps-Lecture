#!/usr/bin/env bash
# Every number the lesson shows, on the one network students see: 32 hosts, 4 leaves, 8 spines (8 paths).
# Usage: run_lesson.sh <uet-htsim built with teaching_probe.patch applied> <output dir>
# Tested with ultraethernet/uet-htsim @ 65ea315. Takes about 15 seconds on 4 cores.
# One ACK per packet by default, as in the REPS paper. ACK_BYTES=16384 gives the simulator's (and UE's) bundled default.
set -euo pipefail
HT=$(realpath "$1"); mkdir -p "$2"; OUT=$(realpath "$2"); HERE=$(cd "$(dirname "$0")" && pwd)
cd "$HT/htsim/sim/datacenter"
export HERE OUT
for s in 1 2 3 4 5; do
  python3 connection_matrices/gen_permutation.py "$OUT/perm_$s.cm" 32 32 8000000 0 "$s" >/dev/null
  python3 connection_matrices/gen_incast.py "$OUT/incast_$s.cm" 32 16 2000000 0 "$s" 1 >/dev/null
done
run() { # "VAR=x,VAR=y" name args...
  local env=$1 n=$2; shift 2
  env ${env//,/ } ../build/datacenter/htsim_uec -topo "$HERE/lesson_32hosts_8paths.topo" -end 40000 -sack_threshold "${ACK_BYTES:-1}" -o "$OUT/$n.dat" "$@" > "$OUT/$n.txt" 2>&1 \
    || { echo "FAILED: $n" >&2; return 1; }
  rm -f "$OUT/$n.dat"
}
export -f run
R="-paths 256 -load_balancing_algo reps"
for s in 1 2 3 4 5; do
  P="-tm $OUT/perm_$s.cm -seed $s"; I="-tm $OUT/incast_$s.cm -seed $s"
  for lb in "ecmp -paths 1 -load_balancing_algo oblivious" "spray -paths 256 -load_balancing_algo oblivious" "reps $R"; do
    n=${lb%% *}; a=${lb#* }
    for cc in constant nscc; do
      echo "X=1 healthy,$n,$cc,$s $P -sender_cc_algo $cc $a"
      echo "SLOW_LINK_SPEED=0.5 slow_half,$n,$cc,$s $P -failed 1 -sender_cc_algo $cc $a"
      echo "SLOW_LINK_SPEED=0.25 slow_quarter,$n,$cc,$s $P -failed 1 -sender_cc_algo $cc $a"
      echo "X=1 incast16,$n,$cc,$s $I -sender_cc_algo $cc $a"
    done
  done
  for v in "nscc_no_quickadapt NO_QUICK_ADAPT=1" "nscc_no_trimcut NO_TRIM_CUT=1" "nscc_neither NO_QUICK_ADAPT=1,NO_TRIM_CUT=1"; do
    n=${v% *}; e=${v#* }
    echo "$e incast16,reps,$n,$s $I -sender_cc_algo nscc $R"
    echo "$e,SLOW_LINK_SPEED=0.5 slow_half,reps,$n,$s $P -failed 1 -sender_cc_algo nscc $R"
    echo "$e,SLOW_LINK_SPEED=0.25 slow_quarter,reps,$n,$s $P -failed 1 -sender_cc_algo nscc $R"
    echo "$e,SLOW_LINK_SPEED=0.25 slow_quarter,spray,$n,$s $P -failed 1 -sender_cc_algo nscc -paths 256 -load_balancing_algo oblivious"
  done
done | xargs -P"$(nproc)" -I{} bash -c 'run {}'
python3 -I "$HERE/summarize_lesson.py" "$OUT" | tee "${CSV:-$HERE/lesson.csv}"
