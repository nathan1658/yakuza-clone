/**
 * Remakes the pictures in docs/screenshots at twice the pixel density.
 *
 *   node tools/playtest/screenshots.mjs [scene…]     (default: all of them)
 *
 * Story stills come from `story.mjs <chapter> <out> --hd` instead, side quests
 * from the same with `--side=<quest id>`.
 */
import { mkdirSync } from 'node:fs';
import { launch, open } from './harness.mjs';

const OUT = 'docs/screenshots';
mkdirSync(OUT, { recursive: true });
const HD = { width: 1280, height: 720, scale: 2 };

/** Everything learnt, at a named place. */
const setUp = ({ at, style, exp }) => {
  const { g } = window.__pt;
  const spot = g.world.getLocation(at);
  g.entities.player.teleport(spot.position, spot.yaw);
  if (exp === 0) return g.cameraRig.snapBehindTarget();
  g.combat.progress.addExp(exp ?? 4200);
  for (const s of ['wingChun', 'hungGar']) g.combat.progress.unlockStyle(s);
  for (const id of ['body1', 'fist1', 'parry1', 'br_combo', 'wc_chain', 'wc_storm', 'hg_reach', 'hg_tiger']) g.combat.progress.learn(id);
  if (style) g.combat.setStyle(style);
  g.cameraRig.snapBehindTarget();
};

/** A bot that wins well, for fights worth looking at. */
const brawl = () => {
  const { g } = window.__pt;
  let n = 0;
  window.__pt.bot = () => {
    const p = g.entities.player;
    let best = null, d = 1e9;
    for (const e of g.combat.getActiveEnemies()) {
      const q = e.position.distanceTo(p.position) + (e.combatState === 'downed' ? 3 : 0);
      if (q < d) { d = q; best = e; }
    }
    if (!best) return;
    if (!g.combat.lockTarget) g.combat.toggleLockOn();
    if (g.combat.canMove(p)) p.setDesiredVelocity(best.position.clone().sub(p.position).setY(0).setLength(d > 1.2 ? 3.4 : 0));
    n++;
    if (d < 1.9 && n % 5 === 0) g.combat.requestAction(p, n % 30 === 0 ? 'heavy' : 'light');
    if (g.combat.heatActionAvailable?.nameZh === window.__heat) g.combat.requestAction(p, 'heat');
  };
};

const until = async (t, fn, sec = 40) => {
  for (let i = 0; i < sec * 5; i++) {
    if (await t.eval(fn)) return true;
    await t.step(0.2);
  }
  return false;
};

const SCENES = {
  async title(b, save) {
    const t = await open(b, 'debug', HD);
    await t.step(3);
    await save(t, 'title');
    return t;
  },
  async street(b, save) {
    const t = await open(b, 'debug&skipIntro&chapter=2', HD);
    await t.step(1);
    await t.eval(setUp, { at: 'percy_north', exp: 0 });
    await t.step(16);
    await save(t, 'street');
    return t;
  },
  async fight(b, save) {
    const t = await open(b, 'debug&skipIntro&god&chapter=3', HD);
    await t.step(1);
    await t.eval(setUp, { at: 'percy_alley', style: 'wingChun' });
    await t.step(7);
    await t.eval(() => window.__pt.g.combat.startEncounter('mole_ambush'));
    await t.eval(brawl);
    await until(t, () => window.__pt.g.combat.combo >= 9 && window.__pt.g.combat.getActiveEnemies().length > 1);
    await save(t, 'fight');
    await t.eval(() => { window.__heat = '寸勁開山'; });
    await until(t, () => window.__pt.g.state.is('heatAction'));
    await t.step(0.75, 60);
    await save(t, 'heat-action');
    await until(t, () => !!document.querySelector('.yk-results.is-on'), 90);
    await t.step(1.4);
    await save(t, 'report');
    return t;
  },
  async menus(b, save) {
    const t = await open(b, 'debug&skipIntro&chapter=4', HD);
    await t.step(1);
    await t.eval(setUp, { at: 'percy_north', style: 'hungGar' });
    await t.eval(() => window.__pt.g.inventory.addItem('milk_tea', 2));
    await t.step(6);
    for (const tab of ['skills', 'map', 'settings']) {
      await t.eval((id) => { void window.__pt.g.ui.openPauseMenu(id); }, tab);
      await t.step(0.3);
      if (tab === 'skills') await t.press('KeyD');
      if (tab === 'map') for (let i = 0; i < 3; i++) { await t.press('KeyS'); await t.step(0.1); }
      await t.step(0.3);
      await save(t, tab);
      await t.press('Escape');
      await t.step(0.6);
    }
    return t;
  },
  async karaoke(b, save) {
    const t = await open(b, 'debug&skipIntro&chapter=4', HD);
    await t.step(1);
    await t.eval(setUp, { at: 'percy_karaoke', exp: 0 });
    await t.step(4);
    await t.eval(() => {
      const { g } = window.__pt;
      const c = g.entities.getCharacter('npc_singer');
      g.entities.player.teleport(c.position.clone().addScaledVector(c.getForward(), 1.4), c.facing + Math.PI);
      g.cameraRig.snapBehindTarget();
    });
    await t.step(0.6);
    await t.press('KeyE');
    for (let i = 0; i < 30; i++) {
      await t.step(1);
      const s = await t.eval(() => ({ on: !!document.querySelector('.yk-karaoke.is-on'), row: document.querySelector('.has-choices .yk-dlg-choice') !== null }));
      if (s.on) break;
      if (s.row) await t.eval(() => document.querySelector('.has-choices .yk-dlg-choice').click());
      else await t.press('Enter');
    }
    // (Braces: a bot that returns true stops the clock, and sing() does while there is a song.)
    await t.eval(() => { window.__pt.bot = () => { window.__pt.sing(); }; });
    // Well into the second line, with something on the board.
    await until(t, () => Number(document.querySelector('.yk-kara-score').textContent) >= 20);
    await save(t, 'karaoke');
    return t;
  },
  async touch(b, save) {
    const t = await open(b, 'debug&skipIntro&chapter=3', { width: 844, height: 390, scale: 2, touch: true });
    await t.step(1);
    await t.eval(setUp, { at: 'percy_alley', style: 'hungGar' });
    await t.page.touchscreen.tap(420, 120);
    await t.step(7);
    await t.eval(() => window.__pt.g.combat.startEncounter('mole_ambush'));
    await t.step(1.6);
    await save(t, 'touch');
    return t;
  },
};

const wanted = process.argv.slice(2);
const browser = await launch();
for (const [name, run] of Object.entries(SCENES)) {
  if (wanted.length && !wanted.includes(name)) continue;
  const t = await run(browser, async (page, file) => {
    await page.shot(`${OUT}/${file}.jpg`);
    console.log(`${OUT}/${file}.jpg`);
  });
  if (t.problems.length) {
    console.log(name, 'PROBLEMS', [...new Set(t.problems)].slice(0, 5).join('\n'));
    process.exitCode = 1;
  }
  await t.close();
}
await browser.close();
