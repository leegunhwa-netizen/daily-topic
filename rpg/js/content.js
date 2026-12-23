/* SAFETY HERO — content (V3): 전문 직업·전직, 무작위 현장 이벤트, 주간/야간·날씨, 공종별 NPC, 나용이 독립 이동·감정, 보스 미션(챕터) */
(function (SH) {
  'use strict';
  const CT = SH.CT = {};
  const { esc, shuf, pick } = SH;
  const G = () => SH.G;

  /* ---------- 전문 직업·전직 ---------- */
  CT.job = () => { const j = G() && G().job; return j ? SH.CON.jobs.list.find(x => x.id === j.id) : null; };
  CT.jobTitle = function () { const g = G(), j = CT.job(); if (!j) return ''; const r = g.job.rank || 0; if (r >= 2 && g.ch && g.ch.FINAL) return SH.CON.jobs.master; return r ? j.adv[r - 1] : j.name; };
  CT.jobMul = () => 1 + .5 * ((G().job && G().job.rank) || 0); // 전직할수록 보너스 증가
  CT.bonus = function (key, cat) { // 직업 + 현장 이벤트 보너스 (경험치·시간만, 안전조치 생략 없음)
    let v = 0; const j = CT.job(), m = j ? CT.jobMul() : 0, e = SH.EV.cur && SH.EV.cur.def;
    if (j) { const b = j.bonus; if (key === 'xp') { v += (b.xpAll || 0) * m; if (cat && b.xpCat && b.xpCat[cat]) v += b.xpCat[cat] * m; } else if (b[key]) v += b[key] * m; }
    if (e && key === 'xp') { v += e.xpAll || 0; if (cat && e.xpCat && e.xpCat[cat]) v += e.xpCat[cat]; }
    return v;
  };
  CT.checkJob = function () { // Lv20 선택, Lv50·80 전직 안내
    const g = G(), J = SH.CON.jobs; if (!g) return;
    if (!g.job && g.lv >= J.selectLv && !g.jobAsked) { g.jobAsked = true; SH.save(); SH.UI.queue({ type: 'job' }); return; }
    if (g.job) { const want = J.advanceLv.filter(l => g.lv >= l).length; if (want > (g.job.rank || 0)) { g.job.rank = want; SH.save(); SH.UI.queue({ type: 'advance' }); } }
  };
  CT.jobPicker = function () {
    const J = SH.CON.jobs;
    SH.UI.show(`<h2>전문 분야 선택 <small>Lv.${J.selectLv}</small></h2>${SH.SYS.NAY('megaphone', `이제 전문 분야를 고를 수 있어요! Lv.${J.advanceLv[0]}과 Lv.${J.advanceLv[1]}에 상위 전직이 있어요. ${esc(J.note)}`)}<div class="grid">${J.list.map(j => `<button class="card jobc" data-job="${j.id}"><b>${j.icon} ${esc(j.name)}</b><small>${esc(j.desc)}</small><small class="jb">${esc(CT.bonusText(j))}</small></button>`).join('')}</div><div class="btns"><button class="btn ghost" data-close>나중에 고르기</button></div>`, el => {
      const id = el.dataset.job; if (!id) return; G().job = { id, rank: SH.CON.jobs.advanceLv.filter(l => G().lv >= l).length, at: G().lv }; SH.save(); SH.sfx('level'); SH.UI.lvFx();
      SH.UI.show(`<h2>${esc(CT.jobTitle())}</h2>${SH.SYS.NAY('heart', '전문 분야가 정해졌어요! 그래도 모든 위험요인은 똑같은 절차로 꼼꼼히 조치해야 해요.')}<div class="btns"><button class="btn" data-close>확인</button></div>`);
    });
  };
  CT.bonusText = function (j) { const b = j.bonus, t = []; const cn = { fall: '추락', lift: '양중', equip: '건설기계', collapse: '붕괴', confined: '밀폐공간', chem: '화학물질', health: '보건' };
    if (b.xpAll) t.push(`모든 개선 EXP +${Math.round(b.xpAll * 100)}%`); if (b.xpCat) t.push(Object.keys(b.xpCat).map(k => cn[k] || k).join('·') + ` EXP +${Math.round(Object.values(b.xpCat)[0] * 100)}%`);
    if (b.reveal) t.push(`탐색 거리 +${Math.round(b.reveal * 100)}%`); if (b.focus) t.push(`집중력 +${b.focus}`); if (b.emerTime) t.push(`비상 대응 시간 +${b.emerTime}초`); if (b.emerReward) t.push(`비상 보상 +${Math.round(b.emerReward * 100)}%`); if (b.smart) t.push(`스마트 장비 효과 +${Math.round(b.smart * 100)}%`);
    return t.join(' · ') + ' (전직 시 1.5배·2배)'; };

  /* ---------- 무작위 현장 이벤트 ---------- */
  SH.EV = { cur: null, next: 90 };
  CT.eventTick = function (dt) {
    const g = G(), E = SH.EV; if (!g || SH.UI.isOpen()) return;
    if (E.cur) {
      E.cur.left -= dt;
      const d = E.cur.def;
      if (d.drain) { E.cur.acc = (E.cur.acc || 0) + dt; if (E.cur.acc >= d.drain) { E.cur.acc = 0; if (g.focus > 1) { g.focus--; SH.UI.hud(); SH.UI.hint('폭염! 집중력이 떨어졌어요. 쉬거나 이온음료를 마셔요.'); CT.mood('wrong'); } } }
      if (E.cur.left <= 0) { SH.UI.toast(`${d.icon} ${d.name} 상황 종료`); E.cur = null; E.next = SH.playT + rnd(); }
      return;
    }
    if (SH.playT < E.next) return;
    const list = SH.CON.events.filter(e => !e.maps || e.maps.includes(SH.W.id)).filter(e => !e.emergency || !SH.EM);
    CT.startEvent(pick(list));
  };
  const rnd = () => { const r = SH.CON.eventEvery; return r[0] + Math.random() * (r[1] - r[0]); };
  CT.startEvent = function (def) {
    if (!def) return; const g = G(); let dur = def.dur; if (def.upsShort && SH.has('ups')) dur = 20;
    SH.EV.cur = { def, left: dur }; S_add('events'); SH.sfx('alarm');
    if (def.spawn) CT.spawnHazards(def.spawn.cat, def.spawn.n);
    if (def.emergency && SH.SYS.forceEmergency) SH.SYS.forceEmergency(def.emergency);
    SH.UI.hint(`${def.icon} ${def.name}: ${def.desc}`); SH.UI.toast(`현장 이벤트: ${def.name}`); CT.mood('found'); SH.save();
  };
  function S_add(k) { const c = G().c; c[k] = (c[k] || 0) + 1; }
  CT.spawnHazards = function (cats, n) { // 같은 위험요인·같은 자리 반복 보상 없이, 현재 현장에 새 위험요인 추가
    const g = G(), m = SH.W.id, have = new Set((g.hz[m] || []).map(h => h.qid));
    let pool = SH.HAZ.filter(q => q.map === m && !have.has(q.id) && cats.includes(q.category));
    if (!pool.length) pool = SH.HAZ.filter(q => q.map === m && !have.has(q.id));
    shuf(pool).slice(0, n).forEach((q, i) => { const p = SH.W.randomFloor(); g.hz[m].push({ id: `${m}-ev${g.dayNo}-${Date.now() % 1e6}-${i}`, qid: q.id, x: p.x, y: p.y + 6, st: 'hidden', stage: 0, ok: {}, tried: {}, speed: false, ev: true }); });
    SH.W.refresh();
  };

  /* ---------- 주간·야간·날씨 화면 효과 (흔들림·점멸 없음) ---------- */
  CT.isNight = function () { const t = (G() && G().settings.time) || 'auto'; if (t === 'day') return false; if (t === 'night') return true; const h = new Date().getHours(); return h >= 19 || h < 6; };
  const drops = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), s: .6 + Math.random() * .8 }));
  CT.overlay = function (c, Wc, Hc, px, py, now, zoom) {
    const e = SH.EV.cur && SH.EV.cur.def, fx = (e && e.fx) || {}, night = CT.isNight(), dark = Math.max(night ? .5 : 0, fx.dark || 0);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    if (dark > 0 && !(SH.W.def && SH.W.def.dark)) { // 야간·정전: 전체를 어둡게 + 캐릭터 주변만 밝게(손전등)
      const base = fx.dark ? .55 : .5, edge = fx.dark ? .85 : .72, r = (fx.dark ? 80 : 95) * zoom, g = c.createRadialGradient(px, py, r * .25, px, py, r * 2);
      g.addColorStop(0, 'rgba(8,14,40,0)'); g.addColorStop(.3, `rgba(8,14,40,${base})`); g.addColorStop(1, `rgba(8,14,40,${edge})`); c.fillStyle = g; c.fillRect(0, 0, Wc, Hc); }
    if (fx.heat) { c.fillStyle = 'rgba(255,120,30,.10)'; c.fillRect(0, 0, Wc, Hc); }
    if (fx.rain) { c.strokeStyle = 'rgba(200,225,255,.7)'; c.lineWidth = 1.6 * (SH.W.dpr || 1); c.beginPath(); drops.forEach(d => { const x = ((d.x * Wc + now * .25 * d.s) % (Wc + 40)) - 20, y = (d.y * Hc + now * .9 * d.s) % Hc; c.moveTo(x, y); c.lineTo(x - 6, y + 16 * d.s); }); c.stroke(); c.fillStyle = 'rgba(40,60,90,.12)'; c.fillRect(0, 0, Wc, Hc); }
    if (fx.snow) { c.fillStyle = 'rgba(255,255,255,.8)'; drops.forEach(d => { const x = (d.x * Wc + Math.sin(now / 900 + d.y * 9) * 20) % Wc, y = (d.y * Hc + now * .06 * d.s) % Hc; c.beginPath(); c.arc(x, y, 1.6 * d.s * (SH.W.dpr || 1), 0, 7); c.fill(); }); c.fillStyle = 'rgba(210,230,255,.10)'; c.fillRect(0, 0, Wc, Hc); }
    c.restore();
  };

  /* ---------- 공종별 NPC (현장을 돌아다니며 작업 동작) ---------- */
  CT.tradeNpcs = function (mapId) {
    const L = (SH.CON.tradeNpcs || {})[mapId] || []; return L.map((n, k) => { const p = SH.W.randomFloor(); return { kind: 'npc', trade: true, i: 't' + k, n: n.n, l: n.l, icon: n.icon, v: '#fb923c', role: 'worker', x: p.x, y: p.y, hx: p.x, hy: p.y, r: 30, t: 0, wait: 1 + Math.random() * 3 }; });
  };
  CT.npcMove = function (n, dt) { // 목표 지점까지 걷고, 도착하면 잠시 작업
    if (n.wait > 0) { n.wait -= dt; n.moving = false; n.working = true; return; }
    n.working = false;
    if (!n.tx) { for (let k = 0; k < 8; k++) { const a = Math.random() * 6.283, d = 40 + Math.random() * 120, x = n.hx + Math.cos(a) * d, y = n.hy + Math.sin(a) * d; if (!SH.W.blocked(x, y)) { n.tx = x; n.ty = y; break; } } if (!n.tx) { n.wait = 1; return; } }
    const dx = n.tx - n.x, dy = n.ty - n.y, L = Math.hypot(dx, dy);
    if (L < 3) { n.tx = null; n.wait = 2 + Math.random() * 4; n.dir = 'down'; return; }
    const sp = 42 * dt, nx = n.x + dx / L * sp, ny = n.y + dy / L * sp;
    if (SH.W.blocked(nx, ny)) { n.tx = null; n.wait = .8; return; }
    n.x = nx; n.y = ny; n.moving = true; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  };

  /* ---------- 나용이: 독립 이동 + 감정 표현 ---------- */
  const N = SH.NAYO = { x: 0, y: 0, tx: 0, ty: 0, mood: null, moodT: 0, next: 0, dir: 1 };
  CT.mood = function (k) { const M = SH.CON.nayongMood; let v = M[k]; if (Array.isArray(v)) v = pick(v); N.mood = v; N.moodK = k; N.moodT = performance.now(); };
  CT.nayReset = function () { N.x = SH.P.x - 30; N.y = SH.P.y; N.tx = N.x; N.ty = N.y; };
  CT.nayUpdate = function (dt, now) {
    const P = SH.P, d = Math.hypot(P.x - N.x, P.y - N.y);
    if (d > 260) CT.nayReset();
    if (d > 80 || now > N.next) { // 멀어지면 따라오고, 가까우면 주변을 자유롭게 날아다님
      const a = Math.random() * 6.283, r = 34 + Math.random() * 30; N.tx = P.x + Math.cos(a) * r; N.ty = P.y + Math.sin(a) * r * .6 - 4; N.next = now + 1800 + Math.random() * 2600;
      if (d < 60 && Math.random() < .25) CT.mood('idle');
    }
    const dx = N.tx - N.x, dy = N.ty - N.y, L = Math.hypot(dx, dy), sp = (d > 80 ? 170 : 55) * dt;
    N.moving = L > 1.5; if (L > 1) { N.x += dx / L * Math.min(sp, L); N.y += dy / L * Math.min(sp, L); if (Math.abs(dx) > 2) N.dir = dx < 0 ? -1 : 1; }
  };
  CT.nayDraw = function (c, now, r) {
    const fly = Math.sin(now / 260) * 3 * r / 13, y = N.y - r * 30 / 13 + fly, x = N.x, im = SH.IMG.nayFull, rb = Math.max(r, 13); // rb: 말풍선은 원래 크기 유지
    SH.ART.shadow(c, x, N.y, r * .8);
    const NM = SH.NAYM, NS = SH.NAYS;
    if (NM && SH.LOOT && SH.LOOT.fullSet && SH.LOOT.fullSet('myth')) { // SET 17: 나용이 수호신 세트 완성 시 망토 갑옷 걷기(방향별 8프레임)
      const mv = N.moving, row = mv ? NM.rows[N.dir < 0 ? 'left' : 'right'] : NM.rows.down, f = mv ? Math.floor(now / 1000 * NM.fps) % NM.cols : NM.idle.down, sc = r * 3.3 / NM.h;
      c.drawImage(NM.im, f * NM.fw, row * NM.fh, NM.fw, NM.fh, x - NM.fw / 2 * sc, y + r * 1.6 - NM.foot * sc, NM.fw * sc, NM.fh * sc);
      if (N.mood && now - N.moodT < 2600) { const p = (now - N.moodT) / 2600; c.save(); c.globalAlpha = p > .8 ? (1 - p) * 5 : 1; SH.ART.bubble(c, x + r * 1.1 + rb * .3, y - r * 1.4 - rb * .3 - p * 6, rb * .55, N.mood, '#fff', '#13203a'); c.restore(); }
      return; }
    if (NS) { // SET 12 나용이 애니메이션(SK 로고): 대기·걷기·경고·축하 — 좌우 반전하지 않아 로고가 뒤집히지 않음
      const rec = now - N.moodT < 2600, k = N.moodK, row = rec && (k === 'found' || k === 'wrong' || k === 'emer') || SH.EM ? NS.rows.warn : rec && (k === 'done' || k === 'level') ? NS.rows.cheer : N.moving ? NS.rows.walk : NS.rows.idle;
      const fps = row === NS.rows.idle ? 4 : NS.fps, f = Math.floor(now / 1000 * fps) % NS.cols, h = r * 3.3, sc = h / NS.h, kind = CT.nayKind ? CT.nayKind() : ((SH.G && (SH.G.c.golden || 0) >= 5) ? 'golden' : 'normal');
      if (kind === 'golden' || kind === 'master') { const g = c.createRadialGradient(x, y + r * .4, r * .2, x, y + r * .4, r * 2.1); g.addColorStop(0, 'rgba(255,215,0,.45)'); g.addColorStop(1, 'rgba(255,215,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y + r * .4, r * 2.1, 0, 7); c.fill(); }
      c.drawImage(NS.im, f * NS.fw, row * NS.fh, NS.fw, NS.fh, x - NS.fw / 2 * sc, y + r * 1.6 - NS.foot * sc, NS.fw * sc, NS.fh * sc);
      if (kind === 'golden' || kind === 'master') { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,200,40,.9)'; for (let i = 0; i < 4; i++) { const a = now / 500 + i * 1.57, px = x + Math.cos(a) * r * 1.3, py = y + Math.sin(a) * r * .9; c.globalAlpha = .5 + .5 * Math.sin(now / 200 + i); c.beginPath(); c.arc(px, py, 1.8, 0, 7); c.fill(); } c.restore(); }
      if (kind !== 'smart' && kind !== 'golden' && CT.nayDeco) CT.nayDeco(c, x, y - r * .4, r, kind, now); else if (kind === 'smart') { c.save(); c.strokeStyle = 'rgba(34,211,238,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y + r * .2, r * 1.5 + Math.sin(now / 300) * 2, 0, 7); c.stroke(); c.fillStyle = 'rgba(34,211,238,.9)'; c.beginPath(); c.arc(x + r * .9, y - r * 1.1, 3 + Math.sin(now / 200), 0, 7); c.fill(); c.restore(); }
      if (N.mood && now - N.moodT < 2600) { const p = (now - N.moodT) / 2600; c.save(); c.globalAlpha = p > .8 ? (1 - p) * 5 : 1; SH.ART.bubble(c, x + r * 1.1 + rb * .3, y - r * 1.4 - rb * .3 - p * 6, rb * .55, N.mood, '#fff', '#13203a'); c.restore(); }
      return; }
    if (im) { const h = r * 3.2, w = h * im.width / im.height; c.save(); c.translate(x, y + r); if (N.dir < 0) c.scale(-1, 1); c.drawImage(im, -w / 2, -h, w, h); c.restore(); }
    else { // 날개 (주황) + 원형 얼굴
      const fl = Math.sin(now / 90) * .5; c.save(); c.fillStyle = '#f59e0b';
      [-1, 1].forEach(s => { c.save(); c.translate(x + s * r * .8, y); c.rotate(s * (.4 + fl * .4)); c.beginPath(); c.moveTo(0, 0); c.lineTo(s * r * .9, -r * .5); c.lineTo(s * r * .7, r * .3); c.closePath(); c.fill(); c.restore(); });
      c.restore(); SH.ART.nayongi(c, x, y, r);
    }
    if (N.mood && now - N.moodT < 2600) { const p = (now - N.moodT) / 2600; c.save(); c.globalAlpha = p > .8 ? (1 - p) * 5 : 1; SH.ART.bubble(c, x + r * .9 + rb * .3, y - r * 1.1 - rb * .3 - p * 6, rb * .55, N.mood, '#fff', '#13203a'); c.restore(); }
  };

  /* ---------- 보스 미션 (챕터·최종) ---------- */
  CT.chOk = function (ch) { const g = G(), n = ch.need; if (g.lv < (n.lv || 1)) return false; if (n.cleared && n.cleared.some(m => !g.cleared[m])) return false; if (n.chapters && n.chapters.some(c => !(g.ch || {})[c])) return false; return true; };
  CT.chNeed = function (ch) { const g = G(), n = ch.need, w = []; if (g.lv < n.lv) w.push('Lv.' + n.lv); (n.cleared || []).forEach(m => { if (!g.cleared[m]) w.push(SH.MAPS[m].name + ' 정복'); }); (n.chapters || []).forEach(c => { if (!(g.ch || {})[c]) w.push(c + ' 클리어'); }); return w.join(', '); };
  CT.bossList = function (back) {
    const g = G(); g.ch = g.ch || {}; const done = g.bossDay === SH.today(); // 보스 미션은 하루 1회
    SH.UI.show(`<h2>복합위험 보스 미션 <small>${done ? '오늘 도전 완료' : '오늘 1회 도전 가능'}</small></h2>${SH.SYS.NAY(done ? 'wave' : 'megaphone', done ? '보스 미션은 <b>하루에 한 번</b>만 도전할 수 있어요. 오늘은 이미 도전했어요. 내일 다시 만나요!' : '몬스터 대신 <b>복합위험</b>과 대결해요! 80% 이상 맞히면 클리어. 공정 우선 선택은 바로 감점이에요. <b>하루에 한 번</b>만 도전할 수 있어요.')}<div class="list">${SH.CON.chapters.map(ch => { const ok = CT.chOk(ch) && !done, best = g.ch[ch.id];
      return `<button class="row${ch.final ? ' final' : ''}" data-ch="${ch.id}" ${ok ? '' : 'disabled'}><div><b>${esc(ch.title)}</b><small>${CT.chOk(ch) ? esc(ch.desc) : '필요: ' + esc(CT.chNeed(ch))}</small></div><small>${best ? `최고 ${best}% ✓` : ok ? '도전 가능' : '🔒'}</small></button>`; }).join('')}</div><div class="btns">${back ? '<button class="btn ghost" data-back>뒤로</button>' : ''}<button class="btn ghost" data-close>닫기</button></div>`, el => { if (el.dataset.back !== undefined) return back(); const ch = SH.CON.chapters.find(c => c.id === el.dataset.ch); if (ch) CT.boss(ch); });
  };
  CT.boss = function (ch) {
    if (G().bossDay === SH.today()) { SH.UI.toast('보스 미션은 하루에 한 번만 도전할 수 있어요'); return CT.bossList(); }
    G().bossDay = SH.today(); SH.save(); // 시작하는 순간 오늘 도전으로 기록(중간에 나가도 1회)
    const g = G(), pool = shuf(SH.HAZ.filter(q => ch.cats.includes(q.category)));
    const fill = shuf(SH.HAZ.filter(q => !pool.includes(q))); const qs = pool.concat(fill).slice(0, ch.final ? 6 : 4);
    const stopQ = pick(pool.filter(q => q.stopWork).concat(qs)), ordQ = pick(pool.length ? pool : qs), emer = ch.emergency ? SH.EMER.find(e => e.id === ch.emergency) : null;
    const stages = qs.map(q => ({ t: 'judge', q })).concat([{ t: 'stop', q: stopQ }, { t: 'order', q: ordQ }]).concat(emer ? [{ t: 'emer', e: emer }] : []);
    let i = 0, score = 0, log = [];
    const NAY = SH.SYS.NAY, bar = () => `<div class="bossbar"><b>${esc(ch.title)}</b><span>${i + 1}/${stages.length}</span><div class="bar"><i style="width:${i / stages.length * 100}%"></i></div></div>`;
    const next = (ok, note) => { if (ok) score++; log.push(ok); SH.sfx(ok ? 'ok' : 'bad'); if (!ok) CT.mood('wrong');
      SH.UI.show(`${bar()}<h2>${ok ? '정답!' : '오답'}</h2><div class="box">${note}</div><div class="btns"><button class="btn" data-n>${i < stages.length - 1 ? '다음' : '결과 보기'}</button></div>`, () => { i++; i < stages.length ? run() : end(); }); };
    const run = () => { const s = stages[i];
      if (s.t === 'judge') { const o = shuf(s.q.choices.map(c => ({ t: c.text, ok: !!c.correct, sp: !!c.speed })));
        SH.UI.show(`${bar()}<span class="tag r">복합위험 · ${esc(SH.MAPS[s.q.map].name)}</span><h2>${esc(s.q.hazard)}</h2><p class="sit">${esc(s.q.description)}</p><div class="opts">${o.map((x, k) => `<button class="opt" data-k="${k}">${esc(x.t)}</button>`).join('')}</div>`, el => { const k = +el.dataset.k; if (isNaN(k)) return; next(o[k].ok, `${o[k].sp ? '<b>공정 우선 선택은 보상이 없어요.</b><br>' : ''}${esc(s.q.basis || '')} ${esc(s.q.explain)}`); }); }
      else if (s.t === 'stop') { const o = shuf([{ t: '즉시 작업을 중지시키고 개선한다', v: true }, { t: '작업은 유지하면서 바로 개선한다', v: false }]).concat([{ t: '공정이 급하니 그대로 진행한다', v: null }]);
        SH.UI.show(`${bar()}<span class="tag o">작업중지 판단</span><h2>${esc(s.q.hazard)}</h2><p class="sit">${esc(s.q.description)}</p><div class="opts">${o.map((x, k) => `<button class="opt" data-k="${k}">${esc(x.t)}</button>`).join('')}</div>`, el => { const k = +el.dataset.k; if (isNaN(k)) return; next(o[k].v === !!s.q.stopWork, s.q.stopWork ? '급박한 위험이 있으면 작업을 먼저 멈추고 개선해요.' : '즉시 위험이 크지 않다면 작업을 관리하면서 바로 개선할 수 있어요. 단, 공정을 이유로 조치를 미루면 안 돼요.'); }); }
      else { const acts = s.t === 'order' ? s.q.requiredActions : s.e.steps, mix = shuf(acts.map((t, k) => ({ t, k }))); let seq = [];
        const r = () => SH.UI.show(`${bar()}<span class="tag ${s.t === 'emer' ? 'r' : 'b'}">${s.t === 'emer' ? '비상대응 · ' + esc(s.e.title) : '조치 절차 · ' + esc(s.q.hazard)}</span><h2>올바른 순서대로 눌러 주세요</h2><div class="seq">${mix.map((m, j) => { const n = seq.indexOf(j); return `<button class="seqb${n >= 0 ? ' on' : ''}" data-j="${j}"><i>${n >= 0 ? n + 1 : ''}</i>${esc(m.t)}</button>`; }).join('')}</div>`, el => { const j = +el.dataset.j; if (isNaN(j)) return; const n = seq.indexOf(j); if (n >= 0) { if (n === seq.length - 1) seq.pop(); } else seq.push(j); if (seq.length < acts.length) return r(); next(seq.every((j, k) => mix[j].k === k), '올바른 순서: ' + acts.map(esc).join(' → ')); });
        r(); }
    };
    const end = () => { const pct = Math.round(score / stages.length * 100), pass = pct >= 80, first = pass && !g.ch[ch.id]; let got = '';
      if (pass) g.ch[ch.id] = Math.max(g.ch[ch.id] || 0, pct);
      SH.LOOT && setTimeout(() => SH.LOOT.onBoss(pass), 1200);
      if (first) { got = SH.SYS.grant(ch.reward); S_add('chapters'); SH.UI.lvFx(); } else if (pass) got = SH.SYS.grant({ xp: Math.round(ch.reward.xp * .15) });
      SH.SYS.check(); SH.save(); SH.SYS.rankPush();
      SH.UI.show(`<div class="conq">${pass ? '<div class="stamp">CLEAR</div>' : ''}<h2>${esc(ch.title)}</h2><p class="sub">정답률 ${pct}% (${score}/${stages.length}) · 통과 기준 80%</p><div class="dots">${log.map(o => `<i class="${o ? 'ok' : ''}"></i>`).join('')}</div>${NAY(pass ? 'heart' : 'clipboard', pass ? (ch.final ? '반도체 현장 통합 비상대응 완수! 진정한 Safety Hero예요!' : '복합위험을 이겨냈어요!') : '아쉬워요. 해설을 복습하고 다시 도전해요!')}${got ? `<div class="rew">${esc(got)}</div>` : ''}<div class="btns"><button class="btn ghost" data-list>미션 목록</button><button class="btn" data-close>확인</button></div></div>`, el => { if (el.dataset.list !== undefined) CT.bossList(); }); };
    SH.UI.show(`<h2>${esc(ch.title)}</h2>${NAY('stop', `${esc(ch.desc)} 총 ${stages.length}단계 — 상황 판단 ${qs.length}개, 작업중지 판단, 조치 절차${emer ? ', 비상대응' : ''}.`)}<div class="btns"><button class="btn ghost" data-back>목록</button><button class="btn" data-go>도전!</button></div>`, el => { if (el.dataset.go !== undefined) run(); if (el.dataset.back !== undefined) CT.bossList(); });
  };
})(window.SH);
