"""Median over seeds: slowest flow, resends per packet, and share of flows whose window the delay vote ever cut."""
import collections, glob, os, re, statistics, sys
runs = collections.defaultdict(list)
for path in glob.glob(os.path.join(sys.argv[1], "*.txt")):
    text = open(path).read(); done = [float(x) for x in re.findall(r"finished at ([\d.]+)", text)]
    flows = text.count("starting at"); new, rtx = map(int, re.search(r"New: (\d+) Rtx: (\d+)", text).groups())
    cut = sum(float(x.replace("--", "-")) < -1 for x in re.findall(r"multi_dec (\S+)", text))
    runs[tuple(os.path.basename(path)[:-4].split(",")[:-1])].append((max(done) if len(done) == flows else float("inf"), rtx / new, cut / flows))
print("check,scenario,choice,seeds,slowest_flow_us,resends_per_packet,flows_cut_by_vote")
for key in sorted(runs):
    us, resend, cut = (statistics.median(c) for c in zip(*runs[key]))
    print(*key, len(runs[key]), f"{us:.0f}", f"{resend:.2f}", f"{cut:.2f}", sep=",")
