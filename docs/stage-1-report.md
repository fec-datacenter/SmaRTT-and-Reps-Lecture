# Stage 1 report: what is worth teaching

Source tags: **[R]** REPS v6 · **[S]** SMaRTT v4 · **[U]** UE Specification 1.1 · **[H]** `uet-htsim` @ `65ea315`, read or run here · **[I]** our interpretation.

Read in full: both papers, with their main figures. Read in part: the UE 1.1 congestion chapter (§3.6.1–3.6.6, §3.6.13, §3.6.16). Opened in a browser: all six reference lessons.

> **Corrected in Stage 4.** Our first runs used the simulator's default, where about four clean packets share one ACK. The REPS paper mainly assumes one ACK per packet, so all numbers here now use that. One earlier claim, "REPS + NSCC is slower on slow links", held only with bundled ACKs and has been replaced in §4.

## 1. Bottom line

Teach one diagnostic question, not two algorithms:

> **Congestion: is it a bad path, or too much load?**
> Bad path → move (REPS). Too much load → slow down (SMaRTT).

Everything essential in both papers hangs on that question, and it can be demonstrated. We ran both mechanisms in the UE simulator, each with and without the other **[H]**:

| Slowest flow finishes at (µs, median of 5 traffic patterns) | ECMP, fixed window | ECMP + NSCC | REPS, fixed window | REPS + NSCC |
|---|---|---|---|---|
| **Path problem:** 128-host permutation, healthy network | 3034 | 2705 | **700** | **701** |
| **Load problem:** 32 senders → 1 receiver | 7128 | **5265** | 8095 | **5241** |

- Rate control barely helps a path problem. Path choice does nothing for a load problem.
- In the incast, REPS without rate control resends each packet about 36 times. With NSCC it is 0.14.
- When REPS fixes the paths, no flow ever makes a main window cut. With ECMP, 82% do.

Setup: 100 Gb/s, 3-tier fat tree, trimming on, 8 MB flows (2 MB for incast). The fixed window is 1.5 BDP, NSCC's own starting window. Rerun with [`run_matrix.sh`](../research/htsim/run_matrix.sh); all numbers are in [`results.csv`](../research/htsim/results.csv).

## 2. How the two mechanisms relate

```mermaid
flowchart LR
  S["Sender NIC"] -->|"data + EV"| N["Switches: hash EV to a path, mark ECN, trim when full"]
  N --> D["Receiver"]
  D -->|"ACK: same EV, ECN bit, timing"| F{{"Feedback"}}
  F -->|"ECN bit + EV"| R["REPS: which path next?"]
  F -->|"ECN bit + delay + trims"| C["SMaRTT / NSCC: how much in flight?"]
  R --> S
  C --> S
```

**REPS [R §3].** The sender puts a number (the entropy value, EV) in each packet, and switches hash it to a path. If the ACK returns unmarked, reuse that EV. If it returns marked, forget it. With nothing to reuse, pick at random. If a path seems dead, stop guessing and reuse only known EVs (freezing).
*The non-obvious part:* most of the memory is "on the wire", in packets and ACKs in flight. The 8-entry buffer only absorbs bursts and supports freezing.

**SMaRTT [S §III].** One window covers all paths. ECN is marked as a packet *leaves* the queue, so it is fresh but only one bit. Delay says how much, but it is old news. Crossing the two gives four cases:

| | Delay low | Delay high |
|---|---|---|
| **No ECN** | Clear → grow | Queue just drained → grow gently |
| **ECN** | Queue starting → **leave the window alone** | Really congested → cut |

Two extras handle extremes. **QuickAdapt**: on loss, set the window to what actually got through in the last interval. **FastIncrease**: after a full clean window, grow quickly.

**The link between them [S §III-A, U §3.6.13].** "ECN + low delay → do nothing" buys time for the load balancer to act first.

## 3. Corrections to our working assumptions

| We assumed or the papers suggest | What we found |
|---|---|
| SMaRTT "activates" REPS in the ECN/low-delay case [S Alg. 1, Fig. 2] | They never communicate. REPS drops the EV on *any* marked ACK, whatever the delay; NSCC separately abstains [R Alg. 1, H `uec.cpp:1038`]. **Our visuals must show two independent loops reading the same bit.** |
| REPS is *the* UE load balancer | It is one of two *example* schemes; the choice is "implementation specific" [U §3.6.16.4]. The other is a bitmap of bad EVs. |
| Freezing mode is part of UE | The spec never mentions it. Handling transient failures is left to the implementation [U §3.6.16.5]. It is a REPS paper feature. |
| NSCC = SMaRTT | NSCC is "based on" SMaRTT **and STrack** [U §3.6.13]. NSCC is mandatory. |
| Target RTT = 1.5 × base [S] | UE default is about 1.75 × with trimming, 2 × without [U §3.6.13.3]. |
| REPS keeps avoiding marked paths | UE adds an exception: when most paths are marked (suggested default 50%), avoiding them is pointless [U §3.6.16.4]. |
| Two separate works | The spec cites SMaRTT v1 under the title "SMaRTT-**REPS**". They began as one design, which makes a good opening line. |

SMaRTT also contradicts itself: the text caps the window at 1.5 BDP, Algorithm 4 at 1 BDP. UE uses 1.5.

## 4. Two results that complicate the story (use them)

