/* The hero's frames (hero.js). Files are fetched as the story gets near them and kept as they came, compressed; only the
   frames round the one on show are held decoded, since all of them at once would take more than a phone has. */
import { FRAMES, frameSrc } from '../../data/hero-frames.ts';
import { REACH, framesAround, nearestLoaded, nextToLoad } from '../../lib/hero-scroll.ts';

const AT_ONCE = 6;
const TRIES = 3;

/** `onReady` is called whenever another frame can be drawn; `onUnreadable` if the first to arrive can't be: the browser is
    too old for AVIF. */
export function reel(kind, onReady, onUnreadable) {
  let readable = false;
  const files = new Map();
  const bitmaps = new Map();
  const decoding = new Set();
  const asked = new Set();
  const failed = new Map();
  const abort = new AbortController();
  let around = 0;
  let wanted = new Set(framesAround(0, REACH, FRAMES));
  let active = 0;

  const decode = async (n) => {
    if (!files.has(n) || bitmaps.has(n) || decoding.has(n)) return;
    decoding.add(n);
    try {
      const bitmap = await createImageBitmap(files.get(n));
      if (abort.signal.aborted || !wanted.has(n)) { bitmap.close(); return; }
      bitmaps.set(n, bitmap);
      readable = true;
      onReady();
    } catch {
      files.delete(n); // a broken file: the nearest good frame stands in
      if (!readable && !abort.signal.aborted) onUnreadable();
    } finally { decoding.delete(n); }
  };
  const get = async (n) => {
    try {
      const res = await fetch(frameSrc(kind, n), { signal: abort.signal, priority: 'low' }); // after the pictures on show
      if (!res.ok) throw new Error(`frame ${n}: ${res.status}`);
      files.set(n, await res.blob());
      if (wanted.has(n)) decode(n);
    } catch {
      // the nearest frame that loaded stands in; the scroll asks for this one again, a few times at most
      const tries = (failed.get(n) ?? 0) + 1;
      failed.set(n, tries);
      if (tries < TRIES) { active--; asked.delete(n); return; }
    }
    active--;
    pump();
  };
  const pump = () => {
    while (active < AT_ONCE && !abort.signal.aborted) {
      const n = nextToLoad(around, (k) => asked.has(k), FRAMES);
      if (n < 0) return;
      asked.add(n);
      active++;
      get(n);
    }
  };
  pump();

  return {
    /** Fetch and decode round this frame (and hold on to `also`, for a loop), and let go of the rest. */
    aim(frame, also = []) {
      around = frame;
      wanted = new Set([...framesAround(frame, REACH, FRAMES), ...also]);
      for (const [n, bitmap] of bitmaps) if (!wanted.has(n)) { bitmap.close(); bitmaps.delete(n); }
      wanted.forEach(decode);
      pump();
    },
    /** The closest frame that can be drawn now, as [number, bitmap]; null when none is near enough. */
    at(frame) {
      const n = nearestLoaded(frame, (k) => bitmaps.has(k), FRAMES);
      return n < 0 ? null : [n, bitmaps.get(n)];
    },
    stop() {
      abort.abort();
      bitmaps.forEach((b) => b.close());
      bitmaps.clear();
      files.clear();
    },
  };
}
