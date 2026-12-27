import { useCallback, useState } from 'react';

let site = 'lesson';
const inMemory = new Map<string, string>();

/** Each page keeps its own progress, so a teacher's view never disturbs the student's. */
export function nameSite(name: string) { site = name; }

function read<T>(key: string, fallback: T): T {
  const name = `${site}/${key}`;
  let text = inMemory.get(name) ?? null;
  try {
    text ??= localStorage.getItem(name);
    return text === null ? fallback : (JSON.parse(text) as T);
  } catch {
    return fallback; // Saving is blocked, or the saved text is damaged. The lesson still works.
  }
}

function write(key: string, value: unknown) {
  const name = `${site}/${key}`, text = JSON.stringify(value);
  inMemory.set(name, text);
  try {
    localStorage.setItem(name, text);
  } catch { /* Kept in memory until the page closes. */ }
}

/** Like useState, but remembered in this browser. Nothing leaves the laptop. */
export function useSaved<T>(key: string, fallback: T): [T, (next: T | ((old: T) => T)) => void] {
  const [value, setValue] = useState(() => read(key, fallback));
  const set = useCallback((next: T | ((old: T) => T)) => setValue((old) => {
    const value = typeof next === 'function' ? (next as (old: T) => T)(old) : next;
    write(key, value);
    return value;
  }), [key]);
  return [value, set];
}

export function startOver() {
  inMemory.clear();
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(`${site}/`)) localStorage.removeItem(key);
  } catch { /* Nothing was saved. */ }
  location.reload();
}
