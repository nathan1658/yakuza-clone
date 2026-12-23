/**
 * The ground floor. A shop is a room behind its glass: each pixel follows the
 * view ray into a box 3.4 m deep and paints what it hits, so walls, counter
 * and window display slide past each other as you walk by. What is painted
 * depends on the trade (data/trades.ts). Also here: the feet of blind gables.
 * Needs NOISE_GLSL and facadeRect(); no geometry, no textures.
 */
export const SHOP_FRAGMENT = /* glsl */ `
const float ROOM_D = 3.4;
const float ROOM_H = 3.1;

vec3 shopGoods(float h) {
  return h < 0.2 ? vec3(0.8, 0.14, 0.1) : h < 0.35 ? vec3(0.95, 0.74, 0.22) : h < 0.5 ? vec3(0.88, 0.86, 0.8)
    : h < 0.62 ? vec3(0.14, 0.32, 0.7) : h < 0.74 ? vec3(0.16, 0.5, 0.24) : h < 0.86 ? vec3(0.92, 0.45, 0.12) : vec3(0.5, 0.24, 0.42);
}

/** A cell of a grid: xy inside the cell 0..1, zw its index. */
vec4 shopCell(vec2 p, vec2 size) {
  vec2 q = p / size;
  return vec4(fract(q), floor(q));
}

float shopBox(vec2 f, vec2 lo, vec2 hi, vec2 e) {
  vec2 s = smoothstep(lo - e, lo + e, f) - smoothstep(hi - e, hi + e, f);
  return s.x * s.y;
}

/** Sheets of handwriting: ink lines across a strip of paper. */
float shopInk(vec2 f, float key) {
  float line = step(0.35, fract(f.y * 7.0)) * step(0.12, f.x) * step(f.x, 0.5 + 0.4 * worldHash(vec2(floor(f.y * 7.0), key)));
  return line * step(0.08, f.y) * step(f.y, 0.92);
}

/** Shelves of tins, boxes and bottles, each with a round side and a label. */
vec3 shopShelves(vec2 p, float key, float e) {
  const float SHELF = 0.42;
  float row = floor((p.y - 0.3) / SHELF);
  float fy = p.y - 0.3 - row * SHELF;
  float run = floor(p.x / 0.7 + row * 0.37);
  float cw = 0.075 + 0.085 * worldHash(vec2(run, row + key));
  float col = floor(p.x / cw);
  float fx = p.x / cw - col;
  // Runs of the same article, a gap here and there.
  float kind = worldHash(vec2(run * 1.7, row + key * 3.0));
  float hh = 0.14 + 0.2 * kind;
  float item = smoothstep(hh + e, hh - e, fy) * smoothstep(0.0, 0.08, fx) * smoothstep(1.0, 0.92, fx) * step(0.1, worldHash(vec2(col, row + key)));
  vec3 c = shopGoods(kind) * (0.62 + 0.5 * sin(fx * 3.14159));
  float label = shopBox(vec2(fx, fy / hh), vec2(0.1, 0.3), vec2(0.9, 0.68), vec2(0.05));
  c = mix(c, mix(vec3(0.92, 0.9, 0.82), shopGoods(fract(kind * 7.3)), step(0.5, fract(kind * 13.0))), label * 0.8);
  float shelf = step(0.3, p.y) * step(p.y, 2.4);
  vec3 wall = vec3(0.26, 0.27, 0.27) * (0.55 + 0.45 * smoothstep(0.42, 0.1, fy));
  vec3 col3 = mix(vec3(0.42, 0.42, 0.4), mix(wall, c, item), shelf);
  float lip = 1.0 - smoothstep(0.03, 0.03 + e, fy);
  float ticket = step(0.62, fract(p.x / 0.16)) * step(0.3, worldHash(vec2(floor(p.x / 0.16), row)));
  return mix(col3, mix(vec3(0.5), vec3(0.95, 0.9, 0.35), ticket), lip * shelf);
}

/** One wall of the room, by trade. p in metres; e is the blur radius; returns light, not paint. */
vec3 shopWall(int trade, vec2 p, float key, float e) {
  if (trade == 1) {
    // Gold: velvet panels with lit niches, chains on busts inside.
    vec4 c = shopCell(p - vec2(0.0, 0.95), vec2(0.62, 0.52));
    float niche = shopBox(c.xy, vec2(0.1, 0.12), vec2(0.9, 0.9), vec2(e * 2.0)) * step(0.95, p.y) * step(p.y, 2.5);
    vec2 b = (c.xy - vec2(0.5, 0.42)) * vec2(1.0, 0.9);
    float bust = smoothstep(0.26, 0.22, length(b * vec2(1.0, 0.8)));
    float chain = smoothstep(0.03, 0.0, abs(length(b - vec2(0.0, 0.08)) - 0.16)) * step(b.y, 0.1);
    vec3 inside = mix(vec3(0.95, 0.72, 0.36) * (0.5 + 0.7 * c.y), vec3(0.3, 0.02, 0.03), bust) + vec3(1.6, 1.1, 0.25) * chain;
    return mix(vec3(0.34, 0.03, 0.03) * (0.8 + 0.2 * sin(p.x * 40.0)), inside, niche);
  }
  if (trade == 2) {
    // Clothes: two rails of hangers.
    float rail = p.y > 1.25 ? 2.12 : 1.12;
    float w = 0.13;
    float i = floor(p.x / w);
    float h = worldHash(vec2(i, rail + key));
    float fx = p.x / w - i;
    float drop = rail - p.y;
    float len = 0.5 + 0.35 * h;
    float cloth = smoothstep(0.05, 0.1, drop - 0.12 * abs(fx - 0.5)) * smoothstep(len + e, len - e, drop);
    vec3 dye = mix(shopGoods(h), vec3(dot(shopGoods(h), vec3(0.33))), 0.45) * (0.5 + 0.55 * sin(fx * 3.14159));
    vec3 back = vec3(0.62, 0.57, 0.5);
    back = mix(back, vec3(0.75), (1.0 - smoothstep(0.012, 0.012 + e, abs(drop))));
    return mix(back, dye, cloth);
  }
  if (trade == 3) {
    // A wall of televisions, all on the same few channels, hi-fi stacked beneath.
    if (p.y > 1.0 && p.y < 2.6) {
      vec4 c = shopCell(p - vec2(0.0, 1.0), vec2(0.66, 0.53));
      float set = shopBox(c.xy, vec2(0.03), vec2(0.97, 0.95), vec2(e));
      float tube = shopBox(c.xy, vec2(0.1, 0.16), vec2(0.8, 0.88), vec2(0.02 + e));
      float ch = floor(worldHash(c.zw + key) * 3.0);
      float cut = floor(uTime * (0.35 + 0.2 * ch));
      float sky = worldHash(vec2(cut, ch));
      vec2 s = (c.xy - vec2(0.45, 0.5)) / vec2(0.7, 0.72);
      vec3 pic = mix(vec3(0.15, 0.4, 0.95), vec3(0.95, 0.35, 0.3), step(0.6, sky)) * (0.6 + 0.6 * smoothstep(-0.5, 0.5, s.y));
      pic = mix(pic, vec3(0.95, 0.8, 0.6), smoothstep(0.17, 0.13, length(s - vec2(0.24 * (sky - 0.5), 0.02))));
      pic = mix(pic, vec3(0.12, 0.1, 0.2), smoothstep(0.3, 0.26, length((s - vec2(0.24 * (sky - 0.5), -0.42)) * vec2(1.0, 1.1))));
      pic *= 0.85 + 0.15 * sin(c.y * 170.0);
      return mix(mix(vec3(0.05), vec3(0.09), set), pic * 1.25, tube * set);
    }
    vec4 c = shopCell(p, vec2(0.5, 0.25));
    float unit = shopBox(c.xy, vec2(0.04, 0.06), vec2(0.96, 0.9), vec2(e));
    float cone = smoothstep(0.34, 0.3, length((c.xy - vec2(0.2, 0.5)) * vec2(2.0, 1.0)));
    float led = step(0.55, c.x) * step(0.6, fract(c.x * 14.0)) * step(0.4, c.y) * step(c.y, 0.4 + 0.4 * worldHash(vec2(floor(c.x * 14.0) + c.z, floor(uTime * 6.0))));
    return mix(vec3(0.3), vec3(0.16, 0.16, 0.18) * (1.0 - 0.7 * cone) + vec3(0.1, 1.0, 0.3) * led, unit);
  }
  if (trade == 4) {
    // Herbalist: a hundred little drawers, glass jars above.
    if (p.y < 1.75) {
      vec4 c = shopCell(p, vec2(0.27, 0.19));
      float front = shopBox(c.xy, vec2(0.05, 0.07), vec2(0.95, 0.93), vec2(e * 3.0));
      float knob = smoothstep(0.13, 0.08, length((c.xy - vec2(0.5, 0.32)) * vec2(1.4, 1.0)));
      float card = shopBox(c.xy, vec2(0.25, 0.55), vec2(0.75, 0.84), vec2(e * 2.0));
      vec3 wood = vec3(0.36, 0.17, 0.07) * (0.8 + 0.3 * worldHash(c.zw + key));
      return mix(wood * 0.35, mix(mix(wood, vec3(0.86, 0.8, 0.62), card), vec3(1.0, 0.75, 0.3), knob), front);
    }
    vec4 c = shopCell(p - vec2(0.0, 1.75), vec2(0.24, 0.42));
    float jar = smoothstep(0.42, 0.38, abs(c.x - 0.5)) * smoothstep(0.78, 0.74, c.y) * step(0.07, c.y);
    float lid = smoothstep(0.34, 0.3, abs(c.x - 0.5)) * step(0.76, c.y) * step(c.y, 0.86);
    float h = worldHash(c.zw + key);
    vec3 herb = mix(vec3(0.55, 0.34, 0.14), mix(vec3(0.7, 0.55, 0.3), vec3(0.4, 0.12, 0.08), step(0.6, h)), step(0.3, h));
    vec3 fill = mix(vec3(0.75, 0.85, 0.82), herb * (0.7 + 0.5 * worldNoise(p * 60.0)), step(c.y, 0.35 + 0.3 * h));
    fill *= 0.65 + 0.5 * sin(c.x * 3.14159);
    return mix(mix(vec3(0.28, 0.15, 0.08), vec3(0.72, 0.1, 0.08), lid), fill, jar);
  }
  if (trade == 5) {
    // Eatery: white tiles, the menu brushed on coloured strips, a clock.
    vec4 t = shopCell(p, vec2(0.15, 0.15));
    float grout = shopBox(t.xy, vec2(0.04), vec2(0.96), vec2(e * 5.0));
    vec3 c = mix(vec3(0.5, 0.55, 0.52), vec3(0.84, 0.88, 0.84), grout);
    c = mix(c, vec3(0.1, 0.36, 0.22), step(p.y, 0.95) * grout);
    vec4 m = shopCell(p - vec2(0.0, 1.35), vec2(0.21, 0.95));
    float strip = shopBox(m.xy, vec2(0.12, 0.04), vec2(0.88, 0.96), vec2(e * 3.0)) * step(1.35, p.y) * step(p.y, 2.3);
    float h = worldHash(vec2(m.z, key));
    vec3 paper = h < 0.5 ? vec3(0.9, 0.12, 0.1) : h < 0.75 ? vec3(0.98, 0.85, 0.3) : vec3(0.95, 0.55, 0.65);
    vec3 ink = h < 0.5 ? vec3(1.0, 0.9, 0.5) : vec3(0.1);
    // Brushed characters: blots down the middle of the strip.
    vec2 g = vec2((m.x - 0.5) * 2.2, fract(m.y * 5.0) - 0.5);
    float blot = step(0.46, worldNoise(vec2(g.x * 4.0 + m.z * 9.0, m.y * 34.0))) * step(abs(g.x), 0.75) * step(abs(g.y), 0.4);
    return mix(c, mix(paper, ink, blot), strip);
  }
  if (trade == 6) {
    // Agency: rows of cards and posters under spotlights.
    vec4 c = shopCell(p - vec2(0.0, 0.7), vec2(0.46, 0.6));
    float card = shopBox(c.xy, vec2(0.08, 0.06), vec2(0.92, 0.94), vec2(e * 2.0)) * step(0.7, p.y) * step(p.y, 2.5);
    float h = worldHash(c.zw + key);
    vec3 picture = mix(shopGoods(h), vec3(0.5, 0.75, 0.95), 0.4) * (0.6 + 0.6 * c.y);
    vec3 sheet = mix(vec3(0.95), vec3(0.15), shopInk(vec2(c.x, c.y / 0.5), h) * step(c.y, 0.5));
    sheet = mix(sheet, picture, step(0.52, c.y) * step(0.12, c.x) * step(c.x, 0.88));
    return mix(vec3(0.66, 0.7, 0.74), sheet, card);
  }
  if (trade == 7) {
    // Parlour: flock wallpaper, a padded door, light creeping along the skirting.
    float stripe = 0.7 + 0.3 * step(0.5, fract(p.x * 4.0));
    vec2 d = vec2(fract(p.x * 4.0) - 0.5, fract(p.y * 4.0) - 0.5);
    vec3 c = vec3(0.26, 0.03, 0.06) * stripe + vec3(0.3, 0.16, 0.04) * smoothstep(0.2, 0.14, abs(d.x) + abs(d.y));
    float door = shopBox(vec2(p.x - 1.5, p.y), vec2(0.0, -1.0), vec2(0.95, 2.1), vec2(e));
    vec4 b = shopCell(p, vec2(0.19, 0.19));
    c = mix(c, vec3(0.16, 0.05, 0.03) * (1.3 - 1.4 * length(b.xy - 0.5)), door);
    c += vec3(1.4, 0.25, 0.6) * (smoothstep(0.05, 0.0, abs(p.y - 0.12)) + smoothstep(0.05, 0.0, abs(p.y - 2.75)));
    return c;
  }
  return shopShelves(p, key, e);
}

/** Things standing in the window, 35 cm behind the glass: rgb and coverage. */
vec4 shopDisplay(int trade, vec2 p, float w, float key, float e) {
  if (trade == 5) {
    // Roast goose, char siu and soya chicken on hooks from a steel rail.
    float i = floor(p.x / 0.3);
    float h = worldHash(vec2(i, key));
    vec2 q = vec2(p.x - (i + 0.5) * 0.3, p.y - 1.78);
    if (p.x > w * 0.62 || p.x < 0.15) return vec4(0.0);
    float rail = 1.0 - smoothstep(0.012, 0.012 + e, abs(q.y - 0.26));
    float hook = (1.0 - smoothstep(0.006, 0.006 + e, abs(q.x))) * step(0.1, q.y) * step(q.y, 0.26);
    float shape;
    if (h < 0.55) shape = min(length((q - vec2(0.0, -0.1)) * vec2(1.0, 0.72)) - 0.105, length((q - vec2(0.0, 0.08)) * vec2(1.7, 0.9)) - 0.06);
    else shape = max(abs(q.x + 0.015 * sin(q.y * 40.0)) - 0.042, abs(q.y + 0.08) - 0.2);
    float body = 1.0 - smoothstep(-e, e, shape);
    vec3 c = h < 0.55 ? vec3(0.62, 0.24, 0.06) : vec3(0.58, 0.09, 0.05);
    c *= 0.55 + 0.9 * smoothstep(0.1, -0.06, q.x) ;
    c += vec3(0.9, 0.6, 0.3) * smoothstep(0.03, 0.0, length((q - vec2(-0.035, -0.06)) * vec2(1.0, 0.35)));
    vec3 steel = vec3(0.7);
    return vec4(mix(steel, c, body), max(body, max(rail, hook)));
  }
  if (trade == 2) {
    // Mannequins, one a bay.
    float i = floor(p.x / 1.25);
    float h = worldHash(vec2(i, key + 4.0));
    vec2 q = vec2(p.x - (i + 0.5) * 1.25 , p.y);
    if (h < 0.25) return vec4(0.0);
    float head = length((q - vec2(0.0, 1.66)) * vec2(1.25, 1.0)) - 0.105;
    float neck = max(abs(q.x) - 0.04, abs(q.y - 1.52) - 0.08);
    float half_ = q.y > 0.95 ? mix(0.13, 0.2, smoothstep(0.95, 1.42, q.y)) : mix(0.24, 0.13, smoothstep(0.45, 0.95, q.y));
    float torso = max(abs(q.x) - half_ , max(q.y - 1.48 + 0.5 * max(abs(q.x) - 0.12, 0.0), 0.5 - q.y));
    float legs = max(abs(abs(q.x) - 0.07) - 0.045, max(q.y - 0.52, 0.12 - q.y));
    float skin = 1.0 - smoothstep(-e, e, min(min(head, neck), legs));
    float dress = 1.0 - smoothstep(-e, e, torso);
    vec3 dye = shopGoods(fract(h * 5.0)) * (0.6 + 0.5 * cos(q.x * 6.0) + 0.12 * sin(q.x * 90.0) * step(q.y, 0.95));
    return vec4(mix(vec3(0.85, 0.78, 0.7) * (0.75 + 0.4 * cos(q.x * 9.0)), dye, dress), max(skin, dress));
  }
  if (trade == 1) {
    // The window tray: rows of rings and bangles on red plush.
    if (p.y < 0.5 || p.y > 1.12) return vec4(0.0);
    vec4 c = shopCell(p, vec2(0.11, 0.1));
    float ring = smoothstep(0.1, 0.0, abs(length(c.xy - 0.5) - 0.25));
    float spark = pow(worldHash(c.zw + floor(uTime * 2.0)), 24.0);
    return vec4(p.y < 0.72 ? vec3(0.2, 0.06, 0.03) : vec3(0.42, 0.03, 0.05) + vec3(1.5, 1.0, 0.25) * ring * (0.8 + 3.0 * spark), 1.0);
  }
  return vec4(0.0);
}

/** Ground floor: a row of shops, each open and lit or behind a roller shutter. Returns emitted light. */
vec3 shopFront(inout vec3 alb, vec2 p, vec2 aa, float seed, float lod, float tradeId, float shopW) {
  float shop = floor(p.x / shopW);
  float fu = p.x - shop * shopW;
  float key = shop * 7.0 + seed;
  float h = worldHash(vec2(shop + seed, 3.7));
  const float JAMB = 0.3;
  float opening = facadeRect(vec2(fu, p.y), vec2(JAMB, -1.0), vec2(shopW - JAMB, ROOM_H), aa);
  float fascia = step(3.3, p.y);
  alb *= 1.0 - 0.5 * fascia;
  // Mosaic tiles up the pillars.
  vec2 tile = abs(fract(p / 0.1) - 0.5);
  float pier = (1.0 - opening) * step(p.y, 3.3) * (1.0 - lod);
  alb *= 1.0 - pier * (0.35 * smoothstep(0.42, 0.47, max(tile.x, tile.y)) + 0.18 * worldHash(floor(p / 0.1)));
  if (h >= 0.66) {
    // Shut: a roller shutter with dents, a letter slot, bills pasted over bills.
    float ribs = mix(0.78 + 0.22 * sin(p.y * 56.0), 0.86, lod);
    vec3 steel = mix(vec3(0.3, 0.31, 0.32), vec3(0.2, 0.3, 0.27), step(0.85, h)) * ribs;
    steel *= 0.75 + 0.35 * worldNoise(vec2(p.x * 2.0 + seed, p.y * 0.5));
    steel *= mix(0.45, 1.0, smoothstep(ROOM_H, ROOM_H - 0.35, p.y));
    for (int i = 0; i < 3; i++) {
      float k = worldHash(vec2(float(i) + seed, shop + 9.0));
      if (k < 0.35) continue;
      vec2 at = vec2(JAMB + 0.3 + k * (shopW - 1.5), 0.9 + 0.7 * fract(k * 17.0));
      vec2 f = (vec2(fu, p.y) - at) / vec2(0.3 + 0.12 * fract(k * 5.0), 0.42);
      float bill = shopBox(f, vec2(0.0), vec2(1.0), vec2(0.02) + aa * 3.0) * (1.0 - lod);
      vec3 paper = mix(vec3(0.8, 0.77, 0.68), vec3(0.75, 0.2, 0.16), step(0.7, fract(k * 31.0)));
      steel = mix(steel, mix(paper, paper * 0.25, shopInk(f, k)), bill);
    }
    alb = mix(alb, steel, opening);
    return vec3(0.0);
  }
  int trade = int(tradeId + 0.5);
  // Two shops under one board: the second one does something else.
  if (shop > 0.5 && worldHash(vec2(seed, 3.7)) < 0.66 && worldHash(vec2(seed, shop)) < 0.45) trade = int(mod(tradeId + 1.0 + floor(worldHash(vec2(shop, seed + 1.0)) * 6.0), 8.0));
  vec3 n = normalize(vFacadeN);
  vec3 right = vec3(n.z, 0.0, -n.x);
  vec3 v = normalize(vWorldPos - cameraPosition);
  vec3 d = vec3(dot(v, right), v.y, max(-dot(v, n), 0.03));
  float w = shopW - 2.0 * JAMB;
  vec2 o = vec2(fu - JAMB, p.y);
  float dist = length(vWorldPos - cameraPosition);
  // Where the ray leaves the room.
  float tx = d.x > 0.0 ? (w - o.x) / max(d.x, 1e-4) : -o.x / min(d.x, -1e-4);
  float ty = d.y > 0.0 ? (ROOM_H - o.y) / max(d.y, 1e-4) : -o.y / min(d.y, -1e-4);
  float tz = ROOM_D / d.z;
  float t = min(tx, min(ty, tz));
  vec3 q = vec3(o, 0.0) + d * t;
  float e = max(aa.x, aa.y) * (1.0 + t / max(dist, 0.5)) + 0.002;
  vec3 tint = trade == 7 ? vec3(1.0, 0.62, 0.55) : trade == 1 || trade == 4 ? vec3(1.0, 0.84, 0.6) : trade == 5 ? vec3(1.0, 0.95, 0.82) : vec3(0.86, 0.95, 1.0);
  float dim = trade == 7 ? 0.5 : 1.0;
  vec3 c;
  if (t == tz) c = shopWall(trade, q.xy, key, e);
  else if (t == tx) c = shopWall(trade, vec2(q.z + 11.0, q.y), key + 3.0, e) * 0.8;
  else if (d.y < 0.0) {
    vec2 f = fract(q.xz / 0.4);
    float check = abs(step(0.5, fract(q.x / 0.8)) - step(0.5, fract(q.z / 0.8)));
    c = mix(vec3(0.3, 0.29, 0.27), vec3(0.5, 0.48, 0.44), check) * (0.8 + 0.2 * smoothstep(0.0, 0.05, min(f.x, f.y)));
  } else {
    // Ceiling: battens of fluorescent tube.
    c = vec3(0.5) + vec3(5.0) * dim * step(0.4, q.x) * step(q.x, w - 0.4) * (1.0 - smoothstep(0.03, 0.05 + e, abs(fract(q.z / 1.2) - 0.5) * 1.2));
  }
  // The corners of the room keep the shade.
  vec3 near = min(q, vec3(w, ROOM_H, ROOM_D * 2.0) - q);
  if (t != tx) c *= 0.55 + 0.45 * smoothstep(0.0, 0.5, near.x);
  if (t != tz) c *= 0.55 + 0.45 * smoothstep(0.0, 0.6, ROOM_D - q.z);
  c *= 0.5 + 0.5 * smoothstep(0.0, 1.9, q.y);
  // The counter across the back half, its top catching the tubes.
  const float CZ = 1.5;
  float t1 = CZ / d.z;
  vec2 cp = o + d.xy * t1;
  float cx1 = w * (0.45 + 0.4 * worldHash(vec2(key, 1.0)));
  if (trade != 7 && trade != 2) {
    if (t1 < t && cp.y < 0.98 && cp.x > 0.35 && cp.x < cx1) {
      vec3 stock = vec3(0.34, 0.22, 0.13) * (0.8 + 0.2 * step(0.04, fract(cp.x / 0.6)));
      // Walkmans and cameras in a lit case; an agent's desk with a coloured band.
      if (trade == 3) {
        vec4 g = shopCell(cp - vec2(0.0, 0.38), vec2(0.19, 0.28));
        float set = shopBox(g.xy, vec2(0.16, 0.08), vec2(0.84, 0.3 + 0.35 * worldHash(g.zw + key)), vec2(e * 3.0));
        vec3 body = mix(vec3(0.06), mix(vec3(0.6), vec3(0.7, 0.1, 0.1), step(0.7, worldHash(g.zw + 3.0))), step(0.5, worldHash(g.zw + 1.0)));
        stock = cp.y < 0.38 ? vec3(0.12) : mix(vec3(0.75, 0.82, 0.85) * (0.5 + 0.5 * g.y), body, set);
      }
      if (trade == 6) stock = mix(vec3(0.78, 0.79, 0.8), shopGoods(fract(seed * 0.137)), shopBox(cp, vec2(-1.0, 0.62), vec2(99.0, 0.78), vec2(e)));
      if (trade == 1) stock = vec3(1.0, 0.68, 0.2) * (0.3 + 1.2 * pow(worldHash(floor(cp / 0.045) + key), 4.0));
      if (trade == 5) stock = vec3(0.62, 0.66, 0.68) * (0.75 + 0.25 * step(0.03, fract(cp.x / 0.8)));
      c = stock * (0.55 + 0.5 * cp.y);
      t = t1;
    } else if (d.y < 0.0) {
      float t2 = (0.98 - o.y) / d.y;
      vec3 r = vec3(o, 0.0) + d * t2;
      if (t2 > 0.0 && t2 < t && r.z > CZ && r.z < CZ + 0.6 && r.x > 0.35 && r.x < cx1) { c = vec3(0.72, 0.72, 0.7); t = t2; }
    }
  }
  vec2 wp = o + d.xy * (0.35 / d.z);
  if (0.35 / d.z < t && wp.x > 0.0 && wp.x < w) {
    vec4 item = shopDisplay(trade, wp, w, key, e);
    c = mix(c, item.rgb * 1.05, item.a);
  }
  // Glass front with a door for the trades that keep the rain out.
  float glazed = trade == 1 || trade == 3 || trade == 6 || trade == 7 ? 1.0 : 0.0;
  float bars = max(1.0 - smoothstep(0.022, 0.022 + aa.x, abs(o.x - w * 0.64)), 1.0 - smoothstep(0.022, 0.022 + aa.x, abs(o.x - w * 0.64 - 0.95)));
  bars = max(bars * step(p.y, 2.3), max(1.0 - smoothstep(0.03, 0.03 + aa.y, abs(p.y - 2.33)), 1.0 - smoothstep(0.1, 0.1 + aa.y, p.y)));
  float handle = facadeRect(vec2(o.x - w * 0.64, p.y), vec2(0.1, 0.95), vec2(0.13, 1.35), aa);
  // Far away the stock is finer than a pixel: settle on its average.
  float level = 0.62 + 0.3 * worldHash(vec2(shop, seed));
  c = mix(c, vec3(0.42), lod);
  c *= 1.0 - glazed * 0.85 * bars * (1.0 - lod);
  c += glazed * (1.0 - lod) * vec3(0.6) * handle;
  alb = mix(alb, mix(vec3(0.03), vec3(0.5, 0.52, 0.54), glazed * max(bars, handle) * (1.0 - lod)), opening);
  return opening * tint * c * level * dim;
}

/** A blind gable at eye level: a tiled dado, bills, a stencilled warning, damp creeping up. */
vec3 gableFoot(inout vec3 alb, vec2 p, vec2 aa, float seed, float lod) {
  float near = 1.0 - lod;
  float dado = 1.0 - smoothstep(1.5, 1.5 + aa.y, p.y);
  vec2 t = p / vec2(0.2, 0.1);
  t.x += 0.5 * mod(floor(t.y), 2.0);
  vec2 f = abs(fract(t) - 0.5) * vec2(0.2, 0.1);
  float joint = smoothstep(0.044, 0.05, f.y) + smoothstep(0.094, 0.1, f.x);
  vec3 glaze = mix(vec3(0.12, 0.24, 0.2), vec3(0.3, 0.2, 0.14), step(500.0, seed)) * (0.8 + 0.4 * worldHash(floor(t)));
  alb = mix(alb, mix(glaze, vec3(0.1), clamp(joint, 0.0, 1.0) * near * 0.6), dado * 0.9);
  alb *= 1.0 - 0.5 * (1.0 - smoothstep(0.0, 0.5 + 0.3 * worldNoise(vec2(p.x * 2.0, seed)), p.y));
  alb *= 1.0 + 0.3 * (1.0 - smoothstep(0.02, 0.02 + aa.y, abs(p.y - 1.53)));
  // Bills in rows, peeling, some torn away.
  vec4 c = shopCell(p - vec2(0.0, 1.0), vec2(0.62, 0.84));
  float h = worldHash(c.zw + seed);
  float show = step(0.52, h) * step(1.0, p.y) * step(p.y, 2.68) * step(0.55, worldNoise(vec2(p.x * 0.22 + seed, 4.0)) + 0.25);
  float torn = step(0.2, worldNoise(p * 5.0 + seed) + c.y * 0.5);
  float bill = shopBox(c.xy, vec2(0.06, 0.05), vec2(0.94, 0.95), vec2(0.01) + aa) * show * torn * near;
  vec3 paper = h < 0.68 ? vec3(0.78, 0.74, 0.62) : h < 0.82 ? vec3(0.8, 0.24, 0.16) : h < 0.92 ? vec3(0.86, 0.7, 0.2) : vec3(0.2, 0.36, 0.6);
  float face = smoothstep(0.22, 0.2, length((c.xy - vec2(0.5, 0.64)) * vec2(1.0, 1.2))) * step(0.82, h);
  vec3 art = mix(mix(paper, paper * 0.25, shopInk(vec2(c.x, c.y * 1.4), h) * step(c.y, 0.7)), vec3(0.85, 0.62, 0.46), face);
  alb = mix(alb, art * (0.75 + 0.25 * worldNoise(p * 9.0)), bill);
  // Render patched and stained above the tiles.
  float patch_ = smoothstep(0.55, 0.6, worldNoise(p * vec2(0.7, 0.9) + seed * 1.3));
  alb *= 1.0 - (1.0 - dado) * (1.0 - bill) * (0.16 * patch_ + 0.2 * worldNoise(vec2(p.x * 3.0 + seed, p.y * 0.25)));
  return vec3(0.0);
}

/** The gable above: board-marked concrete, floor lines, rust running from old fixings. */
void gableWall(inout vec3 alb, vec2 p, vec2 aa, float seed, float lod) {
  float near = 1.0 - lod;
  float fy = fract((p.y - 4.5) / 3.0) * 3.0;
  alb *= 1.0 - 0.22 * near * (1.0 - smoothstep(0.02, 0.05 + aa.y, abs(fy - 0.05)));
  alb *= 1.0 - 0.12 * near * (1.0 - smoothstep(0.01, 0.03 + aa.x, abs(fract(p.x / 2.75) - 0.5) * 2.75));
  float patch_ = smoothstep(0.56, 0.6, worldNoise(p * vec2(0.45, 0.6) + seed));
  alb = mix(alb, alb * vec3(0.82, 0.84, 0.86), patch_);
  float col = floor(p.x / 0.9);
  float run = worldHash(vec2(col, seed));
  float fx = fract(p.x / 0.9) - 0.5;
  float from = 6.0 + 26.0 * fract(run * 9.0);
  float rust = step(0.72, run) * smoothstep(0.12, 0.0, abs(fx + 0.06 * worldNoise(vec2(p.y * 1.5, run * 40.0)))) * step(p.y, from) * smoothstep(from - 5.0, from, p.y);
  alb = mix(alb, vec3(0.22, 0.1, 0.05), 0.55 * rust);
}
`;
