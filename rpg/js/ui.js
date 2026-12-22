/* SAFETY HERO — ui: HUD·대화창·메뉴(퀘스트/가방/능력치/설정)·알림 */
(function (SH) {
  'use strict';
  const U = SH.UI = {};
  const { $, esc } = SH;
  let handler = null, q = [], toastT = 0, hintT = 0;

  /* ---------- 대화창 ---------- */
  U.isOpen = () => $('dlg').classList.contains('on');
  U.show = function (html, onClick) {
    const d = $('dlg'), b = $('dlgBody'); b.innerHTML = html; b.scrollTop = 0; handler = onClick || null; d.classList.add('on');
    SH.W && (SH.W.path = null);
  };
  U.close = function () { $('dlg').classList.remove('on'); handler = null; U.hud(); setTimeout(U.flush, 120); };
  U.init = function () {
    $('dlgBody').addEventListener('click', e => {
      const el = e.target.closest('button,[data-lcmp],[data-lslotf]'); if (!el || el.disabled) return; SH.sfx('open');
      if (el.dataset.close !== undefined) return U.close();
      const h = handler; if (h) h(el);
    });
    $('dlg').addEventListener('click', e => { if (e.target.id === 'dlg' && !$('dlgBody').querySelector('[data-lock]')) U.close(); });
  };

  /* ---------- 알림 ---------- */
  U.toast = function (t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200); };
  U.hint = function (t) { const el = $('hint'); el.querySelector('span').textContent = t; el.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => el.classList.remove('on'), 3200); };
  U.queue = function (m) { q.push(m); if (!U.isOpen()) U.flush(); };
  U.flush = function () {
    while (q.length && !U.isOpen()) {
      const m = q.shift();
      if (m.type === 'promo') { SH.sfx('level'); U.lvFx(); U.show(`<div class="promo"><div class="burst"></div><canvas id="promoAv" width="200" height="200"></canvas><h2>승급!</h2><p><b>${esc(m.title)}</b>(이)가 되었어요!</p>${SH.SYS.NAY('heart', `Lv.${SH.G.lv} 달성! 복장도 한 단계 업그레이드됐어요. 능력치 포인트를 배분해 보세요.`)}<p class="disc">게임 속 직급은 실제 회사 직급과 무관해요.</p><div class="btns"><button class="btn" data-stats>능력치 배분</button><button class="btn ghost" data-close>계속</button></div></div>`, el => { if (el.dataset.stats !== undefined) U.menu('stats'); }); const c = $('promoAv'); if (c) SH.W.drawPortrait(c); }
      else if (m.type === 'quest') questPop(m);
      else if (m.type === 'job') SH.CT.jobPicker();
      else if (m.type === 'advance') { SH.sfx('level'); U.lvFx(); U.show(`<h2>전직! ${esc(SH.CT.jobTitle())}</h2>${SH.SYS.NAY('heart', `Lv.${SH.G.lv} 달성으로 상위 전직했어요. 전문 분야 보너스가 커졌어요!`)}<p class="disc">${esc(SH.CON.jobs.note)}</p><div class="btns"><button class="btn" data-close>확인</button></div>`); }
      else if (m.type === 'item') { const it = SH.ITEMS[m.id]; if (!it) continue; SH.sfx(it.grade === 'Rare' ? 'coin' : 'gold'); U.show(`<div class="getItem g-${it.grade}"><div class="shine"></div><em>${it.grade}</em><div class="ico">${({ helmet: '⛑️', glasses: '🥽', tool: '📡', gear: '🦺', badge: '🏅' })[it.slot] || '🎁'}</div><h2>${esc(it.name)} 획득!</h2><p>${esc(it.desc)}</p><div class="btns"><button class="btn" data-close>확인</button></div></div>`); }
      else U.toast(m.text);
    }
  };
  function questPop(m) { const el = document.createElement('div'); el.className = 'qpop'; el.style.top = `calc(34% + ${document.querySelectorAll('.qpop').length * 74}px)`; el.innerHTML = `<small>${esc(m.kind)} 완료</small><b>${esc(m.title)}</b><span>${esc(m.got)}</span>`; $('game').appendChild(el); SH.sfx('level'); setTimeout(() => el.classList.add('on'), 20); setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 400); }, 3200); }
  U.lvFx = function () { const el = $('lvFx'); if (!el) return; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); };
  U.banner = function (E) {
    const el = $('emBan'); if (!E) { el.classList.remove('on'); return; }
    const s = Math.max(0, Math.ceil((E.end - Date.now()) / 1000)); el.classList.add('on');
    el.innerHTML = `<b>🚨 ${esc(E.def.title)}</b> ${E.map === SH.W.id ? '빨간 경보 위치로!' : `${esc(SH.MAPS[E.map].name)}에서 발생`} <i>${s}초</i>`;
  };

  /* ---------- HUD ---------- */
  U.hud = function () {
    const g = SH.G; if (!g || !$('hud')) return;
    $('hName').textContent = g.name; $('hTitle').textContent = `Lv.${g.lv} ${SH.title(g.lv)}`; if (SH.LOOT) { const D = SH.LOOT.DIFF[SH.LOOT.diff()]; let tc = $('hTier'); if (!tc) { tc = document.createElement('button'); tc.id = 'hTier'; tc.className = 'tierchip'; tc.title = '실무 역량 수준 바꾸기'; tc.onclick = e => { e.stopPropagation(); U.menu('chal'); }; $('hTitle').insertAdjacentElement('afterend', tc); } tc.textContent = '🎯 ' + (D ? D.n : '실무'); }
    const need = SH.need(g.lv); $('hXp').style.width = (g.lv >= SH.CFG.maxLevel ? 100 : Math.min(100, g.xp / need * 100)) + '%';
    $('hXpT').textContent = g.lv >= SH.CFG.maxLevel ? 'MAX' : `${g.xp}/${need}`;
    const mf = SH.maxFocus(); $('hFocus').innerHTML = Array.from({ length: mf }, (_, i) => `<i class="${i < g.focus ? 'on' : ''}"></i>`).join('');
    $('hGold').textContent = g.gold + 'P'; $('mapName').textContent = SH.MAPS[g.map] ? SH.MAPS[g.map].name : '';
    $('btnDrink').style.display = SH.has('drink') ? '' : 'none'; $('btnDrink').querySelector('b').textContent = g.inv.drink || 0;
    $('menuDot').style.display = g.sp > 0 ? '' : 'none';
    const pc = $('hAv'); if (pc && (pc.dataset.t != Math.floor(g.lv / 10) + (g.equip.helmet || '') + (g.equip.glasses || ''))) { pc.dataset.t = Math.floor(g.lv / 10) + (g.equip.helmet || '') + (g.equip.glasses || ''); SH.W.drawPortrait(pc); }
    // 퀘스트 추적
    const main = SH.QUESTS.main.find(x => !g.mainDone[x.id]); const tr = [];
    if (main) tr.push(`<div class="tq main"><b>${esc(main.title)}</b><span>${esc(SH.SYS.progress(main.cond))}</span></div>`);
    g.daily.map(id => SH.QUESTS.dailyPool.find(x => x.id === id)).filter(Boolean).slice(0, 2).forEach(d => tr.push(`<div class="tq${g.dailyDone[d.id] ? ' ok' : ''}"><b>${esc(d.title)}</b><span>${g.dailyDone[d.id] ? '완료' : esc(SH.SYS.progress(d.cond))}</span></div>`));
    { if (!g.golden && SH.SYS.ensureGolden) SH.SYS.ensureGolden(); const gd = g.golden, nm = gd && SH.MAPS[gd.map] ? SH.MAPS[gd.map].name : ''; // 황금 나용이 힌트: 찾을 때까지 항상 표시
      if (gd && !gd.found && nm) tr.push(`<div class="tq gold"><b>✨ 황금 나용이</b><span>${gd.map === SH.W.id ? '이 현장 어딘가!' : esc(nm)}</span></div>`);
      else tr.push(`<div class="tq${gd && gd.found ? ' ok' : ''}"><b>✨ 황금 나용이</b><span>${gd && gd.found ? '오늘 찾음' : '오늘은 없어요'}</span></div>`); }
    const tk = $('tracker'), ui = g.settings; tk.classList.toggle('fold', !!ui.qFold); tk.classList.toggle('moving', !!SH.P.moving);
    tk.innerHTML = `<button class="tqh" id="tqFold">${ui.qFold ? '퀘스트 ▸' : '퀘스트 ▾'}</button>` + (ui.qFold ? '' : tr.join(''));
    const ti = $('topInfo'); if (ti) { const d = new Date(); ti.innerHTML = `<b>${esc(SH.MAPS[g.map] ? SH.MAPS[g.map].name : '')}</b><span>근무 ${g.dayNo}일차</span><span>${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</span>${SH.EV && SH.EV.cur ? `<span class="ev">${esc(SH.EV.cur.def.icon + ' ' + SH.EV.cur.def.name)}</span>` : ''}`; }
    $('mmWrap').className = 'mm-' + (ui.mm || 'n'); document.body.style.setProperty('--uiA', ui.uiA || 1); const hd = $('hud'); tk.style.top = (hd.offsetTop + hd.offsetHeight + 6) + 'px';
    const act = $('btnAct'), t = SH.W.target; act.classList.toggle('ready', !!t);
    act.querySelector('span').textContent = t ? ({ hazard: t.h && t.h.st === 'verify' ? '확인' : '조사', npc: '대화', portal: '이동', office: '휴식', edu: '교육', boss: '평가', emergency: '대응', golden: '확인' }[t.kind] || '조사') : '조사';
  };

  /* ---------- 메뉴 ---------- */
  const TABS = [['quest', '퀘스트'], ['bag', '가방'], ['loot', '장비'], ['chal', '도전'], ['stats', '능력치'], ['rank', '랭킹'], ['set', '설정']];
  U.menu = function (tab = 'quest') {
    if (tab === 'rank') return SH.SYS.ranking();
    const g = SH.G, head = `<div class="tabs">${TABS.map(([k, n]) => `<button class="tab${k === tab ? ' on' : ''}" data-tab="${k}">${n}${k === 'stats' && g.sp ? ' ●' : ''}</button>`).join('')}<button class="tab x" data-close>✕</button></div>`;
    U.show(head + `<div class="menu">${({ quest: questTab, bag: bagTab, stats: statTab, set: setTab, loot: () => SH.LOOT.tab(), chal: () => SH.LOOT.chalTab() })[tab]()}</div>`, el => {
      if (el.dataset.tab) return U.menu(el.dataset.tab);
      if (SH.LOOT && SH.LOOT.click(el)) return;
      if (el.dataset.equip) { const it = SH.ITEMS[el.dataset.equip]; g.equip[it.slot] = g.equip[it.slot] === it.id && it.slot === 'glasses' ? null : it.id; g.focus = Math.min(g.focus, SH.maxFocus()); SH.save(); U.menu('bag'); }
      if (el.dataset.use === 'drink') { SH.SYS.drink(); U.menu('bag'); }
      if (el.dataset.st && g.sp > 0) { g.stats[el.dataset.st]++; g.sp--; if (el.dataset.st === 'stam') g.focus++; SH.save(); U.menu('stats'); }
      if (el.dataset.set) settings(el.dataset.set);
      if (el.dataset.jobpick !== undefined) SH.CT.jobPicker();
    });
    const av = $('stAv'); if (av) SH.W.drawPortrait(av);
  };
  function questTab() {
    const g = SH.G, S = SH.SYS, Q = SH.QUESTS, row = (x, done, k) => `<div class="qrow${done ? ' ok' : ''}"><div><b>${esc(x.title)}</b><small>${esc(x.desc || '')}</small></div><span>${done ? '완료' : esc(S.progress(x.cond))}</span><em>${[x.reward.xp ? 'EXP ' + x.reward.xp : '', x.reward.gold ? x.reward.gold + 'P' : '', x.reward.item ? SH.ITEMS[x.reward.item].name : ''].filter(Boolean).join(' · ')}</em></div>`;
    const w = S.weekly();
    return `<div class="cols"><div class="col"><h3>메인 퀘스트</h3>${Q.main.map(x => row(x, g.mainDone[x.id])).join('')}</div><div class="col"><h3>오늘의 퀘스트 <small>${SH.today()}</small></h3>${g.daily.map(id => Q.dailyPool.find(x => x.id === id)).filter(Boolean).map(x => row(x, g.dailyDone[x.id])).join('')}<h3>주간 특별 미션</h3>${w ? row(w, g.weekDone[w.id]) : ''}${SH.CON.weeklyComplex ? row(SH.CON.weeklyComplex, g.weekDone[SH.CON.weeklyComplex.id]) : ''}<h3>보스 미션</h3>${SH.CON.chapters.map(ch => `<div class="qrow${(g.ch || {})[ch.id] ? ' ok' : ''}"><div><b>${esc(ch.title)}</b><small>${SH.CT.chOk(ch) ? '상황실에서 도전 가능' : '필요: ' + esc(SH.CT.chNeed(ch))}</small></div><span>${(g.ch || {})[ch.id] ? (g.ch[ch.id] + '%') : ''}</span></div>`).join('')}<h3>월간·누적 업적</h3>${Q.achievements.map(x => row(x, g.ach[x.id])).join('')}</div></div>`;
  }
  function bagTab() {
    const g = SH.G, ids = Object.keys(g.inv).filter(id => g.inv[id] > 0 && SH.ITEMS[id]);
    const order = { Mythic: 0, Legendary: 1, Epic: 2, Rare: 3, Common: 4 };
    ids.sort((a, b) => (order[SH.ITEMS[a].grade] ?? 5) - (order[SH.ITEMS[b].grade] ?? 5));
    const eq = id => g.equip.helmet === id || g.equip.glasses === id;
    return `<p class="sub">보유 ${g.gold}P · 스마트 안전장비 ${SH.smartCount()}/9 · 황금 나용이 ${g.c.golden || 0}마리</p><div class="grid">${ids.map(id => { const it = SH.ITEMS[id];
      return `<div class="card g-${it.grade}"><em>${it.grade}</em><b>${esc(it.name)}</b><small>${esc(it.desc)}</small>${it.slot === 'consumable' ? `<span>×${g.inv[id]}</span>${id === 'drink' ? '<button class="btn sm" data-use="drink">마시기</button>' : ''}` : ''}${it.slot === 'helmet' || it.slot === 'glasses' ? (eq(id) ? `<span class="own">착용 중</span>${it.slot === 'glasses' ? `<button class="btn sm ghost" data-equip="${id}">벗기</button>` : ''}` : `<button class="btn sm" data-equip="${id}">착용</button>`) : ''}</div>`; }).join('')}</div>`;
  }
  function statTab() {
    const g = SH.G;
    return `<div class="cols"><div class="col"><canvas id="stAv" width="180" height="180"></canvas><h3>${esc(g.name)}</h3><p class="sub">Lv.${g.lv} ${esc(SH.title(g.lv))}<br>${g.job ? `<b style="color:#7dd3fc">${SH.CT.job().icon} ${esc(SH.CT.jobTitle())}</b><br>` : g.lv >= SH.CON.jobs.selectLv ? '<button class="btn sm" data-jobpick>전문 분야 선택</button><br>' : `전문 분야: Lv.${SH.CON.jobs.selectLv}부터 선택<br>`}누적 EXP ${g.total} · 남은 포인트 <b>${g.sp}</b></p><p class="disc">Lv.1~1000 게임 성장 단계예요. 실제 회사 직급과 무관해요.</p></div><div class="col">${SH.CFG.stats.map(s => `<div class="stat"><div><b>${s.name}</b><small>${esc(s.desc)}</small></div><span>${g.stats[s.id]}${SH.LOOT && SH.LOOT.sum(s.id) ? `<em class="lb"> +${SH.LOOT.sum(s.id)}</em>` : ''}</span><button class="btn sm" data-st="${s.id}" ${g.sp ? '' : 'disabled'}>+</button></div>`).join('')}</div></div>`;
  }
  function setTab() {
    const g = SH.G, s = g.settings;
    return `<div class="cols"><div class="col"><h3>소리</h3><button class="row" data-set="sfx"><b>효과음</b><small>${s.sfx ? 'ON' : 'OFF'}</small></button><button class="row" data-set="bgm"><b>배경음악</b><small>${s.bgm ? 'ON' : 'OFF'}</small></button><h3>화면</h3><button class="row" data-set="full"><b>전체화면·가로 고정</b><small>휴대폰에서 추천</small></button><button class="row" data-set="zoom"><b>화면 확대·축소</b><small>${Math.round((s.zoom || 1) * 100)}%</small></button><button class="row" data-set="uiA"><b>UI 투명도</b><small>${Math.round((s.uiA || 1) * 100)}%</small></button><button class="row" data-set="time"><b>주간·야간</b><small>${{ auto: '자동(실제 시간)', day: '항상 주간', night: '항상 야간' }[s.time || 'auto']}</small></button><button class="row" data-set="mm"><b>미니맵</b><small>${{ n: '보통', l: '크게', s: '접기' }[s.mm || 'n']}</small></button><h3>도움말</h3><button class="row" data-set="help"><b>게임 방법</b></button><button class="row" data-set="intro"><b>나용이 소개 다시 보기</b></button></div>
    <div class="col"><h3>기록</h3><div class="row"><b>닉네임</b><small>${esc(g.name)} · 변경 불가</small></div><div class="row"><b>직원 랭킹</b><small>자동 공유 중 (닉네임·레벨·점수만)</small></div><button class="row" data-set="sync"><b>기기 연결 코드</b><small>${SH.fmtSyncCode(g.sync)} · 다른 브라우저와 레벨 통일</small></button><button class="row" data-set="txout"><b>기록 문자로 보내기</b><small>회사 PC 등 서버 연결이 안 될 때</small></button><button class="row" data-set="txin"><b>기록 문자 붙여넣기</b><small>다른 기기 기록 받기</small></button><button class="row" data-set="qreset"><b>퀘스트·미션 다시 하기</b><small>레벨·능력치·장비는 그대로</small></button><button class="row" data-set="export"><b>저장 파일 내보내기</b><small>다른 기기로 옮길 때</small></button><button class="row" data-set="import"><b>저장 파일 불러오기</b></button><button class="row warn" data-set="reset"><b>기록 초기화</b></button><p class="disc">${esc(SH.CFG.disclaimer)}<br>기록은 이 브라우저에 저장되고, 같은 연결 코드를 쓰는 기기와 자동으로 맞춰져요.</p></div></div>`;
  }
  function settings(k) {
    const g = SH.G;
    if (k === 'sfx' || k === 'bgm') { g.settings[k] = !g.settings[k]; SH.save(); if (k === 'bgm') SH.bgm(g.settings.bgm); return U.menu('set'); }
    if (k === 'full') { SH.fullscreen(); return U.close(); }
    if (k === 'rank') { if (g.settings.rank) { SH.SYS.rankLeave(); g.settings.rank = false; U.toast('로컬 모드로 바꿨어요. 공개 랭킹의 내 기록을 지웠어요'); SH.save(); return U.menu('set'); } return SH.SYS.ranking(); }
    if (k === 'time') { g.settings.time = { auto: 'day', day: 'night', night: 'auto' }[g.settings.time || 'auto']; SH.save(); return U.menu('set'); }
    if (k === 'zoom') { g.settings.zoom = { 1: 1.2, 1.2: .85, .85: 1 }[g.settings.zoom || 1] || 1; SH.W.zoomMul = g.settings.zoom; SH.W.resize(); SH.save(); return U.menu('set'); }
    if (k === 'uiA') { g.settings.uiA = { 1: .8, .8: .6, .6: 1 }[g.settings.uiA || 1] || 1; SH.save(); U.hud(); return U.menu('set'); }
    if (k === 'mm') { g.settings.mm = { n: 'l', l: 's', s: 'n' }[g.settings.mm || 'n']; SH.save(); U.hud(); setTimeout(() => SH.W.resize(), 50); return U.menu('set'); }
    if (k === 'help') return U.help();
    if (k === 'intro') return U.intro();
    if (k === 'txout') { SH.saveText().then(t => { U.show(`<h2>기록 문자로 보내기</h2>${SH.SYS.NAY('clipboard', `Lv.${g.lv} 기록을 문자로 만들었어요. <b>복사</b>해서 카카오톡 「나와의 채팅」·메일 등으로 다른 기기에 보내고, 그 기기에서 <b>설정 → 기록 문자 붙여넣기</b>(또는 첫 화면 🔗 다른 기기 기록 연결)에 붙여넣으세요.`)}<textarea id="txOut" class="txa" readonly>${t}</textarea><p class="disc">기록 문자에는 닉네임과 게임 진행 기록만 들어 있어요. 다른 사람에게 보내지 마세요(내 기록으로 바뀌어요).</p><div class="btns"><button class="btn" data-copy>복사</button><button class="btn ghost" data-close>닫기</button></div>`, el => { if (el.dataset.copy === undefined) return; const ta = $('txOut'); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(() => U.toast('복사했어요'), () => U.toast(ok ? '복사했어요' : '글자를 길게 눌러 전체 선택 후 복사해 주세요')); else U.toast(ok ? '복사했어요' : '글자를 길게 눌러 전체 선택 후 복사해 주세요'); }); }); return; }
    if (k === 'txin') return U.txin();
    if (k === 'qreset') return U.show(`<h2>퀘스트·미션 다시 하기</h2>${SH.SYS.NAY('clipboard', '<b>그대로 유지:</b> 레벨·경험치·능력치·남은 포인트·골드·아이템·장비·전문 분야·랭킹 점수<br><b>처음부터 다시:</b> 메인·일일·주간 퀘스트, 업적, 현장 정복(위험성평가), 반장 보스 미션, TBM·교육, 숨겨진 퀘스트, 오늘 위험요인<br>이미 열린 현장은 계속 들어갈 수 있어요. 지금 기록은 「이전 기록 복구」용으로 한 번 백업돼요.')}<div class="btns"><button class="btn" data-qok>다시 하기</button><button class="btn ghost" data-close>취소</button></div>`, el => { if (el.dataset.qok === undefined) return; try { localStorage.setItem('safety-hero-v1-prev', JSON.stringify(SH.G)); } catch (e) { } SH.SYS.resetQuests(); U.close(); U.toast('퀘스트·미션을 처음부터 다시 시작해요 (레벨·능력치 유지)'); });
    if (k === 'export') { SH.exportSave(); return U.toast('저장 파일을 내려받았어요'); }
    if (k === 'import') { const f = $('impFile'); f.value = ''; f.onchange = async () => { try { SH.importSave(await f.files[0].text()); SH.SYS.syncPushSoon(); SH.SYS.ensureDay(); SH.W.enter(SH.G.map, SH.G.pos); U.close(); U.toast('기록을 불러왔어요'); } catch (e) { U.toast(e.message || '불러오기 실패'); } }; return f.click(); }
    if (k === 'sync') { SH.SYS.syncPush(); return U.show(`<h2>기기 연결 코드</h2>${SH.SYS.NAY('clipboard', `내 코드는 <b style="font-size:1.3em;letter-spacing:2px">${SH.fmtSyncCode(g.sync)}</b> 예요.<br>다른 브라우저·휴대폰에서 게임 첫 화면의 <b>🔗 다른 기기 기록 연결</b>을 누르고 이 코드를 넣으면, 이 기록(Lv.${g.lv})으로 통일돼요. 그 뒤로는 어느 쪽에서 해도 더 많이 진행한 기록으로 자동으로 맞춰져요.`)}<p class="disc">코드는 비밀번호처럼 다른 사람에게 알려 주지 마세요. 기록은 랭킹과 같은 공개 중계 서버에 닉네임·게임 진행만 저장돼요.</p><div class="btns"><button class="btn" data-copy>코드 복사</button><button class="btn ghost" data-close>닫기</button></div>`, el => { if (el.dataset.copy !== undefined) { try { navigator.clipboard.writeText(SH.fmtSyncCode(g.sync)); U.toast('코드를 복사했어요'); } catch (e) { U.toast('코드를 직접 적어 주세요'); } } }); }
    if (k === 'name') return U.toast('닉네임은 바꿀 수 없어요');
    if (k === 'reset') return U.show(`<h2>기록 초기화</h2>${SH.SYS.NAY('surprise', '레벨·장비·퀘스트 기록이 모두 지워져요. 먼저 저장 파일을 내보내 두는 걸 추천해요. 정말 초기화할까요?')}<div class="btns"><button class="btn danger" data-ok>초기화</button><button class="btn ghost" data-close>취소</button></div>`, el => { if (el.dataset.ok === undefined) return; SH.resetSave(); location.reload(); });
  }
  U.txin = function (onDone) { // 기록 문자 붙여넣기 → 확인 → 이 기기 기록 교체(닉네임·연결 코드도 같이)
    U.show(`<h2>기록 문자 붙여넣기</h2>${SH.SYS.NAY('clipboard', '다른 기기에서 <b>설정 → 기록 문자로 보내기</b>로 만든 「SH2:…」 문자를 통째로 붙여넣으세요.')}<textarea id="txIn" class="txa" placeholder="SH2:..."></textarea><div class="btns"><button class="btn" data-go>확인</button><button class="btn ghost" data-close>취소</button></div>`, el => {
      if (el.dataset.go === undefined) return; SH.parseSaveText($('txIn').value).then(d => {
        const cur = SH.G; U.show(`<h2>이 기록으로 바꿀까요?</h2>${SH.SYS.NAY('heart', `받은 기록: <b>${esc(d.name)} · Lv.${d.lv}</b>${cur ? `<br>지금 이 기기: ${esc(cur.name)} · Lv.${cur.lv}` : ''}<br>바꾸면 이 기기도 같은 기록·같은 기기 연결 코드를 써요. 지금 기록은 「이전 기록 복구」용으로 한 번 백업돼요.`)}<div class="btns"><button class="btn" data-ok>바꾸기</button><button class="btn ghost" data-close>취소</button></div>`, el2 => {
          if (el2.dataset.ok === undefined) return; try { const old = localStorage.getItem('safety-hero-v1'); if (old) localStorage.setItem('safety-hero-v1-prev', old); } catch (e) { }
          SH.SYS.adopt(d, cur); U.close(); if (onDone) return onDone(SH.G); SH.SYS.ensureDay(); SH.W.enter(SH.G.map, SH.G.pos); U.hud(); U.toast(`Lv.${SH.G.lv} 기록으로 맞췄어요`); }); }, e => U.toast(e.message || '읽지 못했어요')); });
  };
  U.help = function () {
    U.show(`<h2>게임 방법</h2><div class="cols"><div class="col"><ul class="lesson"><li><b>이동</b>: 왼쪽 화면을 누르고 끌면 조이스틱 · PC는 WASD/방향키 · 화면을 톡 누르면 그곳까지 걸어가요</li><li><b>조사</b>: 오른쪽 아래 버튼 · PC는 E/스페이스</li><li><b>현장 순찰</b>: 구역에 들어가면 순찰 기록. 가까이 가면 숨은 위험요인이 드러나요 (매 근무일 위치가 바뀌어요)</li><li><b>위험요인</b>: 위험성평가 → 작업중지 판단 → 개선조치 → 조치 절차 → (잠시 후) 개선 완료 확인</li></ul></div><div class="col"><ul class="lesson"><li><b>공정 우선 선택</b>은 보상이 없어요. 안전이 먼저!</li><li><b>근로자 TBM</b>·<b>안전교육장</b>·<b>비상상황</b>으로도 성장해요</li><li><b>작업반장 위험성평가</b>(5문제 중 4개)를 통과하면 현장 정복, 다음 현장이 열려요</li><li><b>안전보건 상황실</b>에서 휴식·상점·일일 보고 · 보고하면 새 근무일이 시작돼요</li><li>숨은 <b>황금 나용이</b>를 찾아보세요!</li></ul></div></div><p class="disc">${esc(SH.CFG.disclaimer)}</p><div class="btns"><button class="btn" data-close>확인</button></div>`);
  };
  U.intro = function () {
    const pages = [
      ['wave', `안녕하세요 ${esc(SH.G.name)}님! 저는 나용이예요. 오늘부터 용인 현장의 <b>안전관리자</b>로 함께 일해요.`],
      ['clipboard', '현장을 <b>순찰</b>하며 숨은 <b>위험요인</b>을 찾고, 위험성평가와 작업중지 판단, 개선조치까지 직접 해 보세요.'],
      ['stop', '급할수록 돌아가요. <b>공정속도를 우선하는 선택에는 보상이 없어요.</b> 위험하면 멈출 수 있는 용기!'],
      ['megaphone', '근로자 TBM, 안전교육, 비상상황 대응으로 성장해서 <b>Safety Legend</b>에 도전해요. 먼저 녹색 안전통로를 따라 본부를 순찰해 볼까요?']];
    let i = 0; const r = () => U.show(`<h2>나용이의 안내 ${i + 1}/${pages.length}</h2>${SH.SYS.NAY(pages[i][0], pages[i][1])}<div class="btns"><button class="btn" data-n>${i < pages.length - 1 ? '다음' : '시작!'}</button></div>`, () => { i++; if (i < pages.length) r(); else { SH.G.intro = true; SH.save(); U.close(); } });
    r();
  };
})(window.SH);
