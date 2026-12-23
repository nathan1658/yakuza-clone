/**
 * Plays a chapter of the real game start to finish and photographs it.
 *
 *   node tools/playtest/story.mjs <chapter 1-4> <output folder> [choice] [--skip] [--hd] [--side=<quest id>]
 *
 * A bot walks into each story trigger, reads every line, picks choice number
 * [choice] (default 1) and fights with real button presses. It fails when the
 * story stops moving or the page logs an error. --skip holds the skip key
 * through every cutscene instead of reading. --hd takes 2560×1440 JPEGs.
 * --side=sub_film plays that substory instead of the chapter: sub_debt,
 * sub_pager, sub_hunggar, sub_karaoke, sub_delivery, sub_cat, sub_tail,
 * sub_dice, sub_photo or sub_ring (see jobs.mjs for how it plays those).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, open } from './harness.mjs';
import { install as installJobs } from './jobs.mjs';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const skip = process.argv.includes('--skip');
const hd = process.argv.includes('--hd');
const side = process.argv.find((a) => a.startsWith('--side='))?.slice(7) ?? null;
const chapter = Number(args[0] ?? 1);
const out = args[1] ?? 'playtest-out';
const choice = Number(args[2] ?? 1);
mkdirSync(out, { recursive: true });

/** Where the player comes from, for each place a beat waits. */
const APPROACH = {
  percy_alley: [-72, -58], percy_north: [-64, -92], typhoon_entry: [-63, -136], typhoon_promenade: [-57, -156],
  sogo_crossing: [64, 6], sogo_plaza_entry: [84, 11],
};
const LAST_BEAT = { 1: 'ch2_go_typhoon', 2: 'ch3_page', 3: 'ch4_crossing', 4: 'postgame' }[chapter];

const browser = await launch();
const t = await open(browser, `debug&skipIntro&chapter=${chapter}`, hd ? { width: 1280, height: 720, scale: 2 } : { width: 960, height: 540 });

