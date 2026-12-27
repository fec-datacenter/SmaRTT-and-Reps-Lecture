/** What the lead and the second teacher do in each block, from the approved lesson plan. */
export const NOTES: Record<string, { lead: string; second: string; say: string; ifLate?: string }> = {
  join: { lead: 'The job ends when the slowest flow ends.', second: 'Count A, B, A, B around the circle. Help with laptops.', say: '' },
  case: { lead: 'Run the hand vote: sideways for move, palm down for slow down. Give no hints. The two seats have different networks; don’t say so before they compare.', second: 'Collect reasons aloud.', say: 'We saw the same thing and needed opposite answers.' },
  roads: { lead: '1991 → 675, then 973 µs.', second: 'Ask: why didn’t spraying notice?', say: 'Spraying uses every path but listens to none.' },
  beReps: { lead: 'This is “Be REPS”. Name the algorithm only after they have written a rule.', second: 'Watch the circle for stuck students. After 60 returns they can ask for a hint.', say: 'Good card back: reuse it. Marked: drop it.' },
  silence: { lead: 'No answer is also an answer. 1557 → 1020 µs.', second: 'Freezing is in the paper, not in UE.', say: 'When paths go silent, stop guessing.', ifLate: 'Second cut: demonstrate freezing instead of having students run it (saves 3 min).' },
  cliffhanger: { lead: '15 resends per packet. Then stop talking. Leave the question on screen for the break.', second: 'Keep the clock. Swap roles after the break.', say: 'There is no better path to move to.' },
  recall: { lead: 'Screens down.', second: 'Pick two pairs to repeat it aloud.', say: '' },
  clocks: { lead: 'The courier’s note against the trip time.', second: 'Help those who can’t find “no mark, but late”: it is just after the queue starts to drain.', say: 'ECN is fresh, delay is detailed.' },
  cases: { lead: 'Why “leave it alone” is right.', second: 'Argue for cutting on any mark.', say: 'Wait: REPS moves first. Cut when the average is bad.' },
  nets: { lead: 'Defend one side. There is no single right answer.', second: 'Defend the other side. A good answer names what the evidence does not cover.', say: 'One rule helps in an incast and hurts on a slow link.', ifLate: 'First cut: show the table and take one argument each (saves 5 min).' },
  reopen: { lead: 'Run the three votes, as in the opening.', second: 'Ask one student per day: what did you see in the wall?', say: 'Some → move. All → slow down. Silent → stop guessing.', ifLate: 'Third cut: two networks instead of three (saves 3 min).' },
  exit: { lead: 'Close with what UE requires, suggests and omits.', second: 'Collect answers by a show of hands.', say: '' },
};

/** Questions a sharp student will ask. */
export const HARD_QUESTIONS: [string, string][] = [
  ['Rate control made it slower. Why use it?', 'With spraying and slow spines it always cost time in our runs, even with all 8 slow (1397 against 1235 µs). It buys less waste: 0.02 resends per packet instead of 0.16. Our network has nobody else to hurt with that waste; a real one does. In the incast it wins on both.'],
  ['So is the trim cut a mistake?', 'We can’t say. We tested one small network, and found no separate justification in the paper or the specification.'],
  ['Is freezing in Ultra Ethernet?', 'No, only in the REPS paper.'],
  ['How many bad roads until the window drops?', 'No single number. In our runs the vote first cuts some flows at 3 of 8. At 8 of 8 it has cut 72% of them.'],
];
