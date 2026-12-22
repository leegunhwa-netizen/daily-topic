/* SAFETY HERO — core: 공통 유틸, 데이터 불러오기, 저장/불러오기/내보내기, 레벨·능력치 계산 */
window.SH = window.SH || {};
(function (SH) {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const weekKey = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const w1 = new Date(d.getFullYear(), 0, 4); return d.getFullYear() + '-W' + (1 + Math.round(((d - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7)); };
  const monthKey = () => today().slice(0, 7);
  Object.assign(SH, { $, esc, pick, shuf, clamp, today, weekKey, monthKey });

  /* ---------- 데이터: http(s)면 JSON 파일을, 아니면 bundle.js 를 사용 ---------- */
  const NAMES = ['config', 'maps', 'hazards', 'quests', 'items', 'education', 'emergencies', 'content'];
  SH.loadData = async function () {
    const D = {};
    const http = /^https?:/.test(location.protocol);
    if (!http && !window.SH_BUNDLE) await new Promise(r => { const sc = document.createElement('script'); sc.src = 'data/bundle.js'; sc.onload = sc.onerror = r; document.head.appendChild(sc); }); // 파일로 열 때만 묶음 데이터 사용
    const B = window.SH_BUNDLE || {};
    await Promise.all(NAMES.map(async n => {
      if (http) { try { const r = await fetch('data/' + n + '.json', { cache: 'no-cache' }); if (r.ok) { D[n] = await r.json(); return; } } catch (e) { } }
      D[n] = B[n];
    }));
    if (NAMES.some(n => !D[n]) && !window.SH_BUNDLE) { await new Promise(r => { const sc = document.createElement('script'); sc.src = 'data/bundle.js'; sc.onload = sc.onerror = r; document.head.appendChild(sc); }); NAMES.forEach(n => { if (!D[n] && window.SH_BUNDLE) D[n] = window.SH_BUNDLE[n]; }); }
    if (NAMES.some(n => !D[n])) throw new Error('게임 데이터를 불러오지 못했어요.');
    try { if (http) { const r = await fetch('data/pro.json', { cache: 'no-cache' }); if (r.ok) D.pro = await r.json(); } } catch (e) { } // 실무 심화 문제(없어도 게임은 동작)
    SH.PRO = D.pro || (window.SH_BUNDLE && window.SH_BUNDLE.pro) || null;
    SH.CFG = D.config; SH.MAPS = D.maps.maps; SH.HAZ = D.hazards.hazards; SH.QUESTS = D.quests;
    SH.ITEMS = Object.fromEntries(D.items.items.map(i => [i.id, i])); SH.EDU = D.education.courses; SH.EMER = D.emergencies.emergencies; SH.CON = D.content;
  };

  /* ---------- 이미지: 실패하면 null (대체 그래픽 사용) ---------- */
  SH.IMG = {};
  // WebP 우선, 실패하면 PNG (모바일 용량 절약)
  SH.loadImageW = async (key, base) => (await SH.loadImage(key, base + '.webp')) || SH.loadImage(key, base + '.png');
  SH.loadImage = (key, src) => new Promise(res => { const im = new Image(); im.onload = () => { SH.IMG[key] = im; res(im); }; im.onerror = () => { SH.IMG[key] = null; res(null); }; im.src = src; });

  /* ---------- 저장 ---------- */
  const KEY = 'safety-hero-v1', OLD = 'skep-rpg-v1';
  SH.newSave = function (name) {
    return {
      v: 1, id: 'p' + Math.random().toString(36).slice(2, 12), name, lv: 1, xp: 0, total: 0, gold: 60, focus: 5,
      stats: { perc: 1, know: 1, comm: 1, crisis: 1, mgmt: 1, digi: 1, stam: 1 }, sp: 0,
      inv: { helmet_basic: 1, check: 2, drink: 1 }, equip: { helmet: 'helmet_basic', glasses: null },
      map: 'hub', pos: null, cleared: {}, c: {}, day: null, dayNo: 0, week: null, month: null, daily: [], dailyDone: {}, mainDone: {}, weekDone: {}, ach: {},
      hz: {}, tbm: {}, edu: {}, emer: { count: 0, next: 0 }, golden: null, intro: false, settings: { sfx: true, bgm: true }, created: Date.now(),
      sync: SH.newSyncCode(), rev: 0, upd: Date.now()
    };
  };
  /* 기기 연결 코드: 같은 코드를 쓰는 브라우저·기기끼리 기록(레벨)을 하나로 맞춤 */
  const SC = 'abcdefghjkmnpqrstuvwxyz23456789';
  SH.newSyncCode = () => { const a = new Uint32Array(8); try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < 8; i++) a[i] = Math.random() * 1e9; } return Array.from(a, x => SC[x % SC.length]).join(''); };
  SH.normSyncCode = t => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
  SH.fmtSyncCode = c => String(c || '').toUpperCase().replace(/^(.{4})(.{4})$/, '$1-$2');
  let lastBody = null;
  SH.save = () => {
    const g = SH.G; if (!g) return;
    const { pos, upd, rev, ...rest } = g; const body = JSON.stringify(rest); // 위치만 바뀐 저장은 '진행'으로 치지 않음
    if (body !== lastBody) { if (lastBody !== null) { g.rev = (g.rev || 0) + 1; g.upd = Date.now(); SH.SYS && SH.SYS.syncPushSoon && SH.SYS.syncPushSoon(); } lastBody = body; }
    try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) { }
  };
  SH.saveBase = () => { lastBody = null; }; // 기록을 통째로 바꾼 직후: 다음 저장을 기준점으로
  /* 두 기록 중 더 앞선 것: 누적 EXP → 레벨 → 진행 횟수 → 시각 */
  SH.newer = (a, b) => { const k = g => [g.total || 0, g.lv || 0, g.rev || 0, g.upd || 0]; const x = k(a), y = k(b); for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
  SH.load = function () {
    let raw = null; try { raw = localStorage.getItem(KEY); } catch (e) { }
    if (raw) { try { const g = JSON.parse(raw); if (g && g.v === 1 && g.name) return fixSave(g); throw 0; } catch (e) { try { localStorage.setItem(KEY + '-damaged', raw); } catch (e2) { } SH.damaged = true; } }
    try { // 이전 버전(안전관리자 키우기) 기록을 이어받기
      const o = JSON.parse(localStorage.getItem(OLD) || 'null');
      if (o && o.name) {
        const g = SH.newSave(o.name); g.id = o.id || g.id; g.lv = Math.max(1, o.lv || 1); g.total = o.total || 0; g.gold = (o.pts || 0) + 60;
        const map = { helmet: 'helmet_tough', harness: 'harness', gas: 'gasdet', boots: 'boots' };
        for (const k in (o.items || {})) if (map[k]) g.inv[map[k]] = 1;
        if (o.cons) { g.inv.check = (o.cons.check || 0) + 2; g.inv.drink = (o.cons.drink || 0) + 1; }
        ['cub', 'fab', 'finish', 'mep'].forEach((m, i) => { if (o.cleared && o.cleared[i]) g.cleared[m] = true; });
        g.sp = (g.lv - 1) * SH.CFG.statPointsPerLevel; g.migrated = true; return g;
      }
    } catch (e) { }
    return null;
  };
  /* 저장 데이터 검증: 손상·비정상 값은 안전한 기본값으로 바로잡음 (신뢰할 수 없는 입력으로 처리) */
  const num = (v, a, b, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const clean = t => String(t ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 10);
  function fixSave(g) {
    if (!g || typeof g !== 'object') throw new Error('저장 데이터가 손상됐어요.');
    const n = SH.newSave(clean(g.name) || '안전관리자'); for (const k in n) if (g[k] === undefined || g[k] === null) g[k] = n[k];
    g.name = clean(g.name) || '안전관리자'; g.id = /^[a-z0-9]{4,24}$/i.test(g.id) ? g.id : n.id;
    g.lv = Math.round(num(g.lv, 1, (SH.CFG && SH.CFG.maxLevel) || 1000, 1)); g.xp = Math.round(num(g.xp, 0, 1e7, 0)); g.total = Math.round(num(g.total, 0, 1e9, 0)); g.gold = Math.round(num(g.gold, 0, 1e9, 60));
    g.stats = obj(g.stats); for (const k in n.stats) g.stats[k] = Math.round(num(g.stats[k], 1, 999, 1)); for (const k in g.stats) if (!(k in n.stats)) delete g.stats[k];
    g.sp = Math.round(num(g.sp, 0, 999, 0)); g.focus = Math.round(num(g.focus, 0, 99, 5));
    const inv = obj(g.inv); g.inv = {}; for (const k in inv) if (SH.ITEMS && SH.ITEMS[k]) { const c = Math.round(num(inv[k], 0, 999, 0)); if (c) g.inv[k] = c; }
    g.equip = obj(g.equip); ['helmet', 'glasses'].forEach(s => { if (g.equip[s] && !(g.inv[g.equip[s]] > 0)) g.equip[s] = s === 'helmet' && g.inv.helmet_basic ? 'helmet_basic' : null; });
    const cl = obj(g.cleared); g.cleared = {}; for (const k in cl) if (SH.MAPS && SH.MAPS[k] && cl[k] === true) g.cleared[k] = true;
    if (SH.MAPS && !SH.MAPS[g.map]) { g.map = 'hub'; g.pos = null; }
    if (g.pos && !(Number.isFinite(g.pos.x) && Number.isFinite(g.pos.y))) g.pos = null;
    ['c', 'dailyDone', 'mainDone', 'weekDone', 'ach', 'tbm', 'edu', 'hz', 'settings', 'patrolToday', 'ch'].forEach(k => { g[k] = obj(g[k]); });
    for (const k in g.c) g.c[k] = Math.round(num(g.c[k], 0, 1e7, 0));
    for (const m in g.hz) if (!Array.isArray(g.hz[m]) || (SH.MAPS && !SH.MAPS[m])) delete g.hz[m]; else g.hz[m] = g.hz[m].filter(h => h && SH.HAZ && SH.HAZ.some(q => q.id === h.qid) && Number.isFinite(h.x) && Number.isFinite(h.y));
    if (!Array.isArray(g.daily)) g.daily = []; g.emer = obj(g.emer); g.emer.count = num(g.emer.count, 0, 99, 0); g.emer.next = num(g.emer.next, 0, 1e9, 0);
    if (g.job && !(SH.CON && SH.CON.jobs.list.some(j => j.id === g.job.id))) g.job = null; if (g.job) g.job.rank = Math.round(num(g.job.rank, 0, 2, 0));
    for (const k in n.settings) if (g.settings[k] === undefined) g.settings[k] = n.settings[k];
    g.sync = SH.normSyncCode(g.sync); if (g.sync.length !== 8) g.sync = n.sync;
    g.rev = Math.round(num(g.rev, 0, 1e9, 0)); g.upd = Math.round(num(g.upd, 0, 1e13, 0));
    return g;
  }
  SH.fixSave = fixSave;
  SH.exportSave = function () {
    const blob = new Blob([JSON.stringify(SH.G, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `safety-hero-${SH.G.name}-${SH.today()}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  /* 기록 문자: 서버 없이 메신저·메일로 붙여넣어 다른 기기로 옮기는 압축 문자열 */
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const ub64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  const pipe = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(T)).arrayBuffer());
  SH.saveText = async function () {
    const raw = new TextEncoder().encode(JSON.stringify(SH.G));
    if (window.CompressionStream) { try { return 'SH2:' + b64(await pipe(raw, new CompressionStream('deflate-raw'))); } catch (e) { } }
    return 'SH1:' + b64(raw);
  };
  SH.parseSaveText = async function (t) {
    t = String(t || '').replace(/\s+/g, ''); const m = /^(SH[12]):([A-Za-z0-9+/=]+)$/.exec(t); if (!m) throw new Error('기록 문자가 아니에요. 「SH2:」로 시작하는 문자를 통째로 붙여넣어 주세요.');
    let u; try { u = ub64(m[2]); } catch (e) { throw new Error('기록 문자가 잘렸거나 손상됐어요. 처음부터 끝까지 다시 복사해 주세요.'); }
    if (m[1] === 'SH2') { if (!window.DecompressionStream) throw new Error('이 브라우저는 압축된 기록 문자를 읽을 수 없어요. 저장 파일을 이용해 주세요.'); try { u = await pipe(u, new DecompressionStream('deflate-raw')); } catch (e) { throw new Error('기록 문자가 잘렸거나 손상됐어요. 처음부터 끝까지 다시 복사해 주세요.'); } }
    let g; try { g = JSON.parse(new TextDecoder().decode(u)); } catch (e) { throw new Error('기록 문자가 손상됐어요.'); }
    if (!g || g.v !== 1 || typeof g.name !== 'string' || !(g.lv >= 1) || typeof g.inv !== 'object') throw new Error('기록 형식이 맞지 않아요.');
    g.name = g.name.slice(0, 10); return g;
  };
  SH.importSave = function (text) {
    if (typeof text !== 'string' || text.length > 2e6) throw new Error('저장 파일이 너무 크거나 형식이 맞지 않아요.');
    let g; try { g = JSON.parse(text); } catch (e) { throw new Error('저장 파일이 손상됐어요.'); }
    if (!g || g.v !== 1 || typeof g.name !== 'string' || !(g.lv >= 1) || typeof g.inv !== 'object') throw new Error('저장 파일 형식이 맞지 않아요.');
    g.name = g.name.slice(0, 10); SH.G = fixSave(g); SH.lockName(SH.G); SH.save();
  };
  /* 닉네임 고정: 한 번 정한 이름(과 랭킹 ID)은 이 기기에서 바꿀 수 없음 */
  const NK = 'safety-hero-name';
  SH.lockedName = () => { try { const v = JSON.parse(localStorage.getItem(NK) || 'null'); return v && typeof v.name === 'string' && v.name ? v : null; } catch (e) { return null; } };
  SH.setLockedName = g => { try { localStorage.setItem(NK, JSON.stringify({ name: g.name, id: g.id })); } catch (e) { } }; // 다른 기기 기록과 연결할 때만 사용
  SH.lockName = g => { if (!g) return; const L = SH.lockedName(); if (L) { g.name = L.name; if (/^[a-z0-9]{4,24}$/i.test(L.id || '')) g.id = L.id; return; } try { localStorage.setItem(NK, JSON.stringify({ name: g.name, id: g.id })); } catch (e) { } };
  SH.resetSave = () => { try { localStorage.removeItem(KEY); } catch (e) { } SH.G = null; lastBody = null; };

  /* ---------- 레벨·능력치 ---------- */
  SH.need = lv => SH.CFG.xpBase + lv * SH.CFG.xpStep;
  SH.title = lv => SH.CFG.levels.filter(l => lv >= l[0]).pop()[1];
  SH.tier = lv => SH.CFG.levels.filter(l => lv >= l[0]).length - 1; // 0~7 외형 단계
  SH.st = SH.st || (k => (SH.G && SH.G.stats[k]) || 0);
  SH.has = id => (SH.G.inv[id] || 0) > 0;
  SH.eff = function (key) { // 보유·착용 장비 효과 모으기
    let v = null; const G = SH.G;
    for (const id in G.inv) {
      const it = SH.ITEMS[id]; if (!it || !it.effect || !(G.inv[id] > 0) || it.slot === 'consumable') continue;
      if (SH.EV && SH.EV.cur && SH.EV.cur.def.noSmart && SMART.includes(id)) continue; // 통신 장애 이벤트
      if ((it.slot === 'helmet' || it.slot === 'glasses') && G.equip[it.slot] !== id) continue;
      const e = it.effect[key]; if (e === undefined) continue;
      if (typeof e === 'number') v = (v || (key === 'reveal' || key === 'speed' || key === 'pathSpeed' ? 1 : 0)) + (key === 'reveal' || key === 'speed' || key === 'pathSpeed' ? e - 1 : e); else v = v || e;
    }
    return v;
  };
  const SMART = ['helmet_smart', 'glasses_ai', 'cctv_ai', 'led_path', 'laser_path', 'ups', 'iot_gas', 'twin', 'safety_ai'];
  const jb = k => (SH.CT && SH.CT.bonus ? SH.CT.bonus(k) : 0);
  SH.maxFocus = () => 3 + SH.st('stam') + (SH.LOOT && SH.LOOT.has('guard') ? 3 : 0) + (SH.eff('focus') || 0) + Math.round(jb('focus'));
  SH.revealR = () => (SH.LOOT && SH.LOOT.has('foresight') ? 1.4 : 1) * (58 + SH.st('perc') * 7) * (SH.eff('reveal') ? 1 + (SH.eff('reveal') - 1) * (1 + SH.st('digi') * 0.04 + jb('smart')) : 1) * (1 + jb('reveal')) * (SH.EV && SH.EV.cur && SH.EV.cur.def.fx && SH.EV.cur.def.fx.dark && !SH.has('ups') ? .8 : 1);
  SH.smartCount = () => ['helmet_smart', 'glasses_ai', 'cctv_ai', 'led_path', 'laser_path', 'ups', 'iot_gas', 'twin', 'safety_ai'].filter(SH.has).length;
})(window.SH);
