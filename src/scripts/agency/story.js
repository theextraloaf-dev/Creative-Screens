/* The event story (EventStory.tsx): the stage sticks while the page scrolls, and each piece slides up over the last one.
   Without motion this never runs and the pieces show as a plain grid. */
import { storyAt } from '../../lib/story.ts';

export function story({ ScrollTrigger }) {
  const scene = document.querySelector('[data-story]');
  if (!scene) return () => {};
  const items = [...scene.querySelectorAll('[data-story-item]')];
  if (items.length < 2) return () => {};
  const bar = scene.querySelector('[data-story-bar]');
  const show = (progress) => {
    const { active, arrived } = storyAt(progress, items.length);
    items.forEach((el, i) => {
      el.style.setProperty('--in', arrived[i].toFixed(3));
      el.style.setProperty('--under', (arrived[i + 1] ?? 0).toFixed(3));
      el.classList.toggle('is-on', i === active);
    });
    bar?.style.setProperty('--p', progress.toFixed(3));
  };
  scene.style.setProperty('--pieces', String(items.length));
  scene.classList.add('is-live');
  const st = ScrollTrigger.create({ trigger: scene, start: 'top top', end: 'bottom bottom', onUpdate: (t) => show(t.progress) });
  show(st.progress);
  ScrollTrigger.refresh();
  return () => {
    st.kill();
    scene.classList.remove('is-live');
    scene.style.removeProperty('--pieces');
    items.forEach((el) => {
      el.classList.remove('is-on');
      el.style.removeProperty('--in');
      el.style.removeProperty('--under');
    });
  };
}
