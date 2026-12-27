# Stage 5: the two sites

Status: **approved**, then corrected in [Stage 6](stage-6-review.md): the wall, Day 2, *Two safety nets* and the opening numbers. Turns the [lesson plan](stage-3-lesson-plan.md) and [technology](stage-4-technology.md) into screens. The pictures are wireframes: they fix content and layout, not the final look.

## 1. What testing the screens changed

We tested the three riskiest activities in the browser model ([`activities.mjs`](../research/browser-spike/activities.mjs)), then checked the opening in HTSIM ([`review.csv`](../research/htsim/review.csv)):

| Activity | Result | Change |
|---|---|---|
| **The case.** Is the opening fair? | Yes. Both versions sound nearly identical: about 70% of couriers come back empty, all the rest marked, same delay | Use this 3-sender pair. Score it on **two** numbers (below) |
| **Be REPS.** Can a wrong rule win? | Rarely. Recycling clean cards always wins, typically after 20 couriers. Three wrong rules win 1%, 3% and 11% of the time | Goal is now 12 clean in a row, 4 of 8 roads are bad, and a card is unavailable while its courier is out |
| **Reopen the case.** Can students see the difference? | Not as planned: mixed together, bad and dead roads look like ordinary noise | Show **one row per card**, with cards dealt evenly over the roads. Bad roads become bad rows |

**The opening needs two scores.** In the incast, slowing down does not finish sooner, because the receiver's link is the limit. It stops the waste:

| | Collision: finish / resent per packet | Incast: finish / resent per packet |
|---|---|---|
| Do nothing | 1013 µs / 1.9 | 1013 µs / 2.0 |
| Move | **335 µs / 0.0** | 1014 µs / 2.0 |
| Slow down | 997 µs / 0.02 | **994 µs / 0.02** |

Showing only the finish time would make "slow down" look pointless. Each choice applies to all three senders, and the screen must say so. These figures are from HTSIM, where "move" means spraying.

## 2. Two sites, one kit

```mermaid
flowchart LR
  subgraph Kit["Shared kit"]
    E["Engine: the network model"]
    W["Wall: what one sender hears"]
    N["Network view: 2D, with 3D for the reveal"]
    P["Page frame: steps, words, saved progress"]
  end
  Kit --> A["Prep site: 6 steps, own link"]
  Kit --> B["Class site: 2 sessions, own link"]
```

The prep site never links to the class site or names what comes next.

**The wall is the lesson's signature picture.** One row per card, time running right. Students meet a single row in *The case*, build one by hand in *Be REPS*, and read sixteen at once in the finale. One picture, learned gradually.

| Meaning | Shape and colour |
|---|---|
| Clean | Teal circle |
| Marked | Orange triangle |
| Came back empty | Red cross |
| Never came back | Grey dash |

Shapes differ as well as colours, so it works for colour-blind students. These four mean the same thing on every screen of both sites.

## 3. Keeping 20 laptops together, with no server

- **Each block opens with a word** the lead says aloud: "the word is *harbour*". Typing it opens that block and everything before it, so latecomers catch up at once. It also protects the surprises.
- **Seats:** the teachers count A, B, A, B around the circle, and students tap their letter on joining.
- **Teacher view:** the same site at a separate address, with all blocks open, all words listed, a timer and the lead/second notes.
- **If a word fails:** a small "open anyway" link appears after two wrong tries.

The words only pace the class. Anyone who inspects the page can find them, and that's fine: nothing is graded.

## 4. Class site, screen by screen

### Session 1: Move

| Block | On screen | Student does | Then |
|---|---|---|---|
| **1. Join** | Map of the 32 hosts, their own lit up | Taps A or B | "The job ends when the slowest flow ends" |
| **2. The case** | One wall row, two buttons, two scores | Votes by hand, then taps | Scores fill in; turns laptop to a neighbour |
| **3. One road, every road** | Network, play and rewind, prediction beside it | Predicts, runs ECMP, spraying, then a slow spine | 1991 → 675 → 973 µs |
| **4. Be REPS** | Cards on the desk, cards on the road, streak counter | Plays by hand, writes the rule | The machine plays the same game |
| **5. Silence** | Network and card box | With reports in groups of four, kills a spine and compares freezing on and off | 1557 → 1020 µs |
| **6. Cliffhanger** | Network, resend counter | Switches rate control off | 15 resends per packet. Break question stays on screen |

![The case](img/screen-case.png)
![One road, every road](img/screen-network.png)
![Be REPS](img/screen-reps.png)

