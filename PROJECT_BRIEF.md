# Project brief: the REPS + SMaRTT lesson

You are the coding agent that builds this. Everything here was researched, tested and approved in six stages. Your job is to build it, not to redesign it.

**If documents disagree, this file wins.** The stage documents in [`docs/`](docs) hold the reasoning. Some of their "to approve" sections and wireframes are older than this file.

---

## 1. What we are building

Two websites for one university class on **REPS** (which path should a packet take?) and **SMaRTT** (how much should a sender send?), in the context of **Ultra Ethernet (UE)**.

| | Prep site | Class site |
|---|---|---|
| **When** | At home, before class | In class: 45 min, 10 min break, 45 min |
| **Who drives** | The student, alone | Two teachers. Every student works on their own laptop |
| **Length** | 45 min planned, 60 at most | 12 blocks, paced by the teachers |
| **Graded** | No | No |

Students sit in a circle, and already know ECMP, ECN and basic congestion control from earlier units.

**What success looks like.** A student leaves able to explain in their own words what both mechanisms do and why neither replaces the other. They do not need the pseudocode.

**The one idea.** Everything serves this:

> One witness can't tell you what's wrong. Many witnesses can.
> **Some** paths complain → move. **All** paths complain → slow down. Paths go **silent** → stop guessing.

**The rule for every design choice:** teach an engineering idea, never add spectacle for its own sake. The student must be able to see what happened in the network, what came back, which mechanism reacted, and what changed.

## 2. Before you write code

1. Read [`docs/stage-3-lesson-plan.md`](docs/stage-3-lesson-plan.md), [`docs/stage-5-experience.md`](docs/stage-5-experience.md) and [`docs/stage-6-review.md`](docs/stage-6-review.md). Skim the others.
2. Run the reference code. Node 22 or newer, nothing to install:

   ```bash
   node research/browser-spike/activities.mjs
   ```

   ```bash
   node research/browser-spike/check.mjs "^per-packet healthy"
   ```

3. Read the sources behind any claim you put on a screen (§11). If you find a contradiction, stop and report it. Don't quietly pick a side.

`research/browser-spike/` is a throwaway test. Its behaviour is your reference; its code style is not. Rewrite it cleanly.

## 3. The language of the lesson

The student is a **dispatcher** in a windowless office. They learn about the city only from couriers who return.

| In the story | Real term | Introduced in |
|---|---|---|
| Route card | Entropy value (EV) | Prep 3 |
| Road | Path, through one spine | Prep 2 |
| Marked: "traffic was building behind me" | ECN mark: fresh, but only yes/no | Prep 4 |
| How long the trip took | Delay: detailed, but older news | Prep 4 |
| Came back empty | Trimmed: the switch cut the payload and forwarded the header | Prep 4 |
| Never came back | Lost; noticed only by a timeout | Prep 4 |
| Couriers out at once | Congestion window | Prep 5 |
| Everyone delivers to one door | Incast | Prep 4 |
| Reports in groups of four | ACK bundling | Session 1, block 5 |
| Stop guessing | REPS freezing mode | Session 1, block 5 |

**Rules**
- When an idea is first named, show its real term beside it, and keep both from then on. Session 2 leads with the real terms.
- Explain each of these in one line on first use: REPS, SMaRTT, NSCC ("the version of SMaRTT that Ultra Ethernet standardised, also drawing on STrack"), QuickAdapt, UE.
- Say where the metaphor breaks: two cards can lead to the same road, and the same card means a different road for another sender.
- A **Words** button on every class screen opens this table, limited to terms already introduced.

### The wall

The wall shows what one sender hears: one row per card, time running right. Students meet a single row in the opening, produce their own in *Be REPS*, and read sixteen in the finale.

| Meaning | Symbol | Colour |
|---|---|---|
| Clean | Circle | Teal `#2f9e8f` |
| Marked | Triangle | Orange `#e8710a` |
| Came back empty | Cross | Red `#b3261e` |
| Never came back | Dash | Grey `#a9a59b` |

