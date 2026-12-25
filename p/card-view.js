(function () {
  'use strict';
  var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], PI = Math.PI;
  var none = function () { return Array(13).fill(null); };

  function fromPayload(P) {
    var d = String(P.ed || '').split('-').map(Number), c = P.card, now = P.now || {};
    return { k: P.p.key, n: P.p.name, t: P.p.team, p: P.p.pos, tier: c.tier, j: c.jpm, o: c.off, d: c.def, s: c.style || ['', ''],
      v: c.now || none(), l: c.last || null, pts: now.pts, reb: now.reb, ast: now.ast, ed: d.length === 3 ? MON[d[1] - 1] + ' ' + d[2] + ', ' + d[0] : '',
      y: P.season == null ? '' : P.season + '-' + String((Number(P.season) + 1) % 100).padStart(2, '0') };
  }

  async function mount(host, card, opts) {
    opts = opts || {};
    var width = opts.width || 280, px = width / 2.5;
    var make = function (tag, cls, up) { var e = document.createElement(tag); if (cls) e.className = cls; up.appendChild(e); return e; };
    var box = document.createElement('div'); box.className = 'hc-box'; box.style.width = px * 3.75 + 'px';
    var shade = make('div', 'hc-shade', box), cv = make('canvas', '', box), hit = make('button', 'hc-hit', box);
    cv.setAttribute('aria-hidden', 'true'); hit.type = 'button';
    var E = null, kept = {}, now = null, next = null, dead = false, lost = false, raf = 0, seen = true, fine = opts.fine || 2, ppi = px * 2;
    var pose = { rx: 0.06, ry: -0.24, vx: 0, vy: 0, base: 0, hot: false, tx: 0, ty: 0, drag: null, spin: null };
    var lamp = [0.4, 1.4, 3], aim = null, moved = false, last = 0, t0 = 0, pace = 16, mark = '', back = false, off = [];
    var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null, still = !!(mq && mq.matches), slow = false;
    var calm = function () { return still || slow; };
    var on = function (el, ev, f) { el.addEventListener(ev, f); off.push(function () { el.removeEventListener(ev, f); }); };
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var say = function () { hit.setAttribute('aria-label', now.c.n + ', ' + E.TIER[now.c.tier].name.toLowerCase() + ' card, JPM ' + (now.c.j == null ? 'not available' : (now.c.j > 0 ? '+' : '') + now.c.j.toFixed(1)) + '. Flip the card'); };
    var turned = function (b) { if (b !== back) { back = b; if (opts.onFlip) opts.onFlip(b); } };

    function size() { var w = Math.round(px * 3.75 * fine), h = Math.round(px * 4.5 * fine); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } ppi = h / 4.5; mark = ''; }
    async function letters(names) { if (!document.fonts) return; await Promise.race([Promise.all(['700', '800'].map(function (w) { return document.fonts.load(w + " 24px 'Barlow Condensed'", 'A\u0106' + names).catch(function () {}); })), wait(4000)]); }
    function get(c) {
      var id = c.k + '|' + (c.ed || ''), ks = Object.keys(kept);
      if (!kept[id]) {
        if (ks.length > 7) { var old = ks.find(function (k) { return kept[k] !== now && kept[k] !== next; }); if (old) { E.free(kept[old]); delete kept[old]; } }
        kept[id] = E.make(c, Math.max(420, Math.min(620, Math.round(ppi * 1.35))));
      }
      return kept[id];
    }
    function paint() {
      E.clear(); E.draw(now, { x: cv.width / 2, y: cv.height / 2, ppi: ppi, rx: pose.rx, ry: pose.ry, lamp: lamp });
      shade.style.transform = 'scaleX(' + Math.max(0.12, Math.abs(Math.cos(pose.ry))).toFixed(3) + ')';
    }
    function step(t) {
      var P = pose, gap = t - last, dt = Math.min(0.045, Math.max(0.001, gap / 1000)), s = (t - t0) / 1000, k, i; last = t;
      if (s > 3) { pace = pace * 0.94 + Math.min(gap, 120) * 0.06; if (pace > 28 && fine > 1) { fine = fine > 1.5 ? 1.5 : 1; pace = 16; size(); } else if (pace > 70) slow = true; }
      if (P.spin) {
        var S = P.spin; if (S.want && !next) next = get(S.want);
        if (S.want && !E.warm(next.c.tier)) S.t0 = t;
        var u = Math.min(1, (t - S.t0) / S.ms), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, was = P.ry;
        P.ry = S.from + (S.to - S.from) * e; P.rx += (0 - P.rx) * Math.min(1, dt * 7);
        if (S.want && next && P.ry >= S.cut) { now = next; next = null; S.want = null; say(); }
        P.vy = (P.ry - was) / dt; if (u >= 1) { P.spin = null; P.vy = P.vx = 0; P.base = S.to; }
      } else if (!P.drag) {
        var ty = P.base, tx = 0;
        if (P.hot) { ty += P.ty; tx = P.tx; } else if (!calm()) { ty += -0.24 * Math.cos(s * 0.62); tx = 0.06 * Math.cos(s * 0.83); } else { ty += -0.24; tx = 0.06; }
        var K = P.hot ? 85 : 42, C = 2 * Math.sqrt(K) * 0.86;
        P.vy += (K * (ty - P.ry) - C * P.vy) * dt; P.ry += P.vy * dt; P.vx += (K * (tx - P.rx) - C * P.vx) * dt; P.rx += P.vx * dt;
      }
      var goal = aim || (calm() ? [0.4, 1.4, 3] : [0.4 + 1.5 * Math.sin(s * 0.71), 1 + 0.9 * Math.cos(s * 0.53), 2.9]);
      for (k = Math.min(1, dt * 9), i = 0; i < 3; i++) lamp[i] += (goal[i] - lamp[i]) * k;
      if (calm()) { var m = [now.c.k, cv.width, P.rx.toFixed(4), P.ry.toFixed(4), lamp.map(function (x) { return x.toFixed(3); })].join(); if (m === mark) return; mark = m; }
      paint();
    }
    function loop(t) { if (dead) return; raf = requestAnimationFrame(loop); if (lost || !seen) { last = t; return; } step(t); }

    function flip() {
      if (pose.spin && pose.spin.want) return;
      var to = (Math.round(pose.base / PI) + 1) * PI; pose.base = to; turned(Math.round(to / PI) % 2 !== 0);
      if (calm()) { pose.ry = to; return; }
      pose.spin = { t0: performance.now(), ms: 760, from: pose.ry, to: to, cut: Infinity, want: null };
    }
    async function show(c) {
      await letters(c.n); if (dead) return; next = null; pose.drag = null; turned(false);
      if (calm()) { now = get(c); pose.base = 0; pose.ry = -0.24; say(); return; }
      var home = Math.round(pose.ry / (2 * PI)) * 2 * PI, to = home + 2 * PI;
      pose.spin = { t0: performance.now(), ms: 1050, from: pose.ry, to: to, cut: home + PI / 2 + 0.02, want: c }; pose.base = to;
    }
    function destroy() { dead = true; cancelAnimationFrame(raf); off.forEach(function (f) { f(); }); if (E) Object.keys(kept).forEach(function (k) { E.free(kept[k]); }); box.remove(); host.classList.remove('hc-host'); }

    try {
      size(); E = HoopCards(cv); if (!E) return null;
      await letters(card.n); now = get(card);
      for (var n = 0; !E.warm(card.tier); n++) { if (n > 600) throw new Error('the card took too long to start'); await wait(50); }
      paint();
    } catch (err) { console.warn('hoopIndex card:', err); if (E) { var x = E.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } return null; }
    host.classList.add('hc-host'); host.appendChild(box); say(); requestAnimationFrame(function () { box.classList.add('on'); });

    on(cv, 'webglcontextlost', function (e) { e.preventDefault(); lost = true; box.classList.remove('on'); });
    on(cv, 'webglcontextrestored', async function () {
      var want = pose.spin && pose.spin.want || now.c; pose.spin = null; pose.ry = pose.base; kept = {}; next = null;
      try { E = HoopCards(cv); now = get(want); while (!E.warm(want.tier)) await wait(50); say(); mark = ''; lost = false; box.classList.add('on'); } catch (err) { console.warn('hoopIndex card:', err); }
    });
    if (mq && mq.addEventListener) on(mq, 'change', function () { still = mq.matches; });
    var inch = function (e) { var r = box.getBoundingClientRect(), u = r.height / 4.5 || 1; return [(e.clientX - r.left - r.width / 2) / u, (r.top + r.height / 2 - e.clientY) / u]; };
    on(hit, 'pointerdown', function (e) { if (pose.spin) return; moved = false; pose.vy = 0; pose.drag = { x: e.clientX, y: e.clientY, t: performance.now(), sum: 0 }; try { hit.setPointerCapture(e.pointerId); } catch (err) {  } });
    on(hit, 'pointermove', function (e) {
      var p = inch(e), P = pose, D = P.drag; aim = [Math.max(-3, Math.min(3, p[0])), Math.max(-3, Math.min(3, p[1])), 2.5];
      if (D) {
        var dx = e.clientX - D.x, dy = e.clientY - D.y, t = performance.now(), dt = Math.max(0.008, (t - D.t) / 1000), k = 0.0085 * 336 / (px * 3); D.sum += Math.abs(dx) + Math.abs(dy); if (D.sum > 6) moved = true;
        P.ry += dx * k; P.rx = Math.max(-0.7, Math.min(0.7, P.rx + dy * k * 0.7)); P.vy = P.vy * 0.6 + dx * k / dt * 0.4; D.x = e.clientX; D.y = e.clientY; D.t = t; return;
      }
      P.hot = e.pointerType !== 'touch'; P.ty = p[0] / 1.25 * 0.34; P.tx = -p[1] / 1.75 * 0.30;
    });
    on(hit, 'pointerleave', function () { aim = null; pose.hot = false; });
    var up = function () { var P = pose; if (!P.drag) return; P.drag = null; if (!moved) return; P.vy = Math.max(-14, Math.min(14, P.vy)); P.base = Math.round((P.ry + P.vy * 0.22) / PI) * PI; P.hot = false; turned(Math.round(P.base / PI) % 2 !== 0); };
    on(hit, 'pointerup', up); on(hit, 'pointercancel', up);
    on(hit, 'click', function () { if (moved) { moved = false; return; } flip(); });
    if (window.IntersectionObserver) { var io = new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; }); io.observe(box); off.push(function () { io.disconnect(); }); }
    t0 = last = performance.now(); raf = requestAnimationFrame(loop);
    return { flip: flip, show: show, destroy: destroy, element: box };
  }
  window.HoopCardView = { mount: mount, fromPayload: fromPayload };
})();
