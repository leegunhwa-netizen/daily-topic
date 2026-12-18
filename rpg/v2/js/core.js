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
  const NAMES = ['config', 'maps', 'hazards', 'quests', 'items', 'education', 'emergencies'];
  SH.loadData = async function () {
    const B = window.SH_BUNDLE || {};
    const D = {};
    const http = /^https?:/.test(location.protocol);
    await Promise.all(NAMES.map(async n => {
      if (http) { try { const r = await fetch('data/' + n + '.json', { cache: 'no-cache' }); if (r.ok) { D[n] = await r.json(); return; } } catch (e) { } }
      D[n] = B[n];
    }));
    if (NAMES.some(n => !D[n])) throw new Error('게임 데이터를 불러오지 못했어요.');
    SH.CFG = D.config; SH.MAPS = D.maps.maps; SH.HAZ = D.hazards.hazards; SH.QUESTS = D.quests;
    SH.ITEMS = Object.fromEntries(D.items.items.map(i => [i.id, i])); SH.EDU = D.education.courses; SH.EMER = D.emergencies.emergencies;
  };

  /* ---------- 이미지: 실패하면 null (대체 그래픽 사용) ---------- */
  SH.IMG = {};
  SH.loadImage = (key, src) => new Promise(res => { const im = new Image(); im.onload = () => { SH.IMG[key] = im; res(im); }; im.onerror = () => { SH.IMG[key] = null; res(null); }; im.src = src; });

  /* ---------- 저장 ---------- */
  const KEY = 'safety-hero-v1', OLD = 'skep-rpg-v1';
  SH.newSave = function (name) {
    return {
      v: 1, id: 'p' + Math.random().toString(36).slice(2, 12), name, lv: 1, xp: 0, total: 0, gold: 60, focus: 5,
      stats: { perc: 1, know: 1, comm: 1, crisis: 1, mgmt: 1, digi: 1, stam: 1 }, sp: 0,
      inv: { helmet_basic: 1, check: 2, drink: 1 }, equip: { helmet: 'helmet_basic', glasses: null },
      map: 'hub', pos: null, cleared: {}, c: {}, day: null, dayNo: 0, week: null, month: null, daily: [], dailyDone: {}, mainDone: {}, weekDone: {}, ach: {},
      hz: {}, tbm: {}, edu: {}, emer: { count: 0, next: 0 }, golden: null, intro: false, settings: { sfx: true, bgm: true }, created: Date.now()
    };
  };
  SH.save = () => { try { localStorage.setItem(KEY, JSON.stringify(SH.G)); } catch (e) { } };
  SH.load = function () {
    try { const g = JSON.parse(localStorage.getItem(KEY) || 'null'); if (g && g.v === 1 && g.name) return fixSave(g); } catch (e) { }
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
  function fixSave(g) { const n = SH.newSave(g.name); for (const k in n) if (g[k] === undefined) g[k] = n[k]; for (const k in n.stats) if (g.stats[k] === undefined) g.stats[k] = 1; return g; }
  SH.exportSave = function () {
    const blob = new Blob([JSON.stringify(SH.G, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `safety-hero-${SH.G.name}-${SH.today()}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  SH.importSave = function (text) {
    const g = JSON.parse(text);
    if (!g || g.v !== 1 || typeof g.name !== 'string' || !(g.lv >= 1) || typeof g.inv !== 'object') throw new Error('저장 파일 형식이 맞지 않아요.');
    g.name = g.name.slice(0, 10); SH.G = fixSave(g); SH.save();
  };
  SH.resetSave = () => { try { localStorage.removeItem(KEY); } catch (e) { } SH.G = null; };

  /* ---------- 레벨·능력치 ---------- */
  SH.need = lv => SH.CFG.xpBase + lv * SH.CFG.xpStep;
  SH.title = lv => SH.CFG.levels.filter(l => lv >= l[0]).pop()[1];
  SH.tier = lv => SH.CFG.levels.filter(l => lv >= l[0]).length - 1; // 0~7 외형 단계
  SH.has = id => (SH.G.inv[id] || 0) > 0;
  SH.eff = function (key) { // 보유·착용 장비 효과 모으기
    let v = null; const G = SH.G;
    for (const id in G.inv) {
      const it = SH.ITEMS[id]; if (!it || !it.effect || !(G.inv[id] > 0) || it.slot === 'consumable') continue;
      if ((it.slot === 'helmet' || it.slot === 'glasses') && G.equip[it.slot] !== id) continue;
      const e = it.effect[key]; if (e === undefined) continue;
      if (typeof e === 'number') v = (v || (key === 'reveal' || key === 'speed' || key === 'pathSpeed' ? 1 : 0)) + (key === 'reveal' || key === 'speed' || key === 'pathSpeed' ? e - 1 : e); else v = v || e;
    }
    return v;
  };
  SH.maxFocus = () => 3 + SH.G.stats.stam + (SH.eff('focus') || 0);
  SH.revealR = () => (58 + SH.G.stats.perc * 7) * (SH.eff('reveal') ? 1 + (SH.eff('reveal') - 1) * (1 + SH.G.stats.digi * 0.04) : 1);
  SH.smartCount = () => ['helmet_smart', 'glasses_ai', 'cctv_ai', 'led_path', 'laser_path', 'ups', 'iot_gas', 'twin', 'safety_ai'].filter(SH.has).length;
})(window.SH);