### Session 2: Slow down

| Block | On screen | Student does | Then |
|---|---|---|---|
| **1. Recall** | One question, nothing else | Closes the lid halfway, tells a neighbour | – |
| **2. Two clocks** | One queue; ECN and delay as two lines below it | Drags time to where the two disagree | Names the four combinations |
| **3. Four cases, one vote** | Empty 2×2, then a slider of bad roads (0–8) and the window | Fills the 2×2; finds where the vote starts cutting | One bad road: the vote is quiet, yet the job is slower. Who shrank the window? |
| **4. Two safety nets** | Incast and half-speed spine side by side, with spraying; two switches | Turns each rule off, picks a side | 973 → 746 µs. The teachers argue |
| **5. Reopen the case** | A healthy wall for reference, then three unlabelled ones | Votes on each: move, slow down or stop guessing | 3D reveal of each network |
| **6. Exit** | One pattern, one text box | Writes an answer, then compares with a model answer | What UE requires, suggests and omits |

![Three walls](img/screen-finale.png)
![The reveal](img/screen-reveal.png)

In the first picture, the walls are real model output. Day 1 is a slow spine, Day 2 a dead one, Day 3 an incast. The reveal is a hand-drawn sketch.

## 5. Prep site

| Step | On screen | Student does |
|---|---|---|
| **1. The slowest flow wins** | Four flows racing, one training step | Slows one flow, watches everyone wait |
| **2. One road** | Small network, two flows | Re-rolls the hash until they collide |
| **3. Route cards** | One sender, numbered cards | Changes the card, sees the road change; sprays and sees packets arrive out of order |
| **4. What comes back** | One queue and one wall row | Fills the queue until marks and empty returns appear, then cuts the link |
| **5. How many are out** | One link and a window slider | Finds the window that fills the link without a queue |
| **6. Check yourself** | Five questions | Wrong answers link back to the step that explains them |

- Every step shows its length and the time left. Progress is saved in the browser only.
- The four symbols are taught here, in step 4, so class time isn't spent on a legend.
- **Still hidden:** REPS, the four cases, "some or all", and that a collision and an incast sound alike.

## 6. Every objective has a screen

| Objective (Stage 2 §5) | Prepared in | Taught in | Shown by |
|---|---|---|---|
| 1. One path wastes capacity and hides the cause | Prep 2 | S1 blocks 2, 3 | Neighbour comparison |
| 2. What spraying gains, where it fails | Prep 3 | S1 block 3 | The prediction |
| 3. What REPS remembers and doesn't; freezing | Prep 3 | S1 blocks 4, 5 | The written rule |
| 4. Why ECN and delay disagree | Prep 4 | S2 block 2 | Finding the moment |
| 5. Why "do nothing" can be right | Prep 5 | S2 block 3 | The 2×2 |
| 6. Why neither replaces the other | – | S1 block 6, S2 blocks 4, 5 | The three votes |
| 7. What UE requires, suggests and omits | – | S1 block 5, S2 block 6 | Told, not tested |

A screen that serves no row here should be cut.

## 7. Rules for every screen

- **One question per screen,** with at most about 40 words before the student can act.
- **Predict before play.** Results stay hidden until a guess is made.
- **Same seed, same result** on every laptop, so neighbours can compare.
- **Quoted numbers come from HTSIM,** labelled "UE simulator". Numbers from the student's own run are labelled "your run" and may differ by a few percent.
- **Laptop first:** designed for 1280×650 and up, usable with keyboard only, and calmer motion for those who ask their system for it.
- **English only.** No accounts, no tracking, nothing sent anywhere.

**Left out on purpose:** live scoreboards, student accounts, phone version, free-play sandbox, Hebrew version.

## 8. Open points

- **The wall is simplified:** 16 cards dealt evenly and 20 hosts sending. Elsewhere the lesson uses 256 random cards and 32 hosts. The screen must say so. Its outcomes are quoted from the full network.
- **Day 2's wall** is drawn with one report per card; the real page must draw it with grouped reports.
- **The wall shows a sprayer's view,** because REPS leaves bad roads so fast that the pattern fades. That is worth saying aloud.
- **The *Be REPS* odds come from simulated players.** Real students still need the paper-card test.
- **Final visual style** is not designed yet.

## 9. To approve

1. **The wall** as the picture that ties the lesson together.
2. **Spoken words** to pace the class, instead of a server.
3. **Two scores in the opening:** finish time and waste.
