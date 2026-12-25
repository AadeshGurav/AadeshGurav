// Draws every picture in this folder.
// The banner shows one AI system at work: it numbers the dimensions on an engineering drawing, the same numbers fill an
// inspection list, and a person ticks and signs it. Orange is what the AI did; the handwriting is what the person did.
// usage: node art/draw.mjs <path to the aadesh-gurav site repo> art
// The site repo supplies the fonts and the font reader (run npm install there first).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const [site, out] = process.argv.slice(2);
const { create } = createRequire(path.resolve(site, "package.json"))("fontkitten");
const font = (file) => create(fs.readFileSync(path.join(site, "public/fonts", file)));
const gambetta = font("gambetta-500.woff2");
const switzer = font("switzer-400.woff2");
const switzerBold = font("switzer-600.woff2");

// ---- colour: the site's own tokens, oklch -> hex
const hex = (L, C, h) => {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return "#" + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map((v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))).toString(16).padStart(2, "0")).join("");
};
const paper = hex(0.17, 0.02, 225), paper2 = hex(0.205, 0.024, 225), paper3 = hex(0.245, 0.028, 225), lit = hex(0.3, 0.032, 225);
const ink = hex(0.94, 0.012, 85), ink2 = hex(0.84, 0.015, 85), muted = hex(0.72, 0.025, 220);
const accent = hex(0.7, 0.15, 42), accentInk = hex(0.19, 0.035, 42);

