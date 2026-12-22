/* SAFETY HERO — main: 시작 화면·게임 루프·키 입력·전체화면 */
(function (SH) {
  'use strict';
  const { $, esc } = SH;
  let running = false, last = 0, saveAcc = 0, hudAcc = 0, tickAcc = 0;
  SH.touch = matchMedia('(pointer:coarse)').matches;
  SH.inGame = () => running;
  SH.TEST = new URLSearchParams(location.search).has('test');

  SH.fullscreen = async function () {
    try { const el = document.documentElement; if (!document.fullscreenElement) await (el.requestFullscreen || el.webkitRequestFullscreen).call(el); } catch (e) { }
    try { await screen.orientation.lock('landscape'); } catch (e) { }
    setTimeout(resize, 300);
  };
  function resize() { if (running) SH.W.resize(); }
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 300));

  SH.onKey = function (e) {
    if (!running) return;
    if (SH.UI.isOpen()) { if (e.code === 'Escape') { const x = $('dlgBody').querySelector('[data-close]'); if (x) SH.UI.close(); } return; }
    if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); act(); }
    else if (e.code === 'KeyM' || e.code === 'Escape' || e.code === 'Tab') { e.preventDefault(); SH.UI.menu(); }
    else if (e.code === 'KeyI') SH.UI.menu('bag');
    else if (e.code === 'KeyQ') SH.UI.menu('quest');
    else if (e.code === 'KeyC') SH.UI.menu('stats');
  };
  function act() { SH.unlockAudio(); if (SH.W.target) SH.SYS.interact(SH.W.target); else SH.UI.toast(SH.TEST ? '주변에 조사할 것이 없어요' : '주변에 조사할 것이 없어요. 가까이 다가가 보세요'); }

  /* ---------- 시작 ---------- */
  async function boot() {
    try { await SH.loadData(); } catch (e) { $('title').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
    await Promise.all([SH.loadImageW('hub', 'img/map_hub'), SH.loadImage('token', 'img/nayongi-token.jpg'), SH.loadImage('logo', 'img/logo.png'),
      SH.loadImage('nayFull', 'assets/nayong/normal.png'), SH.loadSprites()]);
    document.title = SH.CFG.title;
    SH.UI.init(); SH.W.bindJoystick($('joy'));
    titleScreen();
  }
  function titleScreen() {
    const g = SH.load(); $('title').classList.add('on'); $('game').classList.remove('on');
    $('tDisc').textContent = SH.CFG.disclaimer + (SH.damaged ? ' ※ 이 기기의 저장 데이터가 손상돼 따로 백업해 두었어요.' : '');
    const box = $('tBox');
    if (g) box.innerHTML = `<p class="cont"><b>${esc(g.name)}</b> · Lv.${g.lv} ${esc(SH.title(g.lv))}${g.migrated ? '<br><small>이전 「안전관리자 키우기」 기록을 이어받았어요</small>' : ''}</p><button class="btn big" id="tGo">이어하기</button><button class="btn ghost sm" id="tNew">새로 시작</button>`;
    else { const L = SH.lockedName(); box.innerHTML = L ? `<p class="cont">닉네임 <b>${esc(L.name)}</b> (변경 불가)</p><input id="tName" maxlength="10" value="${esc(L.name)}" disabled><button class="btn big" id="tGo">게임 시작</button>` : `<input id="tName" maxlength="10" placeholder="닉네임 (실명 대신 별명 권장)"><p class="cont"><small>⚠ 닉네임은 한 번 정하면 바꿀 수 없고, 직원 랭킹에 자동으로 공유돼요.</small></p><button class="btn big" id="tGo">게임 시작</button>`; }
    { const ua = navigator.userAgent, inApp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(ua); // 앱 안 브라우저는 기록이 따로 저장됨
      if (inApp) { box.insertAdjacentHTML('afterbegin', `<p class="inapp">⚠️ 카카오톡 등 <b>앱 안에서 열면 기록이 따로 저장</b>돼요. 평소 쓰는 브라우저(삼성 인터넷·크롬)에서 이어하세요.<br><button class="btn sm" id="tExt">기본 브라우저로 열기</button></p>`);
        $('tExt').onclick = () => { const u = location.href; if (/KAKAOTALK/i.test(ua)) location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u); else if (/Android/i.test(ua)) location.href = 'intent://' + u.replace(/^https?:\/\//, '') + '#Intent;scheme=https;end'; else flash('브라우저 메뉴의 「다른 브라우저로 열기」를 눌러 주세요'); }; } }
    { const TN = { basic: '입문', prac: '실무', senior: '숙련', expert: '전문' }, OLD = { easy: 'basic', normal: 'prac', hard: 'senior' };
      let cur = (g && g.loot && (OLD[g.loot.diff] || g.loot.diff)) || (() => { try { return localStorage.getItem('safety-hero-tier'); } catch (e) { return null; } })() || 'prac'; if (!TN[cur]) cur = 'prac';
      $('tGo').insertAdjacentHTML('beforebegin', `<p class="cont"><small>실무 역량 수준 (게임 중 메뉴 → 도전 탭에서도 바꿀 수 있어요)</small></p><div class="tsel" id="tTier">${Object.entries(TN).map(([k, v]) => `<button type="button" data-t="${k}" class="${k === cur ? 'on' : ''}">${v}</button>`).join('')}</div>`);
      $('tTier').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; cur = b.dataset.t; $('tTier').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); try { localStorage.setItem('safety-hero-tier', cur); } catch (e2) { } };
      box._tier = () => cur; }
    $('tGo').onclick = () => {
      let G = g; if (!G) { const n = ($('tName').value || '').trim().slice(0, 10); if (!n) { $('tName').focus(); $('tName').classList.add('shake'); setTimeout(() => $('tName').classList.remove('shake'), 400); return; } G = SH.newSave(n); }
      if (box._tier) { G.loot = G.loot && typeof G.loot === 'object' ? G.loot : {}; G.loot.diff = box._tier(); }
      start(G);
    };
    box.insertAdjacentHTML('beforeend', `<button class="btn ghost sm" id="tLink">🔗 다른 기기 기록 연결</button>`);
    $('tLink').onclick = () => linkScreen(g);
    if (g && !titleSynced) { titleSynced = true; (async () => { // 다른 브라우저에서 더 진행했으면 그 기록으로 통일
      try { const d = await SH.SYS.syncFetch(g.sync); if ($('title').classList.contains('on') && !SH.G) { if (d && SH.newer(d, g)) { SH.SYS.adopt(d, g); SH.G = null; titleScreen(); flash(`다른 기기의 최신 기록(Lv.${d.lv})으로 맞췄어요`); } } } catch (e) { } })(); }
    const nw = $('tNew'); if (nw) nw.onclick = () => { box.innerHTML = `<p class="cont">새로 시작하면 이 기기의 기록이 지워져요.</p>${SH.lockedName() ? `<p class="cont">닉네임 <b>${esc(SH.lockedName().name)}</b>은(는) 그대로 유지돼요.</p><input id="tName" maxlength="10" value="${esc(SH.lockedName().name)}" disabled>` : '<input id="tName" maxlength="10" placeholder="이름(닉네임)">'}<button class="btn big danger" id="tGo2">새로 시작</button><button class="btn ghost sm" id="tBack">취소</button>`; $('tBack').onclick = titleScreen; $('tGo2').onclick = () => { const n = ($('tName').value || '').trim().slice(0, 10); if (!n) return; SH.resetSave(); start(SH.newSave(n)); }; };
  }
  let titleSynced = false;
  function flash(t) { const p = document.createElement('p'); p.className = 'cont'; p.innerHTML = `<small>✅ ${esc(t)}</small>`; $('tBox').prepend(p); }
  /* 다른 기기(브라우저)의 연결 코드를 넣어 같은 기록으로 통일 */
  function linkScreen(g) {
    const box = $('tBox');
    box.innerHTML = `<p class="cont">레벨을 맞출 <b>다른 기기</b>에서 게임 ☰ 메뉴 → 설정 → <b>기기 연결 코드</b>(8자리)를 확인해 입력하세요.</p><input id="tCode" maxlength="9" placeholder="예: AB3D-7KQ2" autocomplete="off" autocapitalize="characters"><button class="btn big" id="tFind">기록 찾기</button><button class="btn ghost sm" id="tTxt">📋 기록 문자 붙여넣기 (서버 연결이 안 될 때)</button><button class="btn ghost sm" id="tBack">취소</button>`;
    $('tBack').onclick = titleScreen;
    $('tTxt').onclick = () => { const D = $('dlg'); document.body.appendChild(D); D.classList.add('front'); SH.UI.txin(() => { $('game').appendChild(D); D.classList.remove('front'); const lv = SH.G.lv; SH.G = null; titleSynced = true; titleScreen(); flash(`Lv.${lv} 기록으로 맞췄어요`); }); };
    $('tFind').onclick = async () => {
      const code = SH.normSyncCode($('tCode').value); if (code.length !== 8) { $('tCode').classList.add('shake'); setTimeout(() => $('tCode').classList.remove('shake'), 400); return; }
      if (g && code === g.sync) { flash('이 기기의 코드예요. 다른 기기의 코드를 넣어 주세요'); return; }
      $('tFind').disabled = true; $('tFind').textContent = '찾는 중…';
      let d = null; try { d = await SH.SYS.syncFetch(code); } catch (e) { }
      if (!d) { $('tFind').disabled = false; $('tFind').textContent = '기록 찾기'; flash('기록을 찾지 못했어요. 코드와 인터넷 연결을 확인하고, 그 기기에서 게임을 한 번 열어 주세요'); return; }
      box.innerHTML = `<p class="cont">찾은 기록: <b>${esc(d.name)}</b> · Lv.${d.lv} ${esc(SH.title(d.lv))}</p>${g ? `<p class="cont"><small>이 기기 기록(${esc(g.name)} · Lv.${g.lv})은 찾은 기록으로 바뀌어요. 이후 두 기기는 항상 같은 레벨로 맞춰져요.</small></p>` : '<p class="cont"><small>이후 두 기기는 항상 같은 레벨로 맞춰져요.</small></p>'}<button class="btn big" id="tAdopt">이 기록으로 통일</button><button class="btn ghost sm" id="tBack">취소</button>`;
      $('tBack').onclick = titleScreen;
      $('tAdopt').onclick = () => { SH.SYS.adopt(d, g); SH.G = null; titleSynced = true; titleScreen(); flash(`Lv.${d.lv} 기록으로 통일했어요`); };
    };
  }
  function start(G) {
    { const D = $('dlg'); if (D.parentNode !== $('game')) { $('game').appendChild(D); D.classList.remove('front'); } }
    SH.lockName(G); SH.G = G; SH.unlockAudio(); if (SH.touch) SH.fullscreen();
    $('title').classList.remove('on'); $('game').classList.add('on');
    SH.SYS.init(); G.focus = Math.min(Math.max(G.focus, 0), SH.maxFocus());
    if (!SH.MAPS[G.map] || !SH.SYS.canEnter(G.map)) { G.map = 'hub'; G.pos = null; }
    SH.W.zoomMul = G.settings.zoom || 1; SH.W.resize(); SH.W.enter(G.map, G.pos); SH.save(); running = true; SH.UI.hud(); SH.bgm(G.settings.bgm); SH.SYS.rankPush();
    if (G.migrated) { delete G.migrated; SH.save(); }
    SH.EV.next = 90; SH.CT.checkJob();
    if (!G.intro) SH.UI.intro();
    syncGame();
    last = performance.now(); requestAnimationFrame(loop);
    if (SH.TEST) window.__sh = SH;
  }
  function loop(now) {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    SH.W.update(dt, now); SH.W.render(now);
    tickAcc += dt; if (tickAcc > .5) { tickAcc = 0; SH.SYS.tick(); SH.SYS.emergencyTick(.5); SH.CT.eventTick(.5); if (SH.G.day !== SH.today()) { SH.SYS.ensureDay(); SH.W.refresh(); } }
    hudAcc += dt; if (hudAcc > .25) { hudAcc = 0; SH.UI.hud(); }
    saveAcc += dt; if (saveAcc > 3) { saveAcc = 0; SH.G.pos = { x: SH.P.x, y: SH.P.y }; SH.save(); }
    requestAnimationFrame(loop);
  }
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => { if (!SH.G) return;
    if (document.hidden) hiddenAt = Date.now(); else if (hiddenAt) { const d = Date.now() - hiddenAt; hiddenAt = 0; if (SH.EM) SH.EM.end += d; for (const m in SH.G.hz) SH.G.hz[m].forEach(h => { if (h.st === 'fixing') h.until += d; }); } // 탭 비활성 = 일시정지
    if (document.hidden) { SH.G.pos = { x: SH.P.x, y: SH.P.y }; SH.save(); SH.bgm(false); if (running) SH.SYS.syncPush(); } else if (running) { SH.bgm(SH.G.settings.bgm); last = performance.now(); syncGame(); } });
  /* 게임 중: 다른 기기에서 더 진행한 기록이 있으면 그 기록으로 맞춤 */
  async function syncGame() { const g = await SH.SYS.syncCheck(); if (!g || !running) return; SH.SYS.ensureDay(); if (!SH.MAPS[g.map] || !SH.SYS.canEnter(g.map)) { g.map = 'hub'; g.pos = null; } SH.W.enter(g.map, g.pos); SH.UI.close(); SH.UI.hud(); SH.UI.toast(`다른 기기의 최신 기록(Lv.${g.lv})으로 맞췄어요`); }

  /* ---------- 버튼 ---------- */
  addEventListener('DOMContentLoaded', () => {
    $('btnAct').addEventListener('click', act);
    $('btnMenu').addEventListener('click', () => { SH.unlockAudio(); SH.UI.menu(); });
    $('btnDrink').addEventListener('click', () => SH.SYS.drink());
    $('btnFull').addEventListener('click', SH.fullscreen);
    $('btnHelp').addEventListener('click', () => SH.UI.help());
    $('rotGo').addEventListener('click', SH.fullscreen);
    $('tracker').addEventListener('click', e => { if (e.target.id === 'tqFold') { SH.G.settings.qFold = !SH.G.settings.qFold; SH.save(); SH.UI.hud(); } });
    $('mmHead').addEventListener('click', () => { const s = SH.G.settings; s.mm = { n: 'l', l: 's', s: 'n' }[s.mm || 'n']; SH.save(); SH.UI.hud(); setTimeout(() => SH.W.resize(), 50); });
    $('qTog').addEventListener('click', () => $('quick').classList.toggle('open'));
    $('qBar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const q = b.dataset.q; $('quick').classList.remove('open');
      if (q === 'drink') SH.SYS.drink(); else if (q === 'zoom') { const s = SH.G.settings; s.zoom = { 1: 1.2, 1.2: .85, .85: 1 }[s.zoom || 1] || 1; SH.W.zoomMul = s.zoom; SH.W.resize(); SH.save(); SH.UI.toast('화면 배율 ' + Math.round(s.zoom * 100) + '%'); } else SH.UI.menu(q); });
    $('cv').addEventListener('click', e => { if (running && !SH.UI.isOpen()) SH.W.tapAt(e.clientX, e.clientY); });
    boot();
  });
})(window.SH);
