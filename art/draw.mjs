// Draws every picture in this folder: five projects as one exploded assembly, numbered like the list in the README.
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

// ---- a drawing board: x runs along the shared axis (away from you), a and b lie on the face you see
function board({ U, A, B, O }) {
  const P = (x, a, b) => [O[0] + x * U[0] + a * A[0] + b * B[0], O[1] + x * U[1] + a * A[1] + b * B[1]];
  const p = A[0] ** 2 + B[0] ** 2, q = A[0] * A[1] + B[0] * B[1], s = A[1] ** 2 + B[1] ** 2, mid = (p + s) / 2, dif = Math.hypot((p - s) / 2, q);
  const r1 = Math.sqrt(mid + dif), r2 = Math.sqrt(mid - dif), tilt = n((Math.atan2(2 * q, p - s) / 2) * (180 / Math.PI));
  const turn = A[0] * B[1] - A[1] * B[0] > 0 ? 1 : 0;
  const cross = (v, w) => v[0] * w[1] - v[1] * w[0];
  const arc = (r, big, sweep, to) => `A${n(r * r1)} ${n(r * r2)} ${tilt} ${big} ${sweep} ${xy(to)}`;
  const circle = (x, a, b, r) => `M${xy(P(x, a + r, b))}${arc(r, 1, 1, P(x, a - r, b))}${arc(r, 1, 1, P(x, a + r, b))}Z`;
  const line = (...pts) => "M" + pts.map((t) => xy(P(...t))).join("L");
  const poly = (x, pts) => line(...pts.map(([a, b]) => [x, a, b])) + "Z";
  const rect = (x, a, b, w, h) => poly(x, [[a, b], [a + w, b], [a + w, b + h], [a, b + h]]);
  const round = (x, w, h, r) => {
    const c = [[w - r, -h, w, -h + r], [w, h - r, w - r, h], [-w + r, h, -w, h - r], [-w, -h + r, -w + r, -h]];
    return "M" + c.map(([a, b, a2, b2], i) => (i ? "L" : "") + xy(P(x, a, b)) + arc(r, 0, turn, P(x, a2, b2))).join("") + "Z";
  };
  // outline of a cylinder: two half ellipses joined by the lines that touch both
  const t0 = Math.atan2(cross(B, U), cross(A, U));
  const back = (() => { const t = t0 + Math.PI / 2, v = [A[0] * Math.cos(t) + B[0] * Math.sin(t), A[1] * Math.cos(t) + B[1] * Math.sin(t)]; return v[0] * U[0] + v[1] * U[1] > 0; })();
  const rod = (x, t, r, a = 0, b = 0) => {
    const e = (d, th) => P(x + d, a + r * Math.cos(th), b + r * Math.sin(th)), s = back ? turn : 1 - turn;
    return `M${xy(e(0, t0))}L${xy(e(t, t0))}${arc(r, 0, s, e(t, t0 + Math.PI))}L${xy(e(0, t0 + Math.PI))}${arc(r, 0, s, e(0, t0))}Z`;
  };
  // the half of a rim that shows on the side wall
  const rim = (x, r) => { const e = (th) => P(x, r * Math.cos(th), r * Math.sin(th)); return `M${xy(e(t0))}${arc(r, 0, back ? turn : 1 - turn, e(t0 + Math.PI))}`; };
  // outline of a block, as the hull of its two faces
  const hull = (x, t, w, h, r) => {
    const pts = [];
    for (const [sa, sb, q0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 8; i++) { const th = ((q0 + i / 8) * Math.PI) / 2; for (const d of [0, t]) pts.push(P(x + d, sa * (w - r) + r * Math.cos(th), sb * (h - r) + r * Math.sin(th))); }
    pts.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    const half = (l) => l.reduce((o, v) => { while (o.length > 1 && cross([o.at(-1)[0] - o.at(-2)[0], o.at(-1)[1] - o.at(-2)[1]], [v[0] - o.at(-1)[0], v[1] - o.at(-1)[1]]) <= 0) o.pop(); o.push(v); return o; }, []);
    return "M" + [...half(pts).slice(0, -1), ...half([...pts].reverse()).slice(0, -1)].map(xy).join("L") + "Z";
  };
  return { P, circle, line, poly, rect, round, rod, rim, hull };
}

const path_ = (cls, d) => `<path class="${cls}" d="${d}"/>`;
const ring = (count, r, turn = 0) => Array.from({ length: count }, (_, i) => { const t = ((i + turn) / count) * 2 * Math.PI; return [r * Math.cos(t), r * Math.sin(t)]; });

// ---- the five parts. Each returns its drawing, its outline (for the passing light) and its depth along the axis
const parts = [
  // 1 Auto-Ballooning: a drawing sheet with its own numbered balloons
  (g, x) => {
    const w = 122, h = 92, marks = [[-104, 66, -63, 38], [14, 72, -13, 44], [96, 58, 76, 34], [-102, -50, -72, -26]];
    const cx = -42, cy = 6;
    const outline = g.hull(x, 7, w, h, 5);
    return { depth: 7, outline, svg:
      path_("wall", outline) + path_("face", g.round(x, w, h, 5)) +
      path_("fine", g.rect(x, -w + 9, -h + 9, 2 * w - 18, 2 * h - 18) + g.rect(x, 30, -h + 9, w - 39, 26) + g.line([x, 30, -h + 22], [x, w - 9, -h + 22]) + g.line([x, 72, -h + 9], [x, 72, -h + 35])) +
      path_("chain", g.line([x, cx - 58, cy], [x, cx + 58, cy]) + g.line([x, cx, cy - 58], [x, cx, cy + 58]) + g.line([x, 54, cy], [x, 102, cy])) +
      path_("edge", g.circle(x, cx, cy, 47) + g.circle(x, cx, cy, 17) + g.rect(x, 64, cy - 47, 24, 94)) +
      path_("fine", g.circle(x, cx, cy, 40) + ring(6, 31, 0.5).map(([a, b]) => g.circle(x, cx + a, cy + b, 4.6)).join("") + g.line([x, 64, cy + 17], [x, 88, cy + 17]) + g.line([x, 64, cy - 17], [x, 88, cy - 17])) +
      path_("lead", marks.map(([a, b, c, d]) => g.line([x, a, b], [x, c, d])).join("")) + path_("dot", marks.map(([a, b]) => g.circle(x, a, b, 9)).join("")) };
  },
  // 2 FastAPI Foundation: a base block with four swappable sockets
  (g, x) => {
    const w = 98, t = 46, outline = g.hull(x, t, w, w, 20), holes = [[66, 66], [-66, 66], [-66, -66], [66, -66]];
    return { depth: t, outline, svg:
      path_("wall", outline) + path_("face", g.round(x, w, w, 20)) + path_("fine", g.round(x, w - 8, w - 8, 14)) +
      path_("pit", holes.map(([a, b]) => g.circle(x, a, b, 17)).join("")) + path_("fine", holes.map(([a, b]) => g.circle(x, a, b, 10)).join("")) +
      path_("wall", g.rod(x - 16, 16, 55)) + path_("face", g.circle(x - 16, 0, 0, 55)) + path_("fine", g.circle(x - 16, 0, 0, 47) + ring(8, 38).map(([a, b]) => g.circle(x - 16, a, b, 3.4)).join("")) +
      path_("pit", g.circle(x - 16, 0, 0, 27)) + path_("fine", g.circle(x - 16, 0, 0, 20)) };
  },
  // 3 Senderrr: one plate, 150 holes, one for each group it broadcasts to
  (g, x) => {
    const rows = [[12, 33], [18, 46], [24, 59], [28, 72], [32, 85], [36, 98]], holes = rows.flatMap(([c, r], i) => ring(c, r, i % 2 ? 0.5 : 0));
    if (holes.length !== 150) throw new Error("the plate must show 150 groups, not " + holes.length);
    const outline = g.rod(x, 13, 112);
    return { depth: 13, outline, svg:
      path_("wall", outline) + path_("face", g.circle(x, 0, 0, 112)) + path_("fine", g.circle(x, 0, 0, 106)) +
      path_("hole", holes.map(([a, b]) => g.circle(x, a, b, 3.5)).join("")) + path_("edge", g.circle(x, 0, 0, 21)) + path_("pit", g.circle(x, 0, 0, 10)) };
  },
  // 4 tiffin: three stacked tins held by a strap that becomes the carry handle
  (g, x) => {
    const tall = 40, tins = [0, 1, 2].map((i) => x + 10 + i * tall), end = 10 + 3 * tall, outline = g.rod(x, end, 90);
    const grip = "M" + [[x + 10, 91], [x - 34, 91], [x - 50, 78], [x - 50, 0], [x - 50, -78], [x - 34, -91], [x + 10, -91]].map(([d, a]) => g.P(d, a, 0)).map((v, i) => (i === 1 ? "L" : i === 2 ? "Q" + xy(g.P(x - 50, 91, 0)) + " " : i === 5 ? "Q" + xy(g.P(x - 50, -91, 0)) + " " : i ? "L" : "") + xy(v)).join("");
    return { depth: end, outline, svg:
      [...tins].reverse().map((d) => path_("wall", g.rod(d, tall, 83)) + path_("wall", g.rod(d, 9, 90))).join("") +
      path_("strap", g.line([x - 2, 89, 9], [x + end - 4, 89, 9], [x + end - 4, 89, -9], [x - 2, 89, -9]) + "Z") +
      path_("wall", g.rod(x, 10, 90)) + path_("face", g.circle(x, 0, 0, 90)) + path_("fine", g.circle(x, 0, 0, 80) + g.circle(x, 0, 0, 56)) +
      path_("grip", grip) + path_("grip in", grip) };
  },
  // 5 NebulaDB: stacked platters with the index tree on the top one
  (g, x) => {
    const at = [0, 23, 46, 69], end = 83, outline = g.rod(x, end, 100);
    const kids = ring(4, 38, 0.5), leaves = ring(16, 76, 0.5), up = (v) => [x, ...v];
    return { depth: end, outline, svg:
      [...at].reverse().map((d, i) => path_("wall", g.rod(x + d, 14, 100)) + (i < 3 ? path_("wall", g.rod(x + d - 9, 9, 88)) : "")).join("") +
      path_("face", g.circle(x, 0, 0, 100)) + path_("fine", g.circle(x, 0, 0, 93) + kids.map((k) => g.line([x, 0, 0], up(k))).join("") + leaves.map((l, i) => g.line(up(kids[Math.floor(i / 4)]), up(l))).join("")) +
      path_("node", leaves.map(([a, b]) => g.circle(x, a, b, 6)).join("") + kids.map(([a, b]) => g.circle(x, a, b, 9)).join("") + g.circle(x, 0, 0, 14)) };
  },
];
const names = ["Auto-Ballooning", "FastAPI Foundation", "Senderrr", "tiffin", "NebulaDB"];
const says = "I engineer AI systems that work in the real world.";
const alt = `${says} Five projects drawn as one exploded assembly: ${names.map((v, i) => `${i + 1}, ${v}`).join("; ")}.`;

const ink_ = `path{fill:none;stroke-linejoin:round;stroke-linecap:round}.wall{fill:url(#side);stroke:${ink};stroke-width:1.9}.face{fill:url(#sheen);stroke:${ink};stroke-width:1.9}.edge{stroke:${ink};stroke-width:1.6}.fine{stroke:${ink};stroke-width:1.1;opacity:.55}.chain{stroke:${muted};stroke-width:1;stroke-dasharray:9 3 2 3}.pit{fill:${paper};stroke:${ink};stroke-width:1.5}.hole{fill:${paper};stroke:${ink2};stroke-width:1}.strap{fill:${lit};stroke:${ink};stroke-width:1.6}.grip{stroke:${ink};stroke-width:11;stroke-linecap:butt}.in{stroke:${lit};stroke-width:7.5}.node{fill:${paper};stroke:${ink};stroke-width:1.4}.lead{stroke:${accent};stroke-width:1.4}.dot{fill:${accent}}.axis{stroke:${muted};stroke-width:1.5;stroke-dasharray:20 6 4 6;stroke-linecap:butt}.run{stroke:${accent};stroke-width:2.4;stroke-dasharray:none;opacity:0}.glow{stroke:${accent};stroke-width:3;opacity:0}.leader{stroke:${accent};stroke-width:1.8;stroke-dasharray:1}.tip,.ball{fill:${accent}}.num{fill:${accentInk}}.name{fill:${ink}}.title{fill:${ink}}`;
const defs = `<defs><radialGradient id="warm" cx="0" cy="0" r="1" gradientTransform="scale(.75 .95)"><stop stop-color="${accent}" stop-opacity=".1"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient><radialGradient id="cool" cx=".62" cy=".5" r=".6"><stop stop-color="${lit}" stop-opacity=".62"/><stop offset="1" stop-color="${lit}" stop-opacity="0"/></radialGradient><linearGradient id="side" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${lit}"/><stop offset=".55" stop-color="${paper2}"/><stop offset="1" stop-color="${paper}"/></linearGradient><linearGradient id="sheen" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="${lit}"/><stop offset="1" stop-color="${paper2}"/></linearGradient></defs>`;

function banner({ W, H, cam, at, gather, head, callout }) {
  const g = board(cam), drawn = at.map((x, i) => parts[i](g, x));
  const total = drawn.reduce((s, d) => s + d.depth + 14, 0);
  let x0 = gather - total / 2;
  const home = drawn.map((d) => { const v = x0; x0 += d.depth + 14; return v; });
  const move = (i) => { const d = home[i] - at[i]; return `--x:${n(d * cam.U[0])}px;--y:${n(d * cam.U[1])}px`; };
  const spans = at.map((x, i) => [i ? at[i - 1] + drawn[i - 1].depth : x, x - (i === 1 ? 16 : i === 3 ? 50 : 0)]);
  spans.push([at[4] + drawn[4].depth, at[4] + drawn[4].depth + 70]);
  const axis = (i) => `<path class="axis" d="${g.line([spans[i][0], 0, 0], [spans[i][1], 0, 0])}"/><path class="axis run" style="--i:${i}" d="${g.line([spans[i][0], 0, 0], [spans[i][1], 0, 0])}"/>`;
  let body = axis(5);
  for (let i = 4; i >= 0; i--) body += `<g class="part" style="${move(i)}">${drawn[i].svg}<path class="glow" style="--i:${i}" d="${drawn[i].outline}"/></g>` + (i ? axis(i) : "");
  const calls = at.map((x, i) => {
    const c = callout(i, g, x);
    return `<path class="leader" pathLength="1" style="--i:${i}" d="M${xy(c.from)}L${xy(c.to)}"/><circle class="tip" style="--i:${i}" cx="${n(c.to[0])}" cy="${n(c.to[1])}" r="${c.r * 0.2}"/>` +
      `<g class="call" style="--i:${i}"><circle class="ball" cx="${n(c.at[0])}" cy="${n(c.at[1])}" r="${c.r}"/><path class="num" d="${text(switzerBold, String(i + 1), c.r * 1.12, c.at[0], c.at[1] + c.r * 0.4, { anchor: 0.5 })}"/></g>` +
      `<path class="name" style="--i:${i}" d="${text(switzer, names[i], c.size, c.label[0], c.label[1], { anchor: c.anchor })}"/>`;
  }).join("");
  const title = head.lines.map((l, i) => text(gambetta, l, head.size, head.x, head.y + i * head.size * 1.09, { track: -0.025 })).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t"><title id="t">${alt}</title>
${defs}
<style>${ink_}
@media (prefers-reduced-motion:no-preference){.part{animation:apart 1.5s cubic-bezier(.16,1,.3,1) .15s backwards}.axis{animation:show .5s ease-out 1s backwards}.leader{animation:draw .45s ease-out calc(1.15s + var(--i)*.12s) backwards}.tip{animation:show .2s ease-out calc(1.5s + var(--i)*.12s) backwards}.call{transform-box:fill-box;transform-origin:center;animation:pop .4s cubic-bezier(.16,1,.3,1) calc(1.1s + var(--i)*.12s) backwards}.name{animation:show .4s ease-out calc(1.25s + var(--i)*.12s) backwards}.run{animation:pulse .7s ease-in-out calc(2.4s + var(--i)*.36s)}.glow{animation:pulse .8s ease-in-out calc(2.55s + var(--i)*.36s)}}
@keyframes apart{from{transform:translate(var(--x),var(--y))}}@keyframes show{from{opacity:0}}@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes pop{from{opacity:0;transform:scale(.5)}}@keyframes pulse{50%{opacity:1}}</style>
<rect width="${W}" height="${H}" rx="18" fill="${paper}"/><rect width="${W}" height="${H}" rx="18" fill="url(#cool)"/><rect width="${W}" height="${H}" rx="18" fill="url(#warm)"/><rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="17.25" fill="none" stroke="${ink}" stroke-opacity=".14" stroke-width="1.5"/>
<path class="title" d="${title}"/>${body}${calls}</svg>\n`;
}

const rad = Math.PI / 180;
// wide: the axis climbs to the right, balloons stand in a row along the bottom
const camera = (turn, rise, k, O) => ({ U: [k * Math.sin(turn), -k * Math.sin(rise) * Math.cos(turn)], A: [k * Math.cos(turn), k * Math.sin(rise) * Math.sin(turn)], B: [0, -k * Math.cos(rise)], O });
const wide = {
  W: 1280, H: 660, at: [0, 345, 690, 1012, 1350], gather: 930,
  cam: camera(48 * rad, 20.5 * rad, 0.94, [160, 444]),
  head: { lines: ["I engineer AI", "systems that work", "in the real world."], size: 60, x: 56, y: 92 },
  callout: (i, g, x) => { const to = g.P(x, 0, [-80, -84, -101, -68, -86][i]); return { r: 21, size: 24, at: [to[0], 580], from: [to[0], 559], to, label: [to[0], 629], anchor: 0.5 }; },
};
// phone: the same parts stacked upright, balloons in a column beside them
const upright = (spin, look, O) => ({ U: [0, Math.cos(look)], A: [Math.cos(spin), -Math.sin(spin) * Math.sin(look)], B: [-Math.sin(spin), -Math.cos(spin) * Math.sin(look)], O });
const phone = {
  W: 720, H: 1160, at: [0, 152, 324, 502, 738], gather: 400,
  cam: upright(-28 * rad, 30 * rad, [186, 372]),
  head: { lines: ["I engineer AI", "systems that work", "in the real world."], size: 72, x: 44, y: 98 },
  callout: (i, g, x) => { const to = [[0, 112, 12], [23, 97, 30], [0, 88, 56], [70, 89, 0], [41, 88, 47]][i], tip = g.P(x + to[0], to[1], to[2]); return { r: 26, size: 30, at: [374, tip[1]], from: [348, tip[1]], to: tip, label: [413, tip[1] + 10], anchor: 0 }; },
};
// one part on its own, for the parts list
function single(i) {
  const W = 360, H = 260, cam = camera(48 * rad, 22 * rad, [0.92, 0.9, 0.98, 0.94, 0.94][i], [0, 0]), probe = board(cam), d = parts[i](probe, 0).depth, mid = probe.P(d / 2 - [0, 8, 0, 20, 0][i], 0, 0);
  const g = board({ ...cam, O: [W / 2 + 18 - mid[0], H / 2 - mid[1]] }), tip = g.P(0, [-106, -88, -96, -72, -84][i], [6, -20, 0, 0, 0][i]);
  // 14 clear units below the tile keep the project name off it when the picture sits above the text on phones
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H + 14}" width="${W}" height="${H + 14}">${defs}<style>${ink_}</style><rect width="${W}" height="${H}" rx="16" fill="${paper}"/><rect width="${W}" height="${H}" rx="16" fill="url(#cool)"/>` +
    parts[i](g, 0).svg + `<path class="leader" d="M58 46L${xy(tip)}"/><circle class="tip" cx="${n(tip[0])}" cy="${n(tip[1])}" r="5"/><circle class="ball" cx="46" cy="46" r="26"/><path class="num" d="${text(switzerBold, String(i + 1), 30, 46, 56.5, { anchor: 0.5 })}"/></svg>\n`;
}
// link buttons in the site's pill shape; each carries its own fill, so both GitHub themes work
function button(label, primary) {
  const size = 17, H = 46, W = Math.round(width(switzerBold, label, size) + 48);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="${H / 2 - 0.75}" fill="${primary ? accent : paper}" stroke="${primary ? accent : muted}" stroke-width="1.5"/><path fill="${primary ? accentInk : ink}" d="${text(switzerBold, label, size, W / 2, 29, { anchor: 0.5 })}"/></svg>\n`;
}

fs.mkdirSync(out, { recursive: true });
const files = {
  "hero.svg": banner(wide), "hero-phone.svg": banner(phone),
  ...Object.fromEntries(parts.map((_, i) => [`part-${i + 1}.svg`, single(i)])),
  "see-my-work.svg": button("See my work", true), "read-resume.svg": button("Read résumé"), "book-a-call.svg": button("Book a call"),
};
for (const [name, svg] of Object.entries(files)) { fs.writeFileSync(path.join(out, name), svg); console.log(name.padEnd(18), (svg.length / 1024).toFixed(1) + " KB"); }
