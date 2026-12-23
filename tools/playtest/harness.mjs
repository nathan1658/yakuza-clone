/**
 * Headless playtest harness.
 *
 * Software-rendered WebGL manages about one frame a second, so playing in real
 * time is hopeless. Instead the harness takes the engine's frame loop over:
 * step() runs the full simulation (input, physics, AI, story, UI) at a fixed
 * rate without drawing, and shot() draws exactly the frame we want to look at.
 *
 * Needs a dev server (npm run dev) and Playwright with Chromium.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

export const URL_BASE = process.env.PLAYTEST_URL ?? 'http://127.0.0.1:5173/';

const GL_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

export async function launch() {
  return chromium.launch({ args: GL_ARGS });
}

/** Everything below runs in the page. */
function install() {
  const g = window.__game;
  const e = g.engine;
  e.stop();
  const draw = e.render.bind(e);
  let ms = performance.now();
  // CSS and WAAPI animations run on the wall clock, which has nothing to do with
  // our time: hold them all and move them on by hand.
  const age = (dms) => {
    for (const a of document.getAnimations()) {
      if (a.playState !== 'paused') a.pause();
      a.currentTime = Number(a.currentTime ?? 0) + dms;
    }
  };
  const NOTE_KEY = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' };
  const sung = new WeakSet();
  let note = null;
  const pt = {
    g,
    drawNext: false,
    /** Extra per-frame hook (a bot). Returning true stops the run. */
    bot: null,
    now: 0,
    async step(sec, fps = 30) {
      const n = Math.max(1, Math.round(sec * fps));
      for (let i = 0; i < n; i++) {
        ms += 1000 / fps;
        pt.now += 1 / fps;
        age(1000 / fps);
        if (pt.bot && pt.bot(1 / fps) === true) return i;
        e.frame(ms);
        // Screen effects fade when drawn; nothing is, so let them age here.
        e.renderPipeline?.step?.(1 / fps);
        // Let the story's awaits run between frames, as they would between animation frames.
        for (let k = 0; k < 6; k++) await null;
        if (i % 60 === 59) await new Promise((r) => setTimeout(r));
      }
      return n;
    },
    press(code, sec = 0.05) {
      g.input.state.press(code);
      return pt.step(sec).then(() => g.input.state.release(code));
    },
    hold(code) { g.input.state.press(code); },
    release(code) { g.input.state.release(code); },
    /** Karaoke: press each note's key as the cursor reaches it, and hold it for its tail. False when nobody is singing. */
    sing() {
      if (!document.querySelector('.yk-karaoke.is-on:not(.has-result)')) return false;
      const x = document.querySelector('.yk-kara-cursor').getBoundingClientRect().x;
      if (note && x >= note.until) {
        g.input.state.release(note.key);
        note = null;
      }
      for (const n of document.querySelectorAll('.yk-kara-note')) {
        const box = n.querySelector('b').getBoundingClientRect();
        if (sung.has(n) || note || x < box.x + box.width / 2 - 4) continue;
        sung.add(n);
        const key = NOTE_KEY[Object.keys(NOTE_KEY).find((k) => n.classList.contains(`is-${k}`))];
        note = { key, until: x + 6 + (n.querySelector('.yk-kara-tail')?.getBoundingClientRect().width ?? 0) };
        g.input.state.press(key);
      }
      return true;
    },
    /** Draw one frame, optionally from a camera of our own. */
    draw(cam) {
      if (cam) {
        const c = e.camera;
        c.position.set(...cam.from);
        c.fov = cam.fov ?? 45;
        c.updateProjectionMatrix();
        c.lookAt(...cam.look);
        c.updateMatrixWorld(true);
      }
      e.renderer.info.reset();
      draw();
    },
  };
  e.render = () => {};
  window.__pt = pt;
}

/** Opens the game at `query` (without '?') and takes over its loop. */
export async function open(browser, query = 'debug&skipIntro', opts = {}) {
  const context = await browser.newContext({
    viewport: { width: opts.width ?? 1280, height: opts.height ?? 720 },
    deviceScaleFactor: opts.scale ?? 1,
    hasTouch: opts.touch ?? false,
    isMobile: opts.touch ?? false,
  });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error' && !/fonts\.g|ERR_|favicon/.test(t)) problems.push(t);
    if (m.type() === 'warning' && !/GPU stall|GL Driver/.test(t)) problems.push(`[warn] ${t}`);
  });
  page.on('pageerror', (err) => problems.push(String(err)));
  await page.goto(`${URL_BASE}?${query}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game?.engine.time.frame > 1, null, { timeout: 90_000 });
  await page.evaluate(install);
  const api = {
    page,
    problems,
    step: (sec, fps) => page.evaluate(([s, f]) => window.__pt.step(s, f), [sec, fps ?? 30]),
    press: (code, sec) => page.evaluate(([c, s]) => window.__pt.press(c, s), [code, sec ?? 0.05]),
    eval: (fn, arg) => page.evaluate(fn, arg),
    async shot(path, cam) {
      await page.evaluate((c) => window.__pt.draw(c), cam ?? null);
      await page.screenshot({ path, animations: 'allow', ...(path.endsWith('.jpg') ? { type: 'jpeg', quality: 86 } : {}) });
    },
    close: () => context.close(),
  };
  return api;
}
