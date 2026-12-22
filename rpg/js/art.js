/* SAFETY HERO — art: 캐릭터·위험요인·타일 그리기 (이미지가 없거나 실패하면 이 대체 그래픽을 사용) */
(function (SH) {
  'use strict';
  const A = SH.ART = {};
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };

  /* 발 위치 그림자 (반투명 타원) */
  A.shadow = function (c, x, y, w) { const g = c.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, 'rgba(0,0,0,.38)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(x, y); c.scale(1, .36); c.translate(-x, -y); c.fillStyle = g; c.beginPath(); c.arc(x, y, w, 0, 7); c.fill(); c.restore(); };
  /* 레벨별 장비 (보호구 기본 기능은 처음부터, 레벨 변화는 디자인 위주) */
  A.gear = lv => ({ radio: lv >= 10, tablet: lv >= 10, pro: lv >= 20, smartHelmet: lv >= 30, glasses: lv >= 40, leader: lv >= 50, integ: lv >= 70, hero: lv >= 90, legend: lv >= 100 });

  /* 사람: (x, y)=발 위치, s=키(px). role: player | worker | foreman */
  A.person = function (c, x, y, s, o = {}) {
    const role = o.role || (o.player ? 'player' : 'worker'), dir = o.dir || 'down', t = o.t || 0, mv = !!o.moving;
    const lv = o.lv || 1, G = o.player ? A.gear(lv) : {};
    const wph = t / 95, step = mv ? Math.sin(wph * 2) : 0, bob = mv ? Math.abs(Math.sin(wph * 2)) * s * .05 : Math.sin(t / 650) * s * .012;
    if (!o.noShadow) A.shadow(c, x, y, s * .32);
    // 뒤쪽 효과 (높은 레벨)
    if (G.legend || G.hero) { c.save(); const g = c.createRadialGradient(x, y - s * .55, s * .1, x, y - s * .55, s * .75); g.addColorStop(0, G.legend ? 'rgba(255,215,0,.35)' : 'rgba(249,115,22,.25)'); g.addColorStop(1, 'rgba(255,215,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y - s * .55, s * .75, 0, 7); c.fill(); c.restore(); }
    const OF = o.player && SH.LOOT && SH.LOOT.outfit ? SH.LOOT.outfit() : null; // 세트 완성 복장(SET 14~16)
    const WK = !o.noWalk && SH.WALKS && ((OF && SH.WALKS['set_' + OF]) || SH.WALKS[o.player ? 'player' : (role === 'foreman' ? 'foreman' : 'worker')]);
    if (WK && !mv && WK.idle) { // 서 있을 때: 같은 캐릭터 이미지의 정지 자세(다리를 모은 프레임) + 가벼운 숨쉬기
      const r = WK.rows[dir] ?? 0, f = WK.idle[dir] ?? 0, k = s * 1.22 / WK.h, br = 1 + Math.sin(t / 650) * .008;
      c.drawImage(WK.im, f * WK.fw, r * WK.fh, WK.fw, WK.fh, x - WK.fw / 2 * k, y - WK.foot * k * br, WK.fw * k, WK.fh * k * br);
      if (o.player && !OF) overlayGear(c, x, y, s, G, dir, t); return; }
    if (WK && mv) { // 걷기 애니메이션: 방향별 행 × 8프레임, 발 위치 기준 (정지 시에는 기존 정지 이미지)
      const r = WK.rows[dir] ?? 0, f = Math.floor(o.wt || 0) % WK.cols, k = s * 1.22 / WK.h;
      c.drawImage(WK.im, f * WK.fw, r * WK.fh, WK.fw, WK.fh, x - WK.fw / 2 * k, y - WK.foot * k, WK.fw * k, WK.fh * k);
      if (o.player && !OF) overlayGear(c, x, y, s, G, dir, t); return; }
    const spr = SH.SPR && SH.SPR[role];
    if (spr) { // 3D 스프라이트: 방향 전환 + 보행 흔들림(임시) — 정지 이미지를 걷기 프레임으로 쓰지 않음
      const im = spr[dir] || spr.down, ih = im.height - (im.padB || 0) - (im.padT || 0), h = s * 1.22 * (ih / spr.h) * (im.height / ih), w = h * im.width / im.height, pb = (im.padB || 0) / im.height * h;
      c.save(); c.translate(x, y - bob); c.rotate(mv ? Math.sin(wph * 2) * .045 : 0); c.scale(mv ? 1 + Math.abs(step) * .02 : 1, mv ? 1 - Math.abs(step) * .025 : 1);
      c.drawImage(im, -w / 2, -h + pb, w, h); c.restore();
      if (o.player) overlayGear(c, x, y - bob, s, G, dir, t);
      return;
    }
    // ---------- 대체 그래픽 (3D 느낌 치비 캐릭터) ----------
    c.save(); c.translate(x, y - bob); const k = s / 48; c.scale(k, k);
    const side = dir === 'left' ? -1 : dir === 'right' ? 1 : 0, back = dir === 'up';
    const vest = o.vest || (role === 'foreman' ? '#ef4444' : '#a3e635');
    const suit = G.pro ? '#1e3a8a' : role === 'foreman' ? '#334155' : '#3b4a63';
    const sh = (col, a) => { const n = parseInt(col.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * a))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
    if (G.hero) { c.fillStyle = G.legend ? '#facc15' : '#f97316'; c.beginPath(); c.moveTo(-9, -30); c.quadraticCurveTo(-15 + step * 2, -10, -12 + step * 3, -4); c.lineTo(12 + step * 3, -4); c.quadraticCurveTo(15 + step * 2, -10, 9, -30); c.fill(); }
    // 다리·안전화
    const L = step * 4.5;
    const leg = (ox, d) => { const g = c.createLinearGradient(ox - 3, 0, ox + 3, 0); g.addColorStop(0, sh(suit, 1.15)); g.addColorStop(1, sh(suit, .7)); c.fillStyle = g; c.beginPath(); c.roundRect(ox - 3, -16 - Math.max(0, d) * .4, 6, 13, 2); c.fill(); c.fillStyle = '#4a2f17'; c.beginPath(); c.roundRect(ox - 3.6 + side * 1.2, -4 - Math.max(0, d) * .6, 7.2, 4.6, 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(ox - 3, -4 - Math.max(0, d) * .6, 6, 1); };
    if (side) { leg(-1 + L * .4, L); leg(1 - L * .4, -L); } else { leg(-3.5, L); leg(3.5, -L); }
    // 몸통 (작업복 + 조끼)
    let g = c.createLinearGradient(-11, 0, 11, 0); g.addColorStop(0, sh(suit, 1.2)); g.addColorStop(1, sh(suit, .65));
    c.fillStyle = g; c.beginPath(); c.roundRect(-10.5, -33, 21, 19, 6); c.fill();
    g = c.createLinearGradient(-10, -32, 10, -14); g.addColorStop(0, sh(vest, 1.15)); g.addColorStop(1, sh(vest, .75));
    c.fillStyle = g; if (back) { c.beginPath(); c.roundRect(-9.5, -32, 19, 17, 5); c.fill(); } else { c.beginPath(); c.roundRect(-9.5, -32, 8, 17, 4); c.roundRect(1.5, -32, 8, 17, 4); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.92)'; c.fillRect(-9.5, -24.5, 19, 2.2); c.fillRect(-9.5, -19.5, 19, 2.2);
    if (back && o.player) { c.fillStyle = '#13203a'; c.font = '900 4px system-ui'; c.textAlign = 'center'; c.fillText('SAFETY', 0, -27.5); }
    if (G.leader && !back) { c.fillStyle = '#f97316'; c.fillRect(side >= 0 ? -11.5 : 7.5, -30, 4, 6); }
    if (role === 'foreman' && !back) { c.fillStyle = '#fff'; c.fillRect(-1, -31, 2, 15); }
    // 팔
    const arm = (ox, d) => { c.fillStyle = sh(suit, .95); c.beginPath(); c.roundRect(ox - 2.2, -31 + d, 4.4, 12, 2.2); c.fill(); c.fillStyle = '#f2c9a0'; c.beginPath(); c.arc(ox, -18.5 + d, 2.3, 0, 7); c.fill(); };
    if (side) arm(side * 2, step * 2.5); else { arm(-12, step * 2.2); arm(12, -step * 2.2); }
    if (G.tablet && !back && !side) { c.fillStyle = '#0f172a'; c.beginPath(); c.roundRect(8.5, -24 - step * 2.2, 7, 9, 1.5); c.fill(); c.fillStyle = '#38bdf8'; c.fillRect(9.5, -23 - step * 2.2, 5, 6); }
    if (role === 'foreman' && !back) { c.fillStyle = '#111827'; c.fillRect(-14, -26 + step * 2, 3, 7); }
    // 머리 (큰 머리 치비)
    g = c.createRadialGradient(-2, -43, 1, 0, -40, 9.5); g.addColorStop(0, '#ffe0c2'); g.addColorStop(1, '#e0a77c');
    c.fillStyle = g; c.beginPath(); c.arc(0, -40, 8.6, 0, 7); c.fill();
    if (!back) {
      const ex = side * 3.2;
      c.fillStyle = '#1f2937';
      if (side) { c.beginPath(); c.ellipse(ex + side * 1.2, -40, 1.2, 1.7, 0, 0, 7); c.fill(); }
      else { c.beginPath(); c.ellipse(-3, -40, 1.2, 1.7, 0, 0, 7); c.ellipse(3, -40, 1.2, 1.7, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(244,114,182,.35)'; c.beginPath(); c.arc(-5, -37, 1.6, 0, 7); c.arc(5, -37, 1.6, 0, 7); c.fill(); c.strokeStyle = '#7c2d12'; c.lineWidth = .8; c.beginPath(); c.arc(0, -36.6, 1.6, .2, Math.PI - .2); c.stroke(); }
      if (G.glasses || o.glasses) { c.fillStyle = 'rgba(34,211,238,.8)'; c.beginPath(); c.roundRect(side ? ex - 1 : -6.5, -41.8, side ? 6 : 13, 3.4, 1.5); c.fill(); }
    } else { c.fillStyle = '#3b2a1e'; c.beginPath(); c.arc(0, -38.5, 7.8, .15, Math.PI - .15); c.fill(); }
    // 안전모
    const hc = o.helmet || (role === 'foreman' ? '#ffffff' : G.legend ? '#ffd54a' : '#ffffff');
    g = c.createLinearGradient(0, -53, 0, -41); g.addColorStop(0, '#fff'); g.addColorStop(.25, hc); g.addColorStop(1, sh(hc.length === 7 ? hc : '#ffffff', .78));
    c.fillStyle = g; c.beginPath(); c.ellipse(0, -44.5, 10, 8.5, 0, Math.PI, 0); c.fill();
    c.fillStyle = sh(hc.length === 7 ? hc : '#ffffff', .82); c.beginPath(); c.ellipse(side * 2, -44.3, side ? 11.5 : 11.2, 2.2, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-3.5, -49.5, 3, 1.4, -.4, 0, 7); c.fill();
    const st = o.stripe || (o.player ? (lv >= 41 ? '#e5484d' : lv >= 21 ? '#2f7cf6' : null) : role === 'foreman' ? '#ef4444' : null);
    if (st) { c.fillStyle = st; c.fillRect(-1.2, -53, 2.4, 8.5); }
    if (o.player && !back && !side) { c.fillStyle = '#ea002c'; c.font = '900 4.2px system-ui'; c.textAlign = 'center'; c.fillText('SK', 0, -46.5); }
    if (G.smartHelmet || o.smart) { c.fillStyle = '#38bdf8'; c.shadowColor = '#38bdf8'; c.shadowBlur = 4; c.beginPath(); c.arc(side ? side * -6 : 6.5, -48, 1.5, 0, 7); c.fill(); c.shadowBlur = 0; }
    if (G.radio) { c.strokeStyle = '#111827'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(side ? -side * 7 : -8, -30); c.lineTo(side ? -side * 7 : -8, -36); c.stroke(); c.fillStyle = '#111827'; c.fillRect(side ? -side * 7 - 2 : -10, -30, 4, 6); }
    if (G.integ && !back) { c.fillStyle = '#22d3ee'; c.shadowColor = '#22d3ee'; c.shadowBlur = 5; c.beginPath(); c.arc(side ? 0 : -5, -27, 1.6, 0, 7); c.fill(); c.shadowBlur = 0; }
    c.restore();
  };
  function overlayGear(c, x, y, s, G, dir, t) { // 스프라이트 위 레벨 장비 표시 (작은 아이콘·빛)
    if (G.integ) { c.save(); c.fillStyle = '#22d3ee'; c.shadowColor = '#22d3ee'; c.shadowBlur = 6; c.beginPath(); c.arc(x + s * .22, y - s * .62, s * .035, 0, 7); c.fill(); c.restore(); }
    if (G.leader) { c.save(); c.strokeStyle = 'rgba(249,115,22,.5)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, s * .36, s * .12, 0, 0, 7); c.stroke(); c.restore(); }
  }

  /* 나용이 동료 (원형 얼굴 이미지, 없으면 대체 그림) */
  A.nayongi = function (c, x, y, r, gold) {
    const im = SH.IMG.nayong || SH.IMG.token;
    c.save();
    if (gold) { c.shadowColor = '#ffd700'; c.shadowBlur = 16; }
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = gold ? '#ffe27a' : '#fff'; c.fill(); c.shadowBlur = 0;
    if (im && !gold) { c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); if (SH.IMG.nayong) c.drawImage(im, x - r * 1.2, y - r * 1.25, r * 2.4, r * 2.4); else c.drawImage(im, x - r, y - r, r * 2, r * 2); c.restore(); }
    else { c.fillStyle = '#1f2937'; c.beginPath(); c.arc(x - r * .35, y, r * .16, 0, 7); c.arc(x + r * .35, y, r * .16, 0, 7); c.fill(); c.fillStyle = gold ? '#f59e0b' : '#f9a8d4'; c.beginPath(); c.arc(x - r * .55, y + r * .3, r * .12, 0, 7); c.arc(x + r * .55, y + r * .3, r * .12, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - r * .55, r * .55, Math.PI, 0); c.fill(); }
    c.strokeStyle = gold ? '#f59e0b' : '#ffc915'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
    c.restore();
  };

  /* 위험요인 그림: (x, y)=왼쪽 위, s=크기 — 기존 게임의 그림을 그대로 이어서 씀 */
  A.hazard = function (c, k, x, y, s, fixed, t) {
    const m = s / 2; c.save(); c.translate(x, y);
    const R = (a, b, w, hh, col) => { c.fillStyle = col; c.fillRect(a * s, b * s, w * s, hh * s); };
    if (k === 'hole' || k === 'manhole') { c.fillStyle = '#0f172a'; c.beginPath(); c.ellipse(m, m * 1.1, s * .38, s * .26, 0, 0, 7); c.fill(); if (fixed) { c.fillStyle = '#ffc915'; c.beginPath(); c.ellipse(m, m * 1.05, s * .4, s * .28, 0, 0, 7); c.fill(); } }
    else if (k === 'vehicle') { R(.12, .4, .6, .35, '#f59e0b'); R(.2, .25, .3, .2, '#fbbf24'); R(.1, .72, .7, .12, '#1f2937'); c.strokeStyle = '#d97706'; c.lineWidth = s * .08; c.beginPath(); c.moveTo(s * .7, s * .5); c.lineTo(s * .9, s * .2); c.lineTo(s * .95, s * .45); c.stroke(); }
    else if (k === 'dump') { R(.08, .35, .55, .32, '#eab308'); R(.62, .45, .28, .22, '#facc15'); R(.1, .7, .8, .1, '#1f2937'); R(.1, .25, .5, .12, '#7c5a35'); }
    else if (k === 'pile') { R(.42, .05, .14, .75, '#ef4444'); R(.25, .72, .5, .18, '#374151'); }
    else if (k === 'slope') { c.fillStyle = '#7c5a35'; c.beginPath(); c.moveTo(0, s * .9); c.lineTo(s, s * .1); c.lineTo(s, s * .9); c.fill(); }
    else if (k === 'mud') { c.fillStyle = fixed ? '#dcc38e' : '#5b3a1e'; c.beginPath(); c.ellipse(m, m * 1.2, s * .42, s * .22, 0, 0, 7); c.fill(); }
    else if (k === 'heavy' || k === 'back') { R(.1, .55, .8, .12, '#64748b'); R(.1, .68, .8, .08, '#475569'); }
    else if (k === 'load' || k === 'wind') { c.strokeStyle = '#334155'; c.lineWidth = 2; c.beginPath(); c.moveTo(m, 0); c.lineTo(m, s * .3); c.stroke(); R(.15, .3, .7, .16, '#b45309'); }
    else if (k === 'rope') { c.strokeStyle = '#94a3b8'; c.lineWidth = s * .07; c.beginPath(); c.arc(m, m, s * .28, 0, 5.5); c.stroke(); }
    else if (k === 'rebar') { c.strokeStyle = '#b45309'; c.lineWidth = s * .06; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * (.25 + i * .25), s * .9); c.lineTo(s * (.25 + i * .25), s * .45); c.stroke(); if (fixed) { c.fillStyle = '#f97316'; c.beginPath(); c.arc(s * (.25 + i * .25), s * .43, s * .07, 0, 7); c.fill(); } } }
    else if (k === 'forklift') { R(.1, .4, .5, .38, '#f59e0b'); R(.6, .2, .06, .6, '#374151'); R(.62, .7, .3, .05, '#374151'); R(.1, .78, .5, .08, '#1f2937'); }
    else if (k === 'fire') { R(.55, .45, .35, .4, '#c69c6d'); if (!fixed) { c.fillStyle = '#ff8a00'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(s * (.25 + Math.sin(t / 120 + i) * .1), s * (.5 + i * .06), s * .04, 0, 7); c.fill(); } } else R(.1, .4, .13, .4, '#dc2626'); }
    else if (k === 'gypsum') { R(.05, .5, .9, .3, '#f1ede4'); c.strokeStyle = '#9ca3af'; c.lineWidth = 1; c.strokeRect(s * .05, s * .5, s * .9, s * .3); }
    else if (k === 'tl') { R(.15, .75, .7, .12, '#1f2937'); R(.2, .3, .6, .08, '#f59e0b'); c.strokeStyle = '#f59e0b'; c.lineWidth = 2; c.beginPath(); c.moveTo(s * .25, s * .75); c.lineTo(s * .75, s * .38); c.moveTo(s * .75, s * .75); c.lineTo(s * .25, s * .38); c.stroke(); }
    else if (k === 'elec' || k === 'lock') { R(.2, .15, .6, .7, '#94a3b8'); R(.27, .22, .46, .56, '#e2e8f0'); c.fillStyle = k === 'lock' ? '#ef4444' : '#facc15'; c.beginPath(); c.moveTo(s * .55, s * .3); c.lineTo(s * .4, s * .52); c.lineTo(s * .52, s * .52); c.lineTo(s * .45, s * .72); c.lineTo(s * .62, s * .45); c.lineTo(s * .5, s * .45); c.fill(); }
    else if (k === 'tank' || k === 'rescue') { c.fillStyle = '#64748b'; c.beginPath(); c.ellipse(m, m * 1.1, s * .4, s * .32, 0, 0, 7); c.fill(); c.fillStyle = '#1f2937'; c.beginPath(); c.ellipse(m, m * .95, s * .16, s * .1, 0, 0, 7); c.fill(); }
    else if (k === 'chem') { R(.25, .25, .5, .6, '#16a34a'); R(.25, .35, .5, .05, '#14532d'); R(.25, .7, .5, .05, '#14532d'); }
    else if (k === 'mixer') { R(.3, .5, .4, .35, '#94a3b8'); c.strokeStyle = '#334155'; c.lineWidth = 3; c.beginPath(); c.moveTo(m, s * .15); c.lineTo(m, s * .55); c.stroke(); }
    else if (k === 'tool' || k === 'grinder' || k === 'cable') { R(.2, .5, .5, .15, '#f97316'); R(.6, .42, .22, .3, '#374151'); }
    else if (k === 'stair') { c.fillStyle = '#9ca3af'; for (let i = 0; i < 4; i++) c.fillRect(s * (.1 + i * .2), s * (.8 - i * .18), s * .2, s * (.1 + i * .18)); }
    else if (k === 'heat') { c.fillStyle = '#f59e0b'; c.beginPath(); c.arc(s * .75, s * .2, s * .12, 0, 7); c.fill(); }
    else if (k === 'fall') { R(.05, .45, .9, .08, '#6b7280'); R(.1, .53, .05, .4, '#6b7280'); R(.85, .53, .05, .4, '#6b7280'); }
    const person = !fixed && !['hole', 'rope', 'rebar', 'mud', 'gypsum', 'slope', 'elec', 'chem'].includes(k);
    if (person) A.person(c, s * .3, s * .95, s * .72, { vest: '#fb923c', helmet: k === 'grinder' ? '#fff' : '#fde68a' });
    c.restore();
  };

  /* 상태 표시: found(빨강 !), fixing(파랑 진행), verify(노랑 확인), done(초록 체크) */
  A.marker = function (c, x, y, r, state, t, prog) {
    c.save();
    if (state === 'found') { const p = 1 + Math.sin(t / 220) * .12; c.strokeStyle = 'rgba(229,72,77,.95)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * p, 0, 7); c.stroke(); A.bubble(c, x + r * .7, y - r * .75, r * .36, '!', '#e5484d', '#fff'); }
    else if (state === 'fixing') { c.strokeStyle = 'rgba(47,124,246,.35)'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.strokeStyle = '#2f7cf6'; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog); c.stroke(); A.bubble(c, x + r * .7, y - r * .75, r * .36, '…', '#2f7cf6', '#fff'); }
    else if (state === 'verify') { const p = 1 + Math.sin(t / 160) * .15; c.strokeStyle = '#ffc915'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * p, 0, 7); c.stroke(); A.bubble(c, x + r * .7, y - r * .75, r * .4, '✓', '#ffc915', '#13203a'); }
    else if (state === 'done') { A.bubble(c, x + r * .7, y - r * .75, r * .32, '✓', '#18a596', '#fff'); }
    c.restore();
  };
  A.sparks = function (c, x, y, t, col) { c.save(); c.fillStyle = col; for (let i = 0; i < 6; i++) { const a = (t / 120 + i * 1.7) % 6.283, d = ((t / 7 + i * 37) % 14); c.globalAlpha = 1 - d / 14; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * .6, 1.4, 0, 7); c.fill(); } c.restore(); };
  A.after = function (c, x, y, s) { // 개선 완료 후: 안전 펜스·콘·녹색 표지
    c.save(); c.fillStyle = 'rgba(34,197,94,.22)'; c.beginPath(); c.ellipse(x, y, s * .55, s * .2, 0, 0, 7); c.fill();
    const cone = (cx) => { c.fillStyle = '#f97316'; c.beginPath(); c.moveTo(cx, y - s * .34); c.lineTo(cx - s * .08, y - 2); c.lineTo(cx + s * .08, y - 2); c.fill(); c.fillStyle = '#fff'; c.fillRect(cx - s * .05, y - s * .2, s * .1, s * .04); c.fillStyle = '#374151'; c.fillRect(cx - s * .11, y - 3, s * .22, 3); };
    cone(x - s * .45); cone(x + s * .45); c.strokeStyle = '#22c55e'; c.lineWidth = 2; c.setLineDash([5, 3]); c.beginPath(); c.moveTo(x - s * .45, y - s * .26); c.lineTo(x + s * .45, y - s * .26); c.stroke(); c.restore(); };
  A.bubble = function (c, x, y, r, txt, bg, fg) { c.fillStyle = bg; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.stroke(); c.fillStyle = fg; c.font = `900 ${r * 1.3}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + 1); };
  A.label = function (c, x, y, txt, bg = 'rgba(9,23,49,.85)', fg = '#fff', size = 11) {
    c.font = `800 ${size}px system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif`; const w = c.measureText(txt).width + 12;
    c.fillStyle = bg; c.beginPath(); c.roundRect(x - w / 2, y - size, w, size * 1.7, size * .8); c.fill(); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y - size * .15);
  };

  /* 타일 (실내 현장): 벽은 윗면+앞면으로 입체감 */
  A.tile = function (c, ch, x, y, s, pal, gx, gy, below) {
    if (ch === '#') {
      c.fillStyle = pal.wall; c.fillRect(x, y, s, s);
      if (below !== '#') { c.fillStyle = pal.wall2; c.fillRect(x, y + s * .62, s, s * .38); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x, y + s * .62, s, 2); }
      c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(x + 2, y + 2, s - 4, 3);
      if ((gx * 7 + gy * 3) % 5 === 0) { c.fillStyle = pal.acc; c.fillRect(x + s * .15, y + s * .2, s * .7, s * .07); }
      return;
    }
    c.fillStyle = (gx + gy) % 2 ? pal.floor : pal.floor2; c.fillRect(x, y, s, s);
    c.fillStyle = 'rgba(0,0,0,.05)'; c.fillRect(x, y, s, 1); c.fillRect(x, y, 1, s);
    if (ch === ':') { c.fillStyle = pal.path; c.fillRect(x, y, s, s); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x + 2, y, 3, s); c.fillRect(x + s - 5, y, 3, s); }
  };
  A.office = function (c, x, y, s) { c.fillStyle = '#2f7cf6'; c.fillRect(x - s * .45, y - s * .7, s * .9, s * .7); c.fillStyle = '#1e40af'; c.fillRect(x - s * .45, y - s * .7, s * .9, s * .12); c.fillStyle = '#bfdbfe'; c.fillRect(x - s * .35, y - s * .48, s * .25, s * .2); c.fillStyle = '#fff'; c.fillRect(x + .05 * s, y - s * .45, s * .25, s * .45); };
  A.boss = function (c, x, y, s, t, cleared) { c.fillStyle = '#8b5e34'; c.fillRect(x - s * .45, y - s * .3, s * .9, s * .14); A.person(c, x, y - s * .05, s * .95, { role: 'foreman', t, dir: 'down' }); A.bubble(c, x + s * .35, y - s * .95, s * .16, cleared ? '✓' : '★', cleared ? '#18a596' : '#ffc915', cleared ? '#fff' : '#13203a'); };
  A.hatch = function (c, x, y, r) { c.fillStyle = '#374151'; c.beginPath(); c.ellipse(x, y, r, r * .7, 0, 0, 7); c.fill(); c.strokeStyle = '#ffc915'; c.lineWidth = 3; c.setLineDash([6, 5]); c.beginPath(); c.ellipse(x, y, r + 5, r * .7 + 5, 0, 0, 7); c.stroke(); c.setLineDash([]); c.strokeStyle = '#6b7280'; c.lineWidth = 2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x - r * .7, y + i * r * .22); c.lineTo(x + r * .7, y + i * r * .22); c.stroke(); } };
  A.portal = function (c, x, y, t, locked) { const p = 1 + Math.sin(t / 300) * .1; c.save(); c.strokeStyle = locked ? 'rgba(148,163,184,.8)' : 'rgba(255,201,21,.95)'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 20 * p, 9 * p, 0, 0, 7); c.stroke(); c.fillStyle = locked ? 'rgba(148,163,184,.25)' : 'rgba(255,201,21,.25)'; c.fill(); c.restore(); };
  A.alarm = function (c, x, y, t) { const p = (t / 600) % 1; c.save(); c.strokeStyle = `rgba(229,72,77,${1 - p})`; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 14 + p * 40, 0, 7); c.stroke(); A.bubble(c, x, y - 30, 12, '!', '#e5484d', '#fff'); c.restore(); };
})(window.SH);
