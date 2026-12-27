#!/usr/bin/env bash
# Stage 6 checks: the opening pair, the finale's votes, the "how many bad roads" slider, and Two safety nets.
# Usage: run_review.sh <uet-htsim built with teaching_probe.patch> <output dir of run_lesson.sh>      (about 30 s on 4 cores)
set -euo pipefail
HT=$(realpath "$1"); L=$(realpath "$2"); HERE=$(cd "$(dirname "$0")" && pwd); O=$L/review; mkdir -p "$O"; export HERE L O
cd "$HT/htsim/sim/datacenter"
run() { # "VAR=x+VAR=y" name args...
  env ${1//+/ } ../build/datacenter/htsim_uec -topo "$HERE/lesson_32hosts_8paths.topo" -end 40000 -o "$O/$2.dat" "${@:3}" > "$O/$2.txt" 2>&1 || { echo "FAILED: $2" >&2; return 1; }
  rm -f "$O/$2.dat"; }
export -f run
for d in 16,17,18:collision 0,0,0:incast; do IFS=, read -r a b c <<< "${d%:*}"
  printf 'Nodes 32\nConnections 3\n8->%s id 1 start 0 size 4000000\n9->%s id 2 start 0 size 4000000\n10->%s id 3 start 0 size 4000000\n' "$a" "$b" "$c" > "$O/${d#*:}.cm"; done
E="-paths 1 -load_balancing_algo oblivious"; S="-paths 256 -load_balancing_algo oblivious"; R="-paths 256 -load_balancing_algo reps"
A="-sack_threshold 1"; NOTRIM=NO_TRIM_CUT=1; NOQA=NO_QUICK_ADAPT=1
{ for s in 31 42; do for m in collision incast; do   # seeds where one road per flow puts all three flows on one spine
    echo "X=1 opening,$m,nothing,$s $A -tm $O/$m.cm -seed $s -sender_cc_algo constant $E"
    echo "X=1 opening,$m,move,$s $A -tm $O/$m.cm -seed $s -sender_cc_algo constant $S"
    echo "X=1 opening,$m,slow_down,$s $A -tm $O/$m.cm -seed $s -sender_cc_algo nscc $E"; done; done
  for s in 1 2 3 4 5; do P="-tm $L/perm_$s.cm -seed $s"; I="-tm $L/incast_$s.cm -seed $s"; SL="SLOW_LINK_SPEED=0.25"; D="KILL_SPINE0=100,40000"
    for x in "nothing constant $S" "move constant $R" "slow_down nscc $S"; do read -r n cc a <<< "$x"
      echo "$SL finale,day1_slow_spine,$n,$s $A -failed 1 $P -sender_cc_algo $cc $a"
      echo "X=1 finale,day3_incast,$n,$s $A $I -sender_cc_algo $cc $a"; done
    for ack in 1 16384; do   # day 2: rate control on throughout, as in Silence
      echo "$D finale,day2_dead_spine_ack$ack,slow_down,$s -sack_threshold $ack $P -sender_cc_algo nscc $S"
      echo "$D+NO_FREEZE=1 finale,day2_dead_spine_ack$ack,move,$s -sack_threshold $ack $P -sender_cc_algo nscc $R"
      echo "$D finale,day2_dead_spine_ack$ack,stop_guessing,$s -sack_threshold $ack $P -sender_cc_algo nscc $R"; done
    for v in "both_rules X=1" "no_trim_cut $NOTRIM" "no_quickadapt $NOQA" "neither $NOTRIM+$NOQA"; do read -r n e <<< "$v"
      echo "$e nets,incast_spray,$n,$s $A $I -sender_cc_algo nscc $S"
      echo "$e+SLOW_LINK_SPEED=0.5 nets,slow_half_spray,$n,$s $A -failed 1 $P -sender_cc_algo nscc $S"
      echo "$e+SLOW_LINK_SPEED=0.5 nets,slow_half_reps,$n,$s $A -failed 1 $P -sender_cc_algo nscc $R"; done
    for k in 0 1 2 3 4 5 6 7 8; do for cc in constant nscc; do
      echo "SLOW_LINK_SPEED=0.5 vote,${k}_of_8_half_speed,$cc,$s $A -failed $k $P -sender_cc_algo $cc $S"; done; done
  done; } | xargs -P"$(nproc)" -L1 bash -c 'run "$@"' _
python3 -I "$HERE/summarize_review.py" "$O" | tee "$HERE/review.csv"