These four symbols and colours mean the same thing on every screen of both sites. Never use colour alone.

## 4. The class site

### How the class stays together

There is no server. Each block opens with a **word** the lead teacher says aloud. Typing it opens that block and every block before it, so latecomers catch up. After two wrong tries, show a small "open anyway" link. *Join* needs no word. Keep all words in one file; ignore upper/lower case and spaces.

The **teacher view** is the same site at a separate address (`/teach/`), with all blocks open, the words listed, a timer against the plan, and the lead and second teacher's notes from Stage 3. Students' pages never link to it. It is not secret, only unadvertised: this repository is public.

Students choose seat **A** or **B** when they join, as the teachers count around the circle. If someone skips this, use A.

### Session 1: Move

| Min | Block | What the student does | Settings | What must come out |
|---|---|---|---|---|
| 0–3 | **1. Join** | Taps A or B; sees their host light up on the map | – | "The job ends when the slowest flow ends" |
| 3–11 | **2. The case** | Reads one wall row, votes by hand, taps *Move* or *Slow down*, compares with a neighbour | 3 senders in one rack, 4 MB each, one road per flow. **A:** three receivers, all flows on one spine. **B:** one receiver. No rate control until *Slow down* | Two scores, before and after: finish time and resends per packet. Then: "turn your laptop to the person next to you" |
| 11–20 | **3. One road, every road** | Predicts, then runs ECMP, spraying, and spraying with one spine at half speed | Default network, rate control on | 1991 → 675 → 973 µs |
| 20–31 | **4. Be REPS** | Plays by hand (rules below), writes the rule in one sentence, then watches the machine play the same game | A small separate game, no network model | The name REPS appears only **after** they write a rule |
| 31–38 | **5. Silence** | Kills a spine at 100 µs, compares freezing on and off | REPS, rate control on, **reports in groups of four** | 1557 → 1020 µs |
| 38–42 | **6. Cliffhanger** | Starts a 16 → 1 incast, then switches rate control off | REPS, one report per packet | 14.8 resends per packet. Then only this question stays on screen: *"You have the best path selection there is. What now?"* |

In *The case*, each choice applies to all three senders; say so on screen. *Move* gives each of the three flows its own spine, in A and in B. The test version can't do this yet: give the engine a way to pin a flow to a spine. (The quoted *Move* results come from spraying. In A, three separate roads gave the same 334 µs in HTSIM.)

**Be REPS, exactly**
- 100 cards, each secretly tied to one of 8 roads. 4 roads are bad.
- 4 couriers are out at once. A card travels with its courier and can't be reused until it returns.
- Couriers return in the order they left. Bad road: marked. Good road: clean.
- The student picks a returned card or draws a random new one.
- After the 20th return, one bad road becomes good and one good road becomes bad.
- Goal: 12 clean in a row. After 60 returns, offer a hint or another try.
- The machine recycles clean cards, drops marked ones, and draws when it has nothing clean.
- Put the goal, the number of bad roads and the number of couriers in one settings file. The card test (§9) may change them.

### Session 2: Slow down

| Min | Block | What the student does | Settings | What must come out |
|---|---|---|---|---|
| 0–3 | **1. Recall** | Lowers the lid, tells a neighbour what REPS does with a marked card and why that failed | One question on screen | – |
| 3–10 | **2. Two clocks** | Drags time across one queue filling and draining; finds where ECN and delay disagree | Below | All four combinations appear, in order |
| 10–20 | **3. Four cases, one vote** | Fills an empty 2×2, compares with SMaRTT. Then moves a slider: 0–8 bad roads | Spraying, bad roads at half speed | With 1 bad road the vote is quiet, yet the job is slower. *Who shrank the window?* |
| 20–30 | **4. Two safety nets** | Switches off the trim cut and QuickAdapt, one at a time; picks a side | Spraying: 16 → 1 incast beside one half-speed spine | The table below. The teachers argue both sides |
| 30–39 | **5. Reopen the case** | Sees a healthy wall, then three unlabelled ones. Votes on each, then sees the network revealed | Below | Some → move, all → slow down, silent → stop guessing |
| 39–42 | **6. Exit** | Answers one question alone, then compares with a model answer | – | What UE requires, suggests and omits |

