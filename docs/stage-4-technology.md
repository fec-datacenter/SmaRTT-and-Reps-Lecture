# Stage 4: visuals and technology

Status: **approved**. Corrected in Stage 6: *Two safety nets* no longer needs the "groups of four" switch. Builds on the [Stage 3 lesson plan](stage-3-lesson-plan.md). Tags: **[R]** REPS, **[S]** SMaRTT, **[U]** UE spec 1.1, **[H]** HTSIM runs, **[B]** our browser test, **[I]** our interpretation.

## 1. Recommendation

**Run a real simulation in each student's browser. No server, no recordings.**

We expected to replay recorded HTSIM traces. A throwaway test showed we don't need to: a small JavaScript model of the 32-host network agrees with HTSIM closely enough to teach from, and runs in under half a second here [B].

| Question | Result |
|---|---|
| Does it match HTSIM? | 71 of 78 cases within 7%. The other 7 are off by 11–28%, always in the right direction |
| Where is it off? | Random spraying with a badly slowed spine, and dead-spine runs where nothing protects the sender |
| How long does one run take? | About 0.4 s, or 1.6 s with the CPU slowed 4× |
| Can it draw smoothly? | 2D: 1.6 ms per frame, 13 ms with the CPU slowed 4×. 3D without any graphics card: 12 ms. The limit for 60 frames/s is 16.7 ms |

This was one server machine running Chromium. **Real student laptops, Firefox and Safari are untested.**

## 2. What the test taught us about the lesson

**How often the sender hears back decides a lot.** The REPS paper mainly assumes one ACK per packet. UE also allows bundling, 16 KB by default, or about four packets [U, `ACK_Gen_Trigger`]. With bundles, three of four sends have no returned card and must guess.

| REPS + NSCC, slowest flow [H] | One ACK per packet | Bundles of four |
|---|---|---|
| Spine at 25% speed | 677 µs | 984 µs |
| Spine dies, with freezing | 738 µs | **1020 µs** |
| Spine dies, without freezing | 721 µs | **1557 µs** |

- **Freezing matters only if REPS was guessing.** "Stop guessing" is a cure for guessing. With an ACK per packet it makes no clear difference.
- **With REPS, the design flaw in *Two safety nets* also needs bundling.** Otherwise REPS leaves the slow path before it costs anything. Stage 6 shows the flaw with spraying instead, which needs no switch.

So we add one switch, **"couriers report in groups of four"**, off by default. It is on during *Silence*, and on Day 2 of the finale. It costs about a minute, and it fits our main idea: fewer reports, fewer witnesses. ACK bundling was on our Stage 1 "leave out" list; this brings back that one sentence of it.

## 3. What 3D is for

We drew the same moment both ways, from the same simulation data:

| Collision, 2D | Collision, 3D | Incast, 3D |
|---|---|---|
| ![Collision in 2D](img/2d-collision.png) | ![Collision in 3D](img/3d-collision.png) | ![Incast in 3D](img/3d-incast.png) |

- **2D is better for working things out.** Every link is visible. In 3D, things hide behind each other.
- **3D is better for one glance.** Queues become towers: a collision is several towers high up, an incast is one tower beside a single host.

This corrects Stage 2, where we argued 3D was needed for hundreds of paths. We have 8. Its real job is **the reveal**: all lesson long, students sit in the dispatcher's windowless office and see only feedback. In the finale they vote first, then the walls come down. The hosts stand in a circle, like the class.

These are test renders, not a design proposal.

## 4. The stack

| Part | Choice | Why | Rejected |
|---|---|---|---|
| Simulation | Our own TypeScript model, in a background thread | Checked against HTSIM; same seed gives every laptop the same result | HTSIM in the browser (heavy, not built for it); recorded traces (students can't change anything) |
| Time | Compute the whole run, then play it | Lets students pause, rewind and compare two runs | Live stepping, except in *Be REPS*, where the student is the algorithm |
| 2D | Canvas for the network, SVG for diagrams and small charts | Fast enough by a wide margin | WebGL or PixiJS (not needed); D3 (we need little of it) |
| 3D | three.js, loaded only for the finale | Mature; whole test page is 144 KB compressed | A game engine (far too heavy) |
| Pages | React + TypeScript + Vite | Coding agents write it reliably; both sites share components | Plain HTML (too much shared state); Svelte (good, but agents mix its old and new syntax) |
| Hosting | Static files on GitHub Pages | Nothing to crash or pay for; same as the course's other sites | A backend: voting is by hand, prep is ungraded |
| AI while running | None | No keys, cost or surprises in class | – |

React and Svelte are both fine technically; that row is a judgement about building with agents **[I]**.

**HTSIM's role:** the referee. A saved set of its results becomes an automatic test, so later changes cannot quietly break the physics.

**Tools while building:** Codex or Claude Code, with a browser it can control (Playwright) to look at its own work. No other connectors are needed.

## 5. Feasibility of each feature

| Feature | Verdict | Note |
|---|---|---|
| The case, with different data per neighbour | Easy | Two seeded runs, chosen by seat (A/B) |
| ECMP ↔ spraying ↔ REPS, slow spine, incast | **Proven** [B] | All within 7% of HTSIM, except spraying with a spine at 25% (–13%). The lesson uses 50% (–5%) |
| Spine dies mid-run | **Proven** [B] | REPS with freezing matches (3%). Without freezing it understates the damage by 22% |
| Be REPS by hand | Easy to build | The risk is teaching, not technology: test with paper cards |
| Two clocks, the vote | Easy | Small single-idea models |
| Compare two runs side by side | Easy | Same seed, one change |
| 3D reveal | Feasible | Falls back to 2D if a laptop can't show 3D |
| Runs without internet once open | Feasible | Everything loads at the start; finale included |

## 6. Making sure it works in class

- **Automatic tests** on Chromium, Firefox and WebKit (Safari's engine), on Windows, macOS and Linux.
- **One real check** on 3–4 student laptops, including the oldest we can find, before class.
- **If a page fails:** neighbours share a screen; the instructors keep a local copy that runs without internet.
- **Model limits shown on screen,** in the spirit of Unit 8: one small network, equal flows, and rounded numbers. Exact figures shown to students come from HTSIM.

## 7. Risks

- **Wrong but convincing.** A browser model can drift from the truth. The HTSIM test is the guard and must not be skipped.
- **Seven weak cases.** Before building, either improve the model's timeout handling or avoid quoting its numbers there.
- **Same author on both sides.** I wrote the browser model after reading HTSIM's code, so the match shows it is a faithful copy, not that HTSIM itself is right.

## 8. To approve

1. **Architecture:** a live simulation in each browser, static hosting, no backend.
2. **3D as the reveal:** 2D for all the thinking, 3D for the final moment.
3. **The "groups of four" switch,** which *Silence* now depends on.
