(function () {
  "use strict";
  const P = window.P;
  if (!P) return;
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = s => { const [, m, d] = s.split("-").map(Number); return MON[m - 1] + " " + d; };
  const DAY = s => day(s).toUpperCase();
  const one = v => v == null ? "–" : (Math.round(v * 10) / 10).toFixed(1);
  const sgn = v => v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1);
  const ts3 = v => v == null ? "–" : v.toFixed(3).replace(/^0/, "");

  const THEME_KEY = "hoopindex-theme";
  const root = document.documentElement;
  const saved = (() => { try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; } })();
  const dark = saved ? saved === "midnight" : (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  if (dark) root.setAttribute("data-theme", "midnight");

  const TIER = {
    crown: { name: "Crown", border: "#FFD36B", bg: "linear-gradient(160deg,#4A1219 0%,#260A0E 55%,#150508 100%)", ink: "#FFF4E0", muted: "#E9BD8C", accent: "#FFD36B", glow: "0 0 28px rgba(255,211,107,.35)", sheen: "linear-gradient(115deg,rgba(255,255,255,0) 28%,rgba(255,215,120,.40) 42%,rgba(255,255,255,.30) 50%,rgba(255,120,120,.26) 58%,rgba(255,255,255,0) 72%)", bar: "#F5B841" },
    purple: { name: "Purple diamond", border: "#E0B3FF", bg: "linear-gradient(160deg,#3D1460 0%,#200A33 55%,#13061F 100%)", ink: "#FBF0FF", muted: "#CDA8EA", accent: "#D58CFF", glow: "0 0 26px rgba(213,140,255,.32)", sheen: "linear-gradient(115deg,rgba(255,255,255,0) 28%,rgba(255,140,230,.34) 40%,rgba(200,150,255,.36) 48%,rgba(255,255,255,.28) 52%,rgba(140,200,255,.28) 60%,rgba(255,255,255,0) 72%)", bar: "#D58CFF" },
    diamond: { name: "Diamond", border: "#B9F2FF", bg: "linear-gradient(160deg,#12404C 0%,#0A2029 55%,#06131A 100%)", ink: "#F0FDFF", muted: "#8FD3E0", accent: "#7DF9FF", glow: "0 0 24px rgba(125,249,255,.25)", sheen: "linear-gradient(115deg,rgba(255,255,255,0) 28%,rgba(255,140,220,.30) 40%,rgba(140,255,240,.34) 48%,rgba(255,255,255,.28) 52%,rgba(170,160,255,.30) 60%,rgba(255,255,255,0) 72%)", bar: "#A5F3FC" },
    platinum: { name: "Platinum", border: "#E8ECF1", bg: "linear-gradient(160deg,#34383F 0%,#1C1F24 55%,#111317 100%)", ink: "#FFFFFF", muted: "#BFC6CF", accent: "#B8F1E6", glow: "none", sheen: "linear-gradient(115deg,rgba(255,255,255,0) 32%,rgba(230,255,250,.30) 46%,rgba(255,255,255,.26) 50%,rgba(255,230,245,.20) 55%,rgba(255,255,255,0) 68%)", bar: "#E8ECF1" },
    gold: { name: "Gold", border: "#F5B841", bg: "linear-gradient(160deg,#2C220B 0%,#17120A 55%,#0F0C06 100%)", ink: "#FFF3D6", muted: "#C9B37A", accent: "#F5B841", glow: "none", sheen: "linear-gradient(115deg,rgba(255,255,255,0) 32%,rgba(255,226,150,.34) 46%,rgba(255,255,255,.20) 50%,rgba(150,210,255,.22) 55%,rgba(255,255,255,0) 68%)", bar: "#F5B841" },
    silver: { name: "Silver", border: "#C9D3DC", bg: "linear-gradient(160deg,#262C32 0%,#14181C 55%,#0C0F12 100%)", ink: "#F1F5F9", muted: "#A9B6C2", accent: "#6FB7FF", glow: "none", sheen: "linear-gradient(115deg,rgba(255,255,255,0) 32%,rgba(200,225,255,.28) 46%,rgba(255,255,255,.20) 50%,rgba(255,200,235,.18) 55%,rgba(255,255,255,0) 68%)", bar: "#C9D3DC" },
    bronze: { name: "Bronze", border: "#C08457", bg: "linear-gradient(160deg,#2B1D14 0%,#17100B 55%,#0F0B08 100%)", ink: "#FBEBDD", muted: "#C9A487", accent: "#E29A62", glow: "none", sheen: "linear-gradient(115deg,rgba(255,255,255,0) 38%,rgba(255,200,160,.16) 50%,rgba(255,255,255,0) 62%)", bar: "#C08457" }
  };
  const ORDER = ["bronze", "silver", "gold", "platinum", "diamond", "purple", "crown"];
  const SHORT = { bronze: "BRONZE", silver: "SILVER", gold: "GOLD", platinum: "PLAT", diamond: "DIAMOND", purple: "PURPLE", crown: "CROWN" };
  const SKILLS = ["Pull-Up", "Drive", "Spot-Up", "Playmaking", "Off-Ball", "Efficiency", "Rim Finish", "Rim D", "Outside D", "Matchup D", "Team D", "Hands D", "Boards D"];

  const FAM = {
    scoring: { name: "Scoring", mid: "#F59E0B", light: "#FCD34D", dark: "#2A1A04", ink: "#FFF7E0", g: ["#F59E0B", "#7A4A08", "#2A1A04"] },
    playmaking: { name: "Playmaking", mid: "#22D3EE", light: "#A5F3FC", dark: "#04232B", ink: "#ECFEFF", g: ["#22D3EE", "#0B5E6E", "#04232B"] },
    defence: { name: "Defence", mid: "#8B5CF6", light: "#C4B5FD", dark: "#170F33", ink: "#F5F3FF", g: ["#8B5CF6", "#3B2585", "#170F33"] },
    workload: { name: "Workload", mid: "#94A3B8", light: "#E2E8F0", dark: "#151A22", ink: "#F8FAFC", g: ["#94A3B8", "#3B4656", "#151A22"] },
    rise: { name: "Rise", mid: "#34D399", light: "#A7F3D0", dark: "#05241A", ink: "#ECFDF5", g: ["#34D399", "#0E6A4A", "#05241A"] }
  };
  const GLYPH = {
    rising: "M6 38 L18 26 L26 32 L40 14 M30 14 L40 14 L40 24",
    tier_up: "M10 26 L24 12 L38 26 M10 40 L24 26 L38 40",
    thirty: "",
    rim_runner: "M8 20 L40 20 M11 20 L16 36 L32 36 L37 20 M13 28 L35 28 M29 8 A5 5 0 1 1 19 8 A5 5 0 1 1 29 8",
    sharpshooter: "M38 24 A14 14 0 1 1 10 24 A14 14 0 1 1 38 24 M30 24 A6 6 0 1 1 18 24 A6 6 0 1 1 30 24 M24 4 L24 13 M24 35 L24 44 M4 24 L13 24 M35 24 L44 24",
    heating_up: "M24 44 C14 44 10 34 15 26 C17 30 20 31 21 27 C22 20 26 14 30 6 C32 16 40 22 37 33 C35 40 30 44 24 44 Z",
    floor_general: "M4 24 C12 12 36 12 44 24 C36 36 12 36 4 24 Z M30 24 A6 6 0 1 1 18 24 A6 6 0 1 1 30 24",
    triple_double: "M6 42 L42 42 M12 38 L12 28 M24 38 L24 18 M36 38 L36 8",
    pickpocket: "M39 17 A9 9 0 1 1 21 17 A9 9 0 1 1 39 17 M6 34 L18 22 M9 42 L21 30 M16 46 L26 36",
    rim_protector: "M14 26 L14 14 M20 24 L20 8 M26 24 L26 7 M32 24 L32 10 M38 28 L38 18 M14 26 C14 38 20 44 27 44 C34 44 38 38 38 28",
    two_way: "M6 16 L38 16 M30 8 L38 16 L30 24 M42 32 L10 32 M18 24 L10 32 L18 40",
    iron_man: "M24 4 L40 10 L40 22 C40 33 33 40 24 44 C15 40 8 33 8 22 L8 10 Z M26 13 L18 26 L26 26 L22 36 L32 22 L24 22 Z"
  };
  const SHORTB = { thirty: "30-PT", rim_runner: "RIM", sharpshooter: "SHOOTER", heating_up: "HOT", floor_general: "GENERAL", triple_double: "TRIPLE-DBL", pickpocket: "HANDS", rim_protector: "PROTECTOR", two_way: "TWO-WAY", iron_man: "IRON", rising: "RISING", tier_up: "TIER UP" };
  const hexPath = (r, cx, cy) => [0, 1, 2, 3, 4, 5].map(k => { const t = (-90 + 60 * k) * Math.PI / 180; return (k ? "L" : "M") + (cx + r * Math.cos(t)).toFixed(1) + " " + (cy + r * Math.sin(t)).toFixed(1); }).join(" ") + " Z";
  const HEX = hexPath(46, 60, 56), HEX2 = hexPath(37, 60, 56);
  const RAYS = Array.from({ length: 16 }, (_, k) => { const a = (k * 22.5 - 90) * Math.PI / 180, w = 0.09, Q = (r, d) => (60 + r * Math.cos(a + d)).toFixed(1) + " " + (56 + r * Math.sin(a + d)).toFixed(1); return "M" + Q(44, -w) + " L" + Q(60, 0) + " L" + Q(44, w) + " Z"; }).join(" ");
  const ROMAN = ["", "I", "II", "III"];
  const RULE = {}; for (const r of P.rules) RULE[r[0]] = { name: r[1], fam: r[2], rule: r[3], levels: r[4] };
  function artEmblem(key, level, state, size) {
    const b = RULE[key], locked = state === "locked";
    const file = locked ? "locked" : b.levels ? String(level) : "1";
    const aria = b.name + (b.levels && !locked ? " level " + level : "") + (locked ? ", not yet earned" : "") + (state === "new" ? ", new this week" : state === "up" ? ", up a level this week" : "");
    return `<span class="art${state === "new" ? " isnew" : ""}" style="width:${size}px;height:${size}px"><img src="../badges/${key}-${file}.png" alt="${esc(aria)}" width="${size}" height="${size}" loading="lazy"></span>`;
  }
  function emblem(key, level, state, size) {
    if (P.art) return artEmblem(key, level, state, size);
    const b = RULE[key], f = FAM[b.fam], locked = state === "locked";
    const light = locked ? "var(--lockln)" : f.light, ink = locked ? "var(--lockink)" : f.ink, dk = locked ? "var(--lockbg)" : f.dark;
    const lvl = b.levels ? (locked ? "·" : ROMAN[level]) : (locked ? "·" : "★");
    const aria = b.name + (b.levels && !locked ? " level " + level : "") + (locked ? ", not yet earned" : "") + (state === "new" ? ", new this week" : state === "up" ? ", up a level this week" : "");
    return `<svg role="img" aria-label="${esc(aria)}" viewBox="0 0 120 120" width="${size}" height="${size}" style="overflow:visible;flex:none">` +
      (state === "new" ? `<circle class="pulse" cx="60" cy="56" r="56" fill="none" stroke="${light}" stroke-width="3"/>` : "") +
      (!locked && level === 3 ? `<path d="${RAYS}" fill="${light}" opacity=".6"/>` : "") +
      `<path d="${HEX}" fill="${locked ? "var(--lockbg)" : "url(#g-" + b.fam + ")"}" stroke="${light}" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="${HEX2}" fill="none" stroke="${light}" stroke-width="1" opacity=".4" stroke-linejoin="round"/>` +
      (locked ? "" : `<path d="${HEX}" fill="url(#gloss)" clip-path="url(#hexclip)"/><ellipse cx="45" cy="30" rx="9" ry="5" fill="#fff" opacity=".55" clip-path="url(#hexclip)"/>`) +
      (GLYPH[key] ? `<g transform="translate(36 31)"><path d="${GLYPH[key]}" fill="none" stroke="${ink}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g>`
        : `<text x="60" y="68" font-size="34" font-weight="700" text-anchor="middle" fill="${ink}" font-family="Space Grotesk, sans-serif" letter-spacing="-1">30</text>`) +
      (size >= 38 ? `<rect x="38" y="94" width="44" height="20" rx="10" fill="${dk}" stroke="${light}" stroke-width="1.5"/><text x="60" y="108.5" font-size="12" font-weight="700" text-anchor="middle" fill="${light}" font-family="JetBrains Mono, monospace">${lvl}</text>` : "") +
      `</svg>`;
  }
  const defs = `<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>` +
    Object.entries(FAM).map(([k, f]) => `<radialGradient id="g-${k}" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="${f.g[0]}"/><stop offset=".55" stop-color="${f.g[1]}"/><stop offset="1" stop-color="${f.g[2]}"/></radialGradient>`).join("") +
    `<linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".48" stop-color="#fff" stop-opacity=".08"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<clipPath id="hexclip"><path d="${HEX}"/></clipPath>` +
    `</defs></svg>`;

  const T = TIER[P.card.tier];
  const AXIS = ["PULL", "DRIVE", "SPOT", "PLAY", "OFF-BALL", "EFF", "RIM", "RIM D", "OUT D", "MATCH", "TEAM", "HANDS", "BOARDS"];
  const N_OFF = 7;
  function axes(n, cx, cy, R0, R1) {
    const ang = i => -Math.PI / 2 + i * 2 * Math.PI / n, at = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    const spokes = Array.from({ length: n }, (_, i) => { const [x0, y0] = at(ang(i), R0), [x1, y1] = at(ang(i), R1);
      return `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${T.ink}" stroke-width=".6" opacity=".22"/>`; }).join("");
    const half = Math.PI / n, gap = .07, rA = R1 + 5;
    const arc = (a0, a1, r, col, id) => { const [x0, y0] = at(a0, r), [x1, y1] = at(a1, r), big = a1 - a0 > Math.PI ? 1 : 0;
      return `<path id="${id}" d="M${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 ${big} 1 ${x1.toFixed(1)},${y1.toFixed(1)}" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>`; };
    const arcs = arc(ang(0) - half + gap, ang(N_OFF - 1) + half - gap, rA, T.accent, "ax-o") + arc(ang(N_OFF) - half + gap, ang(n - 1) + half - gap, rA, T.ink, "ax-d");
    const names = AXIS.slice(0, n).map((t, i) => { const a = ang(i), [x, y] = at(a, R1 + 14), c = Math.cos(a);
      const anchor = Math.abs(c) < .25 ? "middle" : c > 0 ? "start" : "end";
      return `<text x="${x.toFixed(1)}" y="${(y + 2.4).toFixed(1)}" text-anchor="${anchor}" font-family="JetBrains Mono,monospace" font-size="6.6" letter-spacing=".04em" fill="${i < N_OFF ? T.accent : T.muted}">${t}</text>`; }).join("");
    return spokes + arcs + names;
  }
  function shape(vals, w, h) {
    const cx = w / 2, cy = h / 2, R0 = 10, R1 = Math.min(w, h) / 2 - 26;
    const pts = (k) => vals.map((v, i) => { const t = -Math.PI / 2 + i * 2 * Math.PI / vals.length, r = (R0 + (v == null ? 0 : v) / 100 * (R1 - R0)) * k; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; });
    const seg = (Q, i) => { const n = Q.length, a = Q[(i - 1 + n) % n], b = Q[i], c = Q[(i + 1) % n], d = Q[(i + 2) % n]; return " C" + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + "," + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + " " + (c[0] - (d[0] - b[0]) / 6).toFixed(1) + "," + (c[1] - (d[1] - b[1]) / 6).toFixed(1) + " " + c[0].toFixed(1) + "," + c[1].toFixed(1); };
    const closed = Q => "M" + Q[0][0].toFixed(1) + "," + Q[0][1].toFixed(1) + Q.map((_, i) => seg(Q, i)).join("") + "Z";
    const rings = [1, .86, .72, .58, .44, .30, .16].map((k, j) => `<path d="${closed(pts(k))}" fill="none" stroke="${j ? T.ink : T.accent}" stroke-width="${j ? 1 : 2.4}" opacity="${[1, .35, .27, .21, .16, .13, .11][j]}"/>`).join("");
    return `<svg viewBox="-20 0 ${w + 40} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${axes(vals.length, cx, cy, R0, R1)}${rings}</svg>`;
  }
  function cardHTML() {
    const c = P.card, p = P.p, now = c.now || [];
    const front = `<div class="face front" style="border-color:${T.border};background:${T.bg};color:${T.ink};box-shadow:${T.glow}">
      <div class="sheen" style="background:${T.sheen}"></div>
      <div class="ctop mono" style="color:${T.muted}"><span>${esc(p.team)} · ${esc(p.pos)}</span><span class="chip" style="border-color:${T.border};color:${T.ink}">${esc(T.name.toUpperCase())}</span></div>
      <div class="cshape">${c.now ? shape(now, 240, 220) : ""}</div>
      <div class="cname">${esc(p.name)}</div>
      <div class="cstyle mono" style="color:${T.accent}">${esc([c.style[0], c.style[1]].filter(Boolean).join(" · ").toUpperCase())}</div>
      <div class="cfoot" style="border-color:${T.muted}"><span class="cbig">${sgn(c.jpm)}</span><span class="mono" style="color:${T.muted}">JPM</span>
        <span class="chalf mono" style="color:${T.muted}"><span style="color:${T.accent}">OFF</span> <b style="color:${T.ink}">${sgn(c.off)}</b><br>DEF <b style="color:${T.ink}">${sgn(c.def)}</b></span></div></div>`;
    const bars = SKILLS.map((s, i) => `<div class="brow mono"><span style="color:${T.muted}">${esc(s.toUpperCase())}</span><span class="btrack"><span style="width:${now[i] == null ? 0 : now[i]}%;background:${i < 7 ? T.accent : T.ink}"></span></span><b>${now[i] == null ? "–" : now[i]}</b></div>`).join("");
    const back = `<div class="face back" style="border-color:${T.border};background:${T.bg};color:${T.ink}">
      <div class="ctop mono" style="color:${T.muted}"><span>${esc(p.name.toUpperCase())}</span><span>${P.season}-${String(P.season + 1).slice(2)}</span></div>
      <div class="bars">${c.now ? bars : `<p class="mono" style="color:${T.muted}">Skills appear after his first weeks of tracked games.</p>`}</div>
      <div class="bnums mono"><span><b>${one(P.now.pts)}</b>PTS</span><span><b>${one(P.now.reb)}</b>REB</span><span><b>${one(P.now.ast)}</b>AST</span></div></div>`;
    return `<div class="stage"><div class="grip" id="grip"><div class="sway"><div class="card" id="card">${front}${back}</div></div></div></div>
      <button class="flip mono" id="flip" aria-pressed="false">FLIP</button><p class="hint mono">DRAG · FLIP</p>`;
  }
  function wireCard() {
    const card = $("#card"), grip = $("#grip"), btn = $("#flip"), sway = $(".sway");
    let ry = 0, rx = 0, drag = false, last = null, from = 0;
    const set = (ease) => { card.style.transition = ease ? "transform .7s cubic-bezier(.2,.7,.2,1)" : "none"; card.style.transform = `rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`; const f = Math.abs(Math.round(ry / 180)) % 2 === 1; btn.textContent = f ? "SHOW FRONT" : "FLIP"; btn.setAttribute("aria-pressed", f ? "true" : "false"); };
    grip.addEventListener("pointerdown", e => { drag = true; last = [e.clientX, e.clientY]; from = Math.round(ry / 180) * 180; sway.style.animationPlayState = "paused"; try { grip.setPointerCapture(e.pointerId); } catch (err) {  } });
    grip.addEventListener("pointermove", e => { if (!drag) return; const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY]; ry += dx * 0.4; rx = Math.max(-55, Math.min(55, rx - dy * 0.32)); set(false); });
    const up = () => { if (!drag) return; drag = false; const moved = ry - from; ry = from + (moved > 18 ? 180 : moved < -18 ? -180 : 0); rx = 0; set(true); sway.style.animationPlayState = ""; };
    grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up);
    btn.addEventListener("click", () => { ry = Math.round(ry / 180) * 180 + 180; rx = 0; set(true); });
  }

  async function strikeCard() {
    const stage = $(".stage"), btn = $("#flip"); let view = null;
    if (window.HoopCardView) {
      stage.classList.add("wait"); const slow = setTimeout(() => stage.classList.remove("wait"), 1500);
      const turned = b => { btn.textContent = b ? "SHOW FRONT" : "FLIP"; btn.setAttribute("aria-pressed", b ? "true" : "false"); };
      try { view = await HoopCardView.mount(stage, HoopCardView.fromPayload(P), { onFlip: turned }); } catch (e) {  }
      clearTimeout(slow);
    }
    if (view) { stage.classList.add("wait"); btn.addEventListener("click", view.flip); }
    else { stage.classList.remove("wait"); wireCard(); }
  }

  function badgeStrip() {
    const held = {}; for (const b of P.badges) held[b[0]] = b;
    const order = ["new", "up", "held"];
    const mine = P.badges.slice().sort((a, b) => order.indexOf(a[2]) - order.indexOf(b[2]) || b[1] - a[1]);
    const items = mine.slice(0, 8).map(b => { const r = RULE[b[0]], lv = r.levels ? " " + ROMAN[b[1]] : "";
      return `<li title="${esc(r.name + lv + ": " + r.rule)}">${emblem(b[0], b[1], b[2], 40)}<span class="mono" style="color:var(--mut)">${esc(SHORTB[b[0]] + lv)}</span></li>`; }).join("");
    return `<ul class="strip" aria-label="Badges, ${P.badges.length} of 12">${items}<li class="count"><b>${P.badges.length}<span> / 12</span></b><span class="mono">BADGES</span></li></ul>`;
  }
  function badgeShelf() {
    const held = {}; for (const b of P.badges) held[b[0]] = b;
    return P.rules.map(r => { const b = held[r[0]]; const lv = b && r[4] ? " " + ROMAN[b[1]] : "";
      return `<div class="bshelf${b ? "" : " off"}">${emblem(r[0], b ? b[1] : 0, b ? b[2] : "locked", 44)}<div><b>${esc(r[1] + lv)}</b>${b && b[2] === "new" ? ' <span class="new mono">NEW</span>' : b && b[2] === "up" ? ' <span class="new mono">UP</span>' : ""}<span>${esc(r[3])}</span></div></div>`; }).join("");
  }
  function tierTile() {
    const c = P.card, f = c.floors.slice().reverse(), i = ORDER.indexOf(c.tier), nextKey = ORDER[i + 1];
    const lo = Math.min(-4.5, (f[0] ?? -3) - 1.5, (c.jpm ?? 0) - 1), hi = Math.max(8, (f[5] ?? 6) + 2, (c.jpm ?? 0) + 1);
    const at = v => Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100));
    const edges = [lo, ...f.map((v, k) => v == null ? lo : v), hi];
    const segs = ORDER.map((k, j) => ({ k, a: at(edges[j]), b: at(edges[j + 1]) }));
    const dot = c.jpm == null ? "" : `<span class="dot" style="left:${at(c.jpm).toFixed(1)}%"></span>`;
    const next = nextKey ? `Next: <b>${esc(TIER[nextKey].name)}</b> at ${sgn(f[i])} and up` : "The top tier";
    const ticks = f.map(v => v == null ? "" : `<span class="tick mono" style="left:${at(v).toFixed(1)}%">${sgn(v)}</span>`).join("");
    const bars = segs.map(s => `<span style="left:${s.a.toFixed(1)}%;width:${(s.b - s.a).toFixed(1)}%;background:${TIER[s.k].bar}"></span>`).join("");
    const labels = segs.map(s => `<span class="mono" style="left:${((s.a + s.b) / 2).toFixed(1)}%">${SHORT[s.k]}</span>`).join("");
    const eds = c.eds.map(([d, t]) => `<div class="ed" style="border-color:${TIER[t].border};background:${TIER[t].bg}"><span class="mono" style="color:${TIER[t].muted}">${DAY(d)}</span><span class="mono" style="color:${TIER[t].ink}">${esc(SHORT[t])}</span></div>`).join("");
    return `<div class="tile t-tier"><div class="row"><p class="lab">TIER · ${esc(T.name.toUpperCase())}</p><span class="small">${next}</span></div>
      <div class="ladder">${ticks}<div class="lbar">${bars}</div>${dot}<div class="llab">${labels}</div></div><div class="eds">${eds}</div></div>`;
  }
  function nowTile() {
    const n = P.now;
    return `<div class="tile"><p class="lab">NOW · A GAME</p><div class="big3"><b>${one(n.pts)}</b><b>${one(n.reb)}</b><b>${one(n.ast)}</b></div><p class="lab sub">PTS · REB · AST</p>
      <p class="small">${ts3(n.ts)} true shooting · ${n.gp} of ${n.tg} games · JPM ${sgn(P.card.jpm)} (off ${sgn(P.card.off)}, def ${sgn(P.card.def)})</p></div>`;
  }
  const STAT = { pts: [4, "PTS"], ast: [6, "AST"], reb: [5, "REB"] };
  let metric = "pts", sel = null;
  function gamesTile() {
    return `<div class="tile t-games"><div class="row"><p class="lab">EVERY GAME · TAP ONE</p><div class="pills" role="group" aria-label="Stat">${Object.keys(STAT).map(k => `<button class="pill" data-m="${k}" aria-pressed="${k === metric}">${STAT[k][1]}</button>`).join("")}</div></div><div id="gchart"></div><div class="gpick row" id="gpick"></div></div>`;
  }
  function drawGames() {
    const G = P.games, i = STAT[metric][0], W = 900, H = 170, x0 = 28, x1 = W - 4;
    if (!G.length) { $("#gchart").innerHTML = `<p class="small">No games yet.</p>`; return; }
    const vals = G.map(g => g[i]), max = Math.max(10, ...vals) * 1.1, avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const bw = (x1 - x0) / G.length, Y = v => 160 - v / max * 140;
    if (sel == null || sel >= G.length) sel = G.length - 1;
    const roll = vals.map((_, j) => { const s = vals.slice(Math.max(0, j - 4), j + 1); return s.reduce((a, b) => a + b, 0) / s.length; });
    const grid = [10, 20, 30, 40].filter(v => v < max).map(v => `<line x1="${x0}" x2="${x1}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--hair2)"/><text x="${x0 - 6}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--faint)">${v}</text>`).join("");
    const bars = G.map((g, j) => `<rect class="gb" data-j="${j}" x="${(x0 + j * bw + bw * .18).toFixed(1)}" y="${Y(g[i]).toFixed(1)}" width="${(bw * .64).toFixed(1)}" height="${Math.max(160 - Y(g[i]), 1).toFixed(1)}" rx="2" fill="${j === sel ? "var(--ink)" : g[i] >= avg ? "var(--blue)" : "var(--bluemid)"}"><title>${day(g[0])}: ${g[i]} ${STAT[metric][1]}</title></rect>`).join("");
    const line = roll.map((v, j) => (j ? "L" : "M") + (x0 + j * bw + bw / 2).toFixed(1) + " " + Y(v).toFixed(1)).join(" ");
    const months = []; let lastM = ""; G.forEach((g, j) => { const m = g[0].slice(5, 7); if (m !== lastM || j === G.length - 1) { months.push(`<text x="${(x0 + j * bw + bw / 2).toFixed(1)}" y="${H - 2}" text-anchor="middle" font-size="10" fill="var(--faint)">${day(g[0])}</text>`); lastM = m; } });
    $("#gchart").innerHTML = `<svg viewBox="0 0 ${W} ${H + 12}" width="100%" role="img" aria-label="${STAT[metric][1]} in each game">${grid}<line x1="${x0}" x2="${x1}" y1="${Y(avg).toFixed(1)}" y2="${Y(avg).toFixed(1)}" stroke="var(--ochre)" stroke-dasharray="5 4"/>${bars}<path d="${line}" fill="none" stroke="var(--blue)" stroke-width="1.6"/>${months.join("")}</svg>`;
    const g = G[sel];
    $("#gpick").innerHTML = `<span class="lab">${DAY(g[0])} · ${g[2] == null ? "" : g[2] ? "VS " : "AT "}${esc(g[1])}${sel === G.length - 1 ? " · LAST GAME" : ""}</span><b class="gline">${g[4]} pts · ${g[5]} reb · ${g[6]} ast · ${g[3]} min${g[7] == null ? "" : " · " + (g[7] > 0 ? "+" : "") + g[7]}</b><span class="small"><span style="color:var(--blue)">━</span> last 5 · <span style="color:var(--ochre)">┅</span> season</span>`;
    for (const r of document.querySelectorAll("#gchart .gb")) r.addEventListener("click", () => { sel = +r.dataset.j; drawGames(); });
  }
  function nextTile() {
    const n = P.next, f = P.form.f;
    if (!n) return `<div class="tile"><p class="lab">REST OF SEASON</p><p class="small">Not yet.</p></div>`;
    return `<div class="tile"><p class="lab">NEXT ${n.g} GAMES</p><div class="big3"><b>${one(n.pts)}</b><b>${one(n.reb)}</b><b>${one(n.ast)}</b></div>
      <p class="small">${f ? `October: ${one(f[0])} · ${one(f[1])} · ${one(f[2])}.` : ""} The line we expect from here.</p></div>`;
  }
  function fanTile() {
    const f = P.fan;
    return `<div class="tile"><p class="lab">FANTASY · 9 CATEGORIES</p><div class="row start"><b class="fbig">${f.ros == null ? "–" : "#" + f.ros}</b><span class="small">rest of season, of ${f.n}</span></div>
      <p class="small">${f.oct == null ? "" : "#" + f.oct + " in October"}${f.far == null ? "" : " · #" + f.far + " so far"}</p></div>`;
  }
  let shotsMode = "all", SHOTS = null;
  function shotsTile() {
    const z = P.zones;
    return `<section class="tile t-wide" aria-label="Shooting"><div class="row"><div><p class="lab">SHOOTING${z.through ? " · SHOTS THROUGH " + DAY(z.through) : ""}</p><h2 id="shead">Every shot this season</h2></div>
      <div class="pills" role="group" aria-label="Shots">${["all", "made", "missed"].map(k => `<button class="pill" data-s="${k}" aria-pressed="${k === shotsMode}">${k.toUpperCase()}</button>`).join("")}</div></div>
      <div id="court"></div><div class="zones">${(z.rows || []).map((r, j) => { const name = ["At the rim", "Paint", "Mid-range", "Corner 3", "Above-break 3"][j];
        const tone = r[1] == null || r[2] == null || r[0] < 10 ? "mut" : r[1] > r[2] ? "good" : r[1] < r[2] ? "bad" : "mut";
        return `<div class="zone ${tone}"><span>${name}</span><b>${r[1] == null ? "–" : r[1] + "%"}</b><span class="mono">${r[0]} · LG ${r[2] == null ? "–" : r[2] + "%"}</span></div>`; }).join("")}</div>
      <p class="small"><span style="color:var(--good)">●</span> made · <span style="color:var(--bad)">○</span> missed · tiles: green above the league, red below, grey level or under 10 shots</p></section>`;
  }
  function drawCourt() {
    const el = $("#court"); if (!el) return;
    const court = `<g fill="none" stroke="var(--courtln)" stroke-width="2"><rect x="-80" y="-47.5" width="160" height="190"/><path d="M-60 142.5 A60 60 0 0 0 60 142.5"/><path d="M-220 -47.5 L-220 92.5 A237.5 237.5 0 0 0 220 92.5 L220 -47.5"/><circle cx="0" cy="0" r="7.5"/><line x1="-30" x2="30" y1="-7.5" y2="-7.5"/><path d="M-40 0 A40 40 0 0 0 40 0"/></g>`;
    let dots = "";
    if (SHOTS) { const d = SHOTS.dt; for (let k = 0; k + 2 < d.length; k += 3) { const made = d[k + 2] === 1; if (shotsMode === "made" && !made) continue; if (shotsMode === "missed" && made) continue;
      dots += made ? `<circle cx="${d[k]}" cy="${d[k + 1]}" r="4.2" fill="var(--good)"/>` : `<circle cx="${d[k]}" cy="${d[k + 1]}" r="4.2" fill="none" stroke="var(--bad)" stroke-width="1.6"/>`; }
      const n = SHOTS.n; $("#shead").textContent = `${n[0]} shots, ${SHOTS.fg}%`; }
    el.innerHTML = `<svg viewBox="-250 -55 500 340" width="100%" role="img" aria-label="His shots on a half court">${court}${dots}</svg>`;
  }
  function formTile() {
    const F = P.form, s = F.s, G = P.games.slice(-5).reverse();
    const lens = [["Last 5", F["5"]], ["Last 10", F["10"]], ["Season", F.s], ["October", F.f]];
    const block = (lab, i, max) => `<div class="fblock"><span class="lab">${lab}</span><div>${lens.map(([n, v], j) => { const x = v == null ? null : v[i], base = s == null ? null : s[i];
      const fill = j < 2 ? (x == null || base == null ? "var(--track)" : x > base ? "var(--good)" : x < base ? "var(--bad)" : "var(--mut)") : j === 2 ? "var(--mut)" : "var(--track2)";
      const ink = j < 2 && x != null && base != null ? (x > base ? "var(--good)" : x < base ? "var(--bad)" : "var(--ink)") : "var(--ink)";
      return `<div class="frow"><span class="small">${n}</span><span class="ftrack"><span style="width:${x == null ? 0 : Math.min(100, x / max * 100).toFixed(1)}%;background:${fill}"></span></span><b style="color:${ink}">${one(x)}</b></div>`; }).join("")}</div></div>`;
    const pmax = Math.max(10, ...lens.map(l => l[1] ? l[1][0] : 0)) * 1.25, amax = Math.max(4, ...lens.map(l => l[1] ? l[1][2] : 0)) * 1.25;
    const l5 = F["5"];
    const hot = P.badges.find(b => b[0] === "heating_up");
    const mark = (v, base, d) => base == null ? "" : v >= base + d ? "good" : v <= base - d ? "bad" : "";
    const tags = [];
    if (G.length) { const n25 = G.filter(g => g[4] >= 25).length, a10 = G.filter(g => g[6] >= 10).length;
      if (n25 >= 3) tags.push(`25+ points in ${n25} of his last ${G.length}`); if (a10 >= 3) tags.push(`10+ assists in ${a10} of his last ${G.length}`);
      if (l5 && s && l5[3] - s[3] >= 2) tags.push(`${one(l5[3])} minutes, up from ${one(s[3])}`); }
    const rows = G.map(g => `<tr><td>${day(g[0])} ${g[2] == null ? "" : g[2] ? "vs " : "at "}${esc(g[1])}</td><td>${g[3]}</td><td class="${mark(g[4], s && s[0], 3)}">${g[4]}</td><td class="${mark(g[5], s && s[1], 2)}">${g[5]}</td><td class="${mark(g[6], s && s[2], 2)}">${g[6]}</td><td class="${g[7] > 0 ? "good" : g[7] < 0 ? "bad" : ""}">${g[7] == null ? "–" : (g[7] > 0 ? "+" : "") + g[7]}</td></tr>`).join("");
    return `<section class="tile t-wide" aria-label="Recent performance"><div class="row"><div><p class="lab">RECENT PERFORMANCE · LAST 5 GAMES</p><h2>${l5 ? `${one(l5[0])} pts · ${one(l5[1])} reb · ${one(l5[2])} ast` : "Not enough games yet"}</h2></div>${hot ? `<span class="hotchip mono">HEATING UP</span>` : ""}</div>
      ${block("POINTS", 0, pmax)}${block("ASSISTS", 2, amax)}
      <div class="tags">${tags.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>
      <table class="last5"><thead><tr><th>GAME</th><th>MIN</th><th>PTS</th><th>REB</th><th>AST</th><th>+/−</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="small"><span style="color:var(--good)">Green</span>: well above his season average · <span style="color:var(--bad)">red</span>: well below</p></section>`;
  }

  const p = P.p, home = P.home;
  document.body.innerHTML = defs + `<header class="hd"><a class="mark" href="${home}">hoop<span>Index</span></a>
    <nav class="mono" aria-label="Site"><a href="${home}">HOME</a><a href="${home}#stats=season">STATS</a><a href="${home}#fantasy=ros">FANTASY</a><a href="${home}#players" aria-current="page">PLAYERS</a></nav>
    <button class="theme mono" id="theme" aria-pressed="${dark}">${dark ? "DAYLIGHT" : "MIDNIGHT"}</button></header>
    <main><div class="title"><div><h1>${esc(p.name)} <span class="mono">${esc(p.team)} · ${esc(p.pos)}${p.age == null ? "" : " · " + p.age} · YEAR ${p.year}</span></h1>
      <span class="mono sub">${DAY(P.ed)} EDITION · GAMES THROUGH ${DAY(P.through)}</span></div>${badgeStrip()}</div>
    <div class="bento"><div class="tile t-card">${cardHTML()}</div>${tierTile()}${nowTile()}${gamesTile()}${nextTile()}${fanTile()}</div>
    <div class="two">${shotsTile()}${formTile()}</div>
    <section class="tile shelf" aria-label="Badges"><p class="lab">BADGES · ${P.badges.length} OF 12 · GIVEN EACH MONDAY</p><div class="bshelves">${badgeShelf()}</div></section>
    <p class="foot mono">Stats: NBA.com. JPM, skills, tiers, badges, the outlook and fantasy values are ${esc(P.site)}'s own. A card at 15+ minutes a game and 10+ games; tiers by JPM among card holders: Crown 1–5, Purple diamond 6–15, Diamond 16–30, Platinum 31–70, Gold 71–150, Silver 151–270, Bronze the rest. <a href="${home}#player=${encodeURIComponent(p.key)}">Full profile →</a> · ${esc(P.version)}</p></main>`;
  strikeCard(); drawGames(); drawCourt();
  for (const b of document.querySelectorAll("[data-m]")) b.addEventListener("click", () => { metric = b.dataset.m; for (const x of document.querySelectorAll("[data-m]")) x.setAttribute("aria-pressed", x === b); drawGames(); });
  for (const b of document.querySelectorAll("[data-s]")) b.addEventListener("click", () => { shotsMode = b.dataset.s; for (const x of document.querySelectorAll("[data-s]")) x.setAttribute("aria-pressed", x === b); drawCourt(); });
  $("#theme").addEventListener("click", () => { const on = root.getAttribute("data-theme") !== "midnight"; if (on) root.setAttribute("data-theme", "midnight"); else root.removeAttribute("data-theme"); try { localStorage.setItem(THEME_KEY, on ? "midnight" : "daylight"); } catch (e) {  } const t = $("#theme"); t.textContent = on ? "DAYLIGHT" : "MIDNIGHT"; t.setAttribute("aria-pressed", on); });
  if (P.shots) fetch(P.shots).then(r => r.ok ? r.json() : null).then(j => { if (j && j.k === p.key) { SHOTS = j; drawCourt(); } }).catch(() => {  });
})();