The other minutes in each session are slack. Keep them.

**Two clocks, exactly.** One queue. One packet leaves per tick; two arrive per tick for 30 ticks, then one every second tick. A packet is marked if **more than 12** still wait when it *leaves*. It is late if it *found* 21 or more. With a lower marking limit, "no mark but late" never appears and the block fails.

**The 2×2**

| | Delay low | Delay high |
|---|---|---|
| **No mark** | Clear: grow | Queue just drained: grow gently |
| **Mark** | Queue starting: **leave the window alone**, REPS moves first | Really congested: cut, if the *average* delay is high |

Show REPS and SMaRTT as **two separate loops reading the same bit**. They never talk to each other.

**Reopen the case, exactly.** Each wall shows one sender spraying 16 cards, dealt evenly (two per road), with rate control on. 20 hosts send (the first five of each rack), except on Day 3, where the 16 incast senders do. Show what arrives from 100 µs onward; on Day 2 the spine is dead from the start.

| | Wall settings | Best choice | Quoted results |
|---|---|---|---|
| **Healthy** (reference) | – | – | All rows clean |
| **Day 1** | One spine at a quarter speed | Move | Move 677 µs, slow down 1368 µs |
| **Day 2** | One spine dead, reports in groups of four; say so on screen | Stop guessing | Move 1557, slow down 8719, stop guessing 1020 µs |
| **Day 3** | 16 → 1 incast | Slow down | Move 3203 µs and 14.8 resends, slow down 2638 µs and 0.09 |

On Days 1 and 3, *stop guessing* gives the same result as *move*. Under the walls, write: "Simplified: cards dealt evenly, half-busy network. Results come from the full network."

**The reveal.** After the vote, the network appears in 3D, driven by the same run: hosts in a circle like the class, spines above, queues as towers. Day 1 shows a tower at one spine, Day 3 a tower beside one host. Day 2 has no tower: show the dead spine dark. Build it in 2D first (§8). 3D must never be needed to understand the answer.

**Exit question.** *"Two of your 8 paths have gone silent, two come back marked, four are clean. What is happening, what will REPS do, and what will the window do?"*
Model answer: a path problem, probably a failure plus some congestion. REPS drops the marked cards and hears nothing from the silent ones; with freezing it reuses known good cards. The window should mostly hold, unless losses start shrinking it.

**What UE requires, suggests and omits.** Requires: NSCC. Suggests: REPS, as one of two example schemes; the choice is left to the implementer. Omits: freezing, which is only in the REPS paper.

**Quick checks.** Show the five questions and fixes from Stage 3 §6 at the end of the matching blocks. Students answer by hand vote; nothing is stored.

## 5. The prep site

| Min | Step | What the student does | Done when |
|---|---|---|---|
| 5 | **1. The slowest flow wins** | Delays one of four flows | They see the whole step wait |
| 8 | **2. One road** | Re-rolls ECMP's hash for two flows | The flows collide while other roads sit idle |
| 9 | **3. Route cards** | Changes a packet's card; then sprays | The road changes, and packets arrive out of order |
| 11 | **4. What comes back** | Fills a queue, then cuts the link. Meets incast as "many senders, one receiver" | All four symbols have appeared |
| 7 | **5. How many are out** | Moves a window slider on one link | They find the smallest window that fills the link |
| 5 | **6. Check yourself** | Five questions | Each wrong answer links back to its step |

