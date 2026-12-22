/* SAFETY HERO — world: 맵·충돌·이동·입력(WASD/방향키/조이스틱)·카메라·그리기·미니맵 */
(function (SH) {
  'use strict';
  const W = SH.W = { id: null, def: null, objs: [], npcs: [], target: null, zone: null, charH: 48 };
  const P = SH.P = { x: 0, y: 0, dir: 'down', moving: false, t: 0, trail: [] };
  const cv = () => SH.$('cv'), mm = () => SH.$('mini');
  let ctx, mctx, zoom = 1, cam = { x: 0, y: 0 }, last = 0, stepAcc = 0, miniBase = null, nearHint = {};
  const input = { x: 0, y: 0, keys: {}, joy: null };

  /* ---------- 맵 만들기 ---------- */
  W.enter = function (id, pos) {
    const d = SH.MAPS[id]; W.id = id; W.def = d; W.objs = []; W.npcs = []; nearHint = {};
    if (d.type === 'image') {
      W.w = d.w; W.h = d.h; W.blocks = d.blocks; W.tile = 0;
      d.portals.forEach(p => W.objs.push({ kind: 'portal', x: p.x, y: p.y, r: 30, to: p.to, label: p.label, hatch: p.hatch }));
      d.places.forEach(p => W.objs.push({ kind: p.type, x: p.x, y: p.y, r: 34, label: p.label }));
      d.npcs.forEach((n, i) => W.npcs.push({ kind: 'npc', i, ...n, hx: n.x, hy: n.y, x: n.x, y: n.y, r: 26, t: Math.random() * 9 }));
      W.spots = d.spots.map(s => ({ x: s[0], y: s[1] }));
      W.start = { x: d.start[0], y: d.start[1] };
      const key = W.bgKey(id); if (d.img && SH.IMG[key] === undefined) { SH.IMG[key] = null; SH.loadImageW(key, d.img).then(() => { if (W.id === id) buildMini(); }); }
    } else {
      const T = W.tile = d.tile; W.grid = d.layout.map(r => [...r]); W.gw = W.grid[0].length; W.gh = W.grid.length; W.w = W.gw * T; W.h = W.gh * T;
      W.spots = []; let ni = 0;
      W.grid.forEach((row, gy) => row.forEach((ch, gx) => {
        const cx = gx * T + T / 2, cy = gy * T + T / 2;
        if (ch === 'P') { W.start = { x: cx, y: cy + 8 }; row[gx] = '.'; }
        else if (ch === 'h') { W.spots.push({ x: cx, y: cy + 10 }); row[gx] = '.'; }
        else if (ch === 'n') { const n = d.npcs[ni]; if (n) W.npcs.push({ kind: 'npc', i: ni, ...n, hx: cx, hy: cy + 14, x: cx, y: cy + 14, r: 30, t: Math.random() * 9 }); ni++; row[gx] = '.'; }
        else if (ch === 'O') W.objs.push({ kind: 'office', x: cx, y: cy + T * .45, r: 40, label: '현장 사무소', gx, gy });
        else if (ch === 'B') W.objs.push({ kind: 'boss', x: cx, y: cy + T * .45, r: 40, label: '작업반장', gx, gy });
        else if (ch === 'X') { W.objs.push({ kind: 'portal', x: cx, y: cy + 8, r: 30, to: 'hub', label: '현장 본부로' }); row[gx] = '.'; }
      }));
    }
    const p = pos && !W.blocked(pos.x, pos.y) ? pos : W.start;
    P.x = p.x; P.y = p.y; P.trail = [{ x: P.x, y: P.y }]; W.snap = true;
    if (SH.CT) { SH.CT.tradeNpcs(id).forEach(n => W.npcs.push(n)); SH.CT.nayReset(); }
    buildMini(); W.fixReach(); W.refresh(); SH.SYS && SH.SYS.goldenHint && SH.SYS.goldenHint(); if (ctx) W.resize();
  };
  W.fixReach = function () { // 걸어서 닿을 수 없는 자리에 있는 위험요인은 가장 가까운 닿는 자리로 옮김 (예전 좌표·좁은 구석 등)
    try {
      const g = SH.G, L = g && g.hz && g.hz[W.id]; if (!L || !L.length || !W.def || W.def.type !== 'image') return;
      const C2 = 8, gw = Math.ceil(W.w / C2), gh = Math.ceil(W.h / C2), seen = new Uint8Array(gw * gh);
      const free = (x, y) => { if (x < 0 || y < 0 || x >= gw || y >= gh) return false; const cx = x * C2 + C2 / 2, cy = y * C2 + C2 / 2; return !W.blocked(cx, cy, true) && !W.blocked(cx - 6, cy, true) && !W.blocked(cx + 6, cy, true) && !W.blocked(cx, cy - 5, true) && !W.blocked(cx, cy + 5, true); }; // 여유 폭: 좁은 틈은 통로로 치지 않음
      let sx = Math.floor(W.start.x / C2), sy = Math.floor(W.start.y / C2);
      if (!free(sx, sy)) { let f = null; for (let r = 1; r < 12 && !f; r++) for (let dy = -r; dy <= r && !f; dy++) for (let dx = -r; dx <= r; dx++) if (free(sx + dx, sy + dy)) { f = [sx + dx, sy + dy]; break; } if (!f) return; [sx, sy] = f; }
      const q = [sy * gw + sx]; seen[q[0]] = 1;
      for (let h = 0; h < q.length; h++) { const c = q[h], x = c % gw, y = (c / gw) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * gw + nx; if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && !seen[k] && free(nx, ny)) { seen[k] = 1; q.push(k); } } }
      const near = (x, y, r) => { for (let yy = Math.floor((y - r) / C2); yy <= Math.floor((y + r) / C2); yy++) for (let xx = Math.floor((x - r) / C2); xx <= Math.floor((x + r) / C2); xx++) if (xx >= 0 && yy >= 0 && xx < gw && yy < gh && seen[yy * gw + xx] && Math.hypot(xx * C2 + 4 - x, yy * C2 + 4 - y) <= r) return true; return false; };
      let moved = 0;
      L.forEach(h => { if (h.st === 'done' || near(h.x, h.y + 6, 40)) return;
        const sp = (W.def.spots || []).map(s => ({ x: s[0], y: s[1] })).filter(s => near(s.x, s.y + 6, 24) && !L.some(o => o !== h && Math.hypot(o.x - s.x, o.y - s.y) < 34)).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
        if (sp) { h.x = sp.x; h.y = sp.y; moved++; } });
      if (moved) SH.save();
    } catch (e) { }
  };
  W.refresh = function () { // 위험요인·이벤트 오브젝트 다시 만들기
    W.objs = W.objs.filter(o => !['hazard', 'emergency', 'golden'].includes(o.kind));
    (SH.G.hz[W.id] || []).forEach(h => W.objs.push({ kind: 'hazard', h, x: h.x, y: h.y, r: 34 }));
    const E = SH.EM; if (E && E.map === W.id) W.objs.push({ kind: 'emergency', x: E.x, y: E.y, r: 40 });
    const g = SH.G.golden; if (g && !g.found && g.map === W.id) W.objs.push({ kind: 'golden', x: g.x, y: g.y, r: 30 });
  };

  /* ---------- 충돌 ---------- */
  const FW = 8, FH = 5;
  W.blocked = function (x, y) {
    if (x < FW || y < FH + 20 || x > W.w - FW || y > W.h - 2) return true;
    if (W.tile) {
      const T = W.tile;
      for (const [dx, dy] of [[-FW, -FH], [FW, -FH], [-FW, FH], [FW, FH]]) {
        const gx = Math.floor((x + dx) / T), gy = Math.floor((y + dy) / T), ch = W.grid[gy] && W.grid[gy][gx];
        if (ch === undefined || ch === '#' || ch === 'O' || ch === 'B') return true;
      }
      return false;
    }
    for (const [bx, by, bw, bh] of W.blocks) if (x + FW > bx && x - FW < bx + bw && y + FH > by && y - FH < by + bh) return true;
    return false;
  };
  W.bgKey = id => id === 'hub' ? 'hub' : 'map_' + id;
  W.onPath = function (x, y) {
    if (W.def.paths) return W.def.paths.some(([px, py, pw, ph]) => x > px && x < px + pw && y > py && y < py + ph);
    if (W.tile) { const ch = W.grid[Math.floor(y / W.tile)]?.[Math.floor(x / W.tile)]; return ch === ':'; }
    return (x > 518 && x < 588) || (y > 312 && y < 352); // 본부의 녹색 십자 통로
  };
  W.randomFloor = function () {
    for (let i = 0; i < 200; i++) { const x = 30 + Math.random() * (W.w - 60), y = 40 + Math.random() * (W.h - 70); if (!W.blocked(x, y) && Math.hypot(x - P.x, y - P.y) > 120) return { x, y }; }
    return { x: W.start.x, y: W.start.y };
  };

  /* ---------- 입력 ---------- */
  const KEYMAP = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  addEventListener('keydown', e => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (KEYMAP[e.code]) { input.keys[e.code] = 1; if (SH.inGame && SH.inGame()) e.preventDefault(); }
    SH.onKey && SH.onKey(e);
  });
  addEventListener('keyup', e => { delete input.keys[e.code]; });
  addEventListener('blur', () => { input.keys = {}; input.joy = null; showJoy(); });
  function showJoy() { const b = SH.$('joyBase'), k = SH.$('joyKnob'); if (!b) return; if (!input.joy) { b.classList.remove('on'); return; } b.classList.add('on'); b.style.left = input.joy.ox + 'px'; b.style.top = input.joy.oy + 'px'; k.style.transform = `translate(${input.joy.dx}px,${input.joy.dy}px)`; }
  W.bindJoystick = function (zone) {
    zone.addEventListener('pointerdown', e => { if (SH.UI.isOpen()) return; zone.setPointerCapture(e.pointerId); const r = zone.getBoundingClientRect(); input.joy = { id: e.pointerId, ox: e.clientX - r.left, oy: e.clientY - r.top, dx: 0, dy: 0 }; showJoy(); SH.unlockAudio(); });
    zone.addEventListener('pointermove', e => { const j = input.joy; if (!j || j.id !== e.pointerId) return; const r = zone.getBoundingClientRect(); let dx = e.clientX - r.left - j.ox, dy = e.clientY - r.top - j.oy; const L = Math.hypot(dx, dy), M = 46; if (L > M) { dx *= M / L; dy *= M / L; } j.dx = dx; j.dy = dy; showJoy(); });
    const end = e => { if (input.joy && input.joy.id === e.pointerId) { input.joy = null; showJoy(); } };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  };

  /* ---------- 화면 터치로 이동 (BFS 길찾기) ---------- */
  const C = 8;
  W.screenToWorld = function (cx, cy) { const r = cv().getBoundingClientRect(), d = W.dpr || 1; return { x: cam.x + (cx - r.left) * d / zoom, y: cam.y + (cy - r.top) * d / zoom }; };
  W.findPath = function (fx, fy, tx, ty, lim) { // 공통 BFS 길찾기 (주인공 터치 이동·NPC 이동)
    const gw = Math.ceil(W.w / C), gh = Math.ceil(W.h / C), id = (x, y) => y * gw + x, free = (x, y) => { if (x < 0 || y < 0 || x >= gw || y >= gh) return null; const cx = x * C + C / 2, cy = y * C + C / 2; return !W.blocked(cx, cy) && !W.blocked(cx - 2, cy) && !W.blocked(cx + 2, cy) && !W.blocked(cx, cy - 2) && !W.blocked(cx, cy + 2); };
    const sx = Math.floor(fx / C), sy = Math.floor(fy / C); let ex = Math.floor(tx / C), ey = Math.floor(ty / C);
    if (!free(ex, ey)) { let best = null, bd = 1e9; for (let dy = -24; dy <= 24; dy++) for (let dx = -24; dx <= 24; dx++) if (free(ex + dx, ey + dy)) { const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [ex + dx, ey + dy]; } } if (!best) return null; [ex, ey] = best; }
    const prev = new Int32Array(gw * gh).fill(-1), q = [id(sx, sy)]; prev[q[0]] = q[0]; let found = false;
    for (let h = 0; h < q.length && q.length < (lim || 60000); h++) { const c = q[h], x = c % gw, y = (c / gw) | 0; if (x === ex && y === ey) { found = true; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!free(nx, ny)) continue; const k = id(nx, ny); if (prev[k] < 0) { prev[k] = c; q.push(k); } } }
    if (!found) return null; const path = []; let c = id(ex, ey); while (c !== prev[c]) { path.unshift({ x: (c % gw) * C + C / 2, y: ((c / gw) | 0) * C + C / 2 }); c = prev[c]; }
    return path;
  };
  W.goTo = function (tx, ty, obj) {
    const path = W.findPath(P.x, P.y, tx, ty); if (!path) return false;
    W.path = path; W.pathObj = obj || null; return true;
  };
  W.tapAt = function (cx, cy) {
    const p = W.screenToWorld(cx, cy); let hit = null, bd = 1e9;
    [...W.objs, ...W.npcs].forEach(o => { if (o.kind === 'hazard' && o.h.st === 'hidden') return; if (o.kind === 'golden' && Math.hypot(o.x - P.x, o.y - P.y) > SH.revealR() * .8 * (SH.LOOT && SH.LOOT.has('feather') ? 2 : 1)) return; const d = Math.hypot(o.x - p.x, o.y - 20 - p.y); if (d < 36 && d < bd) { bd = d; hit = o; } });
    if (hit && Math.hypot(hit.x - P.x, hit.y - (P.y - 10)) < hit.r + 18) { SH.SYS.interact(hit); return; }
    W.goTo(hit ? hit.x : p.x, hit ? hit.y + 6 : p.y, hit);
  };

  /* ---------- 업데이트 ---------- */
  W.update = function (dt, now) {
    let vx = 0, vy = 0;
    for (const k in input.keys) { vx += KEYMAP[k][0]; vy += KEYMAP[k][1]; }
    if (input.joy) { vx = input.joy.dx / 46; vy = input.joy.dy / 46; if (Math.hypot(vx, vy) < .2) vx = vy = 0; }
    if (vx || vy) W.path = null;
    else if (W.path && !SH.UI.isOpen()) { // 화면 터치 이동 (경로 따라가기)
      let n = W.path[0]; while (n && Math.hypot(n.x - P.x, n.y - P.y) < 6) { W.path.shift(); n = W.path[0]; }
      if (n) { vx = n.x - P.x; vy = n.y - P.y; }
      else { const o = W.pathObj; W.path = null; W.pathObj = null; if (o && Math.hypot(o.x - P.x, o.y - (P.y - 10)) < o.r + 40) SH.SYS.interact(o); }
    }
    const L = Math.hypot(vx, vy); if (L > 1) { vx /= L; vy /= L; }
    P.moving = L > .05 && !SH.UI.isOpen();
    if (P.moving) {
      let sp = 128 * (SH.eff('speed') || 1) * (SH.LOOT ? 1 + Math.min(60, SH.LOOT.sum('speed')) / 100 : 1) * ((SH.EV.cur && SH.EV.cur.def.speed) || 1); if (W.onPath(P.x, P.y)) sp *= SH.eff('pathSpeed') || 1;
      const nx = P.x + vx * sp * dt, ny = P.y + vy * sp * dt;
      const ox = P.x, oy = P.y; if (!W.blocked(nx, P.y)) P.x = nx; if (!W.blocked(P.x, ny)) P.y = ny;
      if (W.path && P.x === ox && P.y === oy) W.path = null;
      { const ax = Math.abs(vx), ay = Math.abs(vy), hz = P.dir === 'left' || P.dir === 'right'; // 대각선: 주 이동 방향, 경계에서 깜빡임 방지
        const useX = hz ? ax * 1.15 >= ay : ax > ay * 1.15; P.dir = useX ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down'); }
      SH.walkStep(P, Math.hypot(P.x - ox, P.y - oy), 'player');
      const lt = P.trail[0]; if (!lt || Math.hypot(lt.x - P.x, lt.y - P.y) > 10) { P.trail.unshift({ x: P.x, y: P.y }); P.trail.length = Math.min(P.trail.length, 8); }
      stepAcc += dt; if (stepAcc > .32) { stepAcc = 0; SH.sfx('step'); }
    }
    P.t = now;
    // NPC 산책
    if (SH.CT) SH.CT.nayUpdate(dt, now);
    W.npcs.forEach(n => { if (SH.NPCAI) return SH.NPCAI.update(n, dt, now); if (n.trade) return SH.CT.npcMove(n, dt); n.t += dt; const tx = n.hx + Math.sin(n.t * .5) * 18, ty = n.hy + Math.cos(n.t * .37) * 8; n.moving = Math.hypot(tx - n.x, ty - n.y) > .3; n.dir = tx < n.x ? 'left' : 'right'; n.x = tx; n.y = ty; });
    // 숨은 위험요인 발견·근처 알림
    const R = SH.revealR();
    W.objs.forEach(o => {
      const d = Math.hypot(o.x - P.x, o.y - P.y);
      if (o.kind === 'hazard' && o.h.st === 'hidden') {
        if (d < R || autoReveal(o.h)) SH.SYS.onFound(o.h);
        else if (d < R * 2 && !nearHint[o.h.id]) { nearHint[o.h.id] = 1; SH.UI.hint(SH.eff('alert') ? '스마트 안전모 알림: 근처에 위험요인이 있어요!' : '나용이: 근처에 위험요인이 있는 것 같아요…'); if (SH.eff('alert')) SH.sfx('find'); }
      }
      if (o.kind === 'golden' && d < R * .8 * (SH.LOOT && SH.LOOT.has('feather') ? 2 : 1) && !o.seen) { o.seen = 1; SH.UI.hint('반짝! 저기 뭔가 빛나고 있어요…'); } else if (o.kind === 'golden' && d < R * 2.2 && !o.warm) { o.warm = 1; SH.UI.hint('✨ 가까워요! 근처에서 반짝임이 느껴져요'); }
    });
    // 순찰 구역
    if (W.def.zones) { const z = W.def.zones.find(z => P.x > z.rect[0] && P.x < z.rect[0] + z.rect[2] && P.y > z.rect[1] && P.y < z.rect[1] + z.rect[3]); if (z && W.zone !== z.id) { W.zone = z.id; SH.SYS.onZone(z.id, z.name); } else if (!z) W.zone = null; }
    // 상호작용 대상
    let best = null, bd = 1e9;
    [...W.objs, ...W.npcs].forEach(o => { if (o.kind === 'hazard' && o.h.st === 'hidden') return; if (o.kind === 'hazard' && o.h.st === 'fixing') return; const d = Math.hypot(o.x - P.x, o.y - (P.y - 10)); if (d < o.r + 18 && d < bd) { bd = d; best = o; } });
    W.target = best; SH.LOOT && SH.LOOT.tick(dt, now);
  };
  function autoReveal(h) { const q = SH.HQ[h.qid]; if (!q) return false; if (SH.eff('twin')) return true; if (SH.eff('autoWalk') && (q.category === 'walk' || q.category === 'handling')) return true; if (SH.eff('gasDetect') && q.category === 'confined') return true; return false; }

  /* ---------- 연출 효과 (흔들림·점멸 없이 부드럽게) ---------- */
  W.fx = [];
  W.addFx = function (type, x, y, o = {}) { W.fx.push({ type, x, y, t0: performance.now(), dur: o.dur || 1200, text: o.text, color: o.color || '#22c55e' }); if (W.fx.length > 40) W.fx.shift(); };
  function drawFx(c, now) {
    W.fx = W.fx.filter(f => now - f.t0 < f.dur);
    W.fx.forEach(f => {
      const p = Math.max(0, (now - f.t0) / f.dur), e = 1 - Math.pow(1 - p, 3); c.save(); c.globalAlpha = 1 - p * p; // 화면 시각이 효과 시작보다 앞설 때 음수 반지름 방지
      if (f.type === 'ring') { c.strokeStyle = f.color; c.lineWidth = 4 * (1 - p) + 1; c.beginPath(); c.ellipse(f.x, f.y, 14 + e * 46, (14 + e * 46) * .5, 0, 0, 7); c.stroke(); }
      else if (f.type === 'check') { const r = 16 + e * 6; c.fillStyle = '#16a34a'; c.beginPath(); c.arc(f.x, f.y - 50 - e * 12, r, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x - r * .45, f.y - 50 - e * 12); c.lineTo(f.x - r * .1, f.y - 50 - e * 12 + r * .35); c.lineTo(f.x + r * .5, f.y - 50 - e * 12 - r * .35); c.stroke();
        for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, d = 20 + e * 40; c.fillStyle = i % 2 ? '#22c55e' : '#ffc915'; c.beginPath(); c.arc(f.x + Math.cos(a) * d, f.y - 50 + Math.sin(a) * d * .7, 3 * (1 - p), 0, 7); c.fill(); } }
      else if (f.type === 'text') { c.font = '900 15px system-ui,sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(9,23,49,.9)'; c.strokeText(f.text, f.x, f.y - 60 - e * 34); c.fillStyle = f.color; c.fillText(f.text, f.x, f.y - 60 - e * 34); }
      else if (f.type === 'spark') { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + p, d = 10 + e * 30; c.fillStyle = f.color; c.beginPath(); c.arc(f.x + Math.cos(a) * d, f.y - 30 + Math.sin(a) * d, 2.5, 0, 7); c.fill(); } }
      c.restore();
    });
  }
  /* 화면 UI(HUD·퀘스트·미니맵)와 겹치는 라벨은 그리지 않음 */
  let uiRects = [], uiT = 0;
  function uiBlock(wx, wy, wpx) {
    const now = performance.now(); if (now - uiT > 400) { uiT = now; uiRects = ['hud', 'tracker', 'mmWrap', 'topBtns', 'topInfo', 'actBtns'].map(id => SH.$(id)).filter(e => e && e.offsetParent).map(e => e.getBoundingClientRect()); }
    const d = W.dpr || 1, z = zoom / d, sx = (wx - cam.x) * z, sy = (wy - cam.y) * z, hw = wpx * z / 2;
    return uiRects.some(r => sx + hw > r.left && sx - hw < r.right && sy + 12 > r.top && sy - 12 < r.bottom);
  }
  const vis = (o, m = 80) => o.x > cam.x - m && o.x < cam.x + W.vw + m && o.y > cam.y - m && o.y < cam.y + W.vh + m * 1.6;

  /* ---------- 그리기 ---------- */
  W.resize = function () {
    const c = cv(), dpr = Math.min(2, devicePixelRatio || 1), r = c.getBoundingClientRect();
    c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); ctx = c.getContext('2d');
    zoom = SH.clamp(r.height / 340, .9, 2.2) * dpr * (W.zoomMul || 1); W.dpr = dpr;
    if (W.w && W.def && W.def.type === 'image' && W.id !== 'hub') zoom = Math.max(zoom, c.width / W.w); // 세로로 긴 현장은 화면 가로를 꽉 채움
    W.charH = SH.clamp(r.height * .15, 48, 72) / (zoom / dpr) / 1.15;
    const m = mm(); if (m) { m.width = m.clientWidth * dpr; m.height = m.clientHeight * dpr; mctx = m.getContext('2d'); }
  };
  W.render = function (now) {
    if (!ctx || !W.def) return; const c = ctx, Wc = c.canvas.width, Hc = c.canvas.height;
    const vw = Wc / zoom, vh = Hc / zoom;
    const tx = W.w <= vw ? (W.w - vw) / 2 : SH.clamp(P.x - vw / 2, 0, W.w - vw), ty = W.h <= vh ? (W.h - vh) / 2 : SH.clamp(P.y - 20 - vh / 2, 0, W.h - vh);
    const cdt = Math.min(.1, (now - (W.lastR || now)) / 1000); W.lastR = now; // 부드러운 카메라 추적
    if (W.snap || Math.hypot(tx - cam.x, ty - cam.y) > 400) { cam.x = tx; cam.y = ty; W.snap = false; } else { const k = 1 - Math.exp(-cdt * 7); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; }
    W.cam = cam; W.vw = vw; W.vh = vh;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0b1220'; c.fillRect(0, 0, Wc, Hc);
    c.setTransform(zoom, 0, 0, zoom, -cam.x * zoom, -cam.y * zoom); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    // 바닥
    if (W.tile) {
      const T = W.tile, x0 = Math.max(0, Math.floor(cam.x / T)), y0 = Math.max(0, Math.floor(cam.y / T)), x1 = Math.min(W.gw - 1, Math.ceil((cam.x + vw) / T)), y1 = Math.min(W.gh - 1, Math.ceil((cam.y + vh) / T));
      for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) { const ch = W.grid[gy][gx]; SH.ART.tile(c, ch === 'O' || ch === 'B' ? '.' : ch, gx * T, gy * T, T + .5, W.def.pal, gx, gy, W.grid[gy + 1] && W.grid[gy + 1][gx]); }
    } else if (SH.IMG[W.bgKey(W.id)]) c.drawImage(SH.IMG[W.bgKey(W.id)], 0, 0, W.w, W.h);
    else drawHubFallback(c);
    // 바닥 표시물
    W.objs.forEach(o => { if (o.kind === 'portal') { if (o.hatch) SH.ART.hatch(c, o.x, o.y, 18); SH.ART.portal(c, o.x, o.y, now, !SH.SYS.canEnter(o.to)); } });
    // 세로 정렬해서 그리기
    const list = [...W.objs.filter(o => o.kind !== 'portal'), ...W.npcs, { kind: 'player', x: P.x, y: P.y }];
    list.push({ kind: 'nay', x: SH.NAYO.x, y: SH.NAYO.y });
    list.filter(o => o.kind === 'player' || vis(o)).sort((a, b) => a.y - b.y).forEach(o => drawObj(c, o, now));
    drawFx(c, now); SH.LOOT && SH.LOOT.draw(c, now);
    if (SH.CT) { const d = W.dpr || 1; SH.CT.overlay(c, c.canvas.width, c.canvas.height, (P.x - cam.x) * zoom, (P.y - 24 - cam.y) * zoom, now, zoom); c.setTransform(zoom, 0, 0, zoom, -cam.x * zoom, -cam.y * zoom); }
    // 라벨
    W.objs.forEach(o => { if ((o.kind === 'portal' || o.kind === 'office' || o.kind === 'edu') && Math.hypot(o.x - P.x, o.y - P.y) < 200 && o !== W.target) { const t = o.label + (o.kind === 'portal' && !SH.SYS.canEnter(o.to) ? ' 🔒' : ''), ly = o.y - (o.kind === 'portal' ? 22 : 56); if (!uiBlock(o.x, ly, t.length * 11 + 14)) SH.ART.label(c, o.x, ly, t, o.kind === 'portal' ? 'rgba(249,115,22,.92)' : 'rgba(9,23,49,.88)'); } });
    if (W.def.dark) { // 지하: 손전등 효과
      c.setTransform(1, 0, 0, 1, 0, 0); const sx = (P.x - cam.x) * zoom, sy = (P.y - 20 - cam.y) * zoom, g = c.createRadialGradient(sx, sy, 40 * zoom, sx, sy, SH.revealR() * 2.2 * zoom);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.82)'); c.fillStyle = g; c.fillRect(0, 0, Wc, Hc); c.setTransform(zoom, 0, 0, zoom, -cam.x * zoom, -cam.y * zoom);
    }
    // 상호작용 안내
    const t = W.target; if (t && !uiBlock(t.x, t.y - 50, 90)) SH.ART.label(c, t.x, t.y - (t.kind === 'npc' ? 58 : 44), (SH.touch ? '' : 'E ') + targetText(t), 'rgba(255,201,21,.95)', '#13203a', 12);
    if (now - (W.lastMini || 0) > 150) { W.lastMini = now; drawMini(now); }
  };
  function targetText(t) { return { hazard: t.h && t.h.st === 'verify' ? '개선 완료 확인' : '조사', npc: '대화', portal: '이동', office: W.id === 'hub' ? '상황실·상점' : '휴식·상점', edu: '안전교육', boss: '위험성평가', emergency: '비상 대응!', golden: '확인하기' }[t.kind] || '조사'; }
  function drawObj(c, o, now) {
    if (o.kind === 'player') { SH.LOOT && SH.LOOT.drawUnder(c, now); SH.ART.person(c, o.x, o.y, W.charH, { player: true, dir: P.dir, moving: P.moving, wt: P.wt, t: now, lv: SH.G.lv, smart: SH.G.equip.helmet === 'helmet_smart', glasses: !!SH.G.equip.glasses }); SH.LOOT && SH.LOOT.drawOver && SH.LOOT.drawOver(c, now); return; }
    if (o.kind === 'nay') { SH.CT.nayDraw(c, now, 6.5); return; } // 나용이 크기(기존 13 → 절반)
    if (o.kind === 'npc') { const wk = o.working && o.trade ? Math.sin(now / 160) * 1.5 : 0; SH.ART.person(c, o.x, o.y + wk * 0, W.charH * .96, { role: o.role || 'worker', vest: o.v, helmet: '#fde68a', dir: o.dir, moving: o.moving, wt: o.wt, t: now * .8 });
      if (o.badge) SH.ART.label(c, o.x, o.y - W.charH * 1.62, o.badge, o.badge[0] === '⛔' || o.badge[0] === '📣' ? 'rgba(229,72,77,.92)' : 'rgba(9,23,49,.82)', '#fff', 9);
      if (o.working && o.trade && /🔥|⚡|🔧/.test(o.icon || '')) SH.ART.sparks(c, o.x + 12, o.y - W.charH * .45, now, o.icon === '⚡' ? '#7dd3fc' : '#ffb35c');
      const done = SH.SYS.tbmDone(o); if (o.trade) SH.ART.label(c, o.x, o.y - W.charH * 1.38, (o.icon || '') + ' ' + o.n, 'rgba(9,23,49,.72)', '#fff', 9.5); SH.ART.bubble(c, o.x + 14, o.y - W.charH * 1.15, 7, done ? '…' : '!', done ? '#64748b' : '#ffc915', done ? '#fff' : '#13203a'); return; }
    if (o.kind === 'hazard') { const h = o.h; if (h.st === 'hidden') return; const q = SH.HQ[h.qid]; if (h.st === 'done') SH.ART.after(c, o.x, o.y, 52); else { c.save(); c.strokeStyle = 'rgba(229,72,77,.6)'; c.lineWidth = 2; c.setLineDash([4, 3]); c.beginPath(); c.ellipse(o.x, o.y, 30, 11, 0, 0, 7); c.stroke(); c.restore(); }
      SH.ART.hazard(c, q.sprite, o.x - 24, o.y - 40, 48, h.st === 'done', now); SH.ART.marker(c, o.x, o.y - 16, 26, h.st, now, h.st === 'fixing' ? SH.clamp(1 - (h.until - Date.now()) / (h.dur || 1), 0, 1) : 0); return; }
    if (o.kind === 'office' && (W.tile || W.id !== 'hub')) { SH.ART.office(c, o.x, o.y, 48); return; }
    if (o.kind === 'boss') { SH.ART.boss(c, o.x, o.y, 48, now, SH.G.cleared[W.id]); return; }
    if (o.kind === 'edu' || o.kind === 'office') { SH.ART.bubble(c, o.x, o.y - 30, 11, o.kind === 'edu' ? '교' : '상', '#2f7cf6', '#fff'); return; }
    if (o.kind === 'emergency') { SH.ART.alarm(c, o.x, o.y, now); return; }
    if (o.kind === 'golden') { if (Math.hypot(o.x - P.x, o.y - P.y) < SH.revealR() * .8 * (SH.LOOT && SH.LOOT.has('feather') ? 2 : 1)) { const NS = SH.NAYS, yy = o.y - 18 + Math.sin(now / 200) * 3; if (NS) { const h = 34, sc = h / NS.h, f = Math.floor(now / 250) % NS.cols, g = c.createRadialGradient(o.x, yy, 2, o.x, yy, 26); g.addColorStop(0, 'rgba(255,215,0,.6)'); g.addColorStop(1, 'rgba(255,215,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(o.x, yy, 26, 0, 7); c.fill(); c.drawImage(NS.im, f * NS.fw, NS.rows.cheer * NS.fh, NS.fw, NS.fh, o.x - NS.fw / 2 * sc, yy + 16 - NS.foot * sc, NS.fw * sc, NS.fh * sc); } else SH.ART.nayongi(c, o.x, yy, 12, true); } }
  }
  function drawHubFallback(c) { // 지도 이미지가 없을 때 대체 그래픽
    c.fillStyle = '#8a9099'; c.fillRect(0, 0, W.w, W.h); c.fillStyle = '#2fa84f'; if (W.def.paths) W.def.paths.forEach(([x, y, w, h]) => c.fillRect(x, y, w, h)); else { c.fillRect(518, 80, 70, 620); c.fillRect(40, 312, 1030, 40); }
    W.blocks.forEach(([x, y, w, h], i) => { c.fillStyle = i < 6 ? '#1e293b' : '#475569'; c.fillRect(x, y, w, h); c.strokeStyle = '#f97316'; c.strokeRect(x + .5, y + .5, w - 1, h - 1); });
    (W.def.zones || []).forEach(z => SH.ART.label(c, z.rect[0] + z.rect[2] / 2, z.rect[1] + 24, z.name));
  }
  /* ---------- 미니맵 ---------- */
  function buildMini() {
    const m = mm(); if (!m) return; const w = 220, h = Math.round(220 * W.h / W.w); const o = document.createElement('canvas'); o.width = w; o.height = h; const c = o.getContext('2d');
    if (W.tile) { const s = w / W.gw; W.grid.forEach((row, gy) => row.forEach((ch, gx) => { c.fillStyle = ch === '#' ? W.def.pal.wall : ch === ':' ? '#2fa84f' : W.def.pal.floor; c.fillRect(gx * s, gy * s, s + .5, s + .5); })); }
    else if (SH.IMG[W.bgKey(W.id)]) c.drawImage(SH.IMG[W.bgKey(W.id)], 0, 0, w, h); else { c.fillStyle = '#8a9099'; c.fillRect(0, 0, w, h); }
    miniBase = o;
  }
  function drawMini(now) {
    if (!mctx || !miniBase) return; const c = mctx, w = c.canvas.width, h = c.canvas.height, sc = Math.min(w / W.w, h / W.h), ox = (w - W.w * sc) / 2, oy = (h - W.h * sc) / 2;
    c.fillStyle = '#0b1220'; c.fillRect(0, 0, w, h); c.drawImage(miniBase, ox, oy, W.w * sc, W.h * sc);
    const dot = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(ox + x * sc, oy + y * sc, r, 0, 7); c.fill(); };
    const all = SH.eff('minimapAll') || SH.eff('twin'), d = W.dpr || 1;
    W.objs.forEach(o => {
      if (o.kind === 'hazard') { const s = o.h.st; if (s === 'hidden' && !all) return; dot(o.x, o.y, 3 * d, s === 'hidden' ? 'rgba(229,72,77,.45)' : s === 'found' ? '#e5484d' : s === 'fixing' ? '#2f7cf6' : s === 'verify' ? '#ffc915' : '#18a596'); }
      else if (o.kind === 'portal') dot(o.x, o.y, 3 * d, '#f97316');
      else if (o.kind === 'emergency' && Math.floor(now / 300) % 2) dot(o.x, o.y, 5 * d, '#ff2d2d');
      else if (o.kind === 'office' || o.kind === 'edu' || o.kind === 'boss') dot(o.x, o.y, 3 * d, '#60a5fa');
    });
    dot(P.x, P.y, 4 * d, '#fff'); c.strokeStyle = '#ffc915'; c.lineWidth = 1.5 * d; c.beginPath(); c.arc(ox + P.x * sc, oy + P.y * sc, 4 * d, 0, 7); c.stroke();
  }
  W.drawPortrait = function (canvas) {
    const c = canvas.getContext('2d'), s = canvas.width; c.clearRect(0, 0, s, s); const sp = SH.SPR.player;
    if (sp) { const im = sp.down, cw = im.width * (im.padB ? .5 : .92), ch = cw; c.imageSmoothingQuality = 'high'; c.drawImage(im, (im.width - cw) / 2, 0, cw, ch, 0, s * .06, s, s); const G = SH.ART.gear(SH.G ? SH.G.lv : 1); if (G.legend || G.hero) { c.strokeStyle = G.legend ? '#ffd54a' : '#f97316'; c.lineWidth = s * .05; c.strokeRect(0, 0, s, s); } return; }
    SH.ART.person(c, s / 2, s * .95, s * .72, { player: true, noShadow: true, lv: SH.G ? SH.G.lv : 1, smart: SH.G && SH.G.equip.helmet === 'helmet_smart', glasses: SH.G && !!SH.G.equip.glasses }); };
})(window.SH);
