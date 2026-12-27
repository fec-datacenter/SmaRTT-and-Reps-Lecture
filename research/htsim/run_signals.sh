#!/usr/bin/env bash
# What does one sender hear? Share of its ACKs that come back ECN-marked, per scenario and load balancer (NSCC on).
# Usage: run_signals.sh <uet-htsim built with teaching_probe.patch applied> <output dir>
# Tested with ultraethernet/uet-htsim @ 65ea315. Takes about 20 seconds on 4 cores.
# One ACK per packet by default, as in the REPS paper. ACK_BYTES=16384 gives the simulator's (and UE's) bundled default.
set -euo pipefail
HT=$(realpath "$1"); mkdir -p "$2"; OUT=$(realpath "$2"); HERE=$(cd "$(dirname "$0")" && pwd)
cd "$HT/htsim/sim/datacenter"
for s in 1 2 3 4 5; do
  python3 connection_matrices/gen_permutation.py "$OUT/perm_$s.cm" 128 128 8000000 0 "$s" >/dev/null
  python3 connection_matrices/gen_incast.py "$OUT/incast_$s.cm" 128 32 2000000 0 "$s" 1 >/dev/null
done
run() { # name, args...
  local n=$1; shift
  ../build/datacenter/htsim_uec -topo topologies/fat_tree_128_1os.topo -end 40000 -sack_threshold "${ACK_BYTES:-1}" -sender_cc_algo nscc -o "$OUT/$n.dat" "$@" > "$OUT/$n.txt" 2>&1 \
    || { echo "FAILED: $n" >&2; return 1; }
  rm -f "$OUT/$n.dat"
}
export -f run; export OUT
for s in 1 2 3 4 5; do
  for lb in "ecmp -paths 1 -load_balancing_algo oblivious" "ops -paths 256 -load_balancing_algo oblivious" "reps -paths 256 -load_balancing_algo reps"; do
    n=${lb%% *}; a=${lb#* }
    echo "healthy,$n,$s -tm $OUT/perm_$s.cm -seed $s $a"
    echo "slowlinks,$n,$s -tm $OUT/perm_$s.cm -failed 2 -seed $s $a"
    echo "incast,$n,$s -tm $OUT/incast_$s.cm -seed $s $a"
  done; done | xargs -P"$(nproc)" -I{} bash -c 'run {}'
python3 -I "$HERE/summarize_signals.py" "$OUT" | tee "$HERE/signals.csv"
