/* SAFETY HERO — audio: 효과음·배경음 (파일 없이 WebAudio로 합성) */
(function (SH) {
  'use strict';
  let ctx = null, master = null, bgmGain = null, bgmTimer = null, step = 0;
  const on = k => SH.G ? SH.G.settings[k] !== false : true;
  function ac() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = .5; master.connect(ctx.destination); bgmGain = ctx.createGain(); bgmGain.gain.value = .12; bgmGain.connect(master); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(f, t0, d, type = 'square', vol = .25, out) {
    const c = ac(); if (!c) return; const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + d);
    o.connect(g); g.connect(out || master); o.start(t0); o.stop(t0 + d + .02);
  }
  const SFX = {
    step: [[220, 0, .04, 'triangle', .05]],
    ok: [[660, 0, .08], [880, .08, .12]],
    bad: [[220, 0, .15, 'sawtooth', .2], [165, .12, .2, 'sawtooth', .2]],
    find: [[520, 0, .06, 'triangle'], [780, .06, .1, 'triangle']],
    level: [[523, 0, .1], [659, .1, .1], [784, .2, .1], [1046, .3, .25]],
    coin: [[988, 0, .05], [1318, .05, .12]],
    alarm: [[880, 0, .18, 'sawtooth', .22], [660, .2, .18, 'sawtooth', .22], [880, .4, .18, 'sawtooth', .22], [660, .6, .18, 'sawtooth', .22]],
    open: [[440, 0, .05, 'triangle'], [660, .05, .07, 'triangle']],
    gold: [[784, 0, .08], [988, .08, .08], [1318, .16, .08], [1568, .24, .3]]
  };
  SH.sfx = function (name) { if (!on('sfx')) return; const c = ac(); if (!c) return; const t = c.currentTime; (SFX[name] || []).forEach(([f, s, d, ty, v]) => tone(f, t + s, d, ty, v)); };
  /* 배경음: 짧은 8비트 루프 */
  const MEL = [523, 0, 659, 0, 784, 659, 587, 0, 523, 0, 587, 659, 523, 0, 440, 0, 494, 0, 587, 0, 698, 587, 523, 0, 494, 0, 523, 587, 494, 0, 392, 0];
  const BASS = [131, 131, 165, 165, 175, 175, 196, 196];
  SH.bgm = function (play) {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    if (!play || !on('bgm')) return; const c = ac(); if (!c) return;
    bgmTimer = setInterval(() => {
      if (document.hidden) return; const t = c.currentTime + .02, n = MEL[step % MEL.length];
      if (n) tone(n, t, .16, 'square', .22, bgmGain);
      if (step % 4 === 0) tone(BASS[(step / 4) % BASS.length], t, .3, 'triangle', .5, bgmGain);
      step++;
    }, 180);
  };
  SH.unlockAudio = () => ac();
})(window.SH);
