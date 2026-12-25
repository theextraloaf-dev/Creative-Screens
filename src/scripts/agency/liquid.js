import {
  LinearSRGBColorSpace, Mesh, NoColorSpace, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Texture, Vector2,
  WebGLRenderer,
} from 'three';

/* The liquid photos ([data-liquid]: the job pictures in "Selected work", the About picture).
   Each picture is drawn by a shader into a small canvas laid over its <img>, so the frame's own markup (the "Sample"
   tag, the lightbox button) stays on top and untouched:
   - it fills its frame from the bottom with a wavy liquid edge (a thin lime crest) as it scrolls into view, settling
     from a slight zoom; tied to the scroll position, so it plays back as the page scrolls up;
   - it bends like a sheet with the page's scroll speed and sways with the slider's swipe, splitting its colours a
     little at speed;
   - a pointer over it sends ripples out from under the cursor.
   One shared WebGL renderer (one context for the whole page) draws each picture on screen in turn and copies it into
   that picture's canvas. Nothing is drawn while nothing moves. Without WebGL, or with data saving on, the plain
   pictures stay; without motion this file is never loaded (motion.js). */

const LIME = [0.733, 0.831, 0.251];

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec2 uTexSize;
  uniform vec2 uRes;
  uniform vec2 uMouse;
  uniform vec2 uVel;
  uniform float uTime;
  uniform float uHover;
  uniform float uReveal;
  uniform vec3 uLime;
  varying vec2 vUv;

  // object-fit: cover
  vec2 cover(vec2 uv) {
    float rs = uRes.x / uRes.y;
    float ri = uTexSize.x / uTexSize.y;
    vec2 s = rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0);
    return (uv - 0.5) * s + 0.5;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uRes.x / uRes.y;
    float rest = 1.0 - uReveal;

    // the liquid edge rising from the bottom (uv.y runs 0 at the bottom to 1 at the top)
    float wave = sin(uv.x * 6.5 + uTime * 1.7) * 0.06 + sin(uv.x * 13.0 - uTime * 2.4) * 0.025;
    float front = uv.y - (uReveal * 1.3 - 0.15 + wave * min(1.0, rest * 2.5));
    float mask = 1.0 - smoothstep(-0.035, 0.0, front);
    float near = exp(-abs(front) * 12.0) * rest;
    uv.y -= near * 0.07;
    uv = (uv - 0.5) * (1.0 - 0.16 * rest) + 0.5;

    // the sheet bends with the page's scroll speed and sways with the slider's swipe
    uv.y += uVel.y * 0.1 * sin(vUv.x * 3.14159);
    uv.x += uVel.x * 0.07 * sin(vUv.y * 3.14159);

    // ripples from under the pointer, and a slight lens there
    vec2 p = (vUv - uMouse) * vec2(aspect, 1.0);
    float r = length(p);
    float ripple = sin(r * 36.0 - uTime * 5.5) * exp(-r * 5.0) * 0.016 * uHover;
    if (r > 0.0001) uv += (p / r) * ripple / vec2(aspect, 1.0);
    uv = (uv - uMouse) * (1.0 - 0.07 * uHover * exp(-r * 3.0)) + uMouse;

    // colours split a little with speed and along the rising edge
    float split = (abs(uVel.x) + abs(uVel.y)) * 0.014 + near * 0.025;
    vec3 col = vec3(
      texture2D(uTex, cover(uv + vec2(0.0, split))).r,
      texture2D(uTex, cover(uv)).g,
      texture2D(uTex, cover(uv - vec2(0.0, split))).b
    );
    col = mix(col, uLime, exp(-abs(front) * 90.0) * smoothstep(0.0, 0.08, rest));

    gl_FragColor = vec4(col * mask, mask);
  }
