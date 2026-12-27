import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { BLOCKS } from '../../src/class/blocks';
import { blockFor } from '../../src/class/gate';
import { NOTES } from '../../src/data/teacherNotes';
import { BLOCK_WORDS, GLOSSARY } from '../../src/data/words';

const ids = BLOCKS.map((b) => b.id);

it('every block except the first has its own word, and teacher notes', () => {
  expect(Object.keys(BLOCK_WORDS)).toEqual(ids.slice(1));
  expect(new Set(Object.values(BLOCK_WORDS)).size).toBe(ids.length - 1);
  for (const id of ids) expect(NOTES[id], id).toBeDefined();
  for (const { from } of GLOSSARY) expect(ids).toContain(from);
});

it('TEACHING.md lists the same words', () => {
  const text = readFileSync(new URL('../../../TEACHING.md', import.meta.url), 'utf8');
  for (const word of Object.values(BLOCK_WORDS)) expect(text).toContain(`| ${word} |`);
});

it('ignores capitals and spaces', () => {
  expect(blockFor(' RI ver ', ids)).toBe(1);
  expect(blockFor('', ids)).toBe(-1);
  expect(blockFor('join', ids)).toBe(-1);
});
