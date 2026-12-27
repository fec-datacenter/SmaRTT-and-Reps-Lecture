# Technical claims on screen

Every technical sentence the sites make, and what it rests on. Kinds: **paper**, **spec** (Ultra Ethernet 1.1), **HTSIM** (our simulator runs), **your run** (the browser model), **ours** (our interpretation or teaching idea).

Paper and specification sections were read in [Stage 1](stage-1-report.md). They were not read again while building. R = REPS v6, S = SMaRTT v4, U = UE 1.1.

## Class site

| Block | Claim | Source | Kind |
|---|---|---|---|
| Case | 1013 → 335 µs by moving, no gain by moving in the incast, and all other figures | `review.csv`, checked by a test | HTSIM |
| Case | Seven in ten come back empty; the rest are marked; both seats sound alike | `opening.test.ts` | your run |
| Case | One courier's road can't tell you what is wrong | – | ours |
| Roads | ECMP's hash never looks at load | Standard ECMP; course units 4–5 | – |
| Roads | 1991 / 675 / 973 µs | `lesson.csv` | HTSIM |
| Roads | Spraying sends the slow spine as much as before | Counted live in the run | your run |
| Card game | Clean: use the card once more. Marked: forget it. Nothing clean: draw at random | R §3 | paper |
| Card game | REPS never learns which road a card leads to; cards can share a road; the same card differs per sender | R §3 (the EV is hashed with the flow's addresses) | paper |
| Silence | One report for about four clean packets is called ACK bundling, and it leaves REPS short of clean cards | R §4.5.1 | paper |
| Silence | After a timeout, REPS stops drawing and goes round known cards (freezing) | R §3 | paper |
| Silence | One draw in eight hits the dead spine | 1 of 8 spines, random cards | ours |
| Silence | 1557 → 1020 µs | `failure.csv` | HTSIM |
| Silence | Freezing is in the paper; the UE standard does not mention it | U §3.6.16.5 leaves failures to the implementation | spec |
| Cliffhanger | 0.09 → 14.8 resends per packet; 2628 and 3203 µs | `lesson.csv` | HTSIM |
| Clocks | ECN is set as the packet leaves; delay is decided when it arrives | S §III, Fig. 4 | paper |
| Clocks | NSCC is UE's version of SMaRTT, also drawing on STrack | U §3.6.13 | spec |
| Cases | The four cases and their actions | S §III | paper |
| Cases | "No action" on a mark with low delay gives the load balancer time to act first | S §III-A | paper |
| Cases | REPS and SMaRTT never communicate | R Alg. 1 and the UE simulator's code | ours |
| Cases | One window for all paths; it cuts on the average delay | S §III | paper |
| Cases | "That works like a vote" | – | ours |
| Cases | 0, 0, 0, 3, 31, 53, 59, 72, 72% of flows cut; 973 against 737 µs | `review.csv` | HTSIM |
| Nets | Trim cut: one packet off the window per trimmed packet, without averaging | S Alg. 4; U §3.6.13 | paper, spec |
| Nets | QuickAdapt sets the window to what got through | S §III | paper |
| Nets | The table, and 673 µs in all four rows with REPS | `review.csv` | HTSIM |
| Nets | A bad road you keep using taxes the good ones; REPS avoids the tax by leaving | Follows from the two rows above | ours |
| Reopen | All results | `review.csv` | HTSIM |
| Reopen | The walls | `wall.test.ts`; simplified, and the screen says so | your run |
| Exit | UE requires NSCC | U §3.6.13 | spec |
| Exit | REPS is one of two example schemes; the choice is up to the implementer | U §3.6.16.4 | spec |
| Exit | The model answer | – | ours |

## Prep site

| Step | Claim | Source | Kind |
|---|---|---|---|
| 1 | A training step waits for its slowest flow | Common to both papers' motivation | paper |
| 2 | Two flows on one road get half each | Fair sharing, simplified | ours |
| 3 | Switches hash the entropy value to pick a path; spraying causes reordering | R §2–3 | paper |
| 4 | A full queue cuts the payload and forwards the header | Packet trimming, S §III; U §3.6 | paper, spec |
| 4 | A lost packet is noticed only by a timeout | R §3 | paper |
| 5 | One window's worth of data fills the link; more only waits | Bandwidth-delay product; course unit 6 | – |

All numbers in the prep site are made up to keep the pictures simple. They are not results.

## Limits, and where they are stated

- One small network, equal flows, 100 Gb/s, medians of five traffic patterns (two for *The case*): in the class site's *Words* list, under the table.
- The walls are simplified: under every wall.
- "Your run" can differ from the UE simulator. The largest gap on screen is *Keep guessing* in *Silence*: 1220 against 1557 µs.
