"""Per sender and 80 us window: what fraction of its ACKs were ECN-marked? Windows with <5 ACKs are skipped."""
import collections, glob, os, sys

PHASES = {"start 0-80us": (0, 80), "early 80-160us": (80, 160), "steady 240-640us": (240, 640)}
BINS = ((-1, .1), (.1, .5), (.5, .9), (.9, 1))
seen = collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0]))
for path in glob.glob(os.path.join(sys.argv[1], "*.txt")):
    scenario, lb, seed = os.path.basename(path)[:-4].split(",")
    for line in open(path):
        if line.startswith("FLOWSIG"):
            flow, t, acks, marked = map(int, line.split()[1:])
            for phase, (lo, hi) in PHASES.items():
                if lo <= t < hi:
                    c = seen[phase, scenario, lb][seed, flow, t // 80]
                    c[0] += acks; c[1] += marked
print("phase,scenario,load_balancer,windows,marked_le10pct,marked_10_50pct,marked_50_90pct,marked_gt90pct,median_marked")
for key in sorted(seen):
    f = sorted(m / n for n, m in seen[key].values() if n >= 5)
    if f:
        shares = [f"{100 * sum(lo < x <= hi for x in f) / len(f):.0f}%" for lo, hi in BINS]
        print(*key, len(f), *shares, f"{100 * f[len(f) // 2]:.0f}%", sep=",")
