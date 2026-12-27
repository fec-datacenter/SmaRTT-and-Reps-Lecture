import { BLOCK_WORDS } from '../data/words';

const plain = (word: string) => word.toLowerCase().replace(/[^\p{L}]/gu, '');

/** Which block does this word open? Returns -1 for an unknown word. */
export function blockFor(word: string, ids: string[]): number {
  const typed = plain(word);
  return typed ? ids.findIndex((id) => BLOCK_WORDS[id] !== undefined && plain(BLOCK_WORDS[id]) === typed) : -1;
}