1. **On a healthy network, REPS barely beats random spraying.** REPS's own close-up shows about 4% [R §4.3.1], and the two curves nearly overlap in SMaRTT Fig. 3. Ours show a gap of 0% (32 hosts) to 14% (128 hosts) [H]. REPS earns its place with uneven or failing links: 1400 → 799 µs with one half-speed uplink [R Fig. 4].
2. **Rate control can hurt when path selection isn't listening.** With 2 links slowed to 25%, random spraying takes 815 µs with a fixed window but 996 with NSCC [H]. REPS is unaffected (711 vs 717). The cause is that each trimmed packet shrinks the one window shared by every path, so a bad path you keep using taxes the good ones. REPS avoids the tax by leaving. That is the price of "one window for all paths", and a strong discussion question.

## 5. Scope

| Teach (students can explain it) | Mention in one line | Leave out |
|---|---|---|
| ECMP collision → spraying → recycling | FastIncrease, Fair Increase's fairness role | Balls-into-bins proof, constants, pseudocode |
| EV as a path handle the sender doesn't understand | Packet trimming (needed for QuickAdapt) | ACK coalescing, EVS sizing, memory tables |
| Freezing: "stop guessing" | NSCC / RCCC / TFC, spec vs. paper | RCCC internals, EQDS hybrid, CSIG |
| ECN vs. delay and the four cases | Bitmap alternative | DPDK/FPGA setup details |
| "Do nothing" as a design decision | MRC: a multi-vendor transport designed around NSCC | |
| QuickAdapt: measure, don't guess | | |
| Path vs. load diagnosis | | |

**What students should already know.** Units 4–6 covered WCMP/FlowBender, CONGA, and DCTCP/TIMELY. The Unit 6 lecture even asks: *"Why would a modern transport, like Ultra Ethernet's NSCC, use both signals at once?"* So this unit can be the payoff of the course, not another introduction. Prep can recall ECMP and ECN quickly and spend its time on spraying, EVs and trimming.

**Numbers safe to show, with their conditions**
- REPS: up to 6× over ECMP and 1.25× over random spraying (400 Gb/s simulation, symmetric).
- REPS: about 25 bytes per connection.
- REPS: failure reaction in <100 µs is an abstract-level claim. It matches the simulated 70 µs timeout **[I]**; the hardware section says only "within the order of an RTO". Say "about one timeout".
- SMaRTT: up to 50% over other algorithms (800 Gb/s simulation). Its hardware test was 16 hosts at 50 Gb/s.

**Avoid:** REPS's "100×" headline. The largest gap we found plotted is about 70×, with 5% of switches and cables failed (Fig. 8).

## 6. Candidate interactions

Ranked by teaching value. None is a commitment yet.

1. **Diagnose it.** A live network misbehaves; the student sees only ECN and delay and picks "move" or "slow down". Wrong picks fail visibly, as in the table in §1.
2. **Be REPS.** The student picks EVs by hand from returning ACKs, then the algorithm takes over.
3. **The draining queue.** Scrub time and watch ECN and delay disagree (SMaRTT Fig. 4). This is the best single explanation of "why two signals".
4. **Cut a link.** Compare random spraying, REPS, and REPS with freezing.
5. **16:1 incast.** Step-by-step cuts against one QuickAdapt jump.

**3D finale.** Its honest job is scale: hundreds of paths, one sender, both loops running. The mechanisms themselves read better in 2D **[I]**.

## 7. The reference lessons

| Lesson | Worth learning from | Weak spot |
|---|---|---|
| **Unit 8 Collectives** | One idea per step; sliders with *goals to reach*; a question that unlocks Next; honest model limits | Students vary numbers in a formula; no network is seen reacting |
| Congestion Lab | Live queue and rate plots, "pin as ghost" comparison | Charts only; one bottleneck, no paths |
| CONGA prep | Predict first, then check | Text-heavy; static topology |
| Routing Lab | Baseline → observe → diagnose → test cycle | Two paths only |
| RDMA lecture | Per-block timing, short version, "be honest about the limit" boxes | Slide-shaped |
| Jupiter lecture | Clear agenda and reserve material | Instructor screen, not for students |

**The gap we can own:** none shows cause and effect across a multipath network, where the student acts, a signal comes back, and a mechanism responds. Limits of this review: I stepped through Unit 8's four class demos, but only the first step of its prep. The others I sampled.

## 8. HTSIM

- **Practical for us.** It builds from source, and all 90 runs behind §1 and §4 take about a minute. It exports queue and window traces.
- **Not for students' laptops.** Traces are large (about 15 MB of text for a tiny 32-host run).
- **Direction [I], to decide in Stage 4:** a small deterministic simulator in the browser, checked against HTSIM offline.
- **Gap:** it cannot fail a link *mid-run*, only slow or remove links from the start. REPS freezing also needs trimming on in this code. The failure demo therefore needs a patch or our own model.

## 9. Open questions

- We checked UE **1.1**. The papers cite 1.0, which we have not compared.
- Neither paper tests REPS + SMaRTT together under link failure, so we should not claim a published result for it.
- The simulator results use one topology and speed. They support the direction of the effect, not exact ratios.
- The REPS authors' artifact and the lessons' source repositories were not inspected.

## 10. Decisions before Stage 2

1. **Spine:** build both sessions around "bad path or too much load?"
2. **Depth:** accept the scope table in §5, including freezing and QuickAdapt as core.
3. **Starting point:** assume Units 4–6 are known, so prep starts at spraying.
