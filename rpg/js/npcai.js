/* SAFETY HERO — 근로자·작업반장 NPC 행동 (SET 10 근로자 · SET 11 작업반장, 공통 걷기 엔진 사용)
   - 보행 가능한 바닥을 따라 길찾기 이동(출입통제 게이트가 닫히면 그 길은 못 지나감)
   - 근로자: 작업구역 ↔ 휴게시설(현장 사무소) 이동, 야간(근무 종료)에는 휴게시설로 이동
   - 작업반장: 담당 구역 순찰, 위험요인 근처에서 개선조치 요청·개선 확인 표시
   - TBM 시작 시 작업반장 주변에 집결, 안전관리자 접근 시 멈추고 바라봄
   - 작업중지 명령 시 작업 중단, 비상상황 시 가장 가까운 출구로 대피(반장은 대피 안내)
   - 근로자끼리 겹치지 않게 간격 유지
   역할별 이미지·이동속도·행동 패턴은 따로 관리(SH.SPRD.walks, PROFILE) */
(function (SH) {
  const AI = SH.NPCAI = {};
  const PROFILE = { // 역할별 행동 패턴
    worker: { speed: 42, roam: 140, stayHome: .65, rest: .12, wait: [5, 10] },
    foreman: { speed: 46, roam: 230, stayHome: .35, rest: .05, wait: [4, 7] },
    trade: { speed: 42, roam: 170, stayHome: .2, rest: .15, wait: [2, 6] }
  };
  AI.PROFILE = PROFILE;
  let tbmUntil = 0, tbmAt = null;
  const W = () => SH.W, P = () => SH.P;
  const role = n => n.role === 'foreman' ? 'foreman' : 'worker';
  const prof = n => n.trade ? PROFILE.trade : PROFILE[role(n)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  AI.assignRole = n => { if (!n.role) n.role = /반장|소장|감독/.test(n.n || '') ? 'foreman' : 'worker'; return n; };
  AI.startTbm = function (o) { tbmUntil = performance.now() + 14000; tbmAt = { x: o.x, y: o.y }; W().npcs.forEach(n => { if (n !== o && n.ai) { n.ai.path = null; n.ai.wait = 0; } }); };

  function freePoint(x, y, r) { for (let k = 0; k < 14; k++) { const a = Math.random() * 6.283, d = r * (.3 + Math.random() * .7), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (!W().blocked(px, py)) return { x: px, y: py }; } return null; }
  function setGoal(n, x, y, goal) { const ai = n.ai, p = W().findPath ? W().findPath(n.x, n.y, x, y, 14000) : null; ai.path = p && p.length ? p : [{ x, y }]; ai.goal = goal; }
  function nearestPortal(n) { const ps = (W().objs || []).filter(o => o.kind === 'portal'); if (!ps.length) return null; return ps.reduce((a, b) => Math.hypot(a.x - n.x, a.y - n.y) < Math.hypot(b.x - n.x, b.y - n.y) ? a : b); }
  function rest() { const pl = (W().objs || []).find(o => o.kind === 'office'); return pl ? { x: pl.x + rnd(-30, 30), y: pl.y + rnd(20, 40) } : null; }
  function face(n, x, y) { const dx = x - n.x, dy = y - n.y; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); }

  function step(n, dt) { // 경로 따라 이동 + 간격 유지
    const ai = n.ai; if (!ai.path || !ai.path.length) { n.moving = false; return true; }
    const t = ai.path[0], dx = t.x - n.x, dy = t.y - n.y, L = Math.hypot(dx, dy);
    if (L < 4) { ai.path.shift(); if (!ai.path.length) { n.moving = false; return true; } return false; }
    for (const o of W().npcs) if (o !== n && Math.hypot(o.x - (n.x + dx / L * 14), o.y - (n.y + dy / L * 14)) < 16) { n.moving = false; ai.blockT = (ai.blockT || 0) + dt; if (ai.blockT > 1.2) { ai.blockT = 0; ai.path = null; ai.wait = rnd(.5, 1.5); } return false; } // 겹침 방지: 잠깐 기다렸다가 경로 다시
    ai.blockT = 0;
    const sp = prof(n).speed * dt, k = Math.min(sp, L) / L, nx = n.x + dx * k, ny = n.y + dy * k;
    if (W().blocked(nx, ny)) { ai.stuck = (ai.stuck || 0) + dt; n.moving = false; if (ai.stuck > .8) { ai.stuck = 0; ai.path = null; ai.wait = .6; } return false; } // 게이트 닫힘·차량 등
    ai.stuck = 0; const moved = Math.hypot(nx - n.x, ny - n.y); n.x = nx; n.y = ny; n.moving = true;
    { const ax = Math.abs(dx), ay = Math.abs(dy), hz = n.dir === 'left' || n.dir === 'right'; const useX = hz ? ax * 1.15 >= ay : ax > ay * 1.15; n.dir = useX ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); }
    SH.walkStep(n, moved, n.role === 'foreman' ? 'foreman' : 'worker'); return false;
  }

  function hazardNear(n, r) { const L = (SH.G.hz && SH.G.hz[W().id]) || []; let best = null, bd = r; L.forEach(h => { const d = Math.hypot(h.x - n.x, h.y - n.y); if (d < bd) { bd = d; best = h; } }); return best; }

  AI.update = function (n, dt, now) {
    const w = W(), p = P(); if (!n.ai) { AssignInit(n); }
    const ai = n.ai; n.badge = null; n.working = false;
    const em = SH.EM && SH.EM.map === w.id, stop = SH.CT && SH.CT.stopUntil > performance.now(), tbm = performance.now() < tbmUntil && tbmAt;
    // 1) 비상상황: 가장 가까운 출구로 대피 (반장은 대피 안내)
    if (em) { if (ai.goal !== 'evac') { const pt = nearestPortal(n); if (pt) setGoal(n, pt.x + rnd(-24, 24), pt.y - rnd(10, 40), 'evac'); else ai.path = null; }
      n.badge = n.role === 'foreman' ? '📣 대피 안내' : null; step(n, dt); return; }
    if (ai.goal === 'evac') { ai.goal = null; ai.path = null; ai.wait = rnd(1, 3); } // 비상 해제 → 제자리로
    // 2) 안전관리자 접근: 멈추고 바라봄 (대화)
    if (Math.hypot(p.x - n.x, p.y - n.y) < 62 || (w.target === n && SH.UI.isOpen())) { n.moving = false; face(n, p.x, p.y); return; }
    // 3) 작업중지: 작업행동 중단
    if (stop) { n.moving = false; n.badge = n.role === 'foreman' ? '⛔ 작업중지 확인' : null; return; }
    // 4) TBM: 작업반장 주변 집결
    if (tbm) { const d = Math.hypot(tbmAt.x - n.x, tbmAt.y - n.y);
      if (ai.goal !== 'tbm' && d > 60) { const a = Math.random() * 6.283; setGoal(n, tbmAt.x + Math.cos(a) * 44, tbmAt.y + 18 + Math.sin(a) * 22, 'tbm'); }
      if (step(n, dt)) { n.moving = false; face(n, tbmAt.x, tbmAt.y); } n.badge = n.role === 'foreman' && d < 10 ? '🗣️ TBM 진행' : null; return; }
    if (ai.goal === 'tbm') { ai.goal = null; ai.path = null; }
    if (n.trade) return tradeMove(n, dt);
    // 5) 일상 스케줄: 작업구역 ↔ 휴게시설, 반장 순찰
    if (ai.wait > 0) { ai.wait -= dt; n.moving = false; n.working = ai.goal === 'work';
      if (n.role === 'foreman') { const h = hazardNear(n, 120); if (h) n.badge = h.st === 'done' ? '✅ 개선 확인' : (h.st !== 'hidden' ? '🛠️ 개선조치 요청' : null); }
      return; }
    if (ai.path && ai.path.length) { if (step(n, dt)) { ai.wait = rnd(...prof(n).wait); if (ai.goal === 'home') n.dir = 'down'; } return; }
    const pr = prof(n), night = SH.CT && SH.CT.isNight && SH.CT.isNight(), r = Math.random();
    const atHome = Math.hypot(n.hx - n.x, n.hy - n.y) < 12;
    if (!atHome && (ai.goal !== 'home')) { setGoal(n, n.hx, n.hy, 'home'); return; }
    if (night && r < .4 || r < pr.rest) { const rs = rest(); if (rs && Math.hypot(rs.x - n.hx, rs.y - n.hy) < 700) { setGoal(n, rs.x, rs.y, 'rest'); return; } }
    if (r < pr.stayHome) { ai.goal = 'idle'; ai.wait = rnd(...pr.wait); return; }
    const t = freePoint(n.hx, n.hy, pr.roam); if (t) setGoal(n, t.x, t.y, n.role === 'foreman' ? 'patrol' : 'work'); else ai.wait = 2;
  };
  function AssignInit(n) { AI.assignRole(n); n.home0x = n.hx; n.home0y = n.hy; n.ai = { path: null, wait: rnd(0, 4), goal: 'idle' }; n.dir = n.dir || 'down'; }
  function tradeMove(n, dt) { const ox = n.x, oy = n.y; SH.CT.npcMove(n, dt); const m = Math.hypot(n.x - ox, n.y - oy); if (m > 0) SH.walkStep(n, m, 'worker'); const night = SH.CT.isNight && SH.CT.isNight(); if (night && !n.ai.restSet) { n.ai.restSet = true; const rs = rest(); if (rs) { n.hx = rs.x; n.hy = rs.y; n.tx = null; } } else if (!night && n.ai.restSet) { n.ai.restSet = false; n.hx = n.home0x ?? n.hx; n.hy = n.home0y ?? n.hy; } }
})(window.SH);
