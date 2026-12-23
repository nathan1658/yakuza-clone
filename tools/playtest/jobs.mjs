/**
 * How the bot plays the side quests that are more than a talk and a fight:
 * finding its way on foot, stalking a cat or a husband, watching a dealer's
 * hands, framing a picture. install() runs in the page.
 */
export function install() {
  const pt = window.__pt;
  const { g } = pt;
  const V = g.entities.player.position.constructor;
  const CELL = 0.6;
  const at = new V();
  const open = new Map();
  /** Room for his shoulders, not just his feet. */
  const free = (i, j) => {
    const k = i * 4096 + j;
    let ok = open.get(k);
    if (ok === undefined) {
      const x = i * CELL, z = j * CELL;
      ok = [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]].every(([dx, dz]) => g.world.isWalkable(at.set(x + dx, 0, z + dz)));
      open.set(k, ok);
    }
    return ok;
  };
  const near = (p) => {
    const ci = Math.round(p.x / CELL), cj = Math.round(p.z / CELL);
    for (let r = 0; r < 6; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) === r && free(ci + i, cj + j)) return [ci + i, cj + j];
    }
    return [ci, cj];
  };
  /** A* over the ground people can stand on. */
  const route = (from, to) => {
    const [si, sj] = near(from), [ti, tj] = near(to);
    const id = (i, j) => (i + 2048) * 4096 + (j + 2048);
    const best = new Map([[id(si, sj), 0]]), back = new Map();
    const heap = [[0, si, sj]];
    const push = (n) => { heap.push(n); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], end = heap.pop(); if (heap.length) { heap[0] = end; let k = 0; for (;;) { let m = k; for (const c of [2 * k + 1, 2 * k + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    while (heap.length) {
      const [, i, j] = pop();
      if (i === ti && j === tj) break;
      const g0 = best.get(id(i, j));
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if ((!a && !b) || !free(i + a, j + b) || (a && b && !(free(i + a, j) && free(i, j + b)))) continue;
        const c = g0 + Math.hypot(a, b), k = id(i + a, j + b);
        if (c >= (best.get(k) ?? 1e9)) continue;
        best.set(k, c); back.set(k, [i, j]);
        push([c + Math.hypot(i + a - ti, j + b - tj), i + a, j + b]);
      }
    }
    const out = [];
    for (let n = [ti, tj]; n && !(n[0] === si && n[1] === sj); n = back.get(id(...n))) out.unshift(new V(n[0] * CELL, 0, n[1] * CELL));
    return out;
  };
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let way = [], goal = null, held = 0;
  /** The next point to head for on the way to `to`. */
  pt.towards = (to) => {
    const p = g.entities.player.position;
    held++;
    if (!goal || flat(goal, to) > 1.5 || held > 240 || (way[0] && flat(way[0], p) > 4)) { goal = to.clone(); way = route(p, to); held = 0; }
    while (way.length > 1 && flat(way[0], p) < 0.7) way.shift();
    return way[0] && flat(way.at(-1), p) > 0.9 ? way[0] : to;
  };
  const marker = (test) => g.narrative.getActiveMarkers().filter(test).sort((a, b) => flat(a.position, g.entities.player.position) - flat(b.position, g.entities.player.position))[0];

  /** One frame of a job in free roam: { to, sprint } to move, {} to stand still, null when there is none on. */
  pt.job = () => {
    const p = g.entities.player.position;
    const cat = g.narrative.p.cat;
    if (cat.cat && cat.part === 'hiding') {
      const d = flat(cat.cat.position, p);
      if (cat.cat.moving && d < 9) return {};
      const spooky = !g.narrative.p.rt.story.getFlag('cat_spot');
      if (d < 1.5) return { use: 'cat_feed' };
      // A few steps, then wait for him to settle.
      if (!spooky && d < 9) pt.creeping = pt.creeping ? cat.wary < 0.55 : cat.wary < 0.12;
      return !spooky && d < 9 && !pt.creeping ? {} : { to: pt.towards(cat.cat.position), sprint: d > 14 };
    }
    const task = marker((m) => m.kind === 'task');
    if (!task) return null;
    if (task.id === 'task_tail') {
      const d = flat(task.position, p);
      const hint = document.querySelector('.yk-task .yk-objective-text')?.textContent ?? '';
      if (/停低|擰轉/.test(hint) || d < 10) return {};
      return { to: pt.towards(task.position), sprint: d > 19 };
    }
    return { to: pt.towards(task.position), sprint: true };
  };

  let chips = 0, wait = 0, stage = '';
  /** 魚蝦蟹 with a mouse: two chips, roll, and grab the hand the moment it shows. */
  const dice = (dt) => {
    const root = document.querySelector('.yk-dice.is-on');
    if (!root) return false;
    const { phase } = root.dataset;
    if (phase !== stage) { stage = phase; wait = 0; chips = 0; }
    wait += dt;
    if (phase === 'bet' && wait > 0.5) {
      wait = 0.2;
      if (chips++ < 2) root.querySelectorAll('.yk-dice-cell')[chips * 2].click();
      else root.querySelector('.is-roll').click();
    }
    if (phase === 'hush' && root.querySelector('.yk-dice-hand').getAnimations().some((a) => a.playState !== 'finished' && a.currentTime > 180)) root.click();
    return true;
  };
  let shotIn = 0;
  /** The viewfinder with a finger: drag it over the subject, zoom until it fills the frame, press. */
  const photo = (dt) => {
    const root = document.querySelector('.yk-photo.is-on');
    if (!root) return false;
    const { subject } = g.ui.p.photo;
    const card = root.classList.contains('has-card');
    shotIn += dt;
    if (card) { pt.release('Enter'); if (shotIn > 2.6) { root.querySelector('.yk-photo-card').click(); shotIn = 0; } return true; }
    const s = subject?.at();
    if (!s) return true;
    const cam = g.engine.camera;
    cam.updateMatrixWorld(true);
    const n = s.clone().project(cam);
    const drag = (type, x, y) => root.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerType: 'touch' }));
    const push = (v) => Math.max(-14, Math.min(14, v * 26));
    drag('pointerdown', 400, 300); drag('pointermove', 400 - push(n.x), 300 + push(n.y)); drag('pointerup', 400, 300);
    // The finder says what is wrong with the picture: believe it.
    const fault = root.querySelector('.yk-photo-fault').textContent;
    const zoom = fault === '再近啲' ? 'KeyW' : /太近|頂住/.test(fault) ? 'KeyS' : null;
    for (const k of ['KeyW', 'KeyS']) (k === zoom ? pt.hold : pt.release)(k);
    if (Math.hypot(n.x, n.y) < 0.1 && fault === '構圖正正好' && shotIn > 1.2) { pt.hold('Enter'); shotIn = 0; } else pt.release('Enter');
    return true;
  };
  /** True while one of the tables or the viewfinder has the screen. */
  pt.play = (dt) => dice(dt) || photo(dt);
}
