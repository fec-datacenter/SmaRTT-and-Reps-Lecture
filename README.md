# SMaRTT and REPS lecture

Teaching unit on REPS, SMaRTT and Ultra Ethernet: a preparation site and a class site. [`PROJECT_BRIEF.md`](PROJECT_BRIEF.md) says what is being built and in which order. The code is in [`app/`](app). Teachers start with [`TEACHING.md`](TEACHING.md).

## Run it

Needs Node 22 or newer.

```bash
cd app && npm ci && npm run dev
```

All tests of the network model, including the comparison with the UE simulator (about a minute):

```bash
npm test
```

The pages in a real browser:

```bash
npx playwright install && npm run build && npm run test:e2e
```

## The reasoning behind it

- [Stage 1 report](docs/stage-1-report.md): what is worth teaching, checked against the papers, the UE spec and the simulator
- [Stage 2 narrative](docs/stage-2-narrative.md): the story of the two sessions
- [Stage 3 lesson plan](docs/stage-3-lesson-plan.md): timetable, prep and comprehension checks
- [Stage 4 technology](docs/stage-4-technology.md): what we build with, and what we tested first
- [Stage 5 experience](docs/stage-5-experience.md): both sites, screen by screen
- [Stage 6 review](docs/stage-6-review.md): what broke, what we fixed, and the build order
- [Claims](docs/claims.md): every technical sentence on screen, and its source
- [`research/htsim/`](research/htsim): the scripts and results behind the simulator tables
- [`research/browser-spike/`](research/browser-spike): throwaway browser model used to test feasibility, not product code