- At most 150 words and one activity per step. Show the step's length and the time left.
- Save progress in the browser only. The site must still work if saving is blocked.
- **It must not reveal** REPS, the four cases, the "some or all" idea, or that a collision and an incast sound alike. It never links to the class site or mentions what comes next.

**The five questions**

| Question | Answer | Step |
|---|---|---|
| Eight flows; seven finish in 600 µs, one in 2000. When does the step end? | 2000 µs | 1 |
| Two flows share a road while others are idle. Will ECMP move one? | No. The hash doesn't look at load | 2 |
| You change a packet's card. What do you know about its new road? | Only that it *may* differ | 3 |
| A courier comes back empty. What happened? | A queue was full. The switch cut the payload and sent the header on, so you find out quickly | 4 |
| Your window is twice what the link needs. What do you gain? | Nothing: same speed, longer queue | 5 |

## 6. Numbers

Two kinds of number appear on screen. Never mix them.

- **"UE simulator":** quoted results from HTSIM. Store them in one data file, copied from the CSV files named below.
- **"Your run":** what the student's own browser just calculated. It may differ by a few percent.

| Quoted result | Value | Source in `research/htsim/` |
|---|---|---|
| Healthy: ECMP / spraying / REPS | 1991 / 675 / 672 µs | `lesson.csv` |
| One spine at half speed: ECMP / spraying / REPS | 2635 / 973 / 673 µs | `lesson.csv` |
| Dead spine, groups of four: without / with freezing | 1557 / 1020 µs | `failure.csv` |
| Incast, REPS: rate control off / on | 14.8 / 0.09 resends per packet; 3203 / 2628 µs | `lesson.csv` |
| Flows cut by the vote, 0 to 8 bad roads | 0, 0, 0, 3, 31, 53, 59, 72, 72% | `review.csv` |
| Slowest flow at 1 bad road, rate control off / on | 737 / 973 µs | `review.csv` |

**The case** (finish time / resends per packet, `review.csv`)

| | A: collision | B: incast |
|---|---|---|
| Do nothing | 1013 µs / 1.9 | 1013 µs / 2.0 |
| Move | 335 µs / 0.0 | 1014 µs / 2.0 |
| Slow down | 997 µs / 0.02 | 994 µs / 0.02 |

**Two safety nets** (`review.csv`)

| Rules on | Incast: resends per packet | Half-speed spine: slowest flow |
|---|---|---|
| Both, as specified | 0.09 | 973 µs |
| Without the trim cut | 0.15 | 746 µs |
| Without QuickAdapt | 0.09 | 973 µs |
| Neither | 0.63 | 746 µs |

With REPS instead of spraying, all four rows take 673 µs. Show that too: a bad road you keep using taxes the good ones, and REPS avoids the tax by leaving.

**Limits to state in the site:** one small network, equal flows, 100 Gb/s, medians of five traffic patterns (two for *The case*). The results show directions, not exact ratios. Never present them as results from the papers.

**Don't use** REPS's "100×" headline. Don't claim a published result for REPS and SMaRTT together under link failure; there isn't one.

## 7. Technology

| Part | Use |
|---|---|
| Language and pages | TypeScript (strict), React, Vite. One project, three pages: `/prep/`, `/class/`, `/teach/` |
| Network drawing | Canvas 2D |
| Diagrams and small charts | SVG, written by hand |
| 3D | three.js, used directly |
| Tests | Vitest for the model, Playwright for the sites |
| Hosting | GitHub Pages, static files |

Use current stable versions and commit the lockfile. **Do not add** a server, accounts, analytics, cookies, AI calls, a UI kit, a state library, D3, or fonts and scripts loaded from other sites. If you believe you need one, ask first.

Suggested layout:

```text
app/
  src/engine/    network model, no drawing and no React
  src/kit/       wall, network view, page frame, words, saved progress
  src/prep/  src/class/  src/teach/
  src/data/      quoted numbers, words, settings, teacher notes
  tests/
```

### The network model

