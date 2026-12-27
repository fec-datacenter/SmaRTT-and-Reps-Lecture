# Stage 6: critical review

Status: **proposed**. We tried to break the plan from Stages 1–5. This page lists what broke, what we changed, and where the project stops. Tags: **[H]** HTSIM runs ([`review.csv`](../research/htsim/review.csv)), **[B]** browser model, **[I]** our judgement.

## 1. Verdict

**The story holds. Three of its demonstrations did not, and are now fixed.** The largest risk left is not technical: nobody outside the project has tried any of it.

## 2. What broke

### The wall was misleading

With 16 randomly dealt cards, a *healthy* network showed more bad rows than a slow spine: a median of 7 against 3 [B]. Several cards land on the same road by chance and crowd it. A student who read the wall correctly would have reached the wrong conclusion.

**Fix:** deal two cards per road, and let 20 of the 32 hosts send.

| Bad or silent rows, out of 16 (80% of senders) | Before | After |
|---|---|---|
| Healthy | 4–10 bad | **0** |
| Slow spine | 1–7 bad | **2 bad** |
| Dead spine | 0–5 silent | **2 silent** |
| Incast | 15–16 bad | **15–16 bad** |

This is a simplification, so the screen says it: "cards dealt evenly, half-busy network". We also show the healthy wall first, as a reference.

### Day 2 of the finale had no right answer

With one ACK per packet, "move" and "stop guessing" finish almost together when a spine dies: 721 and 738 µs [H].

**Fix:** on Day 2, reports come in groups of four, and the screen says so. Every day then has one clear winner:

| [H] | Move | Slow down | Stop guessing |
|---|---|---|---|
| Day 1, slow spine | **677 µs** | 1368 µs | same as move |
| Day 2, dead spine | 1557 µs | 8719 µs | **1020 µs** |
| Day 3, incast | 3203 µs, 14.8 resends | **2638 µs, 0.09 resends** | same as move |

*Move* is REPS. *Stop guessing* is REPS with freezing. *Slow down* is rate control over plain spraying. Days 1 and 3 switch on only the chosen mechanism; Day 2 keeps rate control on throughout, as in *Silence*.

### "Two safety nets" was built on a special case

It needed bundled ACKs and a spine at a quarter speed. The same flaw shows up in ordinary spraying, with the half-speed spine students already know:

| Slowest flow, one spine at half speed [H] | Spraying | REPS |
|---|---|---|
| Both rules, as specified | **973 µs** | 673 µs |
| Trim cut removed | **746 µs** | 673 µs |

In the incast, the results stay as before: either rule alone keeps resends at 0.09–0.15 per packet, and removing both gives 0.63.

**Fix:** use spraying. This is simpler and says more. The 973 µs is the number from Session 1, so the class finally learns where it came from. And it gives objective 6 its best evidence: **with one shared window, a bad road you keep using taxes all the good ones. REPS avoids the tax by leaving.**

It also gives *Four cases, one vote* a cliffhanger. With 1 bad road of 8, the vote never cuts any flow's window, yet the job gets slower. *So who shrank the window?*

## 3. The handoff's questions

| Question | Answer |
|---|---|
| **Is it overloaded?** | Session 2 was. The fix above removes a switch and a special case. *Silence* now starts with grouped reports already on, so it carries one idea, not two |
| **Are the visuals accurate?** | Now yes, within stated limits. The opening pair is confirmed in HTSIM: move 1013 → 335 µs in a collision, no gain in an incast |
| **Does every interaction serve an objective?** | Yes. *Two safety nets* was the weak one, and now serves objective 6 directly |
| **Is one hour of prep realistic?** | Unproven. We cap each step at 150 words and one activity. If a tester needs over 50 minutes, "Route cards" loses its reordering part |
| **Can students follow without the papers?** | Mostly. Three gaps, fixed below |
| **Does 3D add value?** | Only as the reveal. So the reveal must work in 2D first, and 3D is built last |
| **Will it run on their laptops?** | Unproven beyond one Chromium machine. This becomes the first thing we build and test |
| **What is overambitious?** | Building all 18 steps at full polish at once. See the build order in §5 |

**The three gaps for students who haven't read the papers:**

1. **The metaphor could hide the real thing.** A student might leave knowing couriers but not entropy values. *Rule:* the first time an idea is named, its real term appears beside it and stays there. Session 2 leads with the real terms.
2. **"Incast" is never introduced** before it is used. It goes into prep step 4 as a plain word: many senders, one receiver. That incast and collision feel the same stays hidden.
3. **SMaRTT, NSCC and QuickAdapt arrive unexplained.** Each gets one line on first use. NSCC is the version of SMaRTT that UE standardised.

## 4. Questions a sharp student will ask

The teachers need an honest answer ready for each.

- **"Rate control made it slower. Why use it?"** In our slow-spine runs with spraying it always costs time, even with all 8 spines slow (1397 vs 1235 µs [H]). What it buys is less waste: 0.02 resends per packet instead of 0.16. Our network has nobody else to hurt with that waste; a real one does [I]. In the incast it wins on both.
- **"So is the trim cut a mistake?"** We can't say. We tested one small network, and found no separate justification in the paper or the spec.
- **"Is freezing in Ultra Ethernet?"** No, only in the REPS paper.
- **"How many bad roads until the window drops?"** No single number. In our runs the vote first cuts any flow at 3 of 8, and at 8 of 8 it reaches 72% of flows.

## 5. Scope and build order

Each milestone leaves something that could be taught.

| # | Milestone | Done when |
|---|---|---|
| **0** | Device check: one page that runs the model and draws the network | It runs smoothly on 3–4 student laptops, Safari and Firefox included |
| **1** | Session 1, plain look | A teacher can run it start to finish |
| **2** | Session 2, with the finale in 2D | The full 90 minutes can be rehearsed |
| **3** | Prep site | An outsider finishes within 50 minutes |
| **4** | 3D reveal and visual polish | It adds to the 2D version in rehearsal; otherwise it is cut |

**Out of scope:** accounts, scores, tracking, a server, phones, Hebrew, a free-play sandbox, other network sizes, receiver-driven control (RCCC), and copying figures from the papers.

## 6. Three tests only people can do

None needs code. Do them before the build, or at least before milestone 1 is finished. Two or three friends who know networking are enough.

| Test | How | It fails if |
|---|---|---|
| **Be REPS** | 100 numbered cards, a hidden list of 4 bad roads out of 8, one person playing the network | Fewer than 2 of 3 find the rule in 8 minutes |
| **The wall** | Show [the three days](img/screen-finale.png) after a one-minute explanation of the symbols | They can't say "some, silent, all" within a minute |
| **The opening** | Read out both versions of the case | They guess the difference before the reveal |

## 7. Risks that remain

| Risk | What we do |
|---|---|
| Browser model drifts from HTSIM | Automatic comparison on every change |
| Browser model is weak when a spine dies (up to 28% off) | Quote HTSIM's numbers on screen; label the student's own run |
| *Be REPS* is too hard, or too easy | The card test; goal and number of bad roads are one-line settings |
| Session 2 runs long | Cut order from Stage 3; full rehearsal at milestone 2 |
| Classroom Wi-Fi fails | Everything loads once at the start; local copy on the teachers' laptops |

## 8. To approve

1. **The three fixes:** the wall, Day 2, and *Two safety nets* with spraying.
2. **The build order,** with the device check first and 3D last, cut if it adds nothing.
3. **The people tests,** which you and Ziv would run.