// ---- text as outlines, so it looks the same on every machine
const n = (v) => String(Math.round(v * 10) / 10);
const xy = ([x, y]) => `${n(x)} ${n(y)}`;
const width = (f, str, size, track = 0) => f.glyphsForString(str).reduce((w, g) => w + (g.advanceWidth / f.unitsPerEm + track) * size, 0) - track * size;
function text(f, str, size, x, y, { track = 0, anchor = 0 } = {}) {
  const k = size / f.unitsPerEm, op = { moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" };
  let at = x - anchor * width(f, str, size, track), d = "";
  for (const g of f.glyphsForString(str)) {
    for (const { command, args } of g.path.commands) d += op[command] + args.map((v, i) => n(i % 2 ? y - v * k : at + v * k)).join(" ");
    at += (g.advanceWidth / f.unitsPerEm + track) * size;
  }
  return d;
}

// ---- shapes
const P = (cls, d, more = "") => `<path class="${cls}" d="${d}"${more}/>`;
const line = (...pts) => "M" + pts.map(xy).join("L");
const circle = (x, y, r) => `M${xy([x + r, y])}a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0Z`;
const rect = (x, y, w, h, r = 0) => `M${xy([x + r, y])}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const polar = (x, y, r, deg) => [x + r * Math.cos((deg * Math.PI) / 180), y - r * Math.sin((deg * Math.PI) / 180)];
const arrow = ([x, y], [dx, dy], k) => line([x, y], [x - 3 * k * dx + k * dy, y - 3 * k * dy - k * dx], [x - 3 * k * dx - k * dy, y - 3 * k * dy + k * dx]) + "Z";
const toward = ([x, y], [u, v]) => { const d = Math.hypot(u - x, v - y); return [(u - x) / d, (v - y) / d]; };
const tick = (x, y, k) => line([x - k, y], [x - k * 0.3, y + k * 0.7], [x + k, y - k * 0.8]);
const ball = (i, [x, y], r) => P("disc", circle(x, y, r)) + P("num", text(switzerBold, String(i + 1), r * 1.2, x, y + r * 0.43, { anchor: 0.5 }));
const move = (x, y, svg) => `<g transform="translate(${n(x)} ${n(y)})">${svg}</g>`;

// ---- one sample part in millimetres, drawn to scale: a flange with six bolt holes. The list repeats what the drawing says.
const mm = { rim: 120, pitch: 86, hole: 12, hub: 50, bore: 38, plate: 16, long: 60 };
const dims = [[`6× Ø${mm.hole}`, "±0.2"], [`Ø${mm.pitch}`, "±0.3"], [`Ø${mm.rim}`, "±0.3"], [`${mm.plate}`, "±0.2"], [`${mm.long}`, "±0.3"], [`Ø${mm.bore}`, "H7"]];
const face = (x, y, s) => {
  const over = (mm.rim / 2) * s + 5 * s;
  return P("chain", circle(x, y, (mm.pitch / 2) * s) + line([x - over, y], [x + over, y]) + line([x, y - over], [x, y + over])) +
    P("edge", [mm.rim, mm.hub, mm.bore].map((d) => circle(x, y, (d / 2) * s)).join("") + [0, 60, 120, 180, 240, 300].map((a) => circle(...polar(x, y, (mm.pitch / 2) * s, a), (mm.hole / 2) * s)).join(""));
};

// the drawing sheet, and the spot next to each dimension where its balloon goes
function drawing({ w, h, s, t, r, full, fx, fy, sx, block }) {
  const [R, H, B, p, l] = [mm.rim / 2, mm.hub / 2, mm.bore / 2, mm.plate, mm.long].map((v) => v * s), k = t / 7, rise = t * 0.36;
  const says = dims.map((d) => (full ? d.join(" ") : d[0])), wide = says.map((v) => width(switzer, v, t));
  const half = (m) => line([sx, fy + m * R], [sx + p, fy + m * R], [sx + p, fy + m * H], [sx + l, fy + m * H], [sx + l, fy + m * B], [sx, fy + m * B]) + "Z";
  const spots = [], left = 26;
  let words = "", thin = "", tips = "";
  const say = (i, x, y, anchor, spot) => { words += text(switzer, says[i], t, x, y, { anchor }); spots[i] = spot; };
  const point = (from, to) => { thin += line(from, to); tips += arrow(to, toward(from, to), k); };
  // 1 bolt holes and 2 the circle they sit on: a pointer from the words to the shape
  const top = left + t, hole = polar(fx, fy, (mm.pitch / 2) * s, 120), from0 = [left + wide[0] * 0.4, top + t * 0.42], d0 = toward(hole, from0);
  say(0, left, top, 0, [left + wide[0] + r + 9, top - rise]);
  point(from0, [hole[0] + d0[0] * (mm.hole / 2) * s, hole[1] + d0[1] * (mm.hole / 2) * s]);
  const low = fy + R + t * 1.75;
  say(1, left, low, 0, [left + wide[1] + r + 9, low - rise]);
  point([left + wide[1] * 0.62, low - t * 0.95], polar(fx, fy, (mm.pitch / 2) * s, 214));
  // 3 the rim, between the two views
  const x3 = (fx + R + sx) / 2 + 2;
  say(2, x3, fy + rise, 0.5, [x3, fy - t * 0.8 - r]);
  for (const m of [-1, 1]) { thin += line([sx - 6, fy + m * R], [x3 - 7, fy + m * R]); point([x3, fy + m * t * 0.8], [x3, fy + m * R]); }
  // 4 the plate, above
  const y4 = fy - R - t * 1.35;
  say(3, sx + p + t * 1.35, y4 + rise, 0, [sx + p + t * 1.35 + wide[3] + r + 9, y4]);
  for (const [x, m] of [[sx, 1], [sx + p, -1]]) { thin += line([x, fy - R - 6], [x, y4 - 7]); point([x - m * t * 1.15, y4], [x, y4]); }
  // 5 the full length, below
  const y5 = fy + R + t * 1.5;
  say(4, sx + l / 2 + p / 2, y5 - t * 0.32, 0.5, [sx + l + r + 11, y5]);
  thin += line([sx, fy + R + 6], [sx, y5 + 7]) + line([sx + l, fy + H + 6], [sx + l, y5 + 7]);
  point([sx + l / 2, y5], [sx, y5]); point([sx + l / 2, y5], [sx + l, y5]);
  // 6 the bore, at the end
  const x6 = sx + l + 10 + wide[5] / 2;
  say(5, x6, fy + rise, 0.5, [x6, fy - B - r - 9]);
  for (const m of [-1, 1]) { thin += line([sx + l + 6, fy + m * B], [x6 + 7, fy + m * B]); point([x6, fy + m * t * 0.72], [x6, fy + m * B]); }
  const [bw, bh] = block, bx = w - 11 - bw, by = h - 11 - bh, small = bh * 0.36;
  return { spots, svg: P("sheet", rect(0, 0, w, h, 3)) + P("frame", rect(11, 11, w - 22, h - 22)) +
    face(fx, fy, s) + P("cut", half(-1) + half(1)) + P("edge", line([sx, fy - B], [sx, fy + B]) + line([sx + l, fy - B], [sx + l, fy + B])) + P("chain", line([sx - 10, fy], [sx + l + 5, fy])) +
    P("thin", thin) + P("fill", tips + words) +
    P("frame", rect(bx, by, bw, bh) + line([bx, by + bh / 2], [bx + bw, by + bh / 2])) + P("fill", text(switzerBold, "Auto-Ballooning", small, bx + 12, by + bh * 0.25 + small * 0.36) + text(switzer, "Sample flange", small, bx + 12, by + bh * 0.75 + small * 0.36)) };
}

// the inspection list: an empty form that the balloons fill, then a person ticks and signs
const signature = "M0 -6C14 -40 34 -52 37 -36C40 -20 12 4 6 -4C0 -14 34 -30 50 -25C62 -21 47 -5 57 -5C66 -5 68 -22 77 -22C86 -22 74 -4 84 -4C96 -4 104 -42 114 -42C122 -42 104 -3 117 -4C129 -5 134 -20 143 -19C151 -18 142 -5 153 -5C166 -5 182 -15 204 -20";
function list({ w, h, t, r, full, cols, y0, row, title, foot }, when) {
  const each = 6 / cols, cw = (w - 44) / cols, spots = [];
  let form = P("fill", text(switzerBold, "Inspection list", title, 26, title * 0.36 + y0 / 2 + 2)), said = "", ticks = "";
  for (let j = y0 ? 0 : 1; j <= each; j++) form += P("rule", line([22, y0 + j * row], [w - 22, y0 + j * row]));
  if (cols > 1) form += P("rule", line([w / 2, y0], [w / 2, y0 + each * row]));
  dims.forEach((d, i) => {
    const x = 22 + Math.floor(i / each) * cw + (i >= each ? 14 : 0), y = y0 + ((i % each) + 0.5) * row, end = 22 + (Math.floor(i / each) + 1) * cw - (cols > 1 && i < each ? 36 : 20);
    spots.push([x + r + 2, y]);
    said += P("said", text(switzer, full ? d.join(" ") : d[0], t, x + 2 * r + 16, y + t * 0.36), ` style="${when[i]}"`);
    ticks += P("pen tick", tick(end, y, t * 0.42), ` pathLength="1" style="--i:${i}"`);
  });
  const by = h - 28, lx = 26 + width(switzer, "Approved by", foot) + 14, k = Math.min(1.15, (w - 40 - lx) / 215);
  form += P("quiet", text(switzer, "Approved by", foot, 26, by)) + P("rule", line([lx, by + 5], [w - 22, by + 5]));
  return { spots, svg: P("sheet", rect(0, 0, w, h, 3)) + form + said + ticks + `<path class="pen sign" pathLength="1" transform="translate(${n(lx + 14)} ${n(by + 1)}) scale(${n(k * 10) / 10})" d="${signature}"/>` };
}

const says = "I engineer AI systems that work in the real world.";
const alt = `${says} The picture shows one at work. Auto-Ballooning finds six dimensions on an engineering drawing and numbers them, the same six numbers fill an inspection list, and a person ticks each one and signs the list.`;
const css = (k) => `path{fill:none;stroke-linejoin:round;stroke-linecap:round}.sheet{fill:url(#sheen);stroke:${ink};stroke-opacity:.5;stroke-width:${1.3 * k}}.frame,.rule{stroke:${ink};stroke-opacity:.32;stroke-width:${1.2 * k}}.edge{stroke:${ink};stroke-width:${2.1 * k}}.cut{fill:url(#hatch);stroke:${ink};stroke-width:${2.1 * k}}.thin{stroke:${ink2};stroke-width:${1.2 * k};stroke-opacity:.8}.chain{stroke:${muted};stroke-width:${1.1 * k};stroke-dasharray:${12 * k} ${4 * k} ${3 * k} ${4 * k};stroke-linecap:butt}.fill,.said,.title{fill:${ink}}.quiet{fill:${muted}}.lead{stroke:${accent};stroke-width:${2 * k}}.disc,.on{fill:${accent}}.num{fill:${accentInk}}.pen{stroke:${ink};stroke-width:${2.7 * k}}`;
const defs = `<defs><radialGradient id="warm" cx="0" cy="0" r="1" gradientTransform="scale(.75 .95)"><stop stop-color="${accent}" stop-opacity=".1"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient><radialGradient id="cool" cx=".62" cy=".5" r=".6"><stop stop-color="${lit}" stop-opacity=".62"/><stop offset="1" stop-color="${lit}" stop-opacity="0"/></radialGradient><linearGradient id="sheen" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="${lit}"/><stop offset="1" stop-color="${paper2}"/></linearGradient><linearGradient id="beam"><stop stop-color="${accent}" stop-opacity="0"/><stop offset="1" stop-color="${accent}" stop-opacity=".3"/></linearGradient><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V8" style="stroke:${muted};stroke-width:1.6;stroke-opacity:.7"/></pattern></defs>`;

function banner({ W, H, k, head, notes, sheet, form }) {
  const d = drawing(sheet);
  const when = d.spots.reduce((l, [x], i) => [...l, Math.max(0.25 + (1.9 * x) / sheet.w, i ? l[i - 1] + 0.19 : 0)], []).map((v) => `--d:${v.toFixed(2)}s`);
  const f = list(form, when), at = ([x, y], o) => [x + o.x, y + o.y];
  const marks = d.spots.map((v, i) => `<g class="mark" style="${when[i]}">${ball(i, at(v, sheet), sheet.r)}</g>`).join("");
  // each number travels from the drawing to its own row, so you can see where the row came from
  const twins = f.spots.map((v, i) => { const to = at(v, form), from = at(d.spots[i], sheet); return `<g class="twin" style="${when[i]};--x:${n(from[0] - to[0])}px;--y:${n(from[1] - to[1])}px">${ball(i, to, form.r)}</g>`; }).join("");
  const title = head.lines.map((l, i) => text(gambetta, l, head.size, head.x, head.y + i * head.size * 1.09, { track: -0.025 })).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t"><title id="t">${alt}</title>
${defs}<clipPath id="page"><rect x="${sheet.x}" y="${sheet.y}" width="${sheet.w}" height="${sheet.h}"/></clipPath>
<style>${css(k)}.scan{opacity:0}
@media (prefers-reduced-motion:no-preference){.scan{animation:scan 1.9s linear .2s}.mark{transform-box:fill-box;transform-origin:center;animation:pop .35s cubic-bezier(.16,1,.3,1) var(--d) backwards}.twin{animation:fly .65s cubic-bezier(.3,.7,.2,1) calc(var(--d) + .12s) backwards}.said{animation:show .3s ease-out calc(var(--d) + .55s) backwards}.pen{stroke-dasharray:1}.tick{animation:draw .22s ease-out calc(3.25s + var(--i)*.1s) backwards}.sign{animation:draw .8s ease-in-out 4s backwards}}
@keyframes scan{0%{transform:translateX(0);opacity:0}6%,94%{opacity:1}to{transform:translateX(${sheet.w}px);opacity:0}}@keyframes pop{from{opacity:0;transform:scale(.4)}}@keyframes fly{from{opacity:0;transform:translate(var(--x),var(--y))}15%{opacity:1}}@keyframes show{from{opacity:0}}@keyframes draw{from{stroke-dashoffset:1;opacity:0}2%{opacity:1}to{stroke-dashoffset:0}}</style>
<rect width="${W}" height="${H}" rx="18" fill="${paper}"/><rect width="${W}" height="${H}" rx="18" fill="url(#cool)"/><rect width="${W}" height="${H}" rx="18" fill="url(#warm)"/><rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="17.25" fill="none" stroke="${ink}" stroke-opacity=".14" stroke-width="1.5"/>
${P("title", title)}${notes.map((v) => P("fill", text(switzerBold, v.says, v.size, v.x, v.y))).join("")}${move(sheet.x, sheet.y, d.svg)}${move(form.x, form.y, f.svg)}
<g clip-path="url(#page)"><g class="scan"><rect x="${sheet.x - 130}" y="${sheet.y}" width="130" height="${sheet.h}" fill="url(#beam)"/><rect x="${sheet.x - 3}" y="${sheet.y}" width="3" height="${sheet.h}" fill="${accent}"/></g></g>${marks}${twins}</svg>\n`;
}
const [ai, person] = ["AI finds the dimensions and numbers them", "A person checks the list and signs it"];
const wide = {
  W: 1280, H: 696, k: 1, head: { lines: [says], size: 53, x: 54, y: 90 },
  notes: [{ says: ai, size: 24, x: 56, y: 146 }, { says: person, size: 24, x: 796, y: 146 }],
  sheet: { x: 56, y: 168, w: 700, h: 472, s: 2.1, t: 24, r: 16, full: true, fx: 176, fy: 212, sx: 456, block: [234, 56] },
  form: { x: 796, y: 168, w: 428, h: 472, t: 24, r: 15, full: true, cols: 1, y0: 66, row: 50, title: 25, foot: 21 },
};
const phone = {
  W: 720, H: 1240, k: 1.45, head: { lines: ["I engineer AI", "systems that work", "in the real world."], size: 70, x: 40, y: 92 },
  notes: [{ says: ai, size: 30, x: 40, y: 312 }, { says: person, size: 30, x: 40, y: 902 }],
  sheet: { x: 40, y: 334, w: 640, h: 512, s: 1.9, t: 32, r: 21, full: false, fx: 152, fy: 226, sx: 388, block: [262, 70] },
  form: { x: 40, y: 924, w: 640, h: 276, t: 32, r: 20, full: false, cols: 2, y0: 0, row: 62, title: 0, foot: 28 },
};

// ---- one small picture per project: what goes in, what comes out
const tiles = {
  "auto-ballooning": () => {
    const [x, y, s] = [206, 130, 1.6], hole = polar(x, y, (mm.pitch / 2) * s, 120), marks = [[[58, 52], hole], [[58, 206], polar(x, y, (mm.bore / 2) * s, 205)], [[324, 60], polar(x, y, (mm.rim / 2) * s, 32)]];
    return face(x, y, s) + marks.map(([a, b], i) => P("lead", line(a, b)) + P("disc", circle(...b, 5)) + ball(i, a, 25)).join("");
  },
  "fastapi-foundation": () => [["MongoDB", "PostgreSQL", 1], ["Redis", "Memory", 0], ["Disk", "S3", 1]].map(([a, b, on], i) => {
    const y = 66 + i * 64, t = 23;
    return P(on ? "quiet" : "fill", text(switzerBold, a, t, 127, y + t * 0.36, { anchor: 1 })) + P(on ? "fill" : "quiet", text(switzerBold, b, t, 211, y + t * 0.36)) + P("edge", rect(139, y - 17, 60, 34, 17)) + P("disc", circle(on ? 182 : 156, y, 11));
  }).join(""),
  senderrr: () => {
    const rows = Array.from({ length: 15 }, (_, i) => 25 + i * 15), groups = rows.flatMap((y) => Array.from({ length: 10 }, (_, i) => [196 + i * 15, y]));
    if (groups.length !== 150) throw new Error("the picture must show 150 groups, not " + groups.length);
    return P("thin", rows.map((y) => line([128, 124], [188, y])).join("")) + P("on", groups.map(([x, y]) => circle(x, y, 4.2)).join("")) +
      P("edge sheet2", `M40 86H112a14 14 0 0 1 14 14V148a14 14 0 0 1 -14 14H62L38 182V162a14 14 0 0 1 -12 -14V100a14 14 0 0 1 14 -14Z`) + P("edge", line([46, 112], [106, 112]) + line([46, 134], [86, 134]));
  },
  tiffin: () => {
    const [x, y, u] = [102, 72, 12], on = ["1110111", "1010101", "1110111", "0001000", "1110110", "1010011", "1110101"];
    const code = on.flatMap((row, j) => [...row].map((v, i) => (v === "1" ? rect(x + i * u, y + j * u, u - 1.5, u - 1.5) : ""))).join("");
    const corner = (cx, cy, a, b) => line([cx, cy + b * 20], [cx, cy], [cx + a * 20, cy]), arc = (r) => `M${xy(polar(276, 92, r, 135))}A${r} ${r} 0 0 1 ${xy(polar(276, 92, r, 45))}`;
    return P("edge sheet2", rect(74, 18, 140, 224, 20)) + P("edge", line([128, 34], [160, 34])) + P("fill", code) + P("lead", corner(90, 60, 1, 1) + corner(198, 60, -1, 1) + corner(90, 168, 1, -1) + corner(198, 168, -1, -1)) +
      P("disc", circle(214, 196, 32)) + P("done", tick(214, 197, 14)) + P("edge", arc(18) + arc(34) + arc(50)) + P("fill", circle(276, 90, 4.5)) + P("cross", line([244, 36], [310, 100])) + P("edge", line([244, 36], [310, 100]));
  },
  nebuladb: () => {
    const name = (v, x) => P("quiet", text(switzerBold, v, 22, x, 212, { anchor: 0.5 })), go = (x) => P("lead", line([x, 116], [x + 24, 116])) + P("on", arrow([x + 27, 116], [1, 0], 4.5));
    const curl = (x, m) => `M${x + m * 9} 90q${-m * 9} 0 ${-m * 9} 10v8q0 8 ${-m * 7} 8q${m * 7} 0 ${m * 7} 8v8q0 10 ${m * 9} 10`;
    return move(6, 4, P("edge sheet2", "M28 64H78L100 86V168H28Z") + P("edge", "M78 64V86H100" + curl(54, 1) + curl(74, -1)) + name("document", 64) + go(110) +
      P("edge", Array.from({ length: 5 }, (_, i) => rect(148, 65 + i * 21, 66, 14, 3)).join("")) + P("on", rect(148, 149, 66, 14, 3)) + name("log", 181) + go(222) +
      P("edge sheet2", Array.from({ length: 9 }, (_, i) => rect(260 + (i % 3) * 27, 76 + Math.floor(i / 3) * 27, 24, 24, 3)).join("")) + name("blocks", 299));
  },
};
// 14 clear units below the picture keep the project name off it when it sits above the text on phones
const tile = (svg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 274" width="360" height="274">${defs}<style>${css(1.45)}.sheet2{fill:url(#sheen)}.done{stroke:${accentInk};stroke-width:6}.cross{stroke:${paper};stroke-width:12}</style><rect width="360" height="260" rx="16" fill="${paper}"/><rect width="360" height="260" rx="16" fill="url(#cool)"/>${svg}</svg>\n`;

// link buttons in the site's pill shape; each carries its own fill, so both GitHub themes work
function button(label, primary) {
  const size = 17, H = 46, W = Math.round(width(switzerBold, label, size) + 48);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="${H / 2 - 0.75}" fill="${primary ? accent : paper}" stroke="${primary ? accent : muted}" stroke-width="1.5"/><path fill="${primary ? accentInk : ink}" d="${text(switzerBold, label, size, W / 2, 29, { anchor: 0.5 })}"/></svg>\n`;
}

fs.mkdirSync(out, { recursive: true });
const files = {
  "banner.svg": banner(wide), "banner-phone.svg": banner(phone), ...Object.fromEntries(Object.entries(tiles).map(([name, draw]) => [`${name}.svg`, tile(draw())])),
  "see-my-work.svg": button("See my work", true), "read-resume.svg": button("Read résumé"), "book-a-call.svg": button("Book a call"),
};
for (const [name, svg] of Object.entries(files)) { fs.writeFileSync(path.join(out, name), svg); console.log(name.padEnd(24), (svg.length / 1024).toFixed(1) + " KB"); }
