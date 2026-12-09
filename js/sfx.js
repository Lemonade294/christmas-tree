/* ============================================================
   专属音效系统 · Web Audio 程序化合成（零外部音频文件）
   啪嗒（火漆印章）· 沙沙（信封纸张）· 八音盒滑音（换色）
   + 打字 tick · 许愿叮 · 叶子飘落
   ============================================================ */

(function (global) {
  'use strict';

  let ctx = null;
  let master = null;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }

  function resume() {
    init();
    if (ctx.state === 'suspended') ctx.resume();
  }

  // 白噪声缓冲
  function noiseBuffer(dur) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  // 单个振荡器音
  function tone(freq, when, dur, gain, wave, slideTo) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = wave || 'sine';
    o.frequency.setValueAtTime(freq, when);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, when + dur);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g);
    g.connect(master);
    o.start(when);
    o.stop(when + dur + 0.02);
  }

  /* ---------- 火漆印章：啪嗒 ---------- */
  function stamp() {
    resume();
    const t = ctx.currentTime;
    // 短促低频"啪"
    tone(180, t, 0.09, 0.5, 'sine', 60);
    // 高频"嗒"
    tone(900, t + 0.005, 0.05, 0.22, 'triangle', 300);
    // 一点噪声质感
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.06);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 2200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  /* ---------- 打开信封：沙沙（纸张摩擦） ---------- */
  function paper() {
    resume();
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.65);
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.12);
    g.gain.linearRampToValueAtTime(0.1, t + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  /* ---------- 切换颜色：八音盒滑音 ---------- */
  function colorSlide() {
    resume();
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((n, i) => {
      tone(n, t + i * 0.06, 0.5, 0.16, 'triangle', n * 1.005);
      tone(n * 2, t + i * 0.06, 0.35, 0.04, 'sine'); // 泛音
    });
  }

  /* ---------- 打字机 tick ---------- */
  let lastTick = 0;
  function tick() {
    resume();
    const t = ctx.currentTime;
    if (t - lastTick < 0.02) return; // 节流
    lastTick = t;
    tone(1800 + Math.random() * 400, t, 0.025, 0.035, 'square');
  }

  /* ---------- 许愿：叮 ---------- */
  function wish() {
    resume();
    const t = ctx.currentTime;
    [1318.5, 1760, 2093].forEach((n, i) => tone(n, t + i * 0.09, 0.9, 0.14, 'sine'));
  }

  /* ---------- 叶子飘落：轻柔 whoosh ---------- */
  function leaf() {
    resume();
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.9);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(900, t);
    f.frequency.exponentialRampToValueAtTime(2800, t + 0.9);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
    tone(880, t + 0.3, 0.6, 0.06, 'sine', 1320);
  }

  global.SFX = { stamp, paper, colorSlide, tick, wish, leaf, resume };
})(window);
