/* SAFETY HERO — systems: 순찰·탐색·위험성평가·작업중지·개선·확인·교육·비상·보고·TBM·작업반장·상점·퀘스트·성장·랭킹 */
(function (SH) {
  'use strict';
  const S = SH.SYS = {};
  const { esc, shuf, pick } = SH;
  const G = () => SH.G;
  const UI = () => SH.UI;
  const NAY = (pose, txt) => `<div class="who"><div class="av"><img src="img/nayongi-${pose}.jpg" alt="나용이" onerror="this.replaceWith(Object.assign(document.createElement('b'),{textContent:'나용'}))"></div><div class="bub"><b>나용이</b>${txt}</div></div>`;
  S.NAY = NAY;

  /* ---------- 공통: 카운터·보상·레벨 ---------- */
  S.add = function (key, n = 1) { const c = G().c; c[key] = (c[key] || 0) + n; };
  function count(key) { if (key === 'smartOwned') return SH.smartCount(); if (key === 'mapsCleared') return Object.keys(G().cleared).filter(k => G().cleared[k]).length; return G().c[key] || 0; }
  S.gainXP = function (x) {
    const g = G(); x = Math.round(x * (1 + (SH.eff('xpBonus') || 0)) * (SH.LOOT ? SH.LOOT.mulXP() : 1)); if (x <= 0) return 0;
    g.xp += x; g.total += x; const before = SH.title(g.lv); let up = 0;
    while (g.lv < SH.CFG.maxLevel && g.xp >= SH.need(g.lv)) { g.xp -= SH.need(g.lv); g.lv++; up++; g.sp += SH.CFG.statPointsPerLevel; }
    if (up) { g.focus = SH.maxFocus(); SH.sfx('level'); UI().lvFx(); SH.CT && SH.CT.mood('level'); SH.W.addFx('spark', SH.P.x, SH.P.y, { color: '#ffc915', dur: 1400 }); SH.W.addFx('text', SH.P.x, SH.P.y - 20, { text: 'LEVEL UP!', color: '#ffc915', dur: 1600 }); const after = SH.title(g.lv); UI().queue(before !== after ? { type: 'promo', title: after } : { type: 'toast', text: `레벨 업! Lv.${g.lv} · 능력치 포인트 +${up * SH.CFG.statPointsPerLevel}` }); S.rankPush(); }
    return x;
  };
  S.grant = function (r, why) {
    if (!r) return ''; const g = G(); const out = [];
    if (r.xp) out.push(`EXP +${S.gainXP(r.xp)}`);
    if (r.gold) { const gd = Math.round(r.gold * (1 + SH.st('mgmt') * .02) * (SH.LOOT ? SH.LOOT.mulGold() : 1)); g.gold += gd; out.push(`+${gd}P`); SH.sfx('coin'); }
    if (r.item) { const it = SH.ITEMS[r.item]; if (it) { g.inv[r.item] = (g.inv[r.item] || 0) + 1; out.push(it.name); if (['Rare', 'Epic', 'Legendary', 'Mythic'].includes(it.grade)) UI().queue({ type: 'item', id: r.item }); if (it.slot === 'helmet' && it.grade !== 'Common') g.equip.helmet = r.item; if (it.slot === 'glasses') g.equip.glasses = r.item; } }
    SH.save(); UI().hud(); return out.join(' · ');
  };
  function hurt() { const g = G(); SH.LOOT && SH.LOOT.onWrong(); if (SH.LOOT && SH.LOOT.steelSave()) { SH.sfx('bad'); UI().hint('🛡️ 강철 의지! 집중력이 줄지 않았어요'); return; } g.focus = Math.max(0, g.focus - 1); SH.sfx('bad'); SH.CT && SH.CT.mood('wrong'); SH.save(); UI().hud(); }

  /* ---------- 근무일·주간·월간 ---------- */
  SH.HQ = {};
  S.init = function () { SH.HQ = Object.fromEntries(SH.HAZ.map(q => [q.id, q]));
    const g = G(), mv = SH.CFG.mapVer || 1; if ((g.mapVer || 1) !== mv) { SH.CFG.order.forEach(m => genHazards(m)); if (g.golden) g.golden = null; g.mapVer = mv; g.pos = null; g.mapX = {}; SH.CFG.order.forEach(m => { if (SH.MAPS[m].xform) g.mapX[m] = SH.MAPS[m].xform.ver; }); g.mapXinit = true; SH.save(); } // 새 현장 지도: 위험요인 위치 다시 배치
    g.mapX = g.mapX || {};
    SH.CFG.order.forEach(m => { const d = SH.MAPS[m], x = d.xform; if (!x) return;
      if (g.mapX[m] === undefined && (g.mapVer || 1) === mv && !g.mapXinit) g.mapX[m] = 0;
      if (g.mapX[m] === x.ver) return;
      if (g.mapX[m] !== undefined && g.hz[m]) { // 새 배경(해상도 변경): 기존 위험요인 좌표를 비율대로 옮기고, 구조물과 겹치면 가까운 자리로
        const spots = d.spots.map(s => ({ x: s[0], y: s[1] })), bl = (px, py) => d.blocks.some(([bx, by, bw, bh]) => px + 8 > bx && px - 8 < bx + bw && py + 5 > by && py - 5 < by + bh);
        g.hz[m].forEach(h => { h.x *= x.sx; h.y *= x.sy; if (bl(h.x, h.y)) { const n = spots.reduce((a, s) => Math.hypot(s.x - h.x, s.y - h.y) < Math.hypot(a.x - h.x, a.y - h.y) ? s : a); h.x = n.x; h.y = n.y; } });
        if (g.golden && g.golden.map === m) g.golden = null; if (g.map === m) g.pos = null; }
      g.mapX[m] = x.ver; });
    g.mapXinit = true;
    S.ensureDay(); // 좌표 변환을 먼저 한 뒤 근무일 확인 (새 근무일이면 새 좌표로 다시 배치)
    SH.CFG.order.forEach(m => { if (!g.hz[m]) genHazards(m); }); SH.save(); };
  S.ensureDay = function () {
    const g = G(), d = SH.today();
    if (g.week !== SH.weekKey()) { g.week = SH.weekKey(); for (const k in g.c) if (k.startsWith('w_')) delete g.c[k]; g.weekDone = {}; }
    if (g.month !== SH.monthKey()) { g.month = SH.monthKey(); for (const k in g.c) if (k.startsWith('m_')) delete g.c[k]; }
    if (g.day !== d) {
      g.day = d; for (const k in g.c) if (k.startsWith('d_')) delete g.c[k];
      g.daily = shuf(SH.QUESTS.dailyPool).slice(0, 3).map(q => q.id); g.dailyDone = {}; g.patrolToday = {}; g.tbm = {}; g.edu = {}; g.emer = { count: 0, next: (SH.playT || 0) + 60 };
      newWorkday(true);
    }
    SH.save();
  };
  function newWorkday(first) {
    const g = G(); g.dayNo++; g.hz = {};
    SH.CFG.order.forEach(m => genHazards(m));
    const open = SH.CFG.order.filter(S.canEnter), gm = pick(open), sp = randomSpot(gm);
    g.golden = sp ? { map: gm, x: sp.x, y: sp.y, found: false } : null; // 근무일마다 1마리
    if (!first) UI().toast('새 근무일! 위험요인이 새로 배치됐어요');
  }
  function spotsOf(m) {
    const d = SH.MAPS[m]; if (d.type === 'image') return d.spots.map(s => ({ x: s[0], y: s[1] }));
    const T = d.tile, out = []; d.layout.forEach((r, gy) => [...r].forEach((ch, gx) => { if (ch === 'h') out.push({ x: gx * T + T / 2, y: gy * T + T / 2 + 10 }); })); return out;
  }
  function randomSpot(m) { // 황금 나용이: 걸을 수 있는 아무 바닥
    const d = SH.MAPS[m]; if (d.type === 'image') { const s = pick(d.spots); return { x: s[0] + (Math.random() * 40 - 20), y: s[1] + 20 }; }
    const T = d.tile, fl = []; d.layout.forEach((r, gy) => [...r].forEach((ch, gx) => { if (ch === '.' || ch === ':') fl.push({ x: gx * T + T / 2, y: gy * T + T / 2 + 10 }); })); return pick(fl);
  }
  function genHazards(m) { // 매 근무일 위험요인 일부를 무작위 위치에 배치 (같은 위치 반복 보상 없음)
    const g = G(), pool = shuf(SH.HAZ.filter(q => q.map === m)), sp = shuf(spotsOf(m)), n = Math.min(SH.CFG.perDay[m] || 5, pool.length, sp.length);
    g.hz[m] = pool.slice(0, n).map((q, i) => ({ id: `${m}-${g.dayNo}-${i}-${Math.random().toString(36).slice(2, 6)}`, qid: q.id, x: sp[i].x, y: sp[i].y, st: 'hidden', stage: 0, ok: {}, tried: {}, speed: false }));
  }

  /* ---------- 현장 이동 ---------- */
  S.resetQuests = function () { // 퀘스트·미션만 처음부터 (레벨·경험치·능력치·포인트·장비·아이템은 유지)
    const g = G(), prev = g.cPrev || {}; for (const k in g.c) prev[k] = (prev[k] || 0) + g.c[k]; prev.mapsCleared = Math.max(prev.mapsCleared || 0, count('mapsCleared'));
    g.cPrev = prev; g.access = Object.assign(g.access || {}, g.cleared); // 이미 열린 현장은 계속 들어갈 수 있음
    Object.assign(g, { c: {}, dailyDone: {}, mainDone: {}, weekDone: {}, ach: {}, ch: {}, tbm: {}, edu: {}, cleared: {}, patrolToday: {}, daily: [], hz: {}, golden: null, day: null, week: null, month: null });
    if (g.loot) { g.loot.hq = {}; g.loot.mg = {}; g.loot.day = {}; }
    g.qreset = (g.qreset || 0) + 1; SH.save(); S.ensureDay(); SH.W.enter(g.map, g.pos); UI().hud(); S.rankPush();
  };
  S.rankCount = k => count(k) + ((G().cPrev && G().cPrev[k]) || 0);
  S.canEnter = function (m) { const d = SH.MAPS[m]; if (!d || m === 'hub') return true; const g = G(); if (d.prev && !g.cleared[d.prev] && !(g.access && g.access[d.prev])) return false; if (g.lv < (d.lv || 1)) return false; if (d.item && !SH.has(d.item)) return false; return true; };
  S.needText = function (m) { const d = SH.MAPS[m], g = G(), w = []; if (d.prev && !g.cleared[d.prev]) w.push(`${SH.MAPS[d.prev].name} 위험성평가 통과`); if (g.lv < d.lv) w.push(`Lv.${d.lv}`); if (d.item && !SH.has(d.item)) w.push(SH.ITEMS[d.item].name); return w.join(', '); };
  S.travel = function (m, pos) {
    if (!S.canEnter(m)) { UI().show(`<h2>${esc(SH.MAPS[m].name)}</h2>${NAY('stop', `아직 들어갈 수 없어요. 필요: <b>${esc(S.needText(m))}</b>`)}<div class="btns"><button class="btn" data-close>확인</button></div>`); return; }
    const from = SH.W.id; G().map = m; SH.W.enter(m, pos || (m === 'hub' && from && from !== 'hub' ? portalPos(from) : null)); SH.sfx('open');
    UI().toast(SH.MAPS[m].name); if (m !== 'hub') S.onZone(m, SH.MAPS[m].name); SH.save(); UI().hud();
  };
  function portalPos(from) { const p = SH.MAPS.hub.portals.find(p => p.to === from); return p ? { x: p.x, y: p.y + 34 } : null; }

  /* ---------- 1. 현장 순찰 ---------- */
  S.onZone = function (id, name) {
    const g = G(); g.patrolToday = g.patrolToday || {}; if (g.patrolToday[id]) return;
    g.patrolToday[id] = 1; S.add('patrol'); S.add('d_patrol'); S.gainXP(5); UI().toast(`순찰 확인: ${name}`); S.check(); SH.save(); UI().hud();
  };
  /* ---------- 2. 위험요인 탐색 ---------- */
  S.onFound = function (h) {
    if (h.st !== 'hidden') return; h.st = 'found'; SH.LOOT && SH.LOOT.onFound(h); S.add('found'); S.add('d_found'); S.gainXP(5); SH.sfx('find'); SH.W.addFx('ring', h.x, h.y - 10, { color: '#e5484d', dur: 1100 }); SH.W.addFx('text', h.x, h.y, { text: '위험요인 발견!', color: '#ff8a8d' });
    UI().toast(`위험요인 발견: ${SH.HQ[h.qid].hazard}`); SH.CT && SH.CT.mood('found'); S.check(); SH.save(); UI().hud();
  };

  /* ---------- 상호작용 분기 ---------- */
  S.interact = function (o) {
    if (!o) return;
    if (o.kind === 'hazard') return hazardFlow(o.h);
    if (o.kind === 'npc') return tbm(o);
    if (o.kind === 'portal') return S.travel(o.to);
    if (o.kind === 'office') return office(SH.W.id === 'hub');
    if (o.kind === 'edu') return education();
    if (o.kind === 'boss') return boss();
    if (o.kind === 'emergency') return emergencyFlow();
    if (o.kind === 'golden') return golden();
  };

  /* ---------- 3~6. 위험성평가 → 작업중지 판단 → 개선조치 → 조치 절차 → 개선 완료 확인 ---------- */
  const STEP = ['위험성평가', '작업중지 판단', '개선조치', '조치 절차', '완료 확인'];
  function head(q, h, step) {
    return `<div class="steps">${['발견', ...STEP].map((s, i) => `<span class="${i < step + 1 ? 'done' : i === step + 1 ? 'cur' : ''}">${s}</span>`).join('')}</div>
    <div class="cols"><div class="col"><span class="tag ${q.risk === '상' ? 'r' : q.risk === '중' ? 'o' : 'g'}">${h.st === 'verify' || step > 0 ? (q.risk === '상' ? '▲ 위험 상' : q.risk === '중' ? '◆ 위험 중' : '● 위험 하') + ' · ' : ''}${esc(q.zone || SH.MAPS[q.map].name)}</span>${q.ref ? `<span class="tag b">${esc(q.ref)}</span>` : ''}<h2>${esc(q.title !== q.hazard ? q.title + ' · ' : '')}${esc(q.hazard)}</h2><p class="sit">${esc(q.description)}</p>`;
  }
  function hintBtns(h) { return SH.has('check') ? `<button class="mini-btn" data-hint>체크리스트 사용 (${G().inv.check})</button>` : ''; }
  function autoHint(opts, done) { // Safety AI 플랫폼 또는 안전지식 능력치로 틀린 보기 1개 자동 제거
    const ai = SH.eff('autoHint'), lucky = Math.random() < Math.min(SH.LOOT && SH.LOOT.has('sage') ? .7 : .4, SH.st('know') * .04);
    if (!ai && !lucky) return ''; const w = opts.map((o, i) => [o, i]).filter(([o]) => !o.ok); if (w.length < 2) return ''; done.add(pick(w)[1]);
    return ai ? 'Safety AI가 틀린 보기 하나를 지웠어요.' : '안전지식 발동! 틀린 보기 하나를 지웠어요.';
  }
  function hazardFlow(h) {
    const q = SH.HQ[h.qid]; if (!q) return;
    if (h.st === 'done') return UI().toast('개선 완료된 위험요인이에요');
    if (h.st === 'fixing') return UI().toast('개선조치가 진행 중이에요');
    if (G().focus <= 0) return tired();
    if (h.st === 'verify') return SH.LOOT && SH.LOOT.proGate ? SH.LOOT.proGate(h, q, () => verifyStep(h, q), hurt) : verifyStep(h, q);
    [riskStep, stopStep, measureStep, orderStep][h.stage](h, q);
  }
  function choiceStep(h, q, stage, opts, intro, after) {
    const removed = new Set(), auto = autoHint(opts, removed);
    const render = (msg) => UI().show(`${head(q, h, stage)}${NAY(msg ? msg[0] : 'stop', msg ? msg[1] : intro)}${auto ? `<p class="ai">${auto}</p>` : ''}</div>
      <div class="col"><h3>${STEP[stage]}</h3><div class="opts">${opts.map((o, i) => `<button class="opt${removed.has(i) ? ' off' : ''}" data-i="${i}" ${removed.has(i) ? 'disabled' : ''}>${esc(o.t)}</button>`).join('')}</div>${hintBtns(h)}<button class="mini-btn" data-close>나중에 하기</button></div></div>`, onClick);
    function onClick(el) {
      if (el.dataset.hint !== undefined) { const w = opts.map((o, i) => [o, i]).filter(([o, i]) => !o.ok && !removed.has(i)); if (w.length > 1 || (w.length === 1 && opts.length - removed.size > 2)) { removed.add(pick(w)[1]); G().inv.check--; SH.save(); render(); } return; }
      const i = +el.dataset.i; if (isNaN(i)) return; const o = opts[i]; const first = !h.tried[stage]; h.tried[stage] = 1;
      if (o.ok) { if (first) { h.ok[stage] = 1; const sx = [8, 10, 10, 0, 0][stage]; if (sx && !h.speed) { S.gainXP(sx); SH.W.addFx('text', h.x, h.y, { text: ['보고', '통제', '개선'][stage] + ` +${sx}`, color: '#7dd3fc', dur: 1100 }); } } SH.sfx('ok'); after(o, first); }
      else if (o.speed) { h.speed = true; hurt(); removed.add(i); render(['stop', '안전보다 <b>공정속도를 우선하는 선택</b>이에요. 이 위험요인은 보상을 받을 수 없게 됐어요. 다시 판단해 주세요.']); }
      else { hurt(); removed.add(i); if (G().focus <= 0) { SH.save(); return tired(); } render(['clipboard', '다시 생각해 봐요. 집중력이 1 줄었어요.']); }
      SH.save();
    }
    render();
  }
  function riskStep(h, q) {
    const opts = [{ t: '상 — 사망·중대재해로 이어질 수 있음', v: '상' }, { t: '중 — 휴업이 필요한 부상 가능', v: '중' }, { t: '하 — 경미한 부상 가능', v: '하' }].map(o => ({ ...o, ok: o.v === q.risk }));
    choiceStep(h, q, 0, opts, '먼저 위험성을 평가해요. 이 위험요인의 위험성 수준은?', () => { h.stage = 1; stopStep(h, q); });
  }
  function stopStep(h, q) {
    const opts = shuf([{ t: '즉시 작업을 중지시키고 개선한다', v: 'stop' }, { t: '작업은 유지하면서 바로 개선한다', v: 'go' }]).concat([{ t: '공정이 급하니 그대로 진행한다', v: 'speed', speed: true }]).map(o => ({ ...o, ok: o.v === (q.stopWork ? 'stop' : 'go') }));
    choiceStep(h, q, 1, opts, q.risk === '상' ? '급박한 위험인가요? 작업중지가 필요한지 판단해요.' : '작업을 멈춰야 할까요, 유지하며 개선할까요?', (o, first) => {
      if (q.stopWork && first) { S.add('stopOk'); S.add('d_stopOk'); S.add('w_stopOk'); }
      h.stage = 2; measureStep(h, q);
    });
  }
  function measureStep(h, q) {
    const opts = shuf(q.choices.map(c => ({ t: c.text, ok: !!c.correct, speed: !!c.speed })));
    choiceStep(h, q, 2, opts, '어떻게 개선할까요?', () => { h.stage = 3; orderStep(h, q); });
  }
  function orderStep(h, q) {
    const acts = q.requiredActions, mix = shuf(acts.map((t, i) => ({ t, i }))); let seq = [];
    const render = (msg) => UI().show(`${head(q, h, 3)}${NAY(msg ? msg[0] : 'clipboard', msg ? msg[1] : '조치 절차를 올바른 순서대로 눌러 주세요. 마지막에 누른 것을 다시 누르면 취소돼요.')}</div>
      <div class="col"><h3>조치 절차 (${seq.length}/${acts.length})</h3><div class="seq">${mix.map((m, j) => { const n = seq.indexOf(j); return `<button class="seqb${n >= 0 ? ' on' : ''}" data-j="${j}"><i>${n >= 0 ? n + 1 : ''}</i>${esc(m.t)}</button>`; }).join('')}</div><button class="mini-btn" data-close>나중에 하기</button></div></div>`, el => {
      const j = +el.dataset.j; if (isNaN(j)) return; const n = seq.indexOf(j);
      if (n >= 0) { if (n === seq.length - 1) seq.pop(); } else seq.push(j);
      if (seq.length < acts.length) return render(msg);
      const right = seq.every((j, k) => mix[j].i === k), first = !h.tried[3]; h.tried[3] = 1;
      if (right) {
        if (first) h.ok[3] = 1; SH.sfx('ok');
        const base = SH.CFG.fixSeconds * 1000, fast = SH.eff('fastWalkFix') && (q.category === 'walk' || q.category === 'handling');
        const dur = Math.max(4000, base - SH.st('mgmt') * 1000) * (fast ? .5 : 1);
        h.st = 'fixing'; h.dur = dur; h.until = Date.now() + dur; h.stage = 4; SH.save(); SH.W.refresh();
        UI().show(`<h2>개선조치 진행 중</h2>${NAY('harness', `조치 절차가 정확해요! 작업자들이 개선조치를 하고 있어요. 약 ${Math.round(dur / 1000)}초 뒤 다시 와서 <b>개선 완료 확인</b>을 해 주세요.`)}<div class="btns"><button class="btn" data-close>순찰 계속하기</button></div>`);
      } else { hurt(); seq = []; render(['clipboard', `순서가 달라요. 올바른 순서: ${acts.map((a, k) => `${k + 1}. ${esc(a)}`).join(' → ')}`]); }
      SH.save();
    });
    render();
  }
  S.tick = function () { // 개선조치 시간 경과 → 확인 대기
    let ch = false; for (const m in G().hz) G().hz[m].forEach(h => { if (h.st === 'fixing' && Date.now() >= h.until) { h.st = 'verify'; ch = true; if (m === SH.W.id) UI().toast('개선조치 완료! 확인하러 가요'); } });
    if (ch) { SH.save(); SH.W.refresh(); }
  };
  function verifyStep(h, q) {
    const opts = shuf(q.verify.options.map((t, i) => ({ t, ok: i === 0 })));
    choiceStep(h, q, 4, opts, q.verify.question, (o, first) => {
      h.st = 'done'; SH.W.refresh(); SH.W.addFx('check', h.x, h.y, { dur: 1500 }); SH.CT && SH.CT.mood('done');
      const okN = [0, 1, 2, 3].filter(i => h.ok[i]).length, g = G();
      SH.LOOT && setTimeout(() => SH.LOOT.onVerify(), 900); S.add('verified'); if (q.semi) { S.add('v_semi'); S.add('w_v_semi'); S.add('d_v_semi'); } S.add('d_verified'); S.add('w_verified'); S.add('m_verified'); S.add('v_' + q.category); S.add('w_v_' + q.category); S.add('vm_' + q.map);
      let got = '';
      if (h.speed) got = '공정 우선 선택이 있어서 보상이 없어요';
      else { const mult = (.4 + .15 * okN) * (1 + (SH.CT ? SH.CT.bonus('xp', q.category) : 0)); got = S.grant({ xp: q.reward.xp * mult, gold: Math.round(q.reward.gold * mult) + (SH.eff('gold') || 0), item: q.reward.item }); if (Math.random() < .25) got += ' · ' + S.grant({ item: pick(['check', 'drink']) }); }
      if (!h.speed) SH.W.addFx('text', h.x, h.y - 16, { text: got.split(' · ')[0] || '', color: '#ffc915', dur: 1600 });
      S.check(); SH.save();
      UI().show(`<h2>개선 완료 확인!</h2>${NAY(h.speed ? 'clipboard' : 'heart', h.speed ? '위험요인은 개선됐지만, 공정 우선 선택이 있어서 보상은 없어요. 안전이 먼저예요!' : `${okN}/4 단계를 한 번에 맞혔어요. 현장이 한층 안전해졌어요!`)}<div class="rew">${esc(got)}</div><div class="box"><b>판단 근거</b><br>${esc(q.basis || '')}</div><div class="box"><b>해설</b><br>${esc(q.explain)}</div><div class="box"><b>조치 절차</b><br>${q.requiredActions.map(esc).join(' → ')}</div><div class="btns"><button class="btn" data-close>확인</button></div>`);
    });
  }
  function tired() { UI().show(`<h2>집중력이 바닥났어요</h2>${NAY('surprise', '안전보건 상황실이나 현장 사무소에서 쉬거나, 가방의 이온음료를 마셔요.')}<div class="btns">${SH.has('drink') ? '<button class="btn" data-drink>이온음료 마시기</button>' : ''}<button class="btn ghost" data-close>닫기</button></div>`, el => { if (el.dataset.drink !== undefined) { S.drink(); UI().close(); } }); }
  S.drink = function () { const g = G(); if (!SH.has('drink')) return; g.inv.drink--; g.focus = Math.min(SH.maxFocus(), g.focus + 2); SH.save(); UI().hud(); UI().toast('집중력 +2'); };

  /* ---------- 7. 근로자 TBM·안전교육 ---------- */
  S.tbmDone = o => !!(G().tbm && G().tbm[SH.W.id + ':' + o.i]);
  function tbm(o) {
    const g = G(), key = SH.W.id + ':' + o.i, first = !g.tbm[key]; SH.NPCAI && SH.NPCAI.startTbm(o); // 근로자 집결
    const done = () => { if (!first) return; g.tbm[key] = 1; S.add('tbm'); S.add('d_tbm'); S.add('tbm_' + SH.W.id); S.gainXP(20 * (1 + SH.st('comm') * .05) * ((SH.EV.cur && SH.EV.cur.def.tbmMul) || 1)); S.check(); SH.save(); UI().hud(); UI().toast(`TBM 완료 · 오늘 ${count('d_tbm')}명`); };
    UI().show(`<div class="who"><div class="av"><canvas width="120" height="120" id="npcAv"></canvas></div><div class="bub"><b>${esc(o.n)}</b>${esc(o.l)}</div></div>${first ? NAY('megaphone', `${esc(o.n)}님과 오늘의 위험요인을 공유했어요. TBM 완료!`) : ''}<div class="btns"><button class="btn" data-close>확인</button></div>`);
    const c = document.getElementById('npcAv'); if (c) SH.ART.person(c.getContext('2d'), 60, 116, 84, { role: o.role || 'worker', vest: o.v, helmet: '#fde68a', noShadow: true });
    done();
  }
  function education() {
    const g = G();
    UI().show(`<h2>안전교육장</h2>${NAY('megaphone', '교육 나용이예요! 과정을 골라 주세요. 과정마다 하루 한 번 보상을 받아요.')}<div class="list">${SH.EDU.map(c => `<button class="row" data-c="${c.id}"><b>${esc(c.title)}</b><small>${g.edu[c.id] ? '오늘 이수 완료' : '미이수 · EXP·체크리스트 보상'}</small></button>`).join('')}</div><div class="btns"><button class="btn ghost" data-close>닫기</button></div>`, el => { const c = SH.EDU.find(x => x.id === el.dataset.c); if (c) course(c); });
  }
  function course(c) {
    let i = 0, right = 0; const g = G();
    const lesson = () => UI().show(`<span class="tag b">안전교육</span><h2>${esc(c.title)}</h2><div class="cols"><div class="col">${NAY('clipboard', '핵심만 짚어 볼게요!')}</div><div class="col"><ul class="lesson">${c.lesson.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div></div><div class="btns"><button class="btn" data-go>퀴즈 풀기</button></div>`, el => { if (el.dataset.go !== undefined) quiz(); });
    const quiz = () => { const q = c.quiz[i], opts = shuf(q.o.map((t, k) => ({ t, ok: k === 0 })));
      UI().show(`<span class="tag b">교육 퀴즈 ${i + 1}/${c.quiz.length}</span><h2>${esc(q.q)}</h2><div class="opts">${opts.map((o, k) => `<button class="opt" data-k="${k}">${esc(o.t)}</button>`).join('')}</div>`, el => {
        const k = +el.dataset.k; if (isNaN(k)) return; const ok = opts[k].ok; if (ok) { right++; SH.sfx('ok'); } else SH.sfx('bad');
        UI().show(`<h2>${ok ? '정답!' : '오답'}</h2>${NAY(ok ? 'heart' : 'clipboard', `정답: <b>${esc(q.o[0])}</b>`)}<div class="btns"><button class="btn" data-n>${i < c.quiz.length - 1 ? '다음 문제' : '결과 보기'}</button></div>`, () => { i++; if (i < c.quiz.length) quiz(); else finish(); });
      }); };
    const finish = () => { let got = '';
      if (right >= 2 && !g.edu[c.id]) { g.edu[c.id] = 1; S.add('edu'); S.add('d_edu'); got = S.grant({ xp: 80 * (1 + SH.st('comm') * .05) * ((SH.EV.cur && SH.EV.cur.def.tbmMul) || 1), item: 'check' }); S.check(); }
      UI().show(`<h2>교육 결과 ${right}/${c.quiz.length}</h2>${NAY(right >= 2 ? 'heart' : 'clipboard', right >= 2 ? (got ? '이수 완료! 근로자들에게도 꼭 전해 주세요.' : '복습 완료! 오늘 보상은 이미 받았어요.') : '2문제 이상 맞혀야 이수돼요. 다시 도전해요!')}${got ? `<div class="rew">${esc(got)}</div>` : ''}<div class="btns"><button class="btn" data-close>확인</button></div>`); };
    lesson();
  }

  /* ---------- 8. 비상상황 대응 ---------- */
  SH.EM = null;
  S.emergencyTick = function (dt) {
    const g = G(); if (!g || SH.UI.isOpen()) return; SH.playT = (SH.playT || 0) + dt;
    if (SH.EM) { if (Date.now() > SH.EM.end) { const t = SH.EM; SH.EM = null; SH.W.refresh(); g.emer.next = SH.playT + rnd(); hurt(); UI().banner(null); UI().show(`<h2>골든타임을 놓쳤어요</h2>${NAY('surprise', `「${esc(t.def.title)}」 대응 시간이 지났어요. 비상상황은 첫 몇 분이 중요해요. 올바른 순서: ${t.def.steps.map(esc).join(' → ')}`)}<div class="btns"><button class="btn" data-close>확인</button></div>`); } else UI().banner(SH.EM); return; }
    if (g.emer.count >= SH.CFG.emergencyPerDay || SH.playT < g.emer.next) return;
    const types = SH.EMER.filter(e => e.maps.includes(SH.W.id)); if (!types.length) return;
    g.emer.count++; startEm(pick(types));
  };
  S.forceEmergency = function (id) { // 현장 이벤트(화재·가스 경보)로 바로 발생
    if (SH.EM) return; let def = SH.EMER.find(e => e.id === id && e.maps.includes(SH.W.id)) || SH.EMER.find(e => e.maps.includes(SH.W.id)); if (def) startEm(def);
  };
  function startEm(def) {
    const g = G(), p = SH.W.randomFloor();
    const time = (SH.LOOT ? SH.LOOT.emerTime : x => x)(def.time + SH.st('crisis') * 5 + (def.id === 'power' ? (SH.eff('powerBonus') || 0) : 0) + (SH.CT ? SH.CT.bonus('emerTime') : 0));
    SH.EM = { def, map: SH.W.id, x: p.x, y: p.y, end: Date.now() + time * 1000 }; SH.save(); SH.W.refresh(); SH.sfx('alarm'); SH.CT && SH.CT.mood('emer');
    UI().show(`<span class="tag r">비상상황</span><h2>${esc(def.title)}</h2>${NAY('surprise', `구조 나용이 출동! ${esc(def.desc)} 미니맵의 깜빡이는 빨간 점으로 <b>${time}초 안에</b> 가서 대응해요!${def.id === 'gas' && SH.eff('gasDetect') ? ' (IoT 가스감지기가 위치를 찾았어요)' : ''}`)}<div class="btns"><button class="btn" data-close>출동!</button></div>`);
  }
  const rnd = () => SH.CFG.emergencyEvery[0] + Math.random() * (SH.CFG.emergencyEvery[1] - SH.CFG.emergencyEvery[0]);
  function emergencyFlow() {
    const E = SH.EM; if (!E) return; const st = E.def.steps, mix = shuf(st.map((t, i) => ({ t, i }))); let seq = [], tries = 0;
    const render = msg => UI().show(`<span class="tag r">비상 대응</span><h2>${esc(E.def.title)}</h2><div class="cols"><div class="col">${NAY(msg ? 'clipboard' : 'megaphone', msg || '대응 순서대로 눌러 주세요!')}</div><div class="col"><div class="seq">${mix.map((m, j) => { const n = seq.indexOf(j); return `<button class="seqb${n >= 0 ? ' on' : ''}" data-j="${j}"><i>${n >= 0 ? n + 1 : ''}</i>${esc(m.t)}</button>`; }).join('')}</div></div></div>`, el => {
      const j = +el.dataset.j; if (isNaN(j)) return; const n = seq.indexOf(j); if (n >= 0) { if (n === seq.length - 1) seq.pop(); } else seq.push(j);
      if (seq.length < st.length) return render(msg);
      const ok = seq.every((j, k) => mix[j].i === k); tries++;
      if (ok || tries >= 2) {
        SH.EM = null; SH.W.refresh(); UI().banner(null); const g = G(); g.emer.next = SH.playT + rnd(); let got = '';
        SH.LOOT && setTimeout(() => SH.LOOT.onEmer(ok), 900);
        if (ok) { S.add('emergencyOk'); S.add('d_emergencyOk'); const em = 1 + (SH.CT ? SH.CT.bonus('emerReward') : 0); got = S.grant({ xp: 250 * em, gold: Math.round(80 * em) }); S.check(); SH.sfx('level'); } else hurt();
        UI().show(`<h2>${ok ? '비상상황 대응 성공!' : '대응 미흡'}</h2>${NAY(ok ? 'heart' : 'clipboard', ok ? '골든타임을 지켰어요!' : `올바른 순서: ${st.map(esc).join(' → ')}`)}${got ? `<div class="rew">${esc(got)}</div>` : ''}<div class="btns"><button class="btn" data-close>확인</button></div>`); SH.save();
      } else { seq = []; render(`순서가 달라요! 한 번 더 기회가 있어요.`); }
    });
    render();
  }

  /* ---------- 황금 나용이 ---------- */
  S.ensureGolden = function () { // 오늘 황금 나용이가 없는 기록(예전 70% 규칙)이면 지금 하나 숨김
    const g = G(); if (!g || (g.golden && (g.golden.found || SH.MAPS[g.golden.map]))) return;
    const open = SH.CFG.order.filter(S.canEnter); if (!open.length) return; const gm = pick(open), sp = randomSpot(gm); if (!sp) return;
    g.golden = { map: gm, x: sp.x, y: sp.y, found: false }; SH.save();
  };
  S.goldenHint = function () { // 황금 나용이 힌트: 오늘 숨은 현장 이름 안내 (현장마다 하루 한 번)
    S.ensureGolden(); const g = G(), gd = g && g.golden; if (!gd || gd.found || !SH.MAPS[gd.map]) return; gd.h = gd.h || {}; const id = SH.W.id; if (gd.h[id]) return; gd.h[id] = 1; SH.save();
    const nm = SH.MAPS[gd.map].name || gd.map;
    setTimeout(() => SH.UI.hint(id === gd.map ? '✨ 황금 나용이가 이 현장 어딘가에 숨어 있어요! 위험요인 자리 근처를 살펴봐요' : `✨ 오늘 황금 나용이는 「${nm}」에 숨어 있어요`), 1200);
  };
  function golden() { const g = G(); if (!g.golden || g.golden.found) return; g.golden.found = true; S.add('golden'); SH.LOOT && setTimeout(() => SH.LOOT.onGolden(), 900); SH.W.refresh(); SH.sfx('gold'); const got = S.grant({ gold: 50, xp: 50 }); S.check(); UI().show(`<h2>황금 나용이 발견!</h2>${NAY('heart', `반짝반짝! 숨어 있던 황금 나용이를 찾았어요. (누적 ${count('golden')}마리) 5마리를 모으면 특별한 장비를 받아요!`)}<div class="rew">${esc(got)}</div><div class="btns"><button class="btn" data-close>확인</button></div>`); }

  /* ---------- 작업반장 위험성평가 (현장 정복) ---------- */
  function boss() {
    const m = SH.W.id, d = SH.MAPS[m], g = G(), v = count('vm_' + m), t = count('tbm_' + m);
    if (g.cleared[m]) return UI().show(`<h2>작업반장</h2>${NAY('heart', `${esc(d.name)}은 위험성평가를 통과한 현장이에요. 매일 새로 배치되는 위험요인을 계속 순찰해 주세요!`)}<div class="btns"><button class="btn" data-close>확인</button></div>`);
    if (v < 3 || t < 3) return UI().show(`<h2>작업반장 위험성평가</h2>${NAY('stop', `회의를 하려면 이 현장에서 위험요인 개선 완료 3건(현재 ${Math.min(v, 3)})과 근로자 TBM 3명(현재 ${Math.min(t, 3)})이 필요해요.`)}<div class="btns"><button class="btn" data-close>확인</button></div>`);
    const qs = shuf(SH.HAZ.filter(q => q.map === m)).slice(0, 5); let i = 0, ok = 0;
    const ask = () => { const q = qs[i], opts = shuf(q.choices.map(c => ({ t: c.text, ok: !!c.correct })));
      UI().show(`<span class="tag b">위험성평가 ${i + 1}/5</span><h2>${esc(q.hazard)}</h2><p class="sit">${esc(q.description)}</p><div class="opts">${opts.map((o, k) => `<button class="opt" data-k="${k}">${esc(o.t)}</button>`).join('')}</div>`, el => {
        const k = +el.dataset.k; if (isNaN(k)) return; const r = opts[k].ok; if (r) { ok++; SH.sfx('ok'); } else SH.sfx('bad');
        UI().show(`<h2>${r ? '정답!' : '오답'}</h2><div class="box">${esc(q.explain)}</div><div class="btns"><button class="btn" data-n>${i < 4 ? '다음 문제' : '결과 보기'}</button></div>`, () => { i++; if (i < 5) ask(); else end(); }); }); };
    const end = () => { let got = '';
      if (ok >= 4) { g.cleared[m] = true; got = S.grant({ xp: 300 + 200 * SH.CFG.order.indexOf(m), gold: 120 }); S.check(); S.rankPush(); }
      const nx = SH.CFG.order[SH.CFG.order.indexOf(m) + 1];
      if (ok >= 4) { SH.sfx('level'); return UI().show(`<div class="conq"><div class="stamp">현장 정복</div><h2>${esc(d.name)}</h2><p class="sub">작업반장 위험성평가 ${ok}/5 통과 · 무재해 현장 달성!</p>
        <div class="cols"><div class="col"><table class="rep"><tr><td>이 현장 개선 완료</td><td>${count('vm_' + m)}건</td></tr><tr><td>이 현장 근로자 TBM</td><td>${count('tbm_' + m)}명</td></tr><tr><td>위험성평가 정답</td><td>${ok}/5</td></tr><tr><td>누적 작업중지 판단</td><td>${count('stopOk')}회</td></tr></table><div class="rew">${esc(got)}</div></div>
        <div class="col">${NAY('heart', nx ? `다음 현장 「${esc(SH.MAPS[nx].name)}」이 기다려요! 조건: ${esc(S.needText(nx) || '모두 충족 — 바로 갈 수 있어요')}` : '모든 현장을 정복했어요! 상황실에서 종합 안전관리 미션에 도전해 보세요.')}<p class="disc">위험요인은 매 근무일 새로 배치돼요. 정복한 현장도 꾸준히 순찰해 주세요.</p></div></div>
        <div class="btns"><button class="btn" data-close>확인</button></div></div>`); }
      UI().show(`<h2>${ok >= 4 ? '위험성평가 통과!' : '아쉬워요'}</h2>${NAY(ok >= 4 ? 'heart' : 'clipboard', ok >= 4 ? `${ok}/5 정답! ${esc(d.name)} 정복!${nx ? ` 다음 현장 「${esc(SH.MAPS[nx].name)}」 조건: ${esc(S.needText(nx) || '충족')}` : ' 모든 현장을 정복했어요!'}` : `${ok}/5 정답이에요. 4문제 이상 맞혀야 통과예요.`)}${got ? `<div class="rew">${esc(got)}</div>` : ''}<div class="btns"><button class="btn" data-close>확인</button></div>`); };
    UI().show(`<h2>작업반장 위험성평가</h2>${NAY('megaphone', '현장 점검 고생했어요. 5문제 중 4문제 이상 맞히면 이 현장을 정복해요!')}<div class="btns"><button class="btn" data-go>시작</button></div>`, el => { if (el.dataset.go !== undefined) ask(); });
  }

  /* ---------- 상황실·사무소: 휴식·상점·9. 일일 보고 ---------- */
  const SHOP = ['drink', 'check', 'helmet_tough', 'boots', 'harness', 'insglove', 'gasdet', 'ups', 'led_path', 'laser_path'];
  function office(hq) {
    const g = G(); if (g.focus < SH.maxFocus()) { g.focus = SH.maxFocus(); SH.save(); UI().hud(); }
    UI().show(`<h2>${hq ? '안전보건 상황실' : '현장 사무소'}</h2>${NAY('wave', '잠깐 쉬어 가요. 집중력이 모두 회복됐어요!')}
    <div class="tabs"><button class="tab" data-shop>상점</button>${hq ? '<button class="tab" data-report>일일 안전업무 보고</button>' : ''}${hq ? '<button class="tab" data-boss>보스 미션</button>' : ''}<button class="tab" data-rank>직원 랭킹</button><button class="tab" data-close>나가기</button></div>`, el => { if (el.dataset.shop !== undefined) shop(hq); if (el.dataset.report !== undefined) report(); if (el.dataset.rank !== undefined) S.ranking(); if (el.dataset.boss !== undefined) SH.CT.bossList(() => office(hq)); });
  }
  function stoneShop(g) { // 강화 재료: 포인트로 강화석 구매
    const L = SH.LOOT; if (!L || !L.STONES) return ''; const d = L.data();
    return `<h3 class="shopsub">💎 강화 재료 <small>장비 탭 강화에 쓰여요</small></h3><div class="list">${L.STONES.map(x => `<div class="row item stone" style="--c:${x.c}"><div><b>${x.ic} ${esc(x.n)}</b><small>보유 ${d.stone[x.id] || 0}개 · ${({ n: '모든 강화', b: '+5강부터 필요', a: '+10강부터 필요', d: '+15강부터 필요' })[x.id]}</small></div><div class="bq"><button class="btn sm" data-bst="${x.id}:1" ${g.gold < x.pp ? 'disabled' : ''}>1개 ${x.pp}P</button><button class="btn sm gold" data-bst="${x.id}:10" ${g.gold < x.pp * 10 ? 'disabled' : ''}>10개 ${(x.pp * 10).toLocaleString()}P</button></div></div>`).join('')}</div>`;
  }
  function shop(hq) {
    const g = G();
    UI().show(`<h2>상점 <small>${g.gold}P</small></h2><div class="list">${SHOP.map(id => { const it = SH.ITEMS[id], own = it.slot !== 'consumable' && SH.has(id), lack = it.req && Object.entries(it.req).some(([k, v]) => g.stats[k] < v);
      return `<div class="row item g-${it.grade}"><div><b>${esc(it.name)}</b> <em>${it.grade}</em><small>${esc(it.desc)}${it.slot === 'consumable' ? ` · 보유 ${g.inv[id] || 0}` : ''}${lack ? ` · 필요: ${Object.entries(it.req).map(([k, v]) => SH.CFG.stats.find(s => s.id === k).name + ' ' + v).join(', ')}` : ''}</small></div>${own ? '<span class="own">보유</span>' : `<button class="btn sm" data-buy="${id}" ${g.gold < it.price || lack ? 'disabled' : ''}>${it.price}P</button>`}</div>`; }).join('')}</div>${stoneShop(g)}<div class="btns"><button class="btn ghost" data-back>뒤로</button></div>`, el => {
      if (el.dataset.back !== undefined) return office(hq);
      if (el.dataset.bst) { const [sid, q] = el.dataset.bst.split(':'), x = SH.LOOT.STONES.find(s => s.id === sid), n = +q, cost = x ? x.pp * n : 0; if (!x || g.gold < cost) return; g.gold -= cost; SH.LOOT.giveStone(sid, n, true); SH.sfx('coin'); SH.save(); UI().hud(); UI().toast(`${x.ic} ${x.n} ${n}개 구매!`); return shop(hq); }
      const id = el.dataset.buy; if (!id) return; const it = SH.ITEMS[id];
      if (g.gold < it.price) return; g.gold -= it.price; g.inv[id] = (g.inv[id] || 0) + 1; SH.sfx('coin'); S.check(); SH.save(); UI().hud(); UI().toast(`${it.name} 구매!`); shop(hq);
    });
  }
  function report() {
    const g = G(), c = k => count(k), okP = c('d_patrol') >= 4, okV = c('d_verified') >= 3, done = g.reportDate === SH.today();
    UI().show(`<span class="tag b">일일 안전업무 보고</span><h2>${SH.today()} 근무 보고서</h2><div class="cols"><div class="col"><table class="rep"><tr><td>현장 순찰</td><td>${c('d_patrol')}곳 ${okP ? '✓' : '(4곳 필요)'}</td></tr><tr><td>위험요인 발견</td><td>${c('d_found')}건</td></tr><tr><td>개선 완료</td><td>${c('d_verified')}건 ${okV ? '✓' : '(3건 필요)'}</td></tr><tr><td>작업중지 판단</td><td>${c('d_stopOk')}회</td></tr><tr><td>근로자 TBM</td><td>${c('d_tbm')}명</td></tr><tr><td>안전교육</td><td>${c('d_edu')}과정</td></tr><tr><td>비상상황 대응</td><td>${c('d_emergencyOk')}회</td></tr></table></div>
    <div class="col">${NAY(done ? 'heart' : okP && okV ? 'megaphone' : 'clipboard', done ? '오늘 보고는 이미 제출했어요. 내일 또 만나요!' : okP && okV ? '보고 준비 완료! 제출하면 보상을 받고, 다음 근무일 위험요인이 새로 배치돼요.' : '순찰 4곳, 개선 완료 3건을 채우면 보고할 수 있어요.')}<p class="disc">${esc(SH.CFG.disclaimer)}</p></div></div>
    <div class="btns">${!done && okP && okV ? '<button class="btn" data-submit>보고서 제출</button>' : ''}<button class="btn ghost" data-close>닫기</button></div>`, el => {
      if (el.dataset.submit === undefined || done || !okP || !okV) return;
      g.reportDate = SH.today(); S.add('reports'); const got = S.grant({ xp: 150, gold: 100, item: 'drink' }); newWorkday(); SH.W.refresh(); S.check(); SH.save(); S.rankPush();
      UI().show(`<h2>보고 완료!</h2>${NAY('heart', '오늘도 무재해! 다음 근무일 위험요인이 새로 배치됐어요.')}<div class="rew">${esc(got)}</div><div class="btns"><button class="btn" data-close>확인</button></div>`);
    });
  }

  /* ---------- 10. 퀘스트·업적 ---------- */
  function met(cond) { if (cond.all) return cond.all.every(met); return count(cond.key) >= cond.target; }
  S.progress = cond => cond.all ? cond.all.map(S.progress).join(' · ') : `${Math.min(count(cond.key), cond.target)}/${cond.target}`;
  S.weekly = () => { const W = SH.QUESTS.weekly, n = parseInt((G().week || '').split('W')[1] || '0', 10); return W[n % W.length]; };
  S.check = function () {
    const g = G(), done = (q, kind, store) => { store[q.id] = 1; const got = S.grant(q.reward); UI().queue({ type: 'quest', kind, title: q.title, got }); };
    SH.QUESTS.main.forEach(q => { if (!g.mainDone[q.id] && met(q.cond)) done(q, '메인 퀘스트', g.mainDone); });
    SH.QUESTS.dailyPool.forEach(q => { if (g.daily.includes(q.id) && !g.dailyDone[q.id] && met(q.cond)) done(q, '일일 퀘스트', g.dailyDone); });
    const w = S.weekly(); if (w && !g.weekDone[w.id] && met(w.cond)) done(w, '주간 특별 미션', g.weekDone);
    const wc = SH.CON && SH.CON.weeklyComplex; if (wc && !g.weekDone[wc.id] && met(wc.cond)) done(wc, '주간 복합위험 미션', g.weekDone);
    SH.CT && SH.CT.checkJob();
    SH.QUESTS.achievements.forEach(q => { if (!g.ach[q.id] && met(q.cond)) done(q, '업적', g.ach); });
    SH.save(); UI().hud();
  };

  /* ---------- 랭킹 (공개 중계 서버, 없으면 건너뜀) ---------- */
  const BROKERS = [{ h: 'broker.emqx.io', p: 8084, path: '/mqtt' }, { h: 'broker.hivemq.com', p: 8884, path: '/mqtt' }, { h: 'test.mosquitto.org', p: 8081, path: '/' }];
  const RT = 'skep-rpg/v1/r/'; let mq = null, mqP = null; const board = {};
  const QS = new URLSearchParams(location.search);
  const brokers = () => { const b = QS.get('broker'); if (b) { try { return b.split(',').map(x => { const u = new URL(x); return { h: u.hostname + ':' + u.port, host: u.hostname, p: +u.port, path: u.pathname || '/', ssl: u.protocol === 'wss:' }; }); } catch (e) { } } return BROKERS.map(x => ({ ssl: true, ...x })); };
  /* 여러 공개 중계 서버에 동시에 연결·전송: 회사망·통신사에 따라 연결되는 서버가 달라도 서로 보이게 */
  const live = new Map(); let allP = null;
  const onMsg = m => { if (m.destinationName.startsWith(ST)) return syncIn(m); onMsgR(m); };
  const RCK = 'safety-hero-rank-cache', seenLive = new Set(), gone = new Set(); // 랭킹 기억: 공개 서버가 기록을 잃어도 본 적 있는 기록은 다시 올려 살려 둠
  const rcLoad = () => { try { const o = JSON.parse(localStorage.getItem(RCK) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  const rcSave = o => { try { const a = Object.entries(o).sort((x, y) => (y[1].t || 0) - (x[1].t || 0)).slice(0, 400); localStorage.setItem(RCK, JSON.stringify(Object.fromEntries(a))); } catch (e) { } };
  const onMsgR = m => { const id = m.destinationName.slice(RT.length).replace(/[^a-z0-9]/gi, '').slice(0, 20); if (id && !m.payloadString) { gone.add(id); delete board[id]; return; } if (id) seenLive.add(id); let d; try { d = JSON.parse(m.payloadString); } catch (e) { return; } if (!id || !d) return; const n = String(d.n || '').slice(0, 12), s = Math.floor(+d.s), lv = Math.floor(+d.lv); if (!n || !(s >= 0) || s > 1e8 || !(lv >= 1) || lv > 1000) return; const prev = board[id]; if (prev && prev.s > s) return; board[id] = { n, s, lv, v: Math.max(0, Math.floor(+d.v || 0)), a: Math.max(0, Math.min(6, +d.a || 0)), t: +d.t || Date.now() }; };
  const connOne = B => new Promise((res, rej) => { try { const c = new Paho.Client(B.host || B.h, B.p, B.path, 'sh' + Math.random().toString(36).slice(2, 12));
      c.onMessageArrived = onMsg; c.onConnectionLost = () => live.delete(B.h);
      c.connect({ useSSL: B.ssl, timeout: 7, keepAliveInterval: 30, cleanSession: true, onSuccess: () => { live.set(B.h, c); c.subscribe(RT + '+', { qos: 0 }); res(c); }, onFailure: () => rej() }); } catch (e) { rej(e); } });
  function conn() {
    if (allP) return allP; if (typeof Paho === 'undefined') return Promise.reject(0);
    const todo = brokers().filter(B => !live.has(B.h)); if (!todo.length) return Promise.resolve([...live.values()]);
    const lim = new Promise(r => setTimeout(r, 8000)); // 회사망 등에서 연결이 응답 없이 멈춰도 8초 안에 끝냄
    allP = Promise.race([Promise.allSettled(todo.map(connOne)), lim]).then(() => { allP = null; if (!live.size) throw 0; return [...live.values()]; }, e => { allP = null; throw e; });
    return allP;
  }
  const pubAll = (topic, txt, retained) => { live.forEach(c => { try { const m = new Paho.Message(txt); m.destinationName = topic; m.retained = retained; m.qos = 1; c.send(m); } catch (e) { } }); };
  /* ---------- 기기 연결(기록 동기화): 같은 연결 코드를 쓰는 브라우저끼리 최신 기록으로 통일 (모든 중계 서버 사용) ---------- */
  const ST = 'skep-rpg/v1/s/'; const waits = {};
  function syncIn(m) { const code = m.destinationName.slice(ST.length); const w = waits[code]; if (!w) return; let d = null; try { d = m.payloadString ? JSON.parse(m.payloadString) : null; } catch (e) { } if (d) w(d); }
  S.syncFetch = async function (code, ms = 3500) { // 서버에 저장된 해당 코드의 기록(없으면 null) — 여러 서버 중 가장 많이 진행한 기록
    code = SH.normSyncCode(code); if (code.length !== 8) return null; await conn(); const topic = ST + code; let best = null;
    await new Promise(res => { waits[code] = d => { if (d && d.v === 1 && typeof d.name === 'string' && d.lv >= 1 && (!best || SH.newer(d, best))) best = d; }; setTimeout(res, ms); live.forEach(c => { try { c.subscribe(topic, { qos: 0 }); } catch (e) { } }); });
    delete waits[code]; live.forEach(c => { try { c.unsubscribe(topic); } catch (e) { } }); return best;
  };
  S.syncPush = async function () { const g = G(); if (!g || !g.sync) return; try { await conn(); pubAll(ST + g.sync, JSON.stringify({ ...g, pos: g.pos }), true); } catch (e) { } };
  let pushT = 0; S.syncPushSoon = () => { clearTimeout(pushT); pushT = setTimeout(S.syncPush, 2500); };
  /* 다른 기기 기록으로 바꾸기: 랭킹 ID·닉네임도 그 기록을 따름 */
  S.adopt = function (d, cur) {
    const old = cur || G(); const g = SH.fixSave(JSON.parse(JSON.stringify(d)));
    if (old && old.id !== g.id) { const oid = old.id; (async () => { try { await conn(); pubAll(RT + oid, '', true); } catch (e) { } })(); } // 이 기기의 예전 랭킹 기록은 지움(중복 방지)
    SH.setLockedName(g); SH.G = g; SH.saveBase(); SH.save(); return g;
  };
  /* 시작할 때·화면으로 돌아올 때: 다른 기기에서 더 진행했으면 그 기록으로 맞추고, 아니면 이 기록을 올림 */
  S.syncCheck = async function () {
    const g = G(); if (!g || !g.sync) return null;
    let d = null; try { d = await S.syncFetch(g.sync); } catch (e) { return null; }
    if (G() !== g) return null;
    if (d && SH.newer(d, g)) return S.adopt(d);
    if (!d || SH.newer(g, d)) S.syncPush();
    return null;
  };
  const sendAll = (txt, retained) => { live.forEach(c => { try { const m = new Paho.Message(txt); m.destinationName = RT + G().id; m.retained = retained; m.qos = 1; c.send(m); } catch (e) { } }); };
  /* 웹소켓이 막힌 PC(회사망)용 보조 경로: HTTPS 공개 알림 서버(ntfy.sh) — 최근 12시간 안에 접속한 기록을 합쳐 보여줌 */
  const NTFY = ''; let ntLast = 0, ntBody = ''; // 보조 경로(ntfy.sh)는 사용자 승인 전까지 꺼 둠
  const addRec = (id, d) => { id = String(id || '').replace(/[^a-z0-9]/gi, '').slice(0, 20); if (!id || !d) return; const n = String(d.n || '').slice(0, 12), sc = Math.floor(+d.s), lv = Math.floor(+d.lv); if (!n || !(sc >= 0) || sc > 1e8 || !(lv >= 1) || lv > 1000) return; const prev = board[id]; if (prev && prev.s > sc) return; board[id] = { n, s: sc, lv, v: Math.max(0, Math.floor(+d.v) || 0), a: Math.max(0, Math.floor(+d.a) || 0), t: +d.t || 0 }; };
  const ntPush = async (force) => { const g = G(); if (!g || !NTFY) return false; const body = JSON.stringify({ id: g.id, n: g.name, s: g.total, lv: g.lv, v: S.rankCount('verified'), a: Math.max(count('mapsCleared'), (G().cPrev && G().cPrev.mapsCleared) || 0), t: Date.now() });
    if (!force && (body.slice(0, -16) === ntBody.slice(0, -16) || Date.now() - ntLast < 30000)) return true; ntLast = Date.now(); ntBody = body;
    try { const r = await fetch(NTFY, { method: 'POST', body, keepalive: true }); return r.ok; } catch (e) { return false; } };
  const ntPull = async () => { if (!NTFY) return false; const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
    try { const r = await fetch(NTFY + '/json?poll=1&since=12h', { signal: ctl.signal }); if (!r.ok) return false; const t = await r.text();
      t.split('\n').forEach(l => { try { const m = JSON.parse(l); if (m.event === 'message') { const d = JSON.parse(m.message); addRec(d.id, d); } } catch (e) { } }); return true; } catch (e) { return false; } finally { clearTimeout(to); } };
  S.rankOn = () => !!G(); // 랭킹은 항상 자동 공유 (닉네임·레벨·점수·개선 건수만 전송)
  S.rankLeave = async function () { try { await conn(); sendAll('', true); } catch (e) { } };
  S.rankPush = async function () { const g = G(); if (!g || !S.rankOn()) return; ntPush(); try { await conn(); sendAll(JSON.stringify({ n: g.name, s: g.total, lv: g.lv, v: S.rankCount('verified'), a: Math.max(count('mapsCleared'), (G().cPrev && G().cPrev.mapsCleared) || 0), t: Date.now() }), true); } catch (e) { } };
  S.ranking = async function () {
    if (false) UI().show(`<h2>직원 랭킹 · 로컬 모드</h2>${NAY('clipboard', '지금은 <b>로컬 모드</b>예요. 기록은 이 휴대폰에만 저장되고 밖으로 보내지 않아요.')}
      <div class="box"><b>랭킹에 참여하면</b><br>· 공개 중계 서버(회사 서버 아님)에 <b>닉네임·레벨·게임 점수·개선 건수</b>만 보내요.<br>· 실명·사번·연락처·위치 등 개인정보는 보내지 않아요. <b>실명 대신 닉네임</b>을 권장해요.<br>· 게임 랭킹은 실제 인사평가와 무관해요.<br>· 언제든 설정에서 참여를 끄면 내 기록을 지워요.</div>
      <div class="btns"><button class="btn ghost" data-close>로컬 모드 유지</button><button class="btn" data-join>동의하고 참여</button></div>`, el => { if (el.dataset.join !== undefined) { G().settings.rank = true; SH.save(); S.ranking(); } });
    UI().show(`<h2>직원 랭킹</h2>${NAY('megaphone', '랭킹을 불러오는 중이에요…')}<div id="rkList"></div><div class="btns"><button class="btn ghost" data-close>닫기</button></div>`);
    const cache = rcLoad(), now0 = Date.now();
    Object.entries(cache).forEach(([id, d]) => { if (!board[id] && d && d.n && (d.t || 0) > now0 - 30 * 864e5) board[id] = d; });
    const viaMq = (async () => { await conn(); await S.rankPush(); await new Promise(r => setTimeout(r, 2500));
      Object.entries(cache).forEach(([id, d]) => { if (!seenLive.has(id) && !gone.has(id) && id !== G().id && d && d.n && (d.t || 0) > now0 - 30 * 864e5) pubAll(RT + id, JSON.stringify({ n: d.n, s: d.s, lv: d.lv, v: d.v || 0, a: d.a || 0, t: d.t }), true); }); // 서버에서 사라진 기록 되살리기
      return true; })().catch(() => false);
    const viaNt = (async () => { await ntPush(true); return await ntPull(); })().catch(() => false);
    const [m1, m2] = await Promise.all([viaMq, viaNt]); const ok = m1 || m2;
    const L = document.getElementById('rkList'); if (!L) return; const g = G();
    // 같은 닉네임의 예전 기기 기록(점수가 더 낮은 것)은 지우고 목록에서도 하나만 보여줌
    const dupMine = Object.keys(board).filter(id => id !== g.id && board[id].n === g.name && board[id].s <= g.total);
    if (dupMine.length) { (async () => { try { await conn(); dupMine.forEach(id => pubAll(RT + id, '', true)); } catch (e) { } })(); dupMine.forEach(id => delete board[id]); }
    { const best = {}; Object.entries(board).forEach(([id, d]) => { const k = d.n; if (!best[k] || d.s > board[best[k]].s || id === g.id) if (!(best[k] === g.id)) best[k] = id; }); Object.keys(board).forEach(id => { if (best[board[id].n] !== id) delete board[id]; }); }
    gone.forEach(id => delete board[id]); { const c2 = {}; Object.entries(board).forEach(([id, d]) => { c2[id] = { n: d.n, s: d.s, lv: d.lv, v: d.v || 0, a: d.a || 0, t: d.t || Date.now() }; }); rcSave(c2); }
    const arr = Object.entries(board).map(([id, d]) => ({ id, ...d })).sort((a, b) => b.s - a.s || b.lv - a.lv), me = arr.findIndex(x => x.id === g.id), coop = arr.reduce((s, x) => s + x.v, 0);
    L.previousElementSibling.outerHTML = NAY('megaphone', ok ? `전체 경험치 순위예요.${me >= 0 ? ` ${esc(g.name)}님은 ${me + 1}위!` : ''} 게임을 하는 모든 직원이 자동으로 함께 표시돼요. 랭킹은 게임 활동만 반영하며 실제 업무 평가와 무관해요.` : '랭킹 서버에 연결하지 못했어요. 회사 PC·사내망에서는 외부 랭킹 서버 연결이 막혀 있을 수 있어요. 휴대폰(LTE·5G)에서 확인해 주세요.');
    L.innerHTML = (ok ? `<div class="coop"><b>협동 미션: 무재해 현장 완성</b><div class="bar"><i style="width:${Math.min(100, coop / 10)}%"></i></div><small>전 직원 누적 개선 완료 ${coop} / 1000건</small></div>` : '') + arr.slice(0, 50).map((d, i) => `<div class="rk${d.id === g.id ? ' me' : ''}"><span class="md m${i + 1}">${i + 1}</span><div><b>${esc(d.n)}${d.id === g.id ? ' (나)' : ''}</b><small>${esc(SH.title(d.lv))} · Lv.${d.lv} · 개선 ${d.v}건</small></div><span class="sc">${d.s}</span></div>`).join('');
  };
})(window.SH);
