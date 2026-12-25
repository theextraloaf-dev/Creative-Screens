/* Scroll scripts run for every frame, but most of what they set is the same as the frame before. */

/** Wraps `write` so that it runs only when the value differs from the last one: what stands still costs the browser nothing. */
export function onChange<T>(write: (value: T) => void): (value: T) => void {
  let last: { value: T } | null = null;
  return (value) => {
    if (last && last.value === value) return;
    last = { value };
    write(value);
  };
}
