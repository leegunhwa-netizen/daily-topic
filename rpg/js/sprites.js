/* SAFETY HERO — sprites: 3D 캐릭터 스프라이트 불러오기·방향별 분리·배경 투명화
   - img/characters.png (3줄×4칸: 1줄 안전관리자, 2줄 근로자, 3줄 작업반장 / 칸: 정면·왼쪽·오른쪽·후면) 또는
   - img/player.png, img/worker.png, img/foreman.png (각 1줄×4칸) 를 넣으면 자동 적용
   - 이미지가 없거나 실패하면 null → art.js 의 대체 그래픽 사용 */
(function (SH) {
  'use strict';
  const DIRS = ['down', 'left', 'right', 'up'], ROLES = ['player', 'worker', 'foreman'];
  SH.SPR = {};

  /* 한 칸을 잘라 배경을 투명하게 하고, 캐릭터 영역만 남김 (발 = 아래쪽 끝) */
  function cut(img, sx, sy, sw, sh) {
    sx = Math.round(sx); sy = Math.round(sy); sw = Math.round(sw); sh = Math.round(sh);
    const c = document.createElement('canvas'); c.width = sw; c.height = sh; const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    const d = x.getImageData(0, 0, sw, sh), p = d.data, N = sw * sh;
    // 테두리가 이미 투명하면 배경 제거를 건너뜀
    let opaqueEdge = 0, edges = 0; const edge = [];
    for (let i = 0; i < sw; i++) edge.push(i, (sh - 1) * sw + i); for (let j = 0; j < sh; j++) edge.push(j * sw, j * sw + sw - 1);
    edge.forEach(k => { edges++; if (p[k * 4 + 3] > 200) opaqueEdge++; });
    if (opaqueEdge / edges > .5) {
      // 배경색 = 테두리 픽셀 평균
      let r = 0, g = 0, b = 0; edge.forEach(k => { r += p[k * 4]; g += p[k * 4 + 1]; b += p[k * 4 + 2]; }); r /= edges; g /= edges; b /= edges;
      const dist = k => Math.hypot(p[k * 4] - r, p[k * 4 + 1] - g, p[k * 4 + 2] - b);
      // 테두리에서 시작해 배경과 비슷한 색만 지움 (캐릭터 안쪽의 흰 안전모는 남음)
      const seen = new Uint8Array(N), q = []; const TOL = 34;
      edge.forEach(k => { if (!seen[k] && dist(k) < TOL) { seen[k] = 1; q.push(k); } });
      for (let h = 0; h < q.length; h++) { const k = q[h], i = k % sw, j = (k / sw) | 0;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= sw || nj >= sh) continue; const nk = nj * sw + ni; if (seen[nk]) continue; if (dist(nk) < TOL) { seen[nk] = 1; q.push(nk); } } }
      for (let k = 0; k < N; k++) if (seen[k]) p[k * 4 + 3] = 0;
      // 가장자리 부드럽게 (배경과 맞닿은 픽셀은 반투명)
      for (let k = 0; k < N; k++) { if (seen[k]) continue; const i = k % sw, j = (k / sw) | 0;
        if ((i > 0 && seen[k - 1]) || (i < sw - 1 && seen[k + 1]) || (j > 0 && seen[k - sw]) || (j < sh - 1 && seen[k + sw])) { const t = Math.min(1, dist(k) / 90); p[k * 4 + 3] = Math.round(p[k * 4 + 3] * (.35 + .65 * t)); } }
      // 바닥 그림자(배경보다 약간 어두운 회색)는 남지 않도록 아주 옅은 픽셀 제거
      x.putImageData(d, 0, 0);
    }
    // 캐릭터 영역 찾기
    const D = x.getImageData(0, 0, sw, sh).data; let x0 = sw, y0 = sh, x1 = -1, y1 = -1;
    for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) if (D[(j * sw + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    if (x1 < 0 || (x1 - x0) < 8 || (y1 - y0) < 8) return null;
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }
  function plain(img, sx, sy, sw, sh) { // 파일(file://)로 열어 픽셀을 읽을 수 없을 때: 분리된 투명 칸을 그대로 사용 (발 위치 = 칸 아래 8/256)
    const c = document.createElement('canvas'); c.width = Math.round(sw); c.height = Math.round(sh); c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height); c.padB = sh * 8 / 256; c.padT = sh * 10 / 256; return c; }
  function row(img, y, h) { const w = img.width / 4, set = {}; for (let i = 0; i < 4; i++) { let s; try { s = cut(img, i * w, y, w, h); } catch (e) { if (img.width / img.height > 3.5) s = plain(img, i * w, y, w, h); else throw e; } if (!s) return null; set[DIRS[i]] = s; } return set; }

  /* 공통 걷기 애니메이션 엔진 메타 (SET 09·10·11) + SET 12 나용이 */
  SH.SPRD = SH.SPRD || {}; Object.assign(SH.SPRD, {"walks": {"player": {"img": "assets/characters/player_walk", "fw": 176, "fh": 250, "foot": 244, "cols": 8, "rows": {"down": 0, "left": 1, "right": 2, "up": 3}, "speed": 128.0, "fps": 10.0, "src": "player_walk_set09.png", "frames": [[234, 238, 238, 237, 241, 235, 233, 225], [230, 235, 235, 235, 235, 232, 224, 235], [230, 231, 236, 228, 230, 234, 236, 231], [240, 241, 238, 239, 240, 236, 237, 233]], "idle": {"down": 4, "left": 7, "right": 7, "up": 5}}, "worker": {"img": "assets/characters/worker_walk", "fw": 176, "fh": 250, "foot": 244, "cols": 8, "rows": {"down": 0, "left": 1, "right": 2, "up": 3}, "speed": 42.0, "fps": 8.0, "src": "worker_walk_set10.png", "frames": [[241, 238, 238, 231, 241, 236, 238, 230], [233, 235, 237, 236, 237, 238, 228, 238], [235, 238, 239, 239, 237, 241, 238, 238], [239, 236, 238, 240, 239, 239, 239, 234]], "idle": {"down": 0, "left": 7, "right": 6, "up": 0}}, "foreman": {"img": "assets/characters/foreman_walk", "fw": 176, "fh": 250, "foot": 244, "cols": 8, "rows": {"down": 0, "left": 1, "right": 2, "up": 3}, "speed": 46.0, "fps": 8.0, "src": "foreman_walk_set11.png", "frames": [[238, 236, 240, 242, 243, 243, 242, 243], [231, 234, 236, 236, 237, 236, 230, 238], [233, 239, 240, 236, 237, 240, 240, 239], [244, 240, 241, 244, 243, 248, 239, 241]], "idle": {"down": 3, "left": 5, "right": 7, "up": 3}}}, "nayong": {"img": "assets/nayong/nayong_anim", "fw": 250, "fh": 250, "foot": 244, "cols": 6, "rows": {"idle": 0, "walk": 1, "warn": 2, "cheer": 3}, "fps": 8, "h": 221.0, "src": "nayong_animation_set12_sk.png", "noFlip": true}});
  /* SET 14~16 세트 복장 걷기(현장 순찰자·비상대응팀·스마트 안전) + SET 17 나용이 망토 갑옷 걷기 — 사용자 제공 이미지 */
  Object.assign(SH.SPRD.walks, {"set_patrol": {"img": "assets/characters/set_patrol_walk", "fw": 176, "fh": 250, "foot": 244, "cols": 8, "rows": {"down": 0, "left": 1, "right": 2, "up": 3}, "speed": 128.0, "fps": 10.0, "src": "set14_patrol_walk.png", "frames": [[239, 239, 239, 239, 239, 239, 239, 239], [233, 236, 239, 237, 234, 237, 229, 239], [236, 238, 239, 238, 238, 239, 239, 239], [239, 239, 239, 240, 240, 240, 239, 240]], "idle": {"down": 4, "left": 2, "right": 2, "up": 2}}, "set_rescue": {"img": "assets/characters/set_rescue_walk", "fw": 176, "fh": 250, "foot": 244, "cols": 8, "rows": {"down": 0, "left": 1, "right": 2, "up": 3}, "speed": 128.0, "fps": 10.0, "src": "set15_rescue_walk.png", "frames": [[239, 239, 238, 238, 238, 238, 238, 234], [235, 238, 238, 238, 237, 238, 238, 232], [237, 236, 235, 236, 238, 237, 236, 233], [239, 239, 237, 233, 238, 237, 237, 231]], "idle": {"down": 7, "left": 7, "right": 7, "up": 6}}, "set_smart": {"img": "assets/characters/set_smart_walk", "fw": 176, "fh": 250, "foot": 244, "cols": 8, "rows": {"down": 0, "left": 1, "right": 2, "up": 3}, "speed": 128.0, "fps": 10.0, "src": "set16_smart_walk.png", "frames": [[239, 239, 239, 239, 239, 239, 239, 239], [239, 238, 238, 232, 236, 234, 234, 231], [239, 239, 239, 239, 238, 237, 236, 233], [239, 239, 239, 239, 239, 239, 239, 239]], "idle": {"down": 2, "left": 7, "right": 7, "up": 3}}});
  SH.SPRD.nayMyth = {"img": "assets/nayong/nayong_myth_walk", "fw": 200, "fh": 250, "foot": 244, "cols": 8, "rows": {"down": 0, "left": 1, "right": 2, "up": 3}, "fps": 8.0, "src": "set17_nayong_myth_walk.png", "frames": [[222, 223, 222, 221, 222, 222, 219, 219], [222, 222, 220, 222, 222, 222, 220, 221], [223, 223, 218, 223, 223, 222, 222, 221], [218, 216, 216, 216, 215, 216, 215, 214]], "idle": {"down": 3, "left": 1, "right": 1, "up": 1}};
  SH.walkStep = function (o, moved, role) { // 실제 이동거리로 프레임 진행: 역할별 기본 속도에서 fps만큼 재생 (이동속도와 재생속도 분리)
    const WK = (SH.SPRD.walks || {})[role] || { speed: 128, fps: 10, cols: 8 }; o.wt = ((o.wt || 0) + moved * WK.fps / WK.speed) % (WK.cols || 8);
  };
  SH.loadSprites = async function () {
    { const NM = SH.SPRD.nayMyth; if (NM) SH.loadImageW('nayMyth', NM.img).then(im => { if (im && im.width >= NM.fw * NM.cols) SH.NAYM = Object.assign({ im, h: NM.frames.flat().reduce((a, b) => a + b, 0) / NM.frames.flat().length }, NM); }); }
    { const NY = SH.SPRD.nayong; if (NY) SH.loadImageW('nayAnim', NY.img).then(im => { if (im && im.width >= NY.fw * NY.cols) SH.NAYS = Object.assign({ im }, NY); }); }
    SH.WALKS = SH.WALKS || {}; Object.entries(SH.SPRD.walks || {}).forEach(([k, WK]) => SH.loadImageW('walk_' + k, WK.img).then(im => { if (im && im.width >= WK.fw * WK.cols) SH.WALKS[k] = Object.assign({ im, h: WK.frames.flat().reduce((a, b) => a + b, 0) / WK.frames.flat().length }, WK); }));
    // 1순위: 분리된 투명 PNG (img/player.png 등, tools/slice-sprites.py 로 생성)
    await Promise.all(ROLES.map(async r => {
      const im = await SH.loadImageW('spr_' + r, 'assets/characters/' + r); if (!im) return;
      try { if (im.width / im.height > 2.2) { const s = row(im, 0, im.height); if (s) SH.SPR[r] = s; } else { const s = cut(im, 0, 0, im.width, im.height); if (s) SH.SPR[r] = { down: s, left: s, right: s, up: s }; } } catch (e) { }
    }));
    // 2순위: 원본 시트 img/characters.png (3줄×4칸) 를 실행 중에 분리
    if (ROLES.some(r => !SH.SPR[r])) {
      const sheet = await SH.loadImage('charsheet', 'assets/characters/character_sprites.png');
      if (sheet && sheet.width > 64) { const h = sheet.height / 3; ROLES.forEach((r, i) => { if (SH.SPR[r]) return; try { const s = row(sheet, i * h, h); if (s) SH.SPR[r] = s; } catch (e) { } }); }
    }
    // 높이를 맞추기 위한 기준 (정면 이미지 높이)
    ROLES.forEach(r => { const s = SH.SPR[r]; if (s) s.h = s.down.height - (s.down.padB || 0) - (s.down.padT || 0); });
    return Object.keys(SH.SPR);
  };
  SH.SPR_cut = cut; // 테스트용
})(window.SH);
