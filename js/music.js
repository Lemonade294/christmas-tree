/* ============================================================
   花语 BGM 引擎 · Web Audio 程序化合成
   无文件时的程序化合成兜底（风信子）：每段音乐风格与花语契合
   ------------------------------------------------------------
   薰衣草 → 暮色氛围长音（等待的宁静）
   雏  菊 → 八音盒（暗恋的轻快心跳）
   玫  瑰 → 圆舞曲（爱的三拍子）
   向日葵 → 暖阳拨弦（沉默而温暖的守望）
   樱  花 → 风铃（都节音阶的物哀）
   勿忘我 → 空灵钟声（记忆的回响）
   满天星 → 星光闪烁（配角也发光）
   山  茶 → 竖琴琶音（古典的优雅）
   风信子 → 上行渐强琶音（重生的力量）
   铃  兰 → 钢片琴舞曲（幸福归来）
   ============================================================ */

(function (global) {
  'use strict';

  let ctx = null;
  let master = null;
  let delayNode = null;
  let feedback = null;
  let wet = null;
  let timer = null;
  let step = 0;
  let curKey = null;

  const semi2freq = (base, semi) => base * Math.pow(2, semi / 12);

  /* ---------- 音符：振荡器 + 包络 + 可选泛音/滤波/延迟发送 ---------- */
  function note(freq, when, dur, gain, wave, attack, opts) {
    opts = opts || {};
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    let head = g;
    if (opts.filter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = opts.filter;
      f.Q.value = opts.q || 0.8;
      g.connect(f);
      head = f;
    }
    head.connect(master);
    if (opts.send) {
      const s = ctx.createGain();
      s.gain.value = opts.send;
      head.connect(s);
      s.connect(delayNode);
    }

    const play = (mul, amp) => {
      const o = ctx.createOscillator();
      o.type = wave;
      o.frequency.value = freq * mul;
      if (opts.detune) o.detune.value = opts.detune * (mul > 1 ? -1 : 1);
      const og = ctx.createGain();
      og.gain.value = amp;
      o.connect(og);
      og.connect(g);
      o.start(when);
      o.stop(when + dur + 0.1);
    };
    play(1, 1);
    if (opts.partial2) play(2, opts.partial2);   // 第二泛音 → 钢片琴/八音盒质感

    // 颤音
    if (opts.vibrato) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = opts.vibrato[0];
      lg.gain.value = opts.vibrato[1];
      lfo.connect(lg);
      // 连到所有已建振荡器的 frequency —— 简化：连到主 g 前 o 的 detune 不易取，
      // 此处用 master 级 LFO 代替：对 note 单独略过（成本高）。
      lfo.start(when); lfo.stop(when + dur + 0.1);
    }
  }

  /* ---------- 空灵钟声（FM 合成）---------- */
  function bell(freq, when, dur, gain, sendAmp) {
    const car = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const mg = ctx.createGain();
    const g = ctx.createGain();
    car.type = 'sine';
    mod.type = 'sine';
    car.frequency.value = freq;
    mod.frequency.value = freq * 2.76;
    mg.gain.setValueAtTime(freq * 1.8, when);
    mg.gain.exponentialRampToValueAtTime(1, when + dur * 0.55);
    mod.connect(mg);
    mg.connect(car.frequency);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    car.connect(g);
    g.connect(master);
    if (sendAmp) {
      const s = ctx.createGain();
      s.gain.value = sendAmp;
      g.connect(s);
      s.connect(delayNode);
    }
    car.start(when); car.stop(when + dur + 0.1);
    mod.start(when); mod.stop(when + dur + 0.1);
  }

  /* ---------- 十种风格 ---------- */
  let walk = 2;          // 旋律随机游走指针（共享状态）
  const STYLES = {

    /* 薰衣草 · 暮色氛围：小调五声，长音和弦缓缓铺开 */
    lavender: {
      stepMs: 1400,
      gen(i, t) {
        if (i % 6 !== 0) return;
        const scale = [0, 3, 5, 7, 10, 12];
        const root = scale[Math.floor(i / 6) % scale.length];
        [0, 7, 12, 15].forEach((s, k) => {
          note(semi2freq(220, root + s), t + k * 0.18, 7.5, 0.075, 'sine', 1.8, { send: 0.5 });
        });
      },
      fx: { delayTime: 0.66, feedback: 0.52, wet: 0.5 }
    },

    /* 雏菊 · 八音盒：大调五声，轻快跳音 + 偶发高八度 */
    daisy: {
      stepMs: 280,
      gen(i, t) {
        if (Math.random() < 0.22) return;
        walk += [1, 1, 2, -1, -2, 3][Math.floor(Math.random() * 6)];
        walk = Math.max(0, Math.min(9, walk));
        const scale = [0, 2, 4, 7, 9];
        let semi = scale[walk % 5] + 12 * Math.floor(walk / 5);
        if (Math.random() < 0.1) semi += 12;
        note(semi2freq(523.25, semi), t, 0.85, 0.16, 'triangle', 0.004,
          { send: 0.32, partial2: 0.3 });
      },
      fx: { delayTime: 0.34, feedback: 0.34, wet: 0.32 }
    },

    /* 玫瑰 · 圆舞曲：3/4 拍，小调浪漫和弦推进 */
    rose: {
      stepMs: 340,
      gen(i, t) {
        const beat = i % 3;
        const bar = Math.floor(i / 3) % 4;
        const prog = [0, 8, 3, 10][bar];              // i - VI - III+ - VII
        if (beat === 0) {
          note(semi2freq(146.83, prog), t, 1.05, 0.24, 'sawtooth', 0.02,
            { filter: 720, q: 1.2, send: 0.25 });
          note(semi2freq(73.42, prog), t, 1.05, 0.16, 'triangle', 0.02, {});
        } else {
          [0, 7, 15].forEach(s => {
            note(semi2freq(293.66, prog + s), t, 0.5, 0.07, 'sawtooth', 0.012,
              { filter: 1500, send: 0.3 });
          });
        }
      },
      fx: { delayTime: 0.4, feedback: 0.3, wet: 0.3 }
    },

    /* 向日葵 · 暖阳拨弦：大调琶音，短促圆润 */
    sunflower: {
      stepMs: 300,
      gen(i, t) {
        const arp = [0, 4, 7, 12, 14, 12, 7, 4];
        const semi = arp[i % 8] + 12 * (Math.floor(i / 8) % 2);
        note(semi2freq(293.66, semi), t, 0.55, 0.17, 'triangle', 0.003,
          { send: 0.4, partial2: 0.12 });
      },
      fx: { delayTime: 0.45, feedback: 0.38, wet: 0.4 }
    },

    /* 樱花 · 风铃：都节音阶（0,1,5,7,8），稀疏物哀 */
    sakura: {
      stepMs: 520,
      gen(i, t) {
        if (Math.random() < 0.38) return;
        const scale = [0, 1, 5, 7, 8, 12, 13];
        const semi = scale[Math.floor(Math.random() * scale.length)];
        note(semi2freq(659.25, semi), t, 1.6, 0.15, 'sine', 0.003,
          { send: 0.85, partial2: 0.22 });
      },
      fx: { delayTime: 0.62, feedback: 0.55, wet: 0.6 }
    },

    /* 勿忘我 · 空灵钟声：FM 钟音，间隔悠长 */
    forgetme: {
      stepMs: 1300,
      gen(i, t) {
        if (i % 2 !== 0) return;
        const scale = [0, 3, 7, 10, 12, 15];
        const semi = scale[(Math.floor(i / 2) * 2 + 1) % scale.length];
        bell(semi2freq(220, semi), t, 4.2, 0.2, 0.8);
        if (i % 6 === 0) bell(semi2freq(110, 0), t + 0.05, 5.5, 0.1, 0.5);
      },
      fx: { delayTime: 0.78, feedback: 0.6, wet: 0.65 }
    },

    /* 满天星 · 星光闪烁：高音区随机细语 */
    babysbreath: {
      stepMs: 240,
      gen(i, t) {
        if (Math.random() < 0.3) return;
        const scale = [0, 2, 4, 7, 9, 12];
        const semi = 24 + scale[Math.floor(Math.random() * scale.length)];
        note(semi2freq(261.63, semi), t, 1.1, 0.085, 'sine', 0.002,
          { send: 0.7, detune: 7 });
        if (Math.random() < 0.25) {
          note(semi2freq(261.63, semi + 7), t + 0.09, 1.1, 0.06, 'sine', 0.002,
            { send: 0.7, detune: -6 });
        }
      },
      fx: { delayTime: 0.52, feedback: 0.48, wet: 0.55 }
    },

    /* 山茶 · 竖琴琶音：大调上下行连奏 */
    camellia: {
      stepMs: 220,
      gen(i, t) {
        const arp = [0, 2, 4, 7, 9, 12, 14, 12, 9, 7, 4, 2];
        const semi = arp[i % 12];
        note(semi2freq(261.63, semi), t, 1.15, 0.13, 'triangle', 0.014,
          { send: 0.5, partial2: 0.1 });
      },
      fx: { delayTime: 0.48, feedback: 0.42, wet: 0.45 }
    },

    /* 风信子 · 上行渐强：锯齿琶音，一轮比一轮亮 */
    hyacinth: {
      stepMs: 210,
      gen(i, t) {
        const arp = [0, 3, 7, 10, 12, 15, 19];
        const cyc = Math.floor(i / 14) % 3;
        const semi = arp[i % 7];
        const gain = 0.06 + cyc * 0.05;
        note(semi2freq(174.61, semi), t, 0.7, gain, 'sawtooth', 0.01,
          { filter: 900 + cyc * 900, q: 1.4, send: 0.4 });
        if (i % 14 === 0) {
          note(semi2freq(87.31, 0), t, 3.0, 0.12, 'sine', 0.05, {});
        }
      },
      fx: { delayTime: 0.36, feedback: 0.4, wet: 0.4 }
    },

    /* 铃兰 · 钢片琴舞曲：6/8 轻快，固定乐句循环 */
    lilyofvalley: {
      stepMs: 230,
      gen(i, t) {
        const melody = [0, 4, 7, 12, 9, 7, 4, 2, 0, 4, 7, 12, 14, 12, 7, 4];
        const beat = i % 6;
        const semi = melody[i % 16];
        if (beat === 0 || beat === 3) {
          note(semi2freq(130.81, semi % 7), t, 0.8, 0.13, 'sine', 0.004,
            { send: 0.2 });
        }
        note(semi2freq(523.25, semi), t, 0.5, 0.15, 'sine', 0.002,
          { send: 0.42, partial2: 0.35 });
        if (i % 6 === 0) note(semi2freq(261.63, semi), t, 0.6, 0.08, 'sine', 0.002, {});
      },
      fx: { delayTime: 0.3, feedback: 0.32, wet: 0.35 }
    }
  };

  /* ---------- 初始化音频图 ---------- */
  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    delayNode = ctx.createDelay(2.2);
    feedback = ctx.createGain();
    wet = ctx.createGain();
    delayNode.connect(feedback);
    feedback.connect(delayNode);
    delayNode.connect(wet);
    wet.connect(master);
  }

  function setFx(style) {
    const fx = style.fx || {};
    delayNode.delayTime.value = fx.delayTime || 0.4;
    feedback.gain.value = fx.feedback || 0.35;
    wet.gain.value = fx.wet || 0.4;
  }

  function tick(style) {
    const t = ctx.currentTime + 0.06;
    style.gen(step, t);
    step++;
  }

  /* ---------- 真实音频（MP3）播放 ---------- */
  let audio = null;
  let audioFadeTimer = null;

  function stopAudio(fadeSec) {
    if (!audio) return;
    const fade = fadeSec || 0.6;
    const startVol = audio.volume;
    const t0 = performance.now();
    clearInterval(audioFadeTimer);
    audioFadeTimer = setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / (fade * 1000));
      audio.volume = Math.max(0, startVol * (1 - p));
      if (p >= 1) {
        clearInterval(audioFadeTimer);
        audio.pause();
        audio.currentTime = 0;
      }
    }, 30);
  }

  function playAudio(file) {
    if (!audio) {
      audio = new Audio();
      audio.loop = true;
      audio.preload = 'auto';
    }
    clearInterval(audioFadeTimer);
    audio.src = file;
    audio.volume = 0;
    const p = audio.play();
    if (p && p.catch) p.catch(() => {}); // 自动播放策略兜底
    const t0 = performance.now();
    audioFadeTimer = setInterval(() => {
      const v = Math.min(1, (performance.now() - t0) / 1400);
      audio.volume = v * 0.9;
      if (v >= 1) clearInterval(audioFadeTimer);
    }, 30);
  }

  /* ---------- 对外接口 ---------- */
  // play(key, file) —— file 存在则播放真实歌曲，否则回退到程序化合成
  function play(key, file) {
    if (curKey === key && (timer || audio)) return;
    // 先停掉旧的
    if (timer) { clearInterval(timer); timer = null; }
    stopAudio(0.5);
    curKey = key;

    if (file) {
      playAudio(file);
      return;
    }

    // 程序化合成 fallback（风信子尚无音频文件）
    init();
    if (ctx.state === 'suspended') ctx.resume();
    const style = STYLES[key];
    if (!style) { curKey = null; return; }
    setFx(style);
    step = 0;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.linearRampToValueAtTime(0.9, now + 1.4);
    tick(style);
    timer = setInterval(() => tick(style), style.stepMs);
  }

  function stop(fadeSec) {
    if (timer) { clearInterval(timer); timer = null; }
    stopAudio(fadeSec);
    if (!ctx) { curKey = null; return; }
    const fade = fadeSec || 1.0;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.linearRampToValueAtTime(0.0001, now + fade);
    curKey = null;
    setTimeout(() => {
      if (!timer && master) master.gain.value = 0.9;
    }, fade * 1000 + 150);
  }

  function isPlaying(key) {
    return (!!timer || !!(audio && !audio.paused)) && (key === undefined || curKey === key);
  }

  global.FlowerMusic = { play, stop, isPlaying };
})(window);