await t.eval(installJobs);
await t.eval(({ APPROACH, skip, choice, side }) => {
  const pt = window.__pt;
  const { g } = pt;
  const beatOf = () => JSON.parse(JSON.stringify(g.narrative.p.rt.story.beat));
  const s = (window.__story = { beat: beatOf, idle: 0, t: 0, line: '', log: [], fights: {}, deaths: 0 });
  const down = new Set();
  const key = (code, on) => {
    if (on === down.has(code)) return;
    if (on) { down.add(code); g.input.state.press(code); } else { down.delete(code); g.input.state.release(code); }
  };
  const letGo = () => { for (const c of [...down]) key(c, false); };
  const tap = (code, every) => key(code, Math.floor(s.t / every) % 2 === 0);
  const steer = (to, sprint) => {
    const p = g.entities.player.position;
    const yaw = g.cameraRig.getYaw();
    const want = Math.atan2(to.x - p.x, to.z - p.z);
    // Camera-relative keys: turn the direction into W/A/S/D.
    const a = want - yaw;
    const f = Math.cos(a), r = -Math.sin(a);
    key('KeyW', f > 0.38); key('KeyS', f < -0.38); key('KeyD', r > 0.38); key('KeyA', r < -0.38); key('ShiftLeft', sprint);
  };
  for (const type of ['combat:start', 'combat:end', 'combat:report', 'player:died', 'cutscene:start', 'chapter:start', 'quest:completed']) {
    g.events.on(type, (e) => s.log.push([Number(pt.now.toFixed(1)), type, e.encounterId ?? e.cutsceneId ?? e.questId ?? e.chapter ?? '', e.rank ?? '']));
  }
  g.events.on('player:died', () => { s.deaths++; });
  g.events.on('heat:action', (e) => { s.heat = e.actionId; });

  const roam = () => {
    const job = pt.job();
    if (job) {
      if (!job.to) letGo(); else steer(job.to, job.sprint);
      if (job.use) { if (g.interactions.current?.id === job.use) tap('KeyE', 0.15); }
      return;
    }
    const title = side && g.narrative.getQuests().find((q) => q.id === side).titleZh;
    const main = g.narrative.getActiveMarkers().find((m) => (side ? m.label === title : m.kind === 'main'));
    if (!main) return letGo();
    const p = g.entities.player;
    const spot = Object.entries(APPROACH).find(([id]) => g.world.getLocation(id).position.distanceTo(main.position) < 0.1);
    // Nobody wants to watch him cross town: he starts near his goal, and next to whoever has a side quest.
    if (p.position.distanceTo(main.position) > (side ? 8 : 40)) {
      const v = main.position.clone();
      if (spot) v.set(spot[1][0], 0, spot[1][1]); else { v.x += 2.5; if (!g.world.isWalkable(v)) v.x -= 5; }
      p.teleport(v);
      g.cameraRig.snapBehindTarget();
      return letGo();
    }
    steer(pt.towards(main.position), true);
    // Press only when the prompt on screen is his goal's, not a friend's who tagged along.
    const offer = g.interactions.current;
    const at = offer?.getPosition();
    // (A counter keeps him 2.6 m from a stallholder.)
    // Whoever walks along yields to everybody else: a prompt from him means the counter is still a step away.
    const friend = offer?.id.startsWith('talk_') && offer.priority < 0;
    if (!spot && at && !friend && Math.hypot(at.x - main.position.x, at.z - main.position.z) < (offer.id.startsWith('hs_') ? 3.1 : 1.6)) { letGo(); tap('KeyE', 0.15); }
  };
  const fight = () => {
    const p = g.entities.player;
    let best = null, d = 1e9;
    for (const e of g.combat.getActiveEnemies()) {
      const q = e.position.distanceTo(p.position) + (e.combatState === 'downed' ? 3 : 0);
      if (q < d) { d = q; best = e; }
    }
    if (!best) return letGo();
    const beat = Math.floor(s.t * 10);
    // Spend experience as it comes, and try each style for a while.
    if (beat % 50 === 0) for (const k of g.combat.progress.getSkills()) g.combat.progress.learn(k.id);
    key('KeyC', beat % 140 === 60);
    const threat = g.combat.getActiveEnemies().some((e) => e.combatState === 'attacking' && e.position.distanceTo(p.position) < 2.6);
    key('KeyL', threat && beat % 7 < 4);
    if (d > 1.4) steer(best.position, false); else for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft']) key(c, false);
    if (!g.combat.lockTarget) tap('KeyQ', 0.2); else key('KeyQ', false);
    key('KeyJ', d < 2 && !threat && beat % 3 === 0);
    key('KeyK', d < 2 && !threat && beat % 17 === 5);
    key('KeyF', g.combat.heatActionAvailable !== null && beat % 4 === 0);
    // What anyone does when it goes badly: eat something.
    if (p.hp < p.maxHp * 0.35) for (const it of g.inventory.getItems()) if (g.inventory.getItemDef(it.id).heal && g.inventory.useItem(it.id)) break;
  };
  /** A button prompt is up: answer it like a person, a beat after it shows. */
  const prompt = () => {
    const box = document.querySelector('.yk-qte.is-on:not(.is-success):not(.is-fail)');
    if (!box) return false;
    const label = box.querySelector('.yk-qte-key').textContent;
    const at = `${label}${box.querySelectorAll('.is-done').length}`;
    if (at !== s.prompt) { s.prompt = at; s.promptAt = s.t; letGo(); }
    key(label === 'SPACE' ? 'Space' : `Key${label}`, s.t - s.promptAt > 0.3);
    return true;
  };
  let hadChoices = 0;
  const read = () => {
    const box = document.querySelector('.yk-dialogue.is-on');
    const rows = [...document.querySelectorAll('.yk-dialogue.has-choices .yk-dlg-choice')];
    const text = document.querySelector('.yk-dlg-shown')?.textContent ?? '';
    const full = text + (document.querySelector('.yk-dlg-rest')?.textContent ?? '');
    if (box && full !== s.line) { s.line = full; s.since = s.t; }
    key('Escape', skip && !rows.length && g.state.is('cutscene'));
    if (rows.length) { hadChoices += 1; if (hadChoices > 20) { rows[Math.min(choice, rows.length) - 1].click(); hadChoices = 0; } key('Enter', false); return; }
    hadChoices = 0;
    // Long enough on each line for Node to take its picture of it.
    if (box && !(skip && g.state.is('cutscene')) && s.t - (s.since ?? 0) > 1.6) tap('Enter', 0.12); else key('Enter', false);
  };
  pt.bot = (dt) => {
    s.t += dt;
    const mode = g.state.mode;
    s.mode = mode;
    if (prompt() || pt.sing()) return;
    if (pt.play(dt)) return letGo();
    if (mode === 'freeRoam') roam();
    else if (mode === 'combat' || mode === 'heatAction') fight();
    else if (mode === 'shop' || mode === 'credits') tap('Escape', 0.3);
    else if (mode === 'gameOver') tap('Enter', 0.3);
    else { for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyJ', 'KeyK', 'KeyL', 'KeyE', 'KeyF', 'KeyQ', 'ShiftLeft']) key(c, false); read(); }
  };
}, { APPROACH, skip, choice, side });

const started = Date.now();
let n = 0;
const seen = new Set();
let stuck = 0;
let reported = 0;
let last = '';
for (;;) {
  await t.step(1, 20);
  const s = await t.eval((side) => {
    const s = window.__story;
    const g = window.__pt.g;
    return {
      beat: s.beat(), mode: g.state.mode, line: s.line, fight: g.combat.encounterId, t: s.t,
      hp: Math.round(g.entities.player.hp), foes: g.combat.getActiveEnemies().map((e) => Math.round(e.hp)).join('/'), deaths: s.deaths,
      song: document.querySelector('.yk-karaoke.is-on .yk-kara-lyric')?.textContent ?? '',
      done: side && g.narrative.getQuests().find((q) => q.id === side).status === 'completed',
      heat: s.heat ?? '',
      // A scene playing without words, once its first camera has settled.
      scene: g.state.is('cutscene') && !document.querySelector('.yk-dialogue.is-on') ? s.log.findLast((l) => l[1] === 'cutscene:start' && window.__pt.now - l[0] > 2.4)?.[2] ?? '' : '',
      task: document.querySelector('.yk-task.is-on .yk-objective-text')?.textContent ?? '',
      table: [...document.querySelectorAll('.yk-dice.is-on, .yk-photo.is-on')].map((e) => `${e.className} ${e.dataset.phase ?? ''} ${e.querySelector('.yk-photo-title')?.textContent ?? ''}`).join(),
      at: g.entities.player.position.toArray().map(Math.round).join(),
      card: [...document.querySelectorAll('.yk-namecard, .yk-chapter')].some((e) => Number(getComputedStyle(e).opacity) > 0.5),
    };
  }, side);
  const key = s.table ? `table:${s.table}` : s.mode === 'freeRoam' ? `task:${s.task}` : s.mode === 'heatAction' ? `heat:${s.fight}:${s.heat}` : s.mode === 'combat' ? `fight:${s.fight}:${s.foes.split('/').length}` : s.card ? `card:${s.beat}:${s.mode}` : s.scene ? `scene:${s.scene}` : `line:${s.line}`;
  if (!seen.has(key) && (s.mode !== 'freeRoam' || s.task) && !skip) {
    seen.add(key);
    await t.shot(`${out}/ch${chapter}_${String(n++).padStart(3, '0')}.${hd ? 'jpg' : 'png'}`);
  }
  if (Math.floor(s.t / 30) !== reported) {
    reported = Math.floor(s.t / 30);
    console.log(`${Math.round(s.t)}s ${s.beat} ${s.mode} ${s.task} at ${s.at} hp ${s.hp} foes ${s.foes || '-'} deaths ${s.deaths}`);
  }
  const progress = `${s.beat}|${s.mode}|${s.line}|${s.foes}|${s.hp}|${s.song}|${s.table}|${s.at}`;
  stuck = progress === last ? stuck + 1 : 0;
  last = progress;
  if ((side ? s.done : s.beat === LAST_BEAT) && s.mode === 'freeRoam') break;
  if (stuck > 45 || s.t > (side ? 300 : 900) || s.deaths > 6) {
    await t.shot(`${out}/ch${chapter}_stuck.png`);
    console.log(`STUCK ${JSON.stringify(s)}`);
    console.log(JSON.stringify(await t.eval(() => { const { g } = window.__pt; return { at: g.entities.player.position.toArray(), prompt: document.querySelector('.yk-prompt')?.textContent, markers: g.narrative.getActiveMarkers().filter((m) => m.kind !== 'shop').map((m) => [m.label, m.position.toArray().map(Math.round)]) }; })));
    process.exitCode = 1;
    break;
  }
}
const report = await t.eval(() => ({ log: window.__story.log, deaths: window.__story.deaths, sec: Math.round(window.__story.t) }));
writeFileSync(`${out}/ch${chapter}_log.json`, JSON.stringify({ ...report, problems: t.problems }, null, 1));
console.log(`${side ?? `chapter ${chapter}`}: ${report.sec}s played in ${Math.round((Date.now() - started) / 1000)}s, ${n} pictures, ${report.deaths} deaths`);
for (const l of report.log) console.log(l.join(' '));
if (t.problems.length) {
  console.log('PROBLEMS', [...new Set(t.problems)].slice(0, 10).join('\n'));
  process.exitCode = 1;
}
await browser.close();
