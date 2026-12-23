/* A steady identity for each line of a list, so a line stays open and keeps its upload while it is saved, renamed or moved. */
import { useRef, useState } from 'react';
import { move, removeAt } from '../lists.ts';

export function useKeys(count: number) {
  const next = useRef(count);
  const [keys, setKeys] = useState(() => Array.from({ length: count }, (_, i) => i));
  if (keys.length < count) setKeys([...keys, ...Array.from({ length: count - keys.length }, () => next.current++)]);
  else if (keys.length > count) setKeys(keys.slice(0, count));
  return { keys, moveKey: (from: number, to: number) => setKeys((k) => move(k, from, to)), dropKey: (i: number) => setKeys((k) => removeAt(k, i)) };
}