`;

const clamp01 = (n) => Math.min(1, Math.max(0, n));
/** How full a picture is: it fills between entering at the bottom of the screen and reaching 30% up it. */
const fillAt = (top) => clamp01((innerHeight - top) / (innerHeight * 0.7));

/** A picture ready for the 3D library. Taken from its file (already in the browser's cache), it is unpacked off the page's
    own thread; from the picture element it would hold up the scroll. */
const unpack = async (src) => createImageBitmap(await (await fetch(src)).blob(), { imageOrientation: 'flipY' });

export function initLiquid({ gsap, lenis }) {
  const frames = [...document.querySelectorAll('[data-liquid]')];
  if (!frames.length || navigator.connection?.saveData) return () => {};

  let renderer;
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  } catch {
    return () => {}; // no WebGL: the plain pictures stay
  }
  renderer.outputColorSpace = LinearSRGBColorSpace; // the texture is passed through untouched (NoColorSpace)
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  const gl = renderer.domElement;
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new Mesh(new PlaneGeometry(2, 2));
  scene.add(quad);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let glW = 0, glH = 0;
  let gone = false;

  // the page's scroll speed (Lenis, px per frame) and each slider's swipe speed, eased so the bend settles softly
  let pageVel = 0;
  const onScroll = (l) => { pageVel = l.velocity; };
  lenis?.on('scroll', onScroll);

  const items = frames.map((el) => {
    const img = el.querySelector('img');
    const canvas = Object.assign(document.createElement('canvas'), { className: 'ag-liquid' });
    canvas.setAttribute('aria-hidden', 'true');
    const track = el.closest('[data-track]');
    const it = {
      el, img, canvas, track, ctx: canvas.getContext('2d'),
      ready: false, visible: false, w: 0, h: 0, lastLeft: track?.scrollLeft ?? 0,
      reveal: 0, hover: 0, hoverTo: 0, mouse: new Vector2(0.5, 0.5), mouseTo: new Vector2(0.5, 0.5), vel: new Vector2(),
      drawn: false,
      mat: new ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        uniforms: {
          uTex: { value: null }, uTexSize: { value: new Vector2(1, 1) }, uRes: { value: new Vector2(1, 1) },
          uMouse: { value: new Vector2(0.5, 0.5) }, uVel: { value: new Vector2() }, uTime: { value: 0 },
          uHover: { value: 0 }, uReveal: { value: 0 }, uLime: { value: LIME },
        },
      }),
    };
    el.append(canvas);
    const load = async () => {
      const bitmap = await unpack(img.currentSrc).catch(() => null);
      if (!bitmap || gone) { bitmap?.close(); return; } // the plain picture stays
      const tex = new Texture(bitmap);
      tex.flipY = false; // the bitmap already is
      tex.colorSpace = NoColorSpace;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      it.mat.uniforms.uTex.value = tex;
      it.mat.uniforms.uTexSize.value.set(img.naturalWidth, img.naturalHeight);
      it.reveal = fillAt(el.getBoundingClientRect().top); // one already on screen does not fill again
      it.ready = true;
      el.classList.add('is-liquid'); // the canvas takes over from here: the picture fills in as it scrolls into view
    };
    img.loading = 'eager';
    if (img.complete && img.naturalWidth) load();
    else img.addEventListener('load', load, { once: true });
    const at = (e) => {
      const r = el.getBoundingClientRect();
      it.mouseTo.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height);
    };
    it.onEnter = (e) => { at(e); it.mouse.copy(it.mouseTo); it.hoverTo = 1; };
    it.onMove = at;
    it.onLeave = () => { it.hoverTo = 0; };
    el.addEventListener('pointerenter', it.onEnter);
    el.addEventListener('pointermove', it.onMove);
    el.addEventListener('pointerleave', it.onLeave);
    return it;
  });

  const size = (it) => {
    const r = it.el.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (w !== it.w || h !== it.h) {
      it.w = it.canvas.width = w;
      it.h = it.canvas.height = h;
      it.mat.uniforms.uRes.value.set(w, h);
      it.drawn = false;
    }
  };
  const ro = new ResizeObserver((entries) => entries.forEach((e) => { const it = items.find((i) => i.el === e.target); if (it) size(it); }));
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    const it = items.find((i) => i.el === e.target);
    if (it) it.visible = e.isIntersecting;
  }), { rootMargin: '100px' });
  items.forEach((it) => { ro.observe(it.el); io.observe(it.el); size(it); });

  let smoothVel = 0;
  const tick = (time) => {
    smoothVel += (clamp01(Math.abs(pageVel) / 60) * Math.sign(pageVel) - smoothVel) * 0.12;
    pageVel *= 0.9; // Lenis only reports while it scrolls; let the last reading fade
    for (const it of items) {
      if (!it.visible || !it.ready) continue;
      const r = it.el.getBoundingClientRect();
      const target = fillAt(r.top);
      it.reveal += (target - it.reveal) * 0.09;
      if (Math.abs(target - it.reveal) < 0.0005) it.reveal = target;
      it.hover += (it.hoverTo - it.hover) * 0.08;
      it.mouse.lerp(it.mouseTo, 0.12);
      let swipe = 0;
      if (it.track) {
        swipe = it.track.scrollLeft - it.lastLeft;
        it.lastLeft = it.track.scrollLeft;
      }
      it.vel.x += (Math.max(-1, Math.min(1, swipe / 40)) - it.vel.x) * 0.15;
      it.vel.y = smoothVel;

      // at rest (settled, no pointer, no speed, fully shown or hidden) the last frame stands; a half-filled picture
      // keeps its liquid edge gently moving
      const still = it.drawn && it.hoverTo === 0 && it.hover < 0.002 && Math.abs(it.vel.x) < 0.002
        && Math.abs(it.vel.y) < 0.002 && it.reveal === target && (it.reveal === 0 || it.reveal === 1);
      if (still) continue;

      const u = it.mat.uniforms;
      u.uTime.value = time;
      u.uReveal.value = it.reveal;
      u.uHover.value = it.hover;
      u.uMouse.value.copy(it.mouse);
      u.uVel.value.copy(it.vel);
      if (it.w > glW || it.h > glH) { glW = Math.max(glW, it.w); glH = Math.max(glH, it.h); renderer.setSize(glW, glH, false); }
      renderer.setViewport(0, 0, it.w, it.h);
      renderer.setScissor(0, 0, it.w, it.h);
      renderer.setScissorTest(true);
      renderer.clear();
      quad.material = it.mat;
      renderer.render(scene, camera);
      it.ctx.clearRect(0, 0, it.w, it.h);
      it.ctx.drawImage(gl, 0, glH - it.h, it.w, it.h, 0, 0, it.w, it.h);
      it.drawn = true;
    }
  };
  gsap.ticker.add(tick);

  return () => {
    gone = true;
    gsap.ticker.remove(tick);
    lenis?.off('scroll', onScroll);
    ro.disconnect();
    io.disconnect();
    items.forEach((it) => {
      it.el.removeEventListener('pointerenter', it.onEnter);
      it.el.removeEventListener('pointermove', it.onMove);
      it.el.removeEventListener('pointerleave', it.onLeave);
      it.el.classList.remove('is-liquid');
      it.canvas.remove();
      it.mat.uniforms.uTex.value?.image.close();
      it.mat.uniforms.uTex.value?.dispose();
      it.mat.dispose();
    });
    quad.geometry.dispose();
    renderer.dispose();
  };
}
