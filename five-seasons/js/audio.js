/* ============================================================
   场景化背景音乐与音效
   BGM：真实歌曲（HTMLAudioElement 循环播放 + 淡入淡出）
   音效：Web Audio 程序化合成（chime/mark/tick/snow/wish/open）
   遵守自动播放限制：由用户主动开启
   ============================================================ */

(function (global) {
  'use strict';

  let ctx = null, master = null, delay = null, fb = null, wet = null;
  let enabled = false, muted = false, volume = 0.55;
  let curScene = null;

  /* ---------- BGM：真实歌曲（按场景映射到 audio/*.mp3） ---------- */
  const TRACKS = {
    prologue:  'audio/prologue.mp3',     // 李健 · 贝加尔湖畔
    zodiac:    'audio/zodiac.mp3',       // 单依纯 · 星·Sailing
    angel:     'audio/angel.mp3',        // 卢广仲 · 几分之几
    snow:      'audio/snow.mp3',         // By2 · 我知道
    memory:    'audio/memory.mp3',       // 房东的猫 · 云烟成雨
    spring:    'audio/spring.mp3',       // 周杰伦 · 红尘客栈
    summer:    'audio/summer.mp3',       // 张惠妹 · 听海
    autumn:    'audio/autumn.mp3',       // 马也_Crabbit · 海屿你
    winter:    'audio/winter.mp3',       // 阿YueYue · 冬眠·2023
    miracle:   'audio/miracle.mp3',      // Einaudi · Experience
    wish:      'audio/wish.mp3',         // 薛之谦 · 演员
    easter:    'audio/easter.mp3',       // 海洋Bo · 普通人生
    starletter:'audio/starletter.mp3'    // 小霞&海洋Bo · 向云端
  };

  let bgm = null;
  let bgmFadeTimer = null;
  let curTrack = null;

  function applyBgmVolume() {
    if (!bgm) return;
    const target = enabled && !muted ? volume : 0;
    bgm.volume = Math.max(0, Math.min(1, target));
  }

  function fadeOutBgm(done) {
    if (!bgm) { if (done) done(); return; }
    const startVol = bgm.volume;
    const t0 = performance.now();
    clearInterval(bgmFadeTimer);
    bgmFadeTimer = setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / 600);
      bgm.volume = Math.max(0, startVol * (1 - p));
      if (p >= 1) {
        clearInterval(bgmFadeTimer);
        bgm.pause();
        if (done) done();
      }
    }, 30);
  }

  function playTrack(file) {
    if (!bgm) {
      bgm = document.createElement('audio');
      bgm.loop = true;
      bgm.preload = 'auto';
    }
    clearInterval(bgmFadeTimer);
    bgm.src = file;
    bgm.volume = 0;
    const p = bgm.play();
    if (p && p.catch) p.catch(() => {});
    const t0 = performance.now();
    bgmFadeTimer = setInterval(() => {
      const v = Math.min(1, (performance.now() - t0) / 1200);
      applyBgmVolume();
      if (v >= 1) clearInterval(bgmFadeTimer);
    }, 30);
    curTrack = file;
  }

  /* ---------- 音效：Web Audio 合成 ---------- */
  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);
    delay = ctx.createDelay(2.5);
    fb = ctx.createGain(); fb.gain.value = 0.4;
    wet = ctx.createGain(); wet.gain.value = 0.4;
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
  }

  function tone(freq, when, dur, gain, wave, send) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = wave || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + Math.min(0.4, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(master);
    if (send) { const s = ctx.createGain(); s.gain.value = send; g.connect(s); s.connect(delay); }
    o.start(when); o.stop(when + dur + 0.05);
  }

  function applyMaster() {
    if (!master || !ctx) return;
    const target = enabled && !muted ? Math.max(0.0001, volume * 0.8) : 0.0001;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(target, ctx.currentTime, 0.3);
  }

  const Audio = {
    start(scene) {
      init();
      enabled = true;
      muted = false;
      applyMaster();
      Audio.scene(scene || curScene || 'prologue');
      return true;
    },
    scene(name) {
      curScene = name;
      const file = TRACKS[name] || TRACKS.prologue;
      if (!enabled) return;
      if (curTrack === file && bgm && !bgm.paused) return; // 同一首不重播
      fadeOutBgm(() => playTrack(file));
    },
    pause() {
      enabled = false;
      clearInterval(bgmFadeTimer);
      if (bgm) bgm.pause();
      applyMaster();
    },
    toggle() {
      if (enabled) Audio.pause();
      else Audio.start(curScene || 'prologue');
      return enabled;
    },
    setMuted(m) { muted = m; applyBgmVolume(); applyMaster(); },
    isMuted: () => muted,
    isEnabled: () => enabled,
    setVolume(v) { volume = Math.max(0, Math.min(1, v)); applyBgmVolume(); applyMaster(); },
    getVolume: () => volume,
    currentScene: () => curScene,

    /* ---------- 音效 ---------- */
    sfx(kind) {
      init();
      if (!ctx || !enabled || muted) return;
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime;
      if (kind === 'chime') {
        [523.25, 659.25, 783.99].forEach((f, i) => tone(f, t + i * 0.08, 1.2, 0.09, 'sine', 0.5));
      } else if (kind === 'mark') {
        [440, 554.37, 659.25, 880].forEach((f, i) => tone(f, t + i * 0.1, 1.6, 0.1, 'triangle', 0.6));
      } else if (kind === 'tick') {
        tone(1600 + Math.random() * 300, t, 0.02, 0.02, 'square', 0);
      } else if (kind === 'snow') {
        tone(1760, t, 0.8, 0.04, 'sine', 0.7);
        tone(2093, t + 0.1, 0.9, 0.03, 'sine', 0.7);
      } else if (kind === 'wish') {
        [587.33, 739.99, 880, 1174.66].forEach((f, i) => tone(f, t + i * 0.12, 2.2, 0.08, 'sine', 0.7));
      } else if (kind === 'open') {
        tone(330, t, 0.5, 0.06, 'triangle', 0.4);
        tone(494, t + 0.12, 0.8, 0.06, 'sine', 0.5);
      }
    }
  };

  global.Audio = Audio;
})(window);
