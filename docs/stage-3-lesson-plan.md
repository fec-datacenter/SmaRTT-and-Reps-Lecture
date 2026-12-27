# Stage 3: the lesson plan

Status: **approved**, then corrected in Stages 4 and 6 (marked below). Builds on the approved [Stage 2 narrative](stage-2-narrative.md). Tags: **[R]** REPS, **[S]** SMaRTT, **[U]** UE spec 1.1, **[H]** our simulator runs, **[I]** our interpretation.

> **Corrected in Stage 4.** Our first runs used the simulator's default, where about four clean packets share one ACK. The REPS paper mainly assumes one ACK per packet, so all numbers here now use that. Timings are unchanged. *Silence* now needs one extra switch: see [Stage 4 §2](stage-4-technology.md). *Two safety nets* has new evidence: see [Stage 6 §2](stage-6-review.md).

## 1. What testing the story changed

We ran every beat in the simulator to see whether students would see an effect. Three changes:

1. **One small network for the whole lesson.** 32 hosts, 4 leaves, 8 spines: 8 paths, small enough to draw completely. The story holds on it, so students learn one map once.
2. **Rate control runs quietly throughout Session 1.** Without it, spraying's weakness on a slow link is small (737 vs 673 µs). With it, the gap is clear (973 vs 673). We switch it off only for the cliffhanger, and say so.
3. **QuickAdapt loses its own beat.** In our incasts it did not change the finish time. It cuts *wasted packets*, and the per-trim cut already does most of that job. SMaRTT's own figure shows a finish-time gain only for messages smaller than one BDP [S Fig. 8]. It now shares a beat with the design flaw, where the two rules make one good argument.

### The numbers students will see

Slowest flow, median of 5 traffic patterns [H, [`lesson.csv`](../research/htsim/lesson.csv)]:

| Situation | ECMP | Spraying | REPS |
|---|---|---|---|
| Healthy network | 1991 µs | 675 µs | 672 µs |
| One spine at half speed | 2635 µs | 973 µs | **673 µs** |
| 16 → 1 incast | 2631 µs | 2638 µs | 2628 µs |

| 16 → 1 incast with REPS | Slowest flow | Resends per packet |
|---|---|---|
| Rate control off | 3203 µs | **14.8** |
| Rate control on | 2628 µs | **0.09** |

On a healthy network spraying and REPS tie. We show that openly: it sets up why REPS exists.

## 2. How the room works

- **The circle is the voting system.** Votes are by hand: point sideways for *move*, palm down for *slow down*. It is instant, visible to all, and cannot crash.
- **Neighbours hold different cases.** Alternate seats get case A or B. The first reveal is turning your laptop to the person beside you.
- **Rhythm of every block:** predict → act → see → say it to a neighbour. No stretch of teacher talk longer than 3 minutes.
- **Two teachers, two jobs.** The **lead** runs the story. The **second** plays the network, watches the circle for stuck students, and keeps the clock. Swap at the break. Both run the opening and the finale.

## 3. Session 1: Move (45 min)

| Time | Block (Stage 2 beats) | Students do | Lead / Second | They should be able to say |
|---|---|---|---|---|
| 0–3 | **Join** | Open the link, find their host on the map | Lead: the job ends when the *slowest* flow ends. Second: helps with laptops | – |
| 3–11 | **The case** (1) | Read their sender's feedback, vote *move* or *slow down*, apply it, watch the result, compare with a neighbour | Lead: runs the vote, gives no hints. Second: collects reasons aloud | "We saw the same thing and needed opposite answers" |
| 11–20 | **One road, every road** (2–4) | Predict, then switch ECMP → spraying. Then slow one spine and predict again | Lead: 1991 → 675, then 973. Second: "why didn't spraying notice?" | "Spraying uses every path but listens to none" |
| 20–31 | **Be REPS** (5) | Choose route cards by hand from returning ACKs. Goal: 12 clean cards in a row. Write the rule in one sentence, then run REPS | Lead: names the algorithm only after they have a rule. Second: hands out marks as "the network" | "Good card back: reuse it. Marked: drop it" |
| 31–38 | **Silence** (6) | ACKs now arrive in bundles of four, so REPS sometimes has to guess. A spine dies. Compare freezing on and off | Lead: "no answer is also an answer". Second: notes that freezing is in the paper, not in UE | "When paths go silent, stop guessing" |
| 38–42 | **Cliffhanger** (7) | 16 → 1 incast. The second mechanism, on all along, is switched off. Watch every card come back marked | Lead: 15 resends per packet. Then stop talking | "There is no better path to move to" |
| 42–45 | *Slack* | | | |

**On screen during the break:** *"You have the best path selection there is. What now?"*

## 4. Session 2: Slow down (45 min)

| Time | Block (Stage 2 beats) | Students do | Lead / Second | They should be able to say |
|---|---|---|---|---|
| 0–3 | **Recall** | Screens down. Tell a neighbour what REPS does with a marked card, and why that failed | Second: picks two pairs to repeat it aloud | – |
| 3–10 | **Two clocks** (8) | Scrub a queue filling and draining. Goal: find the moment ECN and delay disagree | Lead: courier's note vs. trip time | "ECN is fresh, delay is detailed" |
| 10–20 | **Four cases, one vote** (9–10) | Fill in the 2×2 with a neighbour, then compare with SMaRTT. Then: how many of 8 paths must go bad before the vote cuts the window? With one bad path it stays quiet, yet the job gets slower. Who shrank the window? | Lead: why "do nothing" is right. Second: argues for cutting on any ECN | "Wait: REPS moves first. Cut when the *average* is bad" |
| 20–30 | **Two safety nets** (11–12) | See the evidence, then argue: keep the trim cut or remove it? | Each teacher defends one side | "One rule helps in an incast and hurts on a slow link" |
| 30–39 | **Reopen the case** (13, 3D) | Three unlabelled networks. Read the pattern, vote, watch the outcome | Both, as in the opening | "Some → move. All → slow down. Silent → stop guessing" |
| 39–42 | **Exit** | Answer the exit question alone. Lead closes with what UE requires, suggests and omits | Second: collects answers by a show of hands | – |
| 42–45 | *Slack* | | | |

