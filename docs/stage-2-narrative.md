# Stage 2: the story

Status: **approved**. [Stage 3](stage-3-lesson-plan.md) moves the story to a smaller network, so its numbers differ, and merges beats 11 and 12. Builds on the approved [Stage 1 report](stage-1-report.md). Source tags are the same: **[R]** REPS, **[S]** SMaRTT, **[U]** UE spec 1.1, **[H]** our simulator runs, **[I]** our interpretation.

> **Corrected in Stage 4.** Our first runs used the simulator's default, where about four clean packets share one ACK. The REPS paper mainly assumes one ACK per packet, so all numbers here now use that. The central idea did not change: the table in §1 moved by one point.

## 1. What changed since Stage 1

Our spine was "bad path, or too much load?" It hides a trap: it sounds as if the sender can read the answer off an ACK. It cannot. We measured what each sender hears in its first 80 µs **[H]**:

| Share of senders hearing "congested" on more than half their ACKs | One path per flow (ECMP) | Many paths (REPS) |
|---|---|---|
| **Path problem** (permutation, some paths collide) | 88% | **0%** |
| **Load problem** (32 → 1 incast) | 100% | **100%** |

With one path, the two problems sound almost the same. With many paths, they separate completely. So the sharper version of the spine is:

> **One witness can't tell you what's wrong. Many witnesses can.**
> *Some* paths complain → move. *All* paths complain → slow down.

Spraying is therefore more than a way to use spare links: it is what makes the diagnosis possible. The designs lean on this:

- **UE** says that when most paths are marked (suggested default 50%), stop avoiding paths, and it names incast as a cause [U §3.6.16.4]. Our two groups fall cleanly on either side of that line.
- **SMaRTT** cuts using the *average* RTT, explicitly "to average the delay of different paths" [S §III]. The average works like a vote: a few bad paths don't cut the window.

"Witnesses" is our framing **[I]**; neither paper uses it. Neither mechanism announces a diagnosis either: REPS reacts per packet, the window reacts to the average, and the right behaviour emerges.

Rerun with [`run_signals.sh`](../research/htsim/run_signals.sh); results in [`signals.csv`](../research/htsim/signals.csv). Same setup as Stage 1. Windows with fewer than 5 ACKs are skipped, which drops about 40% of the incast ones.

## 2. Three ways to tell it

| | Shape | Strength | Weakness |
|---|---|---|---|
| **A. Paper by paper** | REPS, then SMaRTT, then both | Easy to split between two teachers | The relationship, our main point, gets the last ten minutes |
| **B. Rising trouble** | Each fix exposes the next problem | Natural momentum | Students learn fixes, not how to judge |
| **C. An unsolvable case, then B** ← recommended | Open with a case nobody can solve; each step adds a tool; reopen the same case at the end | The ending proves they learned something | The opening must be set up carefully, or it feels like a trick |

## 3. One metaphor throughout

You are a **dispatcher** in a windowless office. You send couriers and learn about the city only from those who return.

| Story | Network |
|---|---|
| Sealed route card, number 17. You don't know the road, only that 17 came back fine | Entropy value (EV) |
| "Traffic was building behind me as I left" | ECN: fresh, but yes/no |
| How long the trip took | Delay: detailed, but old news |
| Van arrives empty: cargo dumped, driver still reports | Packet trimming |
| How many couriers may be out at once | Congestion window |
| Everyone delivering to the same door | Incast |

**Where it breaks, and we should say so:** two cards can lead to the same road, and the same card means a different road for another sender.

## 4. The arc

A training step ends only when its *slowest* flow ends, so one number stays on screen all lesson: **time of the slowest flow**. Each beat should visibly move it.

### Session 1: Move

