/* ============================================================
   场景化背景音乐与音效 · Web Audio 程序化合成
   遵守自动播放限制：由用户主动开启；场景切换淡入淡出
   提供播放/暂停、静音、音量控制；无外部音频依赖
   ============================================================ */

(function (global) {
  'use strict';

  let ctx = null, master = null, delay = null, fb = null, wet = null;
  let sceneTimer = null, sceneStep = 0, curScene = null;
  let enabled = false, muted = false, volume = 0.55;

  // 各场景的音乐性格（音阶 / 速度 / 音色 / 混响）
  const SCENES = {
    prologue: { bpm: 48, notes:[220,261.63,329.63,392,440], wave:'sine', dur:6, gain:0.06, send:0.6 },
    zodiac:   { bpm: 60, notes:[261.63,329.63,392,493.88,523.25], wave:'triangle', dur:1.8, gain:0.05, send:0.4 },
    angel:    { bpm: 56, notes:[293.66,349.23,440,523.25,587.33], wave:'sine', dur:2.4, gain:0.055, send:0.5 },
    snow:     { bpm: 44, notes:[329.63,392,440,587.33], wave:'sine', dur:3.2, gain:0.045, send:0.7 },
    memory:   { bpm: 62, notes:[261.63,329.63,392,440,523.25], wave:'triangle', dur:2.0, gain:0.055, send:0.45 },
    spring:   { bpm: 68, notes:[293.66,369.99,440,554.37,587.33], wave:'triangle', dur:1.4, gain:0.06, send:0.4 },
    summer:   { bpm: 76, notes:[261.63,329.63,392,523.25,659.25], wave:'sine', dur:1.1, gain:0.06, send:0.35 },
    autumn:   { bpm: 60, notes:[220,261.63,329.63,392,440], wave:'triangle', dur:1.8, gain:0.06, send:0.42 },
    winter:   { bpm: 48, notes:[293.66,349.23,440,523.25,698.46], wave:'sine', dur:2.8, gain:0.05, send:0.65 },
    miracle:  { bpm: 72, notes:[261.63,329.63,392,523.25,659.25,783.99], wave:'triangle', dur:1.3, gain:0.065, send:0.5 },
    wish:     { bpm: 52, notes:[220,277.18,329.63,440,554.37], wave:'sine', dur:3.0, gain:0.05, send:0.7 },
    easter:   { bpm: 46, notes:[261.63,329.63,392,523.25], wave:'sine', dur:3.4, gain:0.045, send:0.6 }
  };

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

  function tick(scene) {
    if (!ctx || !enabled || muted) return;
    const t = ctx.currentTime + 0.05;
    const cfg = SCENES[scene] || SCENES.prologue;
    const f = cfg.notes[Math.floor(Math.random() * cfg.notes.length)];
    const mul = Math.random() < 0.3 ? 2 : 1;
    tone(f * mul, t, cfg.dur, cfg.gain, cfg.wave, cfg.send);
    if (Math.random() < 0.35) {
      tone(cfg.notes[0] / 2, t, cfg.dur * 1.3, cfg.gain * 0.7, 'sine', 0.2);
    }
  }

  function applyVolume() {
    if (!master || !ctx) return;
    const target = enabled && !muted ? Math.max(0.0001, volume) : 0.0001;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(target, ctx.currentTime, 0.6);
  }

  const Audio = {
    start(scene) {
      init();
      if (!ctx) return false;
      if (ctx.state === 'suspended') ctx.resume();
      enabled = true;
      muted = false;
      applyVolume();
      Audio.scene(scene || curScene || 'prologue');
      return true;
    },
    scene(name) {
      curScene = name;
      if (sceneTimer) clearInterval(sceneTimer);
      sceneStep = 0;
      if (!enabled) return;
      const cfg = SCENES[name] || SCENES.prologue;
      tick(name);
      sceneTimer = setInterval(() => tick(name), (60 / cfg.bpm) * 1000 * 2);
    },
    pause() {
      enabled = false;
      if (sceneTimer) clearInterval(sceneTimer);
      sceneTimer = null;
      applyVolume();
    },
    toggle() {
      if (enabled) Audio.pause();
      else Audio.start(curScene || 'prologue');
      return enabled;
    },
    setMuted(m) { muted = m; applyVolume(); },
    isMuted: () => muted,
    isEnabled: () => enabled,
    setVolume(v) { volume = Math.max(0, Math.min(1, v)); applyVolume(); },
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
