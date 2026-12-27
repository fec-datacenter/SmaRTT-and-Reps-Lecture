"""Summarise htsim_uec stdout files named scenario,lb,cc,seed.txt into one CSV row per configuration."""
import glob, os, re, statistics as st, sys
rows = {}
for f in glob.glob(sys.argv[1] + "/*,*.txt"):
    sc, lb, cc, _ = os.path.basename(f)[:-4].split(",")
    t = open(f).read()
    fct = [float(x) for x in re.findall(r"finished at ([\d.]+)", t)]
    expect = 32 if sc == "incast" else 128
    assert len(fct) == expect, f"{f}: {len(fct)}/{expect} flows finished"
    new, rtx = map(int, re.search(r"New: (\d+) Rtx: (\d+)", t).groups())
    cut = sum(float(m) != 0 or float(q) != 0 for m, q in re.findall(r"multi_dec (\S+) quick_dec (\S+)", t))
    rows.setdefault((sc, lb, cc), []).append((max(fct), rtx / new, cut / expect))
print("scenario,load_balancer,window,runs,max_fct_us_median,max_fct_us_min,max_fct_us_max,retransmits_per_packet,flows_that_cut_window")
for k in sorted(rows):
    v = rows[k]; m = [x[0] for x in v]
    print(",".join(k), len(v), f"{st.median(m):.0f},{min(m):.0f},{max(m):.0f}", f"{st.mean(x[1] for x in v):.4f}", f"{st.mean(x[2] for x in v):.0%}", sep=",")
