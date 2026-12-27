"""Slowest flow, resends, and how many senders hear 'congested' on most of their ACKs in the first 80 us."""
import collections, glob, os, re, statistics as st, sys

rows = collections.defaultdict(list)
for path in glob.glob(os.path.join(sys.argv[1], "*.txt")):
    scenario, lb, window, seed = os.path.basename(path)[:-4].split(",")
    text = open(path).read()
    done = [float(x) for x in re.findall(r"finished at ([\d.]+)", text)]
    assert len(done) == (16 if scenario == "incast16" else 32), f"{path}: {len(done)} flows finished"
    new, rtx = map(int, re.search(r"New: (\d+) Rtx: (\d+)", text).groups())
    heard = collections.defaultdict(lambda: [0, 0])
    for flow, t, acks, marked in re.findall(r"FLOWSIG (\d+) (\d+) (\d+) (\d+)", text):
        if int(t) < 80:
            heard[flow][0] += int(acks); heard[flow][1] += int(marked)
    share = [m / n > .5 for n, m in heard.values() if n >= 5]
    rows[scenario, lb, window].append((max(done), rtx / new, share))
print("scenario,load_balancer,window,runs,slowest_flow_us_median,min,max,resends_per_packet,senders_hearing_mostly_congested")
for key in sorted(rows):
    v = rows[key]; t = [x[0] for x in v]; s = [y for x in v for y in x[2]]
    print(*key, len(v), f"{st.median(t):.0f}", f"{min(t):.0f}", f"{max(t):.0f}", f"{st.median(x[1] for x in v):.3f}",
          f"{100 * sum(s) / len(s):.0f}%" if s else "", sep=",")