| # | Beat | The student does or sees | Leaves with |
|---|---|---|---|
| 1 | **The case** | Everyone is a sender with the same bad feedback. Move or slow down? Half are in a collision, half in an incast, and nobody is told | "The same evidence needed opposite answers" |
| 2 | **One road** | ECMP pins flows to colliding paths while other links sit idle | One path = one witness |
| 3 | **Every road** | Spray packets. The number falls: 3034 → 790 µs [H] | Many paths, if reordering is allowed |
| 4 | **Spraying is deaf** | One uplink drops to half speed; spraying keeps feeding it | Using all paths ≠ listening to them |
| 5 | **Be REPS** | Pick cards by hand from returning ACKs, and find the rule before we name it | Good card back → reuse. Marked → drop |
| 6 | **Silence** | A link dies. No ACKs return, so nothing refills the cards, and random guesses keep hitting the dead link | Freezing: stop guessing |
| 7 | **Cliffhanger** | 32 senders, one receiver. REPS runs perfectly and each packet is resent about 36 times [H] | *Every* card comes back marked. Nowhere to move |

**Break.** Question left on screen: *"You have the best path selection there is. What now?"*

### Session 2: Slow down

| # | Beat | The student does or sees | Leaves with |
|---|---|---|---|
| 8 | **Two clocks** | Scrub through a queue filling and draining; ECN and delay disagree | ECN is fresh, delay is detailed. You need both |
| 9 | **Four cases** | Decide the action for each combination, then compare with SMaRTT | Doing nothing can be the right move: let REPS try first |
| 10 | **The vote** | One bad path among many: does the window drop? Then all of them | One window, driven by the *average* across paths |
| 11 | **Measure, don't guess** | Incast from full speed: repeated cuts against one QuickAdapt jump | Send what actually got through |
| 12 | **The flaw** | A slow link, and a load balancer that doesn't listen (spraying): adding NSCC makes it *worse*. Find out why | Trims skip the vote. Every design has a price |
| 13 | **Reopen the case** (3D finale) | Beat 1 again, now with spraying. Read the pattern and make the call | Some → move. All → slow down |

**About beat 12.** Each trimmed packet takes one packet off the shared window directly, without averaging. That is by design in both SMaRTT [S Alg. 4] and UE [U §3.6.13]. It costs nothing while REPS leaves bad paths quickly. It hurts when path selection is deaf (random spraying) or hard of hearing (REPS with bundled ACKs). Switching off only that cut removes the penalty [H, [`lesson.csv`](../research/htsim/lesson.csv), [`lesson_bundled_acks.csv`](../research/htsim/lesson_bundled_acks.csv)].

**About the finale.** 3D earns its place here: "some paths or all paths" is a pattern across hundreds of paths, which a flat diagram shows poorly.

## 5. Learning objectives

After class, a student can explain in their own words:

1. Why one path per flow wastes capacity *and* hides the cause of congestion.
2. What spraying gains, and why it still fails when paths are unequal.
3. What REPS remembers, what it doesn't know, and why it stops guessing after a failure.
4. Why ECN and delay can disagree, and what each combination suggests.
5. Why SMaRTT sometimes chooses to do nothing.
6. Why REPS can't fix an incast and SMaRTT can't fix a collision.
7. Where each piece stands in Ultra Ethernet: NSCC required, REPS an example, freezing from the paper only.

**Exit test:** given an unfamiliar feedback pattern, say what is wrong, what each mechanism will do, and what happens next.

## 6. Misconceptions the story must break

| Students will think | Beat |
|---|---|
| ECN means "slow down" | 1, 9 |
| REPS knows which path an EV takes | 5 |
| Better load balancing fixes any congestion | 7 |
| Delay is just a better ECN | 8 |
| SMaRTT tells REPS to switch paths | 9 |
| Both together always win | 12 |

## 7. Risks

- **Too much content.** Thirteen beats in 90 minutes is about 7 minutes each, with no slack. Stage 3 must cut or merge. First candidates: merge 3 with 4, and move most of 2 to prep, since Units 4–5 cover it.
- **Beat 1 may feel rigged.** It has to be fair: both groups get real traces, and the reveal shows them side by side.
- **Beats 4 and 6 lack our own data.** Beat 4 rests on REPS's result, 1400 → 799 µs [R Fig. 4]. Beat 6 needs a mid-run link failure, which the simulator does not support as is.

## 8. To approve

1. **Shape C**, with the same case opening and closing the lesson.
2. **"One witness or many"** as the central idea, under "bad path or too much load?"
3. **The dispatcher** as the single metaphor.