### The argument in "Two safety nets"

After a trim, two rules shrink the window. The *trim cut* removes one packet per trimmed packet. *QuickAdapt* sets the window to what actually got through. Evidence, with spraying and one ACK per packet [H]:

| | Incast: resends per packet | Spine at half speed: slowest flow |
|---|---|---|
| Both rules (as specified) | 0.09 | 973 µs |
| Trim cut removed | 0.15 | **746 µs** |
| QuickAdapt removed | 0.09 | 973 µs |
| Neither | **0.63** | 746 µs |

Either rule alone protects the incast. Only the trim cut hurts on the slow link, and only because spraying keeps using it: with REPS, all four rows take 673 µs. So why keep it? There is no single right answer: this is one small network, and we found no separate justification for it in the paper or the spec. A good answer names what the evidence does *not* cover.

### If we run late

Cut in this order. Never cut *The case*, *Be REPS* or *Reopen the case*.

1. Two safety nets: teachers show the table and take one argument each (saves 5 min).
2. Silence: demonstrate freezing instead of having students run it (saves 3 min).
3. Reopen the case: two networks instead of three (saves 3 min).

## 5. Preparation site (45 min, 1 hour at most)

It builds vocabulary and refreshes Units 4–6. **It must not reveal** REPS, the four cases, or that a collision and an incast look alike.

| Min | Step | Student does | Needed for |
|---|---|---|---|
| 5 | **The slowest flow wins** | Delay one flow and watch the whole training step wait | The number on screen all lesson |
| 8 | **One road** (recall) | Re-roll the ECMP hash until two flows collide | One road, every road |
| 9 | **Route cards** | Change a packet's entropy value, see its path change. See why spraying needs reordering | Be REPS |
| 11 | **What comes back** | Fill a queue: watch ECN, delay and trimming appear, one at a time | The case, Two clocks |
| 7 | **How many are out** | Adjust the window: too small idles the link, too large builds a queue | All of Session 2 |
| 5 | **Check yourself** | Five questions with explanations; a wrong answer links back to its step | Readiness |

- **Ungraded but useful:** the opening case uses ECN and delay at minute 3, so skipping prep is felt at once.
- **Safety net for those who skipped:** a one-screen glossary, always one click away in class.
- **Real length must be measured.** 45 minutes is an estimate, to be tested on someone outside the project.

## 6. Checking understanding

One quick question closes each main block. If roughly a third or more get it wrong, use the fix before moving on.

| After | Question | Answer | Fix |
|---|---|---|---|
| One road, every road | One of 8 spines drops to half speed. How does spraying change what it sends there? | It doesn't | Re-run and watch only that spine |
| Be REPS | Card 17 comes back marked. What does REPS know about the road? | Nothing, only that the card did badly just now | Show the same card for two senders |
| Silence | Why does REPS without freezing keep hitting a dead link? | Too few ACKs, empty box, random guesses | Step through the box emptying |
| Four cases | ECN set, delay low. Who acts? | REPS drops the card. The window stays | Show the two loops separately |
| The vote | 1 of 8 paths is badly delayed and nothing is trimmed. Does the window get cut? | Usually not: the average stays low | Move the slider together |

**Exit question:** *"Two of your 8 paths have gone silent, two come back marked, four are clean. What is happening, what will REPS do, and what will the window do?"*
Good answer: a path problem, probably a failure plus some congestion. REPS drops the marked cards and gets nothing back from the silent ones; with freezing it reuses known good cards. The window should mostly hold, unless losses start shrinking it.

## 7. Every objective is taught and checked

| Objective (Stage 2 §5) | Taught in | Checked by |
|---|---|---|
| 1. One path wastes capacity and hides the cause | The case; One road, every road | Neighbour comparison |
| 2. What spraying gains, where it fails | One road, every road | Question 1 |
| 3. What REPS remembers and doesn't know; freezing | Be REPS; Silence | Questions 2, 3 |
| 4. Why ECN and delay disagree | Two clocks | The 2×2 |
| 5. Why "do nothing" can be right | Four cases, one vote | Question 4 |
| 6. Why neither mechanism replaces the other | Cliffhanger; Two safety nets; Reopen the case | Final votes |
| 7. What UE requires, suggests and omits | Silence; Exit | Told, not tested |

## 8. Risks

- **Session 2 is the denser half.** The two 10-minute blocks each carry two ideas. Rehearse those first.
- **Beat 6 now has data.** Stage 4 added a mid-run failure to the simulator.
- **"Be REPS" is a design guess.** Whether students find the rule within 11 minutes needs a paper test before anything is built.
- **The class size is unknown.** The plan works from about 6 to 30 students. Above that, hand votes and neighbour talk need more time.

## 9. To approve

1. **The timetable**, including the order of cuts.
2. **QuickAdapt's smaller role**, with the claim "fewer wasted packets" instead of "faster finish".
3. **The prep plan**: 45 minutes, and what it must not reveal.
