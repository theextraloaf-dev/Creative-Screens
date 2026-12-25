/* When the home hero's pictures are fetched. Until a later scene's picture is due, hero.css keeps it from showing and so
   from loading: all at once, they would hold up the first one and each other. */

/** Fetches a scene's pictures now; done when each is in, or has failed. They share the line with the story's frames
    (hero-reel.js), unless the priority says they are needed first. */
export function fetchPictures(scene, { which = 'picture:not([data-rest])', priority = 'low' } = {}) {
  return Promise.all([...scene.querySelectorAll(which)].map((el) => {
    el.classList.add('is-due');
    const img = el.querySelector('img');
    if (img.loading === 'lazy') { // not asked for yet
      img.fetchPriority = priority;
      img.loading = 'eager';
    }
    return img.complete || new Promise((done) => { ['load', 'error'].forEach((end) => img.addEventListener(end, done, { once: true })); });
  }));
}

/** One scene after the other, in the order they are read. The sharp still that a scene rests on comes after the next
    scene's pictures, since the canvas stands in for it. */
export async function fetchInTurn(scenes) {
  for (const [i, scene] of scenes.entries()) {
    await fetchPictures(scene);
    if (i) await fetchPictures(scenes[i - 1], { which: '[data-rest]' });
  }
  await fetchPictures(scenes.at(-1), { which: '[data-rest]' });
}

/** For a page without the story: every picture may show, and loads as it comes near. */
export function holdNothingBack(root) {
  root.querySelectorAll('picture').forEach((el) => el.classList.add('is-due'));
}
