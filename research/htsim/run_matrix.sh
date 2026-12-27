#!/usr/bin/env bash
# Which mechanism fixes which kind of congestion?
# {ECMP, oblivious spraying, REPS} x {fixed window, NSCC} x {permutation, permutation+2 slow links, 32:1 incast}
# Usage: run_matrix.sh <path to a built uet-htsim checkout> <output dir>
# Tested with ultraethernet/uet-htsim @ 65ea315. Takes about a minute on 4 cores.
# One ACK per packet by default, as in the REPS paper. ACK_BYTES=16384 gives the simulator's (and UE's) bundled default.
set -euo pipefail
HT=$(realpath "$1"); mkdir -p "$2"; OUT=$(realpath "$2"); HERE=$(cd "$(dirname "$0")" && pwd)
cd "$HT/htsim/sim/datacenter"
SEEDS="1 2 3 4 5"
for s in $SEEDS; do
  python3 connection_matrices/gen_permutation.py "$OUT/perm_$s.cm" 128 128 8000000 0 "$s" >/dev/null
  python3 connection_matrices/gen_incast.py "$OUT/incast_$s.cm" 128 32 2000000 0 "$s" 1 >/dev/null
done
run() { # name, args...
  local n=$1; shift
  ../build/datacenter/htsim_uec -topo topologies/fat_tree_128_1os.topo -end 40000 -sack_threshold "${ACK_BYTES:-1}" -o "$OUT/$n.dat" "$@" > "$OUT/$n.txt" 2>&1 \
    || { echo "FAILED: $n" >&2; return 1; }
  rm -f "$OUT/$n.dat"
}
export -f run; export OUT
for s in $SEEDS; do for cc in constant nscc; do
  for lb in "ecmp -paths 1 -load_balancing_algo oblivious" "ops -paths 256 -load_balancing_algo oblivious" "reps -paths 256 -load_balancing_algo reps"; do
    n=${lb%% *}; a=${lb#* }
    echo "healthy,$n,$cc,$s -tm $OUT/perm_$s.cm -seed $s -sender_cc_algo $cc $a"
    echo "slowlinks,$n,$cc,$s -tm $OUT/perm_$s.cm -failed 2 -seed $s -sender_cc_algo $cc $a"
    echo "incast,$n,$cc,$s -tm $OUT/incast_$s.cm -seed $s -sender_cc_algo $cc $a"
  done; done; done | xargs -P"$(nproc)" -I{} bash -c 'run {}'
python3 -I "$HERE/summarize.py" "$OUT" | tee "$HERE/results.csv"
