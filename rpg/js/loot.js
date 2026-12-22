/* SAFETY HERO — 루팅 장비·전설 아이템·숨겨진 퀘스트·미니게임·난이도
   - 등급: 일반 < 고급 < 희귀 < 영웅 < 전설 < 신화 (무작위 옵션, 레벨에 따라 수치 증가)
   - 전설·신화 고유 아이템: 고유 능력 + 화면 효과 (상점에서 팔지 않음)
   - 얻는 곳: 개선 완료(확률), 반장 보스 미션, 비상대응 성공, 황금 나용이, 숨겨진 퀘스트, 훈련 미니게임
   - 능력치 = 기본(포인트) + 장비 옵션  →  SH.st(k)
   게임 랭킹·장비는 게임 활동만 반영하며 실제 업무 평가와 무관함 */
(function (SH) {
  const L = SH.LOOT = {};
  const G = () => SH.G, esc = s => SH.esc(s), UI = () => SH.UI;
  const pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);
  const RAR = [ // 등급: 이름, 색, 기본 가중치, 옵션 수
    { id: 'common', n: '일반', c: '#cbd5e1', w: 50, ax: 1 }, { id: 'magic', n: '고급', c: '#60a5fa', w: 28, ax: 2 },
    { id: 'rare', n: '희귀', c: '#facc15', w: 14, ax: 3 }, { id: 'epic', n: '영웅', c: '#c084fc', w: 6, ax: 3 },
    { id: 'legend', n: '전설', c: '#fb923c', w: 1.6, ax: 3 }, { id: 'mythic', n: '신화', c: '#f43f5e', w: .25, ax: 4 }];
  const RI = Object.fromEntries(RAR.map((r, i) => [r.id, i]));
  const SLOTS = { helmet: '안전모', glasses: '보안경', vest: '안전조끼', gloves: '안전장갑', boots: '안전화', tool: '장비', badge: '배지' };
  const BASES = { helmet: ['안전모', '경량 안전모', '통기형 안전모'], glasses: ['보안경', '고글', '편광 보안경'], vest: ['안전조끼', '반사 조끼', '방염 조끼'], gloves: ['안전장갑', '절연장갑', '방검장갑'], boots: ['안전화', '경량 안전화', '방수 안전화'], tool: ['가스측정기', '무전기', '점검 태블릿'], badge: ['안전 배지', '명예 배지', '무재해 배지'] };
  const AFF = [ // 옵션: 키, 이름, 접두어, 수치 범위(레벨 반영), 단위
    { k: 'perc', n: '위험인지력', p: '예리한', s: 1 }, { k: 'know', n: '안전지식', p: '박식한', s: 1 }, { k: 'comm', n: '의사소통', p: '친근한', s: 1 },
    { k: 'crisis', n: '위기대응력', p: '침착한', s: 1 }, { k: 'mgmt', n: '관리능력', p: '꼼꼼한', s: 1 }, { k: 'digi', n: '디지털 역량', p: '스마트한', s: 1 }, { k: 'stam', n: '체력', p: '튼튼한', s: 1 },
    { k: 'xp', n: '경험치', p: '현명한', pct: true, s: 3 }, { k: 'gold', n: '포인트', p: '풍요의', pct: true, s: 3 }, { k: 'luck', n: '희귀 아이템 확률', p: '행운의', pct: true, s: 4 },
    { k: 'speed', n: '이동속도', p: '신속한', pct: true, s: 2 }, { k: 'emerTime', n: '비상대응 시간', p: '대비된', sec: true, s: 2 }];
  const AK = Object.fromEntries(AFF.map(a => [a.k, a]));
  const UNIQ = [ // 전설·신화 고유 아이템
    { id: 'u_drone', r: 'legend', slot: 'tool', n: '드론 정찰기', fx: 'drone', d: '현장에 들어가면 숨은 위험요인 2개를 정찰해 공개. 머리 위를 도는 드론', a: { digi: 4, perc: 2 } },
    { id: 'u_gale', r: 'legend', slot: 'boots', n: '질풍 안전화', fx: 'gale', d: '이동속도 +25%, 바람 잔상', a: { speed: 25, stam: 2 } },
    { id: 'u_thunder', r: 'legend', slot: 'helmet', n: '번개 감지 안전모', fx: 'thunder', d: '위험요인을 찾으면 번개가 쳐 주변 숨은 위험요인까지 공개', a: { perc: 5 } },
    { id: 'u_phoenix', r: 'legend', slot: 'vest', n: '불사조 방염 조끼', fx: 'phoenix', d: '비상대응 시간 +20초, 불꽃 오라', a: { emerTime: 20, crisis: 3 } },
    { id: 'u_chrono', r: 'legend', slot: 'tool', n: '시간의 스톱워치', fx: 'chrono', d: '비상대응 시간 +15초, 개선조치 시간 단축', a: { emerTime: 15, mgmt: 4 } },
    { id: 'u_feather', r: 'legend', slot: 'badge', n: '황금 깃털 배지', fx: 'feather', d: '포인트 +30%, 황금 나용이를 2배 멀리서 발견', a: { gold: 30, luck: 10 } },
    { id: 'u_leader', r: 'legend', slot: 'tool', n: '리더의 확성기', fx: 'leader', d: 'TBM·교육 경험치 대폭 증가, 근로자 집결 파동', a: { comm: 8 } },
    { id: 'u_clover', r: 'legend', slot: 'badge', n: '네잎클로버 배지', fx: 'clover', d: '희귀 아이템 확률 +60%', a: { luck: 60 } },
    { id: 'u_steel', r: 'legend', slot: 'gloves', n: '강철 의지 장갑', fx: 'steel', d: '틀려도 50% 확률로 집중력이 줄지 않음', a: { stam: 3, know: 2 } },
    { id: 'u_sage', r: 'legend', slot: 'glasses', n: '현자의 보안경', fx: 'sage', d: '상황 판단 시 틀린 보기 자동 제거 확률 크게 증가', a: { know: 7 } },
    { id: 'u_guard', r: 'legend', slot: 'vest', n: '수호자의 조끼', fx: 'guard', d: '최대 집중력 +3, 보호막 오라', a: { stam: 3, crisis: 2 } },
    { id: 'u_radar', r: 'legend', slot: 'tool', n: '레이더 무전기', fx: 'radar', d: '몇 초마다 레이더 파동으로 넓은 범위의 숨은 위험요인 공개', a: { digi: 3, perc: 3 } },
    { id: 'u_foresight', r: 'mythic', slot: 'glasses', n: 'AI 예지 안경', fx: 'foresight', d: '숨은 위험요인 위치가 미니맵에 표시, 발견 거리 +40%', a: { perc: 6, digi: 5 } },
    { id: 'u_banner', r: 'mythic', slot: 'badge', n: '무재해 깃발', fx: 'banner', d: '경험치 +30%, 개선 완료 시 황금 폭죽', a: { xp: 30, mgmt: 4 } },
    { id: 'u_dragon', r: 'mythic', slot: 'helmet', n: '용의 비늘 안전모', fx: 'dragon', d: '모든 능력치 +4, 나용이 불꽃 오라', a: { perc: 4, know: 4, comm: 4, crisis: 4, mgmt: 4, digi: 4, stam: 4 } },
    { id: 'u_titan', r: 'mythic', slot: 'boots', n: '타이탄 안전화', fx: 'titan', d: '이동속도 +30%, 걸음마다 지진 파동, 비상대응 시간 +10초', a: { speed: 30, emerTime: 10, stam: 3 } }];
  const UQ = Object.fromEntries(UNIQ.map(u => [u.id, u]));
  L.RAR = RAR; L.UNIQ = UNIQ;
  /* 세트 아이템: 같은 세트를 여러 부위에 함께 착용하면 추가 능력 (희귀 등급 이상에서 확률로 나옴) */
  const SETS = [
    { id: 'patrol', n: '현장 순찰자', c: '#34d399', slots: ['helmet', 'glasses', 'boots'], b: [
      { k: 2, a: { perc: 4, speed: 10 }, d: '위험인지력 +4, 이동속도 +10%' },
      { k: 3, fx: 'radar', a: { perc: 3 }, d: '몇 초마다 레이더 파동으로 주변 숨은 위험요인 공개, 위험인지력 +3' }] },
    { id: 'rescue', n: '비상대응팀', c: '#f87171', slots: ['vest', 'gloves', 'tool'], b: [
      { k: 2, a: { crisis: 4, emerTime: 10 }, d: '위기대응력 +4, 비상대응 시간 +10초' },
      { k: 3, fx: 'steel', a: { emerTime: 10, stam: 2 }, d: '틀려도 50% 확률로 집중력 유지, 비상대응 시간 +10초, 체력 +2' }] },
    { id: 'tbm', n: 'TBM 리더', c: '#fbbf24', slots: ['helmet', 'tool', 'badge'], b: [
      { k: 2, a: { comm: 5, xp: 15 }, d: '의사소통 +5, 경험치 +15%' },
      { k: 3, a: { xp: 15, gold: 20, mgmt: 3 }, d: '경험치 +15%, 포인트 +20%, 관리능력 +3' }] },
    { id: 'smart', n: '스마트 안전', c: '#38bdf8', slots: ['glasses', 'gloves', 'tool', 'badge'], b: [
      { k: 2, a: { digi: 5 }, d: '디지털 역량 +5' },
      { k: 3, fx: 'sage', a: { know: 3 }, d: '상황 판단 시 틀린 보기 제거 확률 증가, 안전지식 +3' },
      { k: 4, fx: 'drone', a: { luck: 25 }, d: '현장 입장 시 드론이 숨은 위험요인 2개 정찰, 희귀 아이템 확률 +25%' }] },
    { id: 'zero', n: '무재해 마스터', c: '#e879f9', slots: ['helmet', 'vest', 'gloves', 'boots', 'badge'], b: [
      { k: 2, a: { perc: 2, know: 2, comm: 2, crisis: 2, mgmt: 2, digi: 2, stam: 2 }, d: '모든 능력치 +2' },
      { k: 3, a: { luck: 20, gold: 15 }, d: '희귀 아이템 확률 +20%, 포인트 +15%' },
      { k: 5, fx: 'guard', a: { perc: 3, know: 3, comm: 3, crisis: 3, mgmt: 3, digi: 3, stam: 3, xp: 20 }, d: '최대 집중력 +3 보호막, 모든 능력치 +3, 경험치 +20%' }] },
    { id: 'myth', n: '나용이 수호신', c: '#f43f5e', mythic: true, slots: ['helmet', 'glasses', 'vest', 'gloves', 'boots', 'tool', 'badge'], b: [ // 신화 전용 최강 세트
      { k: 2, a: { perc: 4, know: 4, comm: 4, crisis: 4, mgmt: 4, digi: 4, stam: 4, xp: 20 }, d: '모든 능력치 +4, 경험치 +20%' },
      { k: 4, fx: ['steel', 'sage'], a: { luck: 40, gold: 40, emerTime: 20 }, d: '희귀 아이템 확률 +40%, 포인트 +40%, 비상대응 시간 +20초, 틀려도 50% 집중력 유지, 틀린 보기 제거 확률 증가' },
      { k: 6, fx: ['radar', 'drone', 'guard'], a: { speed: 25 }, d: '레이더 파동·드론 정찰·보호막(최대 집중력 +3), 이동속도 +25%' },
      { k: 7, fx: ['foresight', 'dragon'], a: { perc: 8, know: 8, comm: 8, crisis: 8, mgmt: 8, digi: 8, stam: 8, xp: 50 }, d: '숨은 위험요인 미니맵 표시·발견 거리 +40%, 용의 불꽃 오라, 모든 능력치 +8, 경험치 +50%' }] }];
  const SQ = Object.fromEntries(SETS.map(x => [x.id, x])); L.SETS = SETS;
  const setFor = (ri, slot) => { if (ri >= RI.mythic) return SQ.myth; const pool = SETS.filter(x => !x.mythic && (!slot || x.slots.includes(slot))); return pool.length ? pick(pool) : null; };
  const SET_PART = { helmet: '안전모', glasses: '보안경', vest: '조끼', gloves: '장갑', boots: '안전화', tool: '장비', badge: '배지' };

  /* ---------- 저장 데이터 ---------- */
  L.data = function () {
    const g = G(); let d = g.loot; if (!d || typeof d !== 'object') d = g.loot = {};
    if (!Array.isArray(d.bag)) d.bag = []; if (!d.eq || typeof d.eq !== 'object') d.eq = {}; if (!d.hq || typeof d.hq !== 'object') d.hq = {}; if (!d.mg || typeof d.mg !== 'object') d.mg = {}; if (!d.day || typeof d.day !== 'object') d.day = {};
    d.bag = d.bag.filter(it => it && typeof it.u === 'string' && SLOTS[it.s] && RI[it.r] !== undefined && it.a && typeof it.a === 'object').slice(0, 120);
    d.bag.forEach(it => { for (const k in it.a) { if (!AK[k]) delete it.a[k]; else it.a[k] = Math.max(0, Math.min(999, Math.round(+it.a[k] || 0))); } if (it.q && !UQ[it.q]) delete it.q; it.n = String(it.n || '').slice(0, 40); });
    for (const s in d.eq) if (!SLOTS[s] || !d.bag.some(it => it.u === d.eq[s])) delete d.eq[s];
    d.diff = ({ easy: 'basic', normal: 'prac', hard: 'senior' })[d.diff] || d.diff; // 예전 3단계 저장값 → 4단계
    if (!DIFF[d.diff]) d.diff = 'prac';
    if (!d.pro || typeof d.pro !== 'object') d.pro = {}; ['n', 'ok', 'st'].forEach(k => { d.pro[k] = Math.max(0, Math.round(+d.pro[k] || 0)); }); if (!Array.isArray(d.pro.seen)) d.pro.seen = []; d.pro.seen = d.pro.seen.filter(x => typeof x === 'string').slice(-30); if (!d.pro.cat || typeof d.pro.cat !== 'object') d.pro.cat = {};
    d.dust = Math.max(0, Math.min(1e7, Math.round(+d.dust || 0)));
    const today = SH.today ? SH.today() : ''; if (d.day.k !== today) d.day = { k: today, v: 0, wrong: 0, night: 0 };
    return d;
  };
  const equipped = () => { const d = L.data(); return Object.values(d.eq).map(u => d.bag.find(it => it.u === u)).filter(Boolean); };
  const setCount = () => { const n = {}; equipped().forEach(it => { if (it.set && SQ[it.set]) n[it.set] = (n[it.set] || 0) + 1; }); return n; };
  const setOn = () => { const n = setCount(), out = []; SETS.forEach(st => st.b.forEach(b => { if ((n[st.id] || 0) >= b.k) out.push(b); })); return out; };
  L.setCount = setCount;
  L.sum = function (k) { let v = 0; if (!SH.G) return 0; equipped().forEach(it => { v += it.a[k] || 0; }); setOn().forEach(b => { v += (b.a && b.a[k]) || 0; }); return v; };
  L.has = fx => !!SH.G && (equipped().some(it => it.q && UQ[it.q].fx === fx) || setOn().some(b => [].concat(b.fx || []).includes(fx)));
  L.diff = () => (SH.G ? L.data().diff : 'prac');
  /* 실무 역량 수준: 경험치·비상대응 시간·드롭 확률 배수와 등급별 기본 확률(%) — 장비 행운 옵션은 이 위에 더해져요 */
  const DIFF = {
    basic: { n: '입문', xp: .8, emer: 1.3, drop: .85, pq: 0, w: [62, 28, 8, 1.7, .28, .02] },
    prac: { n: '실무', xp: 1, emer: 1, drop: 1, pq: 1, w: [50, 32, 13, 4, .9, .1] },
    senior: { n: '숙련', xp: 1.25, emer: .85, drop: 1.2, pq: 1, w: [38, 34, 19, 7, 1.7, .3] },
    expert: { n: '전문', xp: 1.5, emer: .75, drop: 1.4, pq: 2, w: [26, 33, 25, 11.5, 3.5, 1] } };
  L.DIFF = DIFF;
  L.mulXP = () => (1 + L.sum('xp') / 100) * DIFF[L.diff()].xp;
  L.mulGold = () => 1 + L.sum('gold') / 100;
  L.emerTime = base => Math.round(base * DIFF[L.diff()].emer + L.sum('emerTime'));
  SH.st = k => ((SH.G && SH.G.stats[k]) || 0) + L.sum(k);

  /* ---------- 아이템 만들기 ---------- */
  function rollRarity(minR, bonus) {
    const luck = Math.max(-.5, L.sum('luck') / 100 + (bonus || 0)), m = RI[minR || 'common'], base = DIFF[L.diff()].w;
    const ws = RAR.map((r, i) => i < m ? 0 : base[i] * (i >= 2 ? 1 + luck * (i - 1) * .6 : 1)); let t = Math.random() * ws.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ws.length; i++) { t -= ws[i]; if (t <= 0) return RAR[i].id; } return RAR[m].id;
  }
  function affVal(a, ri) { const lv = (SH.G && SH.G.lv) || 1, sc = (1 + lv / 25) * (1 + ri * .35); return Math.max(1, Math.round(a.s * rnd(.7, 1.3) * sc * (a.pct ? 2 : a.sec ? 1.5 : 1))); }
  L.make = function (r, slot, uniq, setId) {
    const ri = RI[r]; let u = uniq ? UQ[uniq] : null;
    let st = setId ? SQ[setId] : null; // 세트: 희귀·영웅·전설·신화 등급에서 확률로 나옴(기존 장비·고유 아이템도 그대로 나옴), 신화는 「나용이 수호신」
    if (!u && !st && ri >= RI.rare && Math.random() < .25 + .05 * Object.keys(DIFF).indexOf(L.diff())) st = setFor(ri, slot);
    if (!u && !st && ri >= RI.legend && Math.random() < .85) { const pool = UNIQ.filter(x => x.r === r && (!slot || x.slot === slot)); if (pool.length) u = pick(pool); }
    const s = u ? u.slot : st ? (slot && st.slots.includes(slot) ? slot : pick(st.slots)) : slot || pick(Object.keys(SLOTS)), a = {};
    if (u) Object.assign(a, JSON.parse(JSON.stringify(u.a)));
    const n0 = u ? Math.max(1, RAR[ri].ax - 1) : RAR[ri].ax, keys = AFF.filter(x => !(x.k in a)).sort(() => Math.random() - .5).slice(0, n0);
    keys.forEach(x => { a[x.k] = (a[x.k] || 0) + affVal(x, ri); });
    const top = keys.slice().sort((p, q) => a[q.k] - a[p.k])[0];
    const name = u ? u.n : st ? `${st.n} ${SET_PART[s]}` : `${top ? top.p + ' ' : ''}${pick(BASES[s])}`;
    return { u: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), s, r, a, n: name, q: u ? u.id : undefined, set: st ? st.id : undefined, lv: (SH.G && SH.G.lv) || 1 };
  };
  const setTag = it => { const st = it.set && SQ[it.set]; if (!st) return ''; const n = setCount()[st.id] || 0; return `<i class="lset" style="--sc:${st.c}">◆ ${esc(st.n)} 세트 (${n}/${st.slots.length} 착용) — ${st.b.map(b => `${b.k}세트: ${esc(b.d)}`).join(' / ')}</i>`; };
  const affText = it => Object.entries(it.a).map(([k, v]) => { const a = AK[k]; return `${a.n} +${v}${a.pct ? '%' : a.sec ? '초' : ''}`; });

  /* ---------- 드롭 ---------- */
  const FX = []; L.FX = FX;
  L.give = function (it, why) {
    const d = L.data(); d.bag.unshift(it); if (d.bag.length > 120) d.bag.length = 120; SH.save();
    const R = RAR[RI[it.r]], big = RI[it.r] >= RI.legend;
    if (SH.P) FX.push({ x: SH.P.x, y: SH.P.y, c: R.c, t0: performance.now(), dur: big ? 4200 : 2600, big });
    SH.sfx(big ? 'level' : RI[it.r] >= RI.rare ? 'gold' : 'coin'); if (big) setTimeout(() => SH.sfx('gold'), 420);
    pop(it, why); return it;
  };
  L.drop = function (src, info) { // 획득처별 드롭 확률·최소 등급
    if (!SH.G) return null; const d = L.data();
    const T = { verify: [.22, 'common', 0], boss: [1, 'rare', .5], emer: [.6, 'magic', .2], golden: [1, 'magic', .3], mini: [1, 'common', 0], hidden: [1, 'epic', .6] }[src] || [.2, 'common', 0];
    let [ch, minR, bonus] = T; if (info && info.minR) minR = info.minR; if (info && info.bonus) bonus += info.bonus; if (info && info.chMul) ch *= info.chMul;
    const ev = SH.EV && SH.EV.cur && SH.EV.cur.def; if (ev && ev.loot) { bonus += ev.loot; ch *= 1 + ev.loot * 2; } // 보급 트럭 등 이벤트
    ch *= (1 + L.sum('luck') / 200) * DIFF[d.diff].drop;
    if (Math.random() > ch) return null;
    return L.give(L.make(rollRarity(minR, bonus), info && info.slot, info && info.uniq), info && info.why || ({ verify: '개선 완료 보상', boss: '보스 미션 보상', emer: '비상대응 성공 보상', golden: '황금 나용이 보상', mini: '훈련 미니게임 보상', hidden: '숨겨진 퀘스트 보상' })[src]);
  };
  function pop(it, why) { // 화면 위쪽 획득 카드
    let el = document.getElementById('lootPop'); if (!el) { el = document.createElement('div'); el.id = 'lootPop'; document.body.appendChild(el); }
    const R = RAR[RI[it.r]], u = it.q && UQ[it.q];
    const card = document.createElement('div'); card.className = 'lp r-' + it.r; card.style.setProperty('--rc', R.c);
    card.innerHTML = `<small>${esc(why || '아이템 획득')}</small><b>${esc(it.n)}</b><em>${R.n} ${SLOTS[it.s]}</em>${u ? `<i>✦ ${esc(u.d)}</i>` : ''}${setTag(it)}<span>${affText(it).map(esc).join(' · ')}</span>`;
    el.appendChild(card); setTimeout(() => card.classList.add('out'), RI[it.r] >= RI.legend ? 5200 : 3400); setTimeout(() => card.remove(), RI[it.r] >= RI.legend ? 5900 : 4000);
  }

  /* ---------- 숨겨진 퀘스트 ---------- */
  const HQ = [
    { id: 'perfect', n: '완벽주의자', d: '하루에 오답 없이 위험요인 5건 개선', ok: (g, d) => d.day.v >= 5 && !d.day.wrong, minR: 'legend' },
    { id: 'goldhunt', n: '황금 사냥꾼', d: '황금 나용이 누적 3번 찾기', ok: g => (g.c.golden || 0) >= 3, minR: 'epic' },
    { id: 'unbreak', n: '불굴의 대응', d: '비상대응 누적 5번 성공', ok: g => (g.c.emergencyOk || 0) >= 5, minR: 'legend' },
    { id: 'night', n: '야간 순찰자', d: '야간에 위험요인 3건 개선(하루)', ok: (g, d) => d.day.night >= 3, minR: 'epic', bonus: .4 },
    { id: 'tbm20', n: '부지런한 반장 친구', d: 'TBM 누적 20번', ok: g => (g.c.tbm || 0) >= 20, minR: 'legend' },
    { id: 'boss3', n: '보스 사냥꾼', d: '반장 보스 미션 3개 클리어', ok: g => (g.c.chapters || 0) >= 3, minR: 'legend' },
    { id: 'v100', n: '백전노장', d: '위험요인 누적 100건 개선', ok: g => (g.c.verified || 0) >= 100, minR: 'mythic' },
    { id: 'mini', n: '훈련 마스터', d: '미니게임 만점 3번', ok: (g, d) => (d.mgPerfect || 0) >= 3, minR: 'legend' }];
  L.checkHidden = function () {
    if (!SH.G) return; const g = G(), d = L.data();
    HQ.forEach(q => { if (d.hq[q.id] || !q.ok(g, d)) return; d.hq[q.id] = 1; SH.save(); UI().hint(`🔓 숨겨진 퀘스트 달성! 「${q.n}」`);
      setTimeout(() => L.drop('hidden', { minR: q.minR, bonus: q.bonus || 0, why: `숨겨진 퀘스트 「${q.n}」` }), 900); });
  };

  /* ---------- 훅: 개선 완료·오답·보스·비상·황금 ---------- */
  L.onVerify = function () { const d = L.data(); d.day.v++; if (SH.CT && SH.CT.isNight && SH.CT.isNight()) d.day.night++; const pb = L._proOk || 0; L._proOk = 0; L.drop('verify', pb ? { bonus: .25 * pb, why: '심화 문제 정답 보상', chMul: 1 + .5 * pb } : null); if (L.has('banner')) burst('#ffc915'); L.checkHidden(); };
  L.onWrong = function () { if (!SH.G) return; L.data().day.wrong++; };
  L.onBoss = pass => { if (pass) L.drop('boss'); L.checkHidden(); };
  L.onEmer = ok => { if (ok) L.drop('emer'); L.checkHidden(); };
  L.onGolden = () => { L.drop('golden'); L.checkHidden(); };
  L.steelSave = () => L.has('steel') && Math.random() < .5;
  function burst(c) { if (!SH.P) return; for (let i = 0; i < 3; i++) setTimeout(() => SH.W.addFx('spark', SH.P.x + rnd(-30, 30), SH.P.y - rnd(10, 40), { color: c, dur: 1200 }), i * 160); }

  /* ---------- 고유 능력: 현장 효과 ---------- */
  let radarT = 0, droneMap = null, trail = [], thunderT = 0;
  const hidden = () => (SH.G.hz[SH.W.id] || []).filter(h => h.st === 'hidden');
  function reveal(h) { if (!h || h.st !== 'hidden') return; h.st = 'found'; SH.W.addFx('spark', h.x, h.y - 20, { color: '#38bdf8', dur: 900 }); }
  L.onFound = function (h) { // 위험요인 발견 시 (번개 감지)
    if (!L.has('thunder') || performance.now() - thunderT < 3000) return; thunderT = performance.now();
    const near = hidden().filter(o => Math.hypot(o.x - h.x, o.y - h.y) < 200).slice(0, 2); FX.push({ bolt: true, x: h.x, y: h.y, t0: thunderT, dur: 700, targets: near.map(o => ({ x: o.x, y: o.y })) });
    near.forEach(reveal); if (near.length) { SH.save(); SH.W.refresh(); UI().hint(`⚡ 번개 감지! 숨은 위험요인 ${near.length}개 공개`); }
  };
  L.tick = function (dt, now) {
    if (!SH.G || !SH.W.def) return; const P = SH.P;
    if (L.has('drone') && droneMap !== SH.W.id + ':' + SH.G.day) { droneMap = SH.W.id + ':' + SH.G.day; const hs = hidden().sort(() => Math.random() - .5).slice(0, 2); if (hs.length) { hs.forEach(reveal); SH.save(); SH.W.refresh(); UI().hint(`🛸 드론 정찰: 숨은 위험요인 ${hs.length}개 발견`); } }
    if (L.has('radar') && now - radarT > 6000) { radarT = now; FX.push({ ring: true, x: P.x, y: P.y, c: '#22d3ee', t0: now, dur: 1400, R: 260 }); const hs = hidden().filter(h => Math.hypot(h.x - P.x, h.y - P.y) < 260); if (hs.length) { hs.forEach(reveal); SH.save(); SH.W.refresh(); } }
    if ((L.has('gale') || L.has('titan')) && P.moving) { trail.unshift({ x: P.x, y: P.y, t: now, dir: P.dir }); if (trail.length > 7) trail.length = 7; } else trail.length = 0;
    if (L.has('titan') && P.moving && Math.floor(now / 380) !== L._st) { L._st = Math.floor(now / 380); FX.push({ ring: true, x: P.x, y: P.y + 4, c: '#fbbf24', t0: now, dur: 500, R: 38, flat: true }); }
  };
  L.drawUnder = function (c, now) { // 캐릭터 아래(오라·잔상)
    if (!SH.G) return; const P = SH.P;
    const aura = L.has('dragon') ? '255,90,40' : L.has('phoenix') ? '255,140,40' : L.has('guard') ? '96,165,250' : equipped().some(it => it.r === 'mythic') ? '244,63,94' : equipped().some(it => it.r === 'legend') ? '251,146,60' : null;
    if (aura) { const r = 34 + Math.sin(now / 300) * 4, g = c.createRadialGradient(P.x, P.y - 18, 4, P.x, P.y - 18, r); g.addColorStop(0, `rgba(${aura},.35)`); g.addColorStop(1, `rgba(${aura},0)`); c.fillStyle = g; c.beginPath(); c.arc(P.x, P.y - 18, r, 0, 7); c.fill(); }
    trail.forEach((t, i) => { if (!i) return; c.save(); c.globalAlpha = .22 * (1 - i / trail.length); c.fillStyle = L.has('titan') ? '#fbbf24' : '#7dd3fc'; c.beginPath(); c.ellipse(t.x, t.y - 20, 9, 20, 0, 0, 7); c.fill(); c.restore(); });
  };
  L.draw = function (c, now) { // 월드 효과: 빛기둥·번개·파동·드론
    for (let i = FX.length - 1; i >= 0; i--) {
      const f = FX[i], p = Math.max(0, (now - f.t0) / f.dur); if (p >= 1) { FX.splice(i, 1); continue; }
      if (f.bolt) { c.save(); c.strokeStyle = `rgba(186,230,253,${1 - p})`; c.lineWidth = 3; c.shadowColor = '#38bdf8'; c.shadowBlur = 14; (f.targets.length ? f.targets : [{ x: f.x, y: f.y - 200 }]).forEach(t => { c.beginPath(); c.moveTo(t.x, t.y - 240); let y = t.y - 240, x = t.x; while (y < t.y - 10) { y += 26; x = t.x + rnd(-14, 14); c.lineTo(x, y); } c.stroke(); }); c.restore(); continue; }
      if (f.ring) { c.save(); c.strokeStyle = f.c; c.globalAlpha = 1 - p; c.lineWidth = 3; c.beginPath(); if (f.flat) c.ellipse(f.x, f.y, f.R * p, f.R * p * .4, 0, 0, 7); else c.arc(f.x, f.y, f.R * p, 0, 7); c.stroke(); c.restore(); continue; }
      // 등급 빛기둥
      const a = p < .15 ? p / .15 : 1 - Math.max(0, (p - .6) / .4), w = f.big ? 34 : 20, h = f.big ? 260 : 150;
      c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, f.y - h, 0, f.y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, f.c);
      c.globalAlpha = a * .75; c.fillStyle = g; c.fillRect(f.x - w / 2, f.y - h, w, h); c.globalAlpha = a * .5; c.beginPath(); c.ellipse(f.x, f.y, w * 1.4, w * .45, 0, 0, 7); c.fillStyle = f.c; c.fill();
      if (f.big) for (let k = 0; k < 10; k++) { const t = (now / 900 + k / 10) % 1; c.globalAlpha = a * (1 - t); c.fillStyle = f.c; c.beginPath(); c.arc(f.x + Math.sin(k * 7 + now / 300) * w, f.y - t * h, 2.5, 0, 7); c.fill(); }
      c.restore();
    }
    if (SH.G && L.has('drone')) { const P = SH.P, a = now / 700, x = P.x + Math.cos(a) * 40, y = P.y - 70 + Math.sin(a * 2) * 6; c.save(); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, P.y + 2, 10, 3, 0, 0, 7); c.fill(); c.fillStyle = '#334155'; c.fillRect(x - 9, y - 3, 18, 6); c.strokeStyle = '#94a3b8'; c.lineWidth = 2; [-1, 1].forEach(s => { c.beginPath(); c.moveTo(x + s * 9, y); c.lineTo(x + s * 15, y - 4); c.stroke(); c.beginPath(); c.ellipse(x + s * 15, y - 5, 7, 1.6, Math.sin(now / 30), 0, 7); c.stroke(); }); c.fillStyle = Math.floor(now / 300) % 2 ? '#ef4444' : '#22c55e'; c.beginPath(); c.arc(x, y + 3, 1.8, 0, 7); c.fill(); c.restore(); }
  };
  L.miniMarks = () => (SH.G && L.has('foresight') ? hidden().map(h => ({ x: h.x, y: h.y })) : []);

  /* ---------- 장비 탭 ---------- */
  const cmpTxt = it => { const d = L.data(), cur = d.bag.find(x => x.u === d.eq[it.s]); if (!cur || cur.u === it.u) return ''; const sc = o => Object.values(o.a).reduce((s, v) => s + v, 0) + RI[o.r] * 6; const df = sc(it) - sc(cur); return `<small class="${df >= 0 ? 'up' : 'down'}">${df >= 0 ? '▲' : '▼'} 착용 중보다 ${df >= 0 ? '좋아요' : '낮아요'}</small>`; };
  L.tab = function () {
    const d = L.data(), slotRow = Object.entries(SLOTS).map(([s, n]) => { const it = d.bag.find(x => x.u === d.eq[s]); return `<div class="lslot${it ? ' r-' + it.r : ''}" style="--rc:${it ? RAR[RI[it.r]].c : '#475569'}"><small>${n}</small><b>${it ? esc(it.n) : '비어 있음'}</b></div>`; }).join('');
    const tot = AFF.map(a => [a, L.sum(a.k)]).filter(([, v]) => v).map(([a, v]) => `${a.n} +${v}${a.pct ? '%' : a.sec ? '초' : ''}`).join(' · ') || '장비 옵션 없음';
    const list = d.bag.slice(0, 60).map(it => { const R = RAR[RI[it.r]], u = it.q && UQ[it.q], on = d.eq[it.s] === it.u;
      return `<div class="litem r-${it.r}${on ? ' on' : ''}" style="--rc:${R.c}"><div><b>${esc(it.n)}</b> <em>${R.n} ${SLOTS[it.s]}</em>${u ? `<i>✦ ${esc(u.d)}</i>` : ''}${setTag(it)}<span>${affText(it).map(esc).join(' · ')}</span>${on ? '' : cmpTxt(it)}</div><div class="lbtn"><button class="btn sm" data-leq="${it.u}">${on ? '해제' : '착용'}</button>${on ? '' : `<button class="btn sm ghost" data-lsal="${it.u}">분해</button>`}</div></div>`; }).join('') || '<p class="disc">아직 장비가 없어요. 위험요인 개선·보스 미션·비상대응·황금 나용이·숨겨진 퀘스트·훈련 미니게임에서 얻을 수 있어요.</p>';
    const own = {}, cnt = setCount(); d.bag.forEach(it => { if (it.set) (own[it.set] = own[it.set] || new Set()).add(it.s); });
    const setBox = `<details class="lsets"${Object.keys(cnt).length ? ' open' : ''}><summary>◆ 세트 아이템 (같은 세트를 함께 착용하면 추가 능력)</summary>${SETS.map(st => { const n = cnt[st.id] || 0, o = own[st.id] || new Set();
      return `<div class="lsetrow" style="--sc:${st.c}"><b>${esc(st.n)} 세트</b> <small>착용 ${n}/${st.slots.length} · 보유 부위 ${st.slots.map(x => (o.has(x) ? '✓' : '·') + SET_PART[x]).join(' ')}</small>${st.b.map(b => `<p class="${n >= b.k ? 'on' : ''}">${n >= b.k ? '✅' : '🔒'} ${b.k}세트: ${esc(b.d)}</p>`).join('')}</div>`; }).join('')}<p class="disc">세트 아이템은 희귀·영웅·전설·신화 등급에서 확률로 나와요(기존 장비도 그대로 나와요). 신화 등급 세트는 최강 「나용이 수호신」 세트예요(7부위).</p></details>`;
    return `<div class="lslots">${slotRow}</div><p class="ltot">장비 효과: ${esc(tot)}</p>${setBox}<div class="lhead"><span>보관함 ${d.bag.length}/120 · 안전 정수 ${d.dust}</span><button class="btn sm ghost" data-lsalall>일반·고급 모두 분해</button></div><div class="llist">${list}</div><p class="disc">장비는 상점에서 팔지 않아요. 분해하면 안전 정수가 생기고, 정수로 「도전」 탭에서 보급 상자를 열 수 있어요.</p>`;
  };
  const SALV = { common: 2, magic: 5, rare: 12, epic: 30, legend: 80, mythic: 200 };
  L.click = function (el) {
    const d = L.data();
    if (el.dataset.leq) { const it = d.bag.find(x => x.u === el.dataset.leq); if (it) { if (d.eq[it.s] === it.u) delete d.eq[it.s]; else d.eq[it.s] = it.u; SH.G.focus = Math.min(SH.G.focus, SH.maxFocus()); SH.save(); UI().hud(); } UI().menu('loot'); return true; }
    if (el.dataset.lsal) { const i = d.bag.findIndex(x => x.u === el.dataset.lsal); if (i >= 0 && !Object.values(d.eq).includes(d.bag[i].u)) { d.dust += SALV[d.bag[i].r]; d.bag.splice(i, 1); SH.sfx('coin'); SH.save(); } UI().menu('loot'); return true; }
    if (el.dataset.lsalall !== undefined) { const keep = []; d.bag.forEach(it => { if ((it.r === 'common' || it.r === 'magic') && !Object.values(d.eq).includes(it.u)) d.dust += SALV[it.r]; else keep.push(it); }); d.bag = keep; SH.sfx('coin'); SH.save(); UI().menu('loot'); return true; }
    if (el.dataset.ldiff) { d.diff = el.dataset.ldiff; SH.save(); UI().menu('chal'); return true; }
    if (el.dataset.lbox) { const cost = { s: 40, m: 120 }[el.dataset.lbox]; if (d.dust < cost) { UI().toast('안전 정수가 부족해요'); return true; } d.dust -= cost; SH.save(); UI().close(); L.give(L.make(rollRarity(el.dataset.lbox === 'm' ? 'rare' : 'magic', el.dataset.lbox === 'm' ? .2 : 0)), '보급 상자'); return true; }
    if (el.dataset.mg) { el.dataset.mg === 'pro' ? L.proDrill() : MG[el.dataset.mg](); return true; }
    return false;
  };
  L.tierHtml = function (d) {
    const T = (SH.PRO && SH.PRO.tiers) || {}, pr = d.pro, rate = pr.n ? Math.round(pr.ok / pr.n * 100) : 0;
    const rows = RAR.map((r, i) => `<tr><th style="color:${r.c}">${r.n}</th>${Object.keys(DIFF).map(k => { const w = DIFF[k].w, t = w.reduce((a, b) => a + b, 0); return `<td${d.diff === k ? ' class="on"' : ''}>${(w[i] / t * 100).toFixed(w[i] / t < .01 ? 2 : 1)}%</td>`; }).join('')}</tr>`).join('');
    return `<div class="tiers">${Object.entries(DIFF).map(([k, v]) => `<button class="tier${d.diff === k ? ' on' : ''}" data-ldiff="${k}"><b>${v.n}</b><small>${esc((T[k] || {}).who || '')}</small><em>${esc((T[k] || {}).d || '')}</em><i>경험치 ×${v.xp} · 드롭 ×${v.drop} · 비상대응 시간 ×${v.emer}</i></button>`).join('')}</div>
      <table class="ptab"><tr><th>등급</th>${Object.values(DIFF).map(v => `<th>${v.n}</th>`).join('')}</tr>${rows}</table>
      <p class="disc">아이템 등급 기본 확률이에요. 장비의 행운 옵션·이벤트·심화 문제 정답 보너스가 더해지면 높은 등급 확률이 올라가요.<br>심화 문제 ${pr.n}문항 · 정답률 ${rate}% · 연속 정답 ${pr.st}${SH.PRO ? `<br>${esc(SH.PRO.note)}` : ''}</p>`;
  };
  /* ---------- 실무 심화 문제: 개선 완료 확인 전에 출제 ---------- */
  const proRange = t => ({ basic: [2, 2], prac: [2, 2], senior: [2, 3], expert: [3, 4] })[t];
  /* 무작위 출제: 같은 분야 60%, 나머지는 전체에서 — 최근 푼 120문제는 피해요 */
  L.proPick = function (n, cat, tier) {
    const d = L.data(), P = (SH.PRO && SH.PRO.q) || [], [lo, hi] = proRange(tier || d.diff), seen = new Set(d.pro.seen);
    const pool0 = P.filter(x => x.t >= lo && x.t <= hi), used = new Set(), list = [];
    for (let k = 0; k < n; k++) {
      const ok = x => !used.has(x.id), fresh = x => ok(x) && !seen.has(x.id);
      let a = cat && Math.random() < .6 ? pool0.filter(x => fresh(x) && x.c.includes(cat)) : [];
      if (!a.length) a = pool0.filter(fresh); if (!a.length) a = pool0.filter(ok);
      if ((tier || d.diff) === 'senior' && Math.random() < .6) { const t3 = a.filter(x => x.t === 3); if (t3.length) a = t3; }
      if (!a.length) break; const grp = {}; a.forEach(x => { const g = (x.ll ? 'll' : 'law') + (x.f || 'mc'); (grp[g] = grp[g] || []).push(x); }); // 사례·법규 × 형식을 고르게 섞어요
      const x = pick(grp[pick(Object.keys(grp))]); used.add(x.id); list.push(x);
    }
    return list;
  };
  const FMT = { mc: '객관식', ox: 'O / X', order: '순서 맞추기', multi: '모두 고르기' };
  const ansText = x => x.f === 'ox' ? (x.a ? 'O (맞아요)' : 'X (틀려요)') : x.f === 'order' ? x.o.map((t, k) => `${k + 1}. ${t}`).join(' → ') : x.f === 'multi' ? x.k.map(k => x.o[k]).join(' · ') : x.o[0];
  /* 문제 묶음 실행: 형식(객관식·OX·순서·모두 고르기)별 화면 */
  L.runPro = function (list, o) {
    const d = L.data(), D = DIFF[d.diff]; let i = 0, right = 0;
    const result = (x, ok, cat) => {
      const c = d.pro.cat[cat] = d.pro.cat[cat] || [0, 0];
      d.pro.n++; c[1]++; d.pro.seen.push(x.id); d.pro.seen = d.pro.seen.slice(-120);
      if (ok) { right++; d.pro.ok++; c[0]++; d.pro.st++; SH.sfx('good'); } else { d.pro.st = 0; if (o.hurt && d.diff !== 'prac' && d.diff !== 'basic') o.hurt(); else SH.sfx('bad'); }
      SH.save(); UI().hud();
      const pen = !ok && o.hurt && d.diff !== 'prac' && d.diff !== 'basic';
      UI().show(`<h2>${ok ? '정답!' : '오답'}</h2>${NAYQ(ok, ok ? (d.pro.st >= 3 ? `${d.pro.st}문제 연속 정답이에요!` : '기준을 정확히 알고 있어요!') : (pen ? '집중력이 1 줄었어요. 근거를 다시 확인해요.' : '근거를 다시 확인해요.'))}<div class="pbox"><b>정답</b> ${esc(ansText(x))}</div><div class="pbox"><b>근거</b> ${esc(x.b)}</div><div class="pbox"><b>해설</b> ${esc(x.e)}</div>${llPage(x.ll)}<div class="btns"><button class="btn" data-pn>${i + 1 < list.length ? '다음 문제' : o.last || '확인'}</button></div>`, el => { if (el.dataset.pn !== undefined) { i++; i < list.length ? ask() : o.done(right, list.length); } });
    };
    const head = x => `<span class="tag b">${esc(o.title || D.n + ' 심화 문제')}${list.length > 1 ? ` ${i + 1}/${list.length}` : ''}</span><span class="tag g">${FMT[x.f || 'mc']}</span>${x.ll ? `<span class="tag o">실제 사례 · ${esc(x.ll)}</span>` : ''}<h2>${esc(x.q)}</h2>${o.sub ? `<p class="sit">${esc(o.sub)}</p>` : ''}`;
    const ask = () => {
      const x = list[i], f = x.f || 'mc', cat = o.cat || x.c[0];
      if (f === 'ox') return UI().show(head(x) + `<div class="opts ox"><button class="opt" data-ox="1">⭕ 맞아요</button><button class="opt" data-ox="0">❌ 틀려요</button></div>`, el => { if (el.dataset.ox !== undefined) result(x, (el.dataset.ox === '1') === !!x.a, cat); });
      if (f === 'order') {
        const sh = x.o.map((t, k) => ({ t, k })).sort(() => Math.random() - .5), seq = [];
        const draw = () => UI().show(head(x) + `<p class="sit">순서대로 눌러 주세요. (${seq.length}/${x.o.length})</p><div class="opts">${sh.map((s, n) => { const p = seq.indexOf(n); return `<button class="opt${p >= 0 ? ' sel' : ''}" data-os="${n}"${p >= 0 ? ' disabled' : ''}>${p >= 0 ? `<b>${p + 1}</b> ` : ''}${esc(s.t)}</button>`; }).join('')}</div><div class="btns"><button class="btn ghost" data-oreset>다시 고르기</button></div>`, el => {
          if (el.dataset.oreset !== undefined) { seq.length = 0; return draw(); }
          if (el.dataset.os === undefined) return; seq.push(+el.dataset.os);
          if (seq.length < x.o.length) return draw();
          result(x, seq.every((n, k) => sh[n].k === k), cat);
        });
        return draw();
      }
      if (f === 'multi') {
        const sh = x.o.map((t, k) => ({ t, k })).sort(() => Math.random() - .5), on = new Set();
        const draw = () => UI().show(head(x) + `<p class="sit">맞는 것을 모두 고른 뒤 확인을 눌러요.</p><div class="opts">${sh.map((s, n) => `<button class="opt${on.has(n) ? ' sel' : ''}" data-ms="${n}">${on.has(n) ? '☑' : '☐'} ${esc(s.t)}</button>`).join('')}</div><div class="btns"><button class="btn" data-mok${on.size ? '' : ' disabled'}>확인</button></div>`, el => {
          if (el.dataset.ms !== undefined) { const n = +el.dataset.ms; on.has(n) ? on.delete(n) : on.add(n); return draw(); }
          if (el.dataset.mok === undefined) return; const pickd = [...on].map(n => sh[n].k).sort((a, b) => a - b), want = x.k.slice().sort((a, b) => a - b);
          result(x, pickd.length === want.length && pickd.every((v, k) => v === want[k]), cat);
        });
        return draw();
      }
      const opts = x.o.map((t, k) => ({ t, ok: k === 0 })).sort(() => Math.random() - .5);
      UI().show(head(x) + `<div class="opts">${opts.map((p, k) => `<button class="opt" data-pk="${k}">${esc(p.t)}</button>`).join('')}</div>`, el => { if (el.dataset.pk !== undefined) result(x, opts[+el.dataset.pk].ok, cat); });
    };
    ask();
  };
  /* 개선 완료 확인 전에 출제 */
  L.proGate = function (h, q, next, hurt) {
    const d = L.data(), D = DIFF[d.diff];
    if (!D.pq || !SH.PRO || h.pro === (SH.today ? SH.today() : '')) return next();
    const list = L.proPick(D.pq, q.category); if (!list.length) return next();
    L.runPro(list, { cat: q.category, hurt, sub: '개선 완료를 확인하기 전에, 이 위험과 관련된 기준을 점검해요.', last: '개선 완료 확인으로', done: right => { h.pro = SH.today ? SH.today() : ''; L._proOk = right; SH.save(); next(); } });
  };
  /* 도전 탭: 실무 역량 퀴즈(무작위 5문제, 보상 하루 3번) */
  L.proDrill = function () {
    const d = L.data(), today = d.day.k, m = d.mg.pro = d.mg.pro && d.mg.pro.k === today ? d.mg.pro : { k: today, n: 0 };
    const list = L.proPick(5, null); if (!list.length) return UI().toast('문제를 불러오지 못했어요');
    L.runPro(list, { title: `${DIFF[d.diff].n} 실무 퀴즈`, last: '결과 보기', done: (r, n) => {
      const rew = m.n < 3 && r >= 3; if (rew) m.n++; SH.save();
      UI().show(`<h2>실무 퀴즈 결과 ${r}/${n}</h2>${NAYQ(r >= 3, r >= 3 ? (rew ? '잘했어요! 보상 상자를 열어요' : '잘했어요! 오늘 보상은 모두 받았어요') : '3문제 이상 맞히면 보상 상자를 받아요')}<div class="btns"><button class="btn" data-close>닫기</button><button class="btn ghost" data-again>한 번 더</button></div>`, el => { if (el.dataset.again !== undefined) L.proDrill(); });
      if (rew) setTimeout(() => L.drop('mini', { why: '실무 퀴즈 보상', bonus: r === n ? .3 : 0 }), 500);
    } });
  };
  /* LL 사례집 원문 페이지 (assets/ll) — 누르면 크게 */
  const llPage = code => {
    const pg = code && SH.PRO && SH.PRO.llpg && SH.PRO.llpg[code], inf = code && SH.PRO && SH.PRO.llinfo && SH.PRO.llinfo[code];
    if (pg) return `<div class="pbox llp"><b>📄 LL 사례 원문 · ${esc(code)}</b><img src="assets/ll/${pg}.jpg" alt="${esc(code)} 사례집 원문 페이지" loading="lazy" onclick="SH.LOOT.llZoom(this.src)"><small>사진을 누르면 크게 볼 수 있어요</small></div>`;
    return inf ? `<div class="pbox llp"><b>📄 LL 사례 개요 · ${esc(code)}</b> ${esc(inf.d || '')}<br>${esc(inf.s || '')}</div>` : '';
  };
  L.llZoom = function (src) {
    let z = document.getElementById('llz'); if (!z) { z = document.createElement('div'); z.id = 'llz'; z.innerHTML = '<img alt="LL 사례집 원문"><button type="button">닫기 ✕</button>'; document.body.appendChild(z); z.addEventListener('click', e => { if (e.target.tagName !== 'IMG') z.classList.remove('on'); }); }
    z.querySelector('img').src = src; z.classList.add('on');
  };
  const NAYQ = (ok, t) => (SH.SYS && SH.SYS.NAY ? SH.SYS.NAY(ok ? 'heart' : 'clipboard', t) : `<p>${t}</p>`);
  L.chalTab = function () {
    const d = L.data(), today = d.day.k, plays = k => (d.mg[k] && d.mg[k].k === today ? d.mg[k].n : 0);
    const hq = HQ.map(q => d.hq[q.id] ? `<div class="hq ok"><b>🔓 ${esc(q.n)}</b><small>${esc(q.d)} · 달성</small></div>` : `<div class="hq"><b>🔒 숨겨진 퀘스트</b><small>??? — 현장에서 특별한 활약을 하면 열려요</small></div>`).join('');
    return `<div class="cols"><div class="col"><h3>실무 역량 수준 <small>(아이템 확률표 아래)</small></h3>${L.tierHtml(d)}
      <h3>훈련 미니게임 <small>(보상 하루 3번씩)</small></h3><button class="row" data-mg="pro"><b>📝 실무 역량 퀴즈</b><small>오늘 ${plays('pro')}/3 · 문제은행 ${(SH.PRO && SH.PRO.q.length) || 0}문항에서 무작위 5문제 (객관식·O/X·순서·모두 고르기)</small></button><button class="row" data-mg="spot"><b>🔍 위험 찾기 스피드</b><small>오늘 ${plays('spot')}/3 · 12초 안에 위험한 장면만 고르기</small></button><button class="row" data-mg="loto"><b>🔒 LOTO 순서 맞추기</b><small>오늘 ${plays('loto')}/3 · 에너지 차단 절차를 순서대로</small></button><button class="row" data-mg="emer"><b>🚨 비상대응 반사신경</b><small>오늘 ${plays('emer')}/3 · 상황에 맞는 첫 행동 고르기</small></button>
      <h3>보급 상자 <small>(안전 정수 ${d.dust})</small></h3><div class="diff"><button class="btn sm" data-lbox="s">일반 상자 · 40</button><button class="btn sm" data-lbox="m">고급 상자 · 120 (희귀 이상)</button></div></div>
      <div class="col"><h3>숨겨진 퀘스트 <small>${Object.keys(d.hq).length}/${HQ.length}</small></h3>${hq}</div></div>`;
  };

  /* ---------- 미니게임 ---------- */
  const SPOT_H = ['🕳️ 덮개 없는 개구부', '🪢 안전대 고리 미체결', '🧯 소화기 없이 용접', '🛢️ 가스용기 눕혀 보관', '⚡ 피복 벗겨진 전선', '🏗️ 인양물 아래 통행', '🪜 사다리 위 2인 작업', '🚧 차량 동선에 보행자', '😷 밀폐공간 맨몸 출입', '🧤 회전체에 장갑 작업', '🔥 가연물 옆 불꽃 작업', '🧱 안전난간 해체 방치'];
  const SPOT_S = ['✅ 안전난간 설치 완료', '✅ 작업허가서 게시', '✅ 소화기 비치', '✅ 출입통제 펜스', '✅ 보호구 착용', '✅ 가스측정 정상', '✅ 신호수 배치', '✅ 정리정돈된 통로', '✅ LOTO 잠금 확인', '✅ 비계 발판 고정', '✅ 덮개 고정 표시', '✅ TBM 실시'];
  function mgDone(k, score, max) {
    const d = L.data(), today = d.day.k; d.mg[k] = d.mg[k] && d.mg[k].k === today ? d.mg[k] : { k: today, n: 0 }; const paid = d.mg[k].n < 3; if (paid) d.mg[k].n++;
    if (score >= max) d.mgPerfect = (d.mgPerfect || 0) + 1; SH.save();
    const pct = score / max, got = paid ? SH.SYS.grant({ xp: Math.round(40 + 80 * pct), gold: Math.round(15 + 30 * pct) }) : '';
    UI().show(`<h2>훈련 결과 ${score}/${max}</h2>${SH.SYS.NAY(pct >= .8 ? 'heart' : 'clipboard', paid ? (pct >= .5 ? '잘했어요! 보상 상자를 열어요.' : '아쉬워요. 다시 도전해 봐요!') : '오늘 보상 횟수(3번)를 다 썼어요. 연습은 계속할 수 있어요.')}${got ? `<div class="rew">${esc(got)}</div>` : ''}<div class="btns"><button class="btn" data-close>확인</button></div>`);
    if (paid && pct >= .5) setTimeout(() => L.drop('mini', { minR: pct >= 1 ? 'rare' : 'common', bonus: pct >= 1 ? .3 : 0 }), 400);
    L.checkHidden();
  }
  const MG = {
    spot() { const hz = SPOT_H.slice().sort(() => Math.random() - .5).slice(0, 4), sf = SPOT_S.slice().sort(() => Math.random() - .5).slice(0, 8), cards = [...hz.map(t => ({ t, h: 1 })), ...sf.map(t => ({ t, h: 0 }))].sort(() => Math.random() - .5);
      let left = 12, score = 0, wrong = 0, end = false; const sel = new Set();
      const draw = () => UI().show(`<h2>🔍 위험 찾기 스피드 <small id="mgT">${left}초</small></h2><p class="sub">위험한 장면 4개를 모두 골라요! (틀리면 감점)</p><div class="mggrid">${cards.map((c, i) => `<button class="mgc${sel.has(i) ? (c.h ? ' ok' : ' no') : ''}" data-i="${i}" ${sel.has(i) ? 'disabled' : ''}>${esc(c.t)}</button>`).join('')}</div>`, el => { if (el.dataset.i === undefined || end) return; const i = +el.dataset.i; sel.add(i); if (cards[i].h) { score++; SH.sfx('ok'); } else { wrong++; SH.sfx('bad'); } if (score >= 4) fin(); else draw(); });
      const fin = () => { if (end) return; end = true; clearInterval(tm); mgDone('spot', Math.max(0, score - wrong), 4); };
      const tm = setInterval(() => { left--; const t = document.getElementById('mgT'); if (t) t.textContent = left + '초'; if (left <= 0) fin(); }, 1000); draw(); },
    loto() { const steps = ['작업 준비·관계자 통보', '설비 정지', '에너지원 차단·격리', '잠금장치·꼬리표 부착', '잔류에너지 제거', '무전압·격리 상태 확인']; const sh = steps.map((t, i) => ({ t, i })).sort(() => Math.random() - .5); let k = 0, miss = 0; const t0 = Date.now();
      const draw = () => UI().show(`<h2>🔒 LOTO 순서 맞추기</h2><p class="sub">${k + 1}번째 단계를 고르세요 · 실수 ${miss}</p><div class="mggrid two">${sh.map(o => `<button class="mgc${o.i < k ? ' ok' : ''}" data-i="${o.i}" ${o.i < k ? 'disabled' : ''}>${o.i < k ? (o.i + 1) + '. ' : ''}${esc(o.t)}</button>`).join('')}</div><p class="disc">실제 LOTO는 작업·설비별 절차서를 따르세요. 잠금장치만으로 끝나지 않아요.</p>`, el => { if (el.dataset.i === undefined) return; if (+el.dataset.i === k) { k++; SH.sfx('ok'); if (k >= steps.length) return mgDone('loto', Math.max(0, steps.length - miss - (Date.now() - t0 > 30000 ? 1 : 0)), steps.length); } else { miss++; SH.sfx('bad'); } draw(); });
      draw(); },
    emer() { const Q = [['화재 발생! 첫 행동은?', '「불이야」 알리고 비상벨·초기 소화', ['혼자 끝까지 진화', '사진부터 찍기']], ['밀폐공간 안 작업자가 쓰러졌다', '들어가지 않고 구조 요청·환기', ['바로 내려가 구한다', '물을 뿌린다']], ['감전 사고 발생!', '전원 차단 후 구조', ['맨손으로 떼어낸다', '젖은 천으로 당긴다']], ['가스 누출 냄새가 난다', '불꽃 금지·대피·밸브 차단 요청', ['전등 스위치를 켠다', '라이터로 위치 확인']], ['추락자 발생!', '움직이지 않게 하고 119·응급처치', ['일으켜 걷게 한다', '업고 바로 이동']], ['정전으로 송풍기 정지(밀폐공간)', '즉시 작업중지·대피·인원 확인', ['전원 올 때까지 대기', '하던 작업 마무리']]].sort(() => Math.random() - .5).slice(0, 5);
      let i = 0, sc = 0, left = 6, tm = null; const nx = () => { clearInterval(tm); if (i >= Q.length) return mgDone('emer', sc, Q.length); const [q, ok, bad] = Q[i], op = [ok, ...bad].sort(() => Math.random() - .5); left = 6;
        UI().show(`<h2>🚨 비상대응 반사신경 <small id="mgT">${left}초</small></h2><p class="sub">${i + 1}/${Q.length} · ${esc(q)}</p><div class="mggrid two">${op.map(t => `<button class="mgc" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>`, el => { if (!el.dataset.t) return; if (el.dataset.t === ok) { sc++; SH.sfx('ok'); } else SH.sfx('bad'); i++; nx(); });
        tm = setInterval(() => { left--; const t = document.getElementById('mgT'); if (t) t.textContent = left + '초'; if (left <= 0) { SH.sfx('bad'); i++; nx(); } }, 1000); }; nx(); }
  };
})(window.SH);
