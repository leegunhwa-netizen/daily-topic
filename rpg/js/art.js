/* SAFETY HERO — art: 캐릭터·위험요인·타일 그리기 (이미지가 없거나 실패하면 이 대체 그래픽을 사용) */
(function (SH) {
  'use strict';
  const A = SH.ART = {};
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };

  /* 사람(안전관리자·근로자): (x, y)=발 위치, s=키(px) */
  A.person = function (c, x, y, s, o = {}) {
    const k = s / 44, dir = o.dir || 'down', ph = o.moving ? Math.sin(o.t / 90) : 0, tier = o.tier || 0;
    const img = o.player ? SH.IMG.player : o.worker ? SH.IMG.worker : null;
    if (img) { const h = s * 1.15, w = h * img.width / img.height; c.save(); if (dir === 'left') { c.translate(x, 0); c.scale(-1, 1); c.translate(-x, 0); } c.drawImage(img, x - w / 2, y - h + Math.abs(ph) * 2, w, h); c.restore(); return; }
    c.save(); c.translate(x, y); c.scale(k, k);
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, 0, 12, 4, 0, 0, 7); c.fill();
    if (tier >= 6) { c.fillStyle = '#f97316'; c.beginPath(); c.moveTo(-10, -30); c.lineTo(10, -30); c.lineTo(13 + ph * 2, -6); c.lineTo(-13 + ph * 2, -6); c.fill(); }
    if (tier >= 7) { c.strokeStyle = 'rgba(255,215,0,.55)'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, -22, 18, 26, 0, 0, 7); c.stroke(); }
    // 다리·안전화
    const lg = ph * 4;
    c.fillStyle = '#334155'; c.fillRect(-6, -15 + Math.max(0, lg) * .3, 5, 13); c.fillRect(1, -15 + Math.max(0, -lg) * .3, 5, 13);
    c.fillStyle = '#5b3a1e'; c.fillRect(-7, -3 - Math.max(0, lg) * .5, 7, 4); c.fillRect(0, -3 - Math.max(0, -lg) * .5, 7, 4);
    // 몸·조끼
    const vest = o.vest || '#a3e635';
    c.fillStyle = '#1e3a5f'; c.beginPath(); c.roundRect(-10, -31, 20, 18, 4); c.fill();
    c.fillStyle = vest; c.beginPath(); c.roundRect(-9, -31, 18, 17, 4); c.fill();
    if (tier >= 1 || o.stripes) { c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(-9, -24, 18, 2.4); c.fillRect(-9, -19, 18, 2.4); }
    if (tier >= 2 && o.player) { c.fillStyle = '#e5484d'; c.fillRect(-13, -29, 4, 6); }
    if (tier >= 3 && o.player) { c.fillStyle = '#111'; c.fillRect(6, -33, 3, 6); c.fillRect(7, -37, 1, 4); }
    if (tier >= 4 && o.player) { c.fillStyle = '#facc15'; c.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566, r = i % 1 ? 1 : 2.6; c.lineTo(-4 + Math.cos(a) * 2.6, -27 + Math.sin(a) * 2.6); c.lineTo(-4 + Math.cos(a + .628) * 1.1, -27 + Math.sin(a + .628) * 1.1); } c.fill(); }
    // 팔
    c.fillStyle = '#f2c9a0'; c.fillRect(-13, -29 + ph * 2, 3.5, 11); c.fillRect(9.5, -29 - ph * 2, 3.5, 11);
    // 머리
    c.beginPath(); c.arc(0, -36, 6.5, 0, 7); c.fill();
    if (dir !== 'up') { c.fillStyle = '#1f2937'; const ex = dir === 'left' ? -2 : dir === 'right' ? 2 : 0; c.fillRect(-3.2 + ex, -37, 1.8, 2); c.fillRect(1.4 + ex, -37, 1.8, 2); }
    if (o.glasses) { c.fillStyle = 'rgba(34,211,238,.85)'; c.fillRect(-5, -38, 10, 3); }
    // 안전모 (단계별 색)
    const hc = o.helmet || (tier >= 5 ? '#ffd54a' : '#ffffff');
    c.fillStyle = hc; c.beginPath(); c.arc(0, -39, 8, Math.PI, 0); c.fill(); c.fillRect(-9.5, -40, 19, 2.6);
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = .8; c.beginPath(); c.arc(0, -39, 8, Math.PI, 0); c.stroke();
    const st = o.stripe || (o.player ? [null, null, null, '#2f7cf6', '#e5484d', '#e5484d', '#e5484d', '#e5484d'][tier] : null);
    if (st) { c.fillStyle = st; c.fillRect(-1, -47, 2, 7); }
    if (o.smart) { c.fillStyle = '#38bdf8'; c.beginPath(); c.arc(0, -46.5, 1.8, 0, 7); c.fill(); }
    c.restore();
  };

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
  A.boss = function (c, x, y, s, t, cleared) { c.fillStyle = '#8b5e34'; c.fillRect(x - s * .45, y - s * .3, s * .9, s * .14); A.person(c, x, y - s * .05, s * .9, { vest: '#ef4444', helmet: '#fff', stripe: '#ef4444' }); A.bubble(c, x + s * .35, y - s * .95, s * .16, cleared ? '✓' : '★', cleared ? '#18a596' : '#ffc915', cleared ? '#fff' : '#13203a'); };
  A.hatch = function (c, x, y, r) { c.fillStyle = '#374151'; c.beginPath(); c.ellipse(x, y, r, r * .7, 0, 0, 7); c.fill(); c.strokeStyle = '#ffc915'; c.lineWidth = 3; c.setLineDash([6, 5]); c.beginPath(); c.ellipse(x, y, r + 5, r * .7 + 5, 0, 0, 7); c.stroke(); c.setLineDash([]); c.strokeStyle = '#6b7280'; c.lineWidth = 2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x - r * .7, y + i * r * .22); c.lineTo(x + r * .7, y + i * r * .22); c.stroke(); } };
  A.portal = function (c, x, y, t, locked) { const p = 1 + Math.sin(t / 300) * .1; c.save(); c.strokeStyle = locked ? 'rgba(148,163,184,.8)' : 'rgba(255,201,21,.95)'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 20 * p, 9 * p, 0, 0, 7); c.stroke(); c.fillStyle = locked ? 'rgba(148,163,184,.25)' : 'rgba(255,201,21,.25)'; c.fill(); c.restore(); };
  A.alarm = function (c, x, y, t) { const p = (t / 600) % 1; c.save(); c.strokeStyle = `rgba(229,72,77,${1 - p})`; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 14 + p * 40, 0, 7); c.stroke(); A.bubble(c, x, y - 30, 12, '!', '#e5484d', '#fff'); c.restore(); };
})(window.SH);
