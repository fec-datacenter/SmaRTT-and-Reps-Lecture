/**
 * The words the lead says aloud, one per block. Change them here only.
 * Pick short, common words with one spelling, and none that hints at the block.
 */
export const BLOCK_WORDS: Record<string, string> = {
  case: 'river',
  roads: 'candle',
  beReps: 'silver',
  silence: 'garden',
  cliffhanger: 'rocket',
  recall: 'pepper',
  clocks: 'castle',
  cases: 'orange',
  nets: 'winter',
  reopen: 'forest',
  exit: 'button',
};

/** What a word means. `from` is the block that introduces it, so the Words list never gives anything away. */
export const GLOSSARY: { story: string; term: string; meaning: string; from: string }[] = [
  { story: 'Route card', term: 'Entropy value (EV)', meaning: 'A number in each packet. Switches use it to pick the road. Two cards can lead to the same road, and the same card means a different road for another sender.', from: 'join' },
  { story: 'Road', term: 'Path', meaning: 'A way through the network, here through one of 8 spines.', from: 'join' },
  { story: 'Marked: “traffic was building behind me”', term: 'ECN mark', meaning: 'Set as the packet leaves a queue. Fresh news, but only yes or no.', from: 'join' },
  { story: 'How long the trip took', term: 'Delay', meaning: 'Says how bad it was, but it is older news.', from: 'join' },
  { story: 'Came back empty', term: 'Trimmed', meaning: 'A queue was full. The switch cut the payload and sent the header on.', from: 'join' },
  { story: 'Never came back', term: 'Lost', meaning: 'No report at all. The sender notices only after a timeout.', from: 'join' },
  { story: 'Couriers out at once', term: 'Congestion window', meaning: 'How much a sender may have in the network at one time.', from: 'join' },
  { story: 'Everyone delivers to one door', term: 'Incast', meaning: 'Many senders, one receiver.', from: 'join' },
  { story: 'One road per flow', term: 'ECMP', meaning: 'A hash picks one path for a whole flow. It does not look at load.', from: 'roads' },
  { story: 'Every road', term: 'Packet spraying', meaning: 'Each packet gets a random path.', from: 'roads' },
  { story: 'Keep the clean cards', term: 'REPS', meaning: 'Recycled Entropy Packet Spraying: reuse the cards that came back clean, forget the marked ones.', from: 'beReps' },
  { story: 'Reports in groups of four', term: 'ACK bundling', meaning: 'One report speaks for about four clean packets.', from: 'silence' },
  { story: 'Stop guessing', term: 'Freezing', meaning: 'After a timeout, REPS draws no new cards and goes round the known ones.', from: 'silence' },
  { story: 'The rules for how many couriers', term: 'SMaRTT', meaning: 'Rate control: it sets the congestion window from marks, delay and trims.', from: 'clocks' },
  { story: 'The standard version', term: 'NSCC', meaning: 'The version of SMaRTT that Ultra Ethernet standardised, also drawing on STrack.', from: 'clocks' },
  { story: '–', term: 'Ultra Ethernet (UE)', meaning: 'An open industry standard for AI and supercomputer networks.', from: 'silence' },
  { story: 'One courier less per empty one', term: 'Trim cut', meaning: 'Each trimmed packet takes one packet off the window.', from: 'nets' },
  { story: 'Send what actually got through', term: 'QuickAdapt', meaning: 'After heavy loss, set the window to what arrived in the last interval.', from: 'nets' },
];