- 32 hosts, 4 leaves, 8 spines, 100 Gb/s links, 1 µs per hop. Constants are at the top of `research/browser-spike/sim.mjs`.
- It is a pure function: same settings and seed, same result, on every machine. No `Math.random`, no clock.
- It runs in a Web Worker and calculates the **whole run first**; the page then plays it. This is what makes pause, rewind and side-by-side comparison simple.
- Keep every switch the test version has: load balancer, rate control, slow and dead spines, ACK bundling, freezing, trim cut, QuickAdapt, even dealing.
- Default traffic is `research/htsim/traffic/perm_4.cm` and `incast_4.cm` with seed 4. Of the five patterns, it comes closest to the quoted numbers overall.
- The browser must not download logs or traces.

### The agreement test

This is the most important test in the project. A model that looks convincing and is wrong would teach the wrong thing.

- Port `research/browser-spike/check.mjs` into the test suite. It needs no HTSIM: traffic and expected results are in the repository.
- Today, 101 of 108 cases are within 7% of HTSIM. **Every one of those must stay within 7%.**
- The seven exceptions may improve but not get worse: spraying with a quarter-speed spine and both rules or no QuickAdapt (−11 to −13%, four cases), and a dead spine with spraying (−23%, −28%) or with REPS, bundled ACKs and no freezing (−22%).
- Port `activities.mjs` too: the opening sounds alike in A and B; only the right rule wins *Be REPS*; the walls show 0, 2 bad, 2 silent and 15–16 bad rows; all four combinations appear in *Two clocks*.
- **Never loosen a limit to make a test pass.** Stop and report.

## 8. Build order

Work in this order. **Stop after each milestone,** publish it, and ask the teachers to try it before you continue.

| # | Build | Done when |
|---|---|---|
| **0** | Project, automatic tests, publishing, the network model, and one page that runs and draws it | The agreement test passes, and the page runs smoothly on 3–4 real student laptops, Safari and Firefox included |
| **1** | Session 1 and the teacher view, plain look | A teacher can run it from start to finish |
| **2** | Session 2, with the reveal in 2D | All 90 minutes can be rehearsed |
| **3** | Prep site | Someone outside the project finishes within 50 minutes |
| **4** | Visual design, then the 3D reveal | The teachers prefer it to the 2D version in rehearsal. If not, 3D is cut |

For milestones 0–3, follow the wireframes in `docs/img/screen-*.png` for content and layout, not for style. Correct them where this file differs. At the start of milestone 4, show two visual directions and let the teachers choose.

If time runs short, cut from the bottom. Never cut *The case*, *Be REPS* or *Reopen the case*.

## 9. What only people can do

Ask for these results; don't invent them.

| Who | What | Needed by |
|---|---|---|
| Teachers | Card test of *Be REPS*, reading the wall, and the opening case ([Stage 6 §6](docs/stage-6-review.md)) | End of milestone 1 |
| Teachers | In the repository settings, set GitHub Pages to publish from GitHub Actions | Milestone 0 |
| Teachers | Class size, date, and the oldest laptop in the room | Milestone 0 |
| Teachers | A full rehearsal with a clock | After milestone 2 |
| An outsider | Prep, timed | Milestone 3 |

## 10. Quality bar

**Every screen**
- One question at a time, and about 40 words at most before the student can act.
- Predict before play: results stay hidden until the student commits to a guess.
- Something changes on screen within 0.1 s of every click. Show progress if a run takes longer than 0.3 s.
- If something fails, say what happened and offer a way on. Never a blank page.
- English only, in short sentences: most readers are not native speakers.

**Accessibility:** fully usable by keyboard, visible focus, text contrast of at least 4.5:1, and a text summary for every drawing. Respect the system's reduced-motion setting.

**Speed and size**
- Works from 1280×650 upward, at 100% and 125% zoom.
- With the CPU slowed 4×: a default run takes under 2 s, and animation stays at 30 frames per second or better.
- Under 1 MB compressed for the whole class site, 3D included.
- After the first load, the class site keeps working with the network off. That means loading the 3D part quietly in the background, before it is needed.

**Automatic tests, on every change**
- The agreement and activity tests from §7.
- Both sites from start to finish, on Chromium, Firefox and WebKit; Windows, macOS and Linux each covered at least once.
- Wrong word, right word, late joiner, reload in the middle, storage blocked, no 3D support, network off after loading.
- No request to any other site.
- Prep's pages never contain the words REPS, SMaRTT, NSCC (the web address may), or a link to the class or teacher pages.

Look at the pages yourself in a real browser, too. Passing tests don't show that a screen is confusing. WebKit in tests is close to Safari but not the same, so milestone 0 includes a real Mac.

## 11. Sources, and how to use them

| Source | Use it for |
|---|---|
| REPS v6, [arXiv 2407.21625](https://arxiv.org/abs/2407.21625) | §3 mechanism and freezing; Fig. 4 uneven links; §4.5.1 ACK bundling |
| SMaRTT v4, [arXiv 2404.01630](https://arxiv.org/abs/2404.01630) | §III signals, the four cases, one shared window; Fig. 4 ECN against delay |
| Ultra Ethernet Specification 1.1, from [ultraethernet.org](https://ultraethernet.org) | §3.6.13 NSCC; §3.6.16.4–5 example load balancers and failures |
| [uet-htsim](https://github.com/ultraethernet/uet-htsim) at commit `65ea315` | The reference simulator |
| [`docs/stage-1-report.md`](docs/stage-1-report.md) | Where the papers, the specification and the simulator disagree |

- Check every technical sentence on a screen against its source. Keep a list in `docs/claims.md`: the sentence, the source and section, and whether it is a paper, the specification, our simulation, or our interpretation.
- "Witnesses", the dispatcher and the wall are **our** teaching ideas. Never credit them to the papers.
- Don't copy figures from the papers. Redraw the idea.
- To rebuild the HTSIM results, follow [`research/htsim/README.md`](research/htsim/README.md). You don't need this to build the sites.

**Mistakes this project already made. Don't repeat them:**
1. HTSIM bundles about four clean packets per ACK unless told otherwise. That changed our results until we fixed it.
2. A 16-card wall with randomly dealt cards makes a healthy network look worse than a broken one.
3. Finish time alone makes *Slow down* look useless in an incast. Always show resends beside it.
4. With one ACK per packet, freezing makes no clear difference. Any screen about freezing needs groups of four.

## 12. Publishing

- GitHub Actions runs all tests on every push, and publishes to GitHub Pages only from the main branch and only if they pass.
- Set Vite's base path for a project page, and open the published links to check them after each deployment.
- The root address shows a plain title page, with no link to the class or teacher pages.
- Publish only the built sites, never `docs/` or `research/`.
- Include a short `TEACHING.md`: the three links, the words, how to run the built site from a teacher's laptop without internet, and what to do if a page fails in class.
- Work on a branch and open a pull request for each milestone. Never push straight to main.

## 13. Out of scope

Accounts, scores, live dashboards, analytics, phones, Hebrew, a free-play sandbox, other network sizes, mathematical proofs, pseudocode, and receiver-driven control (RCCC).

## 14. Finished means

- [ ] Milestones 0–3 are complete and the teachers have accepted each one. Milestone 4 is accepted, or 3D is cut on purpose.
- [ ] Every test in §7 and §10 passes on the published version.
- [ ] Every number on screen is labelled and matches §6.
- [ ] `docs/claims.md` covers every technical sentence.
- [ ] Both sites were used on real Windows, macOS and Linux laptops.
- [ ] The teachers rehearsed the full 90 minutes, and an outsider finished prep within an hour.
- [ ] `TEACHING.md` lets a teacher run the class without you.
- [ ] Anything untested or uncertain is written down, not hidden.
