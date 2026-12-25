/* ============================================================
   FIVE SEASONS · 五季星愿 — 主交互与场景编排
   一条「相遇 → 被理解 → 回望 → 探索 → 奇迹 → 许愿 → 告别」的旅程
   ============================================================ */

(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const stage = $('#stage');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let curScene = 'prologue';
  let lastSnowBlessing = -1;
  let lastLetter = -1;

  const toast = (() => {
    let timer;
    return msg => {
      const el = $('#toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove('show'), 2800);
    };
  })();

  const wait = ms => new Promise(r => setTimeout(r, reduceMotion ? Math.min(ms, 60) : ms));
  const rand = arr => arr[Math.floor(Math.random() * arr.length)];

  /* ============================================================
     分层星空（远近层次 + 亮度差异 + 星云 + 偶发流星 + 性能降级）
     ============================================================ */
  (function initStarfield() {
    const canvas = $('#starfield');
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w, h, stars = [], meteors = [], t = 0;
    const lowPerf = reduceMotion || navigator.hardwareConcurrency <= 4;

    function resize() {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.floor((w * h) / (lowPerf ? 9000 : 4600));
      stars = [];
      // 恒星颜色：真实天文摄影中恒星有色温差（蓝白 / 暖白 / 淡金）
      const palette = ['246,240,255', '220,232,255', '255,236,210', '200,210,255'];
      for (let i = 0; i < count; i++) {
        const layer = Math.random(); // 0 远 1 近
        const nearGalaxy = Math.random() < 0.34; // 部分落在银河带附近
        let gx = Math.random(), gy = Math.random();
        if (nearGalaxy) {
          // 银河带：一条从左下到右上的斜带（高斯分布）
          const band = (gy - (0.82 - gx * 0.6)) * 2.4;
          gy = Math.max(0, Math.min(1, gy + (Math.random() - 0.5) * 0.5 - band * 0.25));
        }
        stars.push({
          x: gx * w, y: gy * h,
          r: 0.25 + layer * (nearGalaxy ? 0.9 : 1.4),
          a: 0.12 + layer * 0.55 + (nearGalaxy ? 0.12 : 0),
          s: 0.005 + Math.random() * 0.018,
          p: Math.random() * 6.28,
          drift: 0.01 + layer * 0.04,
          c: palette[Math.floor(Math.random() * palette.length)]
        });
      }
    }
    function spawnMeteor() {
      meteors.push({
        x: Math.random() * w * 0.8 + w * 0.1,
        y: Math.random() * h * 0.4,
        vx: 6 + Math.random() * 4, vy: 3 + Math.random() * 2,
        life: 0, max: 55 + Math.random() * 25
      });
    }
    function draw() {
      t++;
      ctx.clearRect(0, 0, w, h);
      if (!lowPerf && Math.random() < 0.0025) spawnMeteor();
      for (const st of stars) {
        const alpha = Math.max(0.03, st.a * (0.6 + 0.4 * Math.sin(t * st.s + st.p)));
        st.x -= st.drift; if (st.x < -2) st.x = w + 2;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, 6.283);
        ctx.fillStyle = `rgba(${st.c},${alpha})`;
        ctx.fill();
        // 亮星加一点柔光
        if (st.r > 1.3) {
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.r * 2.6, 0, 6.283);
          ctx.fillStyle = `rgba(${st.c},${alpha * 0.16})`;
          ctx.fill();
        }
      }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx; m.y += m.vy; m.life++;
        const a = Math.sin((m.life / m.max) * Math.PI) * 0.8;
        const grd = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 8, m.y - m.vy * 8);
        grd.addColorStop(0, `rgba(255,255,255,${a})`);
        grd.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = grd; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 8, m.y - m.vy * 8); ctx.stroke();
        if (m.life >= m.max) meteors.splice(i, 1);
      }
      if (!reduceMotion) requestAnimationFrame(draw);
    }
    resize(); draw();
    window.addEventListener('resize', resize);
  })();

  /* ============================================================
     顶部栏 / 进度点 / 音乐控制
     ============================================================ */
  function renderDots() {
    const box = $('#chapterDots');
    box.innerHTML = '';
    CHAPTERS.forEach(c => {
      const d = document.createElement('span');
      d.className = 'ch-dot' + (State.hasVisited(c) ? ' done' : '') + (c === curScene ? ' current' : '');
      d.title = c;
      box.appendChild(d);
    });
  }
  function updateMusicUI() {
    const on = Audio.isEnabled();
    $('#musicState').textContent = on ? (Audio.isMuted() ? '已静音' : '播放中') : '静音';
    $('#musicBtn').classList.toggle('active', on);
    $('#volMute').textContent = Audio.isMuted() ? '✕' : '♪';
  }
  function persistAudio() {
    // 把音量 / 静音偏好写入本地存储（audio 是对象，需整体合并后再写）
    State.set('audio', Object.assign({}, State.get('audio') || {}, {
      volume: Audio.getVolume(),
      muted: Audio.isMuted(),
      enabled: Audio.isEnabled()
    }));
  }
  $('#musicBtn').addEventListener('click', e => {
    e.stopPropagation();
    // 首次点击：直接开启声音（符合「点 ♪ 就有声」的直觉），同时弹出音量面板
    if (!Audio.isEnabled()) {
      Audio.start(curScene);
      Audio.setMuted(false);
    }
    $('#volumePop').classList.toggle('show');
    updateMusicUI();
  });
  $('#volMute').addEventListener('click', () => {
    if (!Audio.isEnabled()) {
      // 尚未开启：开启声音，不静音
      Audio.start(curScene);
      Audio.setMuted(false);
    } else {
      // 已开启：在「静音 / 恢复」之间切换
      Audio.setMuted(!Audio.isMuted());
    }
    persistAudio();
    updateMusicUI();
  });
  $('#volRange').addEventListener('input', e => {
    const v = e.target.value / 100;
    Audio.setVolume(v);
    $('#volVal').textContent = e.target.value;
    if (!Audio.isEnabled()) {
      Audio.start(curScene);
      Audio.setMuted(false);
    } else if (Audio.isMuted() && v > 0) {
      // 静音状态下拖动音量条：视为想听声音，自动取消静音
      Audio.setMuted(false);
    }
    persistAudio();
    updateMusicUI();
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('#volumePop') && !e.target.closest('#musicBtn')) $('#volumePop').classList.remove('show');
  });
  $('#brandHome').addEventListener('click', () => go('prologue'));
  // 顶部「圣诞树」快捷入口：直接进入那棵圣诞树（第五季的礼物）
  $('#treeBtn').addEventListener('click', () => {
    Audio.sfx('open');
    location.href = '../index.html?tree=1';
  });

  function musicForScene(scene) {
    if (scene.startsWith('season-')) return scene.slice(7);
    if (scene === 'seasons') return 'spring';
    return scene;
  }

  /* ============================================================
     场景路由
     ============================================================ */
  // 各场景的写实背景图（电影级）
  const BG = {
    'season-spring': 'assets/bg-spring.png',
    'season-summer': 'assets/bg-summer.png',
    'season-autumn': 'assets/bg-autumn.png',
    'season-winter': 'assets/bg-winter.png',
    miracle: 'assets/bg-miracle.png',
    wish: 'assets/bg-wish.png'
  };
  function applySceneBackground(scene) {
    const bg = $('#sceneBg');
    const url = BG[scene] || 'assets/bg-stars.png';
    if (bg.dataset.url !== url) {
      bg.dataset.url = url;
      bg.style.backgroundImage = `url(${url})`;
      bg.style.opacity = '0';
      requestAnimationFrame(() => requestAnimationFrame(() => { bg.style.opacity = '1'; }));
    }
    // 白昼/地面季节场景用真实环境，隐藏粒子星空；深空场景保留动态星
    const groundScene = scene.startsWith('season-') || scene === 'miracle';
    $('#starfield').style.opacity = groundScene ? '0' : '1';
  }

  function go(scene, opts = {}) {
    if (scene === 'easter') { openEaster(); return; }
    // 清理所有旧场景（不只第一个），避免快速连续跳转时堆积
    const olds = $$('.scene', stage);
    olds.forEach(o => { o.classList.add('leaving'); o.removeAttribute('id'); });
    setTimeout(() => { olds.forEach(o => o.remove()); }, reduceMotion ? 10 : 480);
    curScene = scene;
    State.visit(scene);
    State.set('firstRun', false);
    document.body.dataset.season = scene.startsWith('season-') ? scene.slice(7) : (scene === 'miracle' || scene === 'starletter' ? 'miracle' : '');
    applySceneBackground(scene);
    Audio.scene(musicForScene(scene));
    renderDots();

    const el = document.createElement('section');
    el.className = 'scene';
    el.id = 'scene-' + scene;
    stage.appendChild(el);
    stage.scrollTop = 0;

    const builders = {
      prologue: scenePrologue,
      zodiac: sceneZodiac,
      angel: sceneAngel,
      snow: sceneSnow,
      memory: sceneMemory,
      seasons: sceneSeasons,
      miracle: sceneMiracle,
      wish: sceneWish,
      'season-spring': node => sceneSeasonSpace('spring', node),
      'season-summer': node => sceneSeasonSpace('summer', node),
      'season-autumn': node => sceneSeasonSpace('autumn', node),
      'season-winter': node => sceneSeasonSpace('winter', node),
      starletter: sceneStarLetter
    };
    if (builders[scene]) builders[scene](el, opts);
  }

  /* ---------- 序章 ---------- */
  function scenePrologue(el) {
    const hasProgress = State.get('visited').length > 1;
    el.innerHTML = `
      <div class="prologue">
        <div class="prologue-ring"><span class="prologue-core">V</span></div>
        <p class="eyebrow">A JOURNEY TO THE FIFTH SEASON</p>
        <h1 class="prologue-title">FIVE SEASONS</h1>
        <p class="prologue-zh">五 季 星 愿</p>
        <p class="prologue-tag">一年有四季，而圣诞节带来了第五个季节 —— 奇迹</p>
        <div class="btn-row">
          <button class="btn btn-primary" id="startJourney">${hasProgress ? '继续这段旅程' : '开启这段旅程'} <span>✦</span></button>
          ${hasProgress ? '<button class="btn btn-ghost" id="restartJourney">重新开始</button>' : ''}
        </div>
        <p class="sound-hint">${Audio.isEnabled() ? '♪ 声音已开启，可在右上角调节' : '♪ 建议开启声音，让星光有回响（右上角 ♪）'}</p>
      </div>`;
    $('#startJourney', el).addEventListener('click', () => {
      if (!Audio.isEnabled()) { Audio.start('prologue'); updateMusicUI(); }
      go(State.get('zodiac') ? 'angel' : 'zodiac');
    });
    const rs = $('#restartJourney', el);
    if (rs) rs.addEventListener('click', () => {
      if (confirm('确定要清空这段旅程的进度，从头开始吗？')) {
        State.reset(); Audio.scene('prologue'); go('prologue');
      }
    });
  }

  /* ---------- 星座选择 ---------- */
  function sceneZodiac(el) {
    el.innerHTML = `
      <p class="eyebrow">FIND YOUR CONSTELLATION</p>
      <h2 class="scene-title">寻找你的星座</h2>
      <p class="scene-sub">十二片星海，总有一处，是为你亮着的</p>
      <div class="zodiac-grid" id="zodiacGrid"></div>`;
    const grid = $('#zodiacGrid', el);
    ZODIACS.forEach((z, i) => {
      const card = document.createElement('button');
      card.className = 'zodiac-card';
      card.style.setProperty('--z-color', z.color);
      card.style.setProperty('--z-glow', z.glow);
      card.style.animationDelay = (i % 4) * 0.05 + 's';
      card.setAttribute('aria-label', `${z.zh}，${z.date}`);
      card.innerHTML = `
        <div class="zodiac-star">${Art.zodiacChart(z)}</div>
        <div class="zodiac-sym">${z.sym}</div>
        <div class="zodiac-zh">${z.zh}</div>
        <div class="zodiac-en">${z.en}</div>
        <div class="zodiac-date">${z.date}</div>`;
      card.addEventListener('click', () => {
        State.set('zodiac', z.key);
        Audio.sfx('chime');
        toast(`✦ 星图正在为你展开 · ${z.zh}`);
        go('angel');
      });
      grid.appendChild(card);
    });
  }

  /* ---------- 专属天使 + 占卜 ---------- */
  function sceneAngel(el, opts) {
    const z = ZODIACS.find(x => x.key === State.get('zodiac')) || ZODIACS[0];
    const idx = ZODIACS.indexOf(z);
    const phase = opts.phase || 'intro';

    if (phase === 'intro') {
      el.innerHTML = `
        <div class="angel-layout">
          <div class="angel-frame" style="--a-glow:${z.glow}">${Art.angelFigure(z, idx)}</div>
          <div class="angel-info" style="animation:fadeUp 1s var(--ease)">
            <p class="angel-kicker">YOUR CONSTELLATION ANGEL</p>
            <h2 class="angel-name">${z.angel}</h2>
            <p class="angel-en">${z.angelEn} · ${z.zh}</p>
            <div class="angel-keywords">${z.kw.map(k => `<span class="kw">${k}</span>`).join('')}</div>
            <p class="angel-blessing">${z.blessing}</p>
            <div class="btn-row">
              <button class="btn btn-primary" id="startDivine">请天使陪我聊聊 <span>✦</span></button>
              <button class="btn btn-ghost" id="changeZodiac">换个星座</button>
            </div>
          </div>
        </div>`;
      $('#startDivine', el).addEventListener('click', () => {
        Audio.sfx('open');
        sceneAngel(el, { phase: 'divine', gi: 0 });
      });
      $('#changeZodiac', el).addEventListener('click', () => go('zodiac'));
      return;
    }

    // 占卜猜测（双向反馈）
    const gi = opts.gi || 0;
    if (gi >= z.guesses.length) {
      el.innerHTML = `
        <div class="divine-box">
          <p class="eyebrow">A SNOWFLAKE FOR YOU</p>
          <h2 class="scene-title" style="font-size:30px">如果雪会替你说话</h2>
          <p class="scene-sub">天使轻轻抬手，一片雪，正朝你落下来</p>
          <button class="btn btn-primary" id="toSnow">静静接住它 <span>✦</span></button>
        </div>`;
      $('#toSnow', el).addEventListener('click', () => go('snow'));
      return;
    }
    const guess = z.guesses[gi];
    el.innerHTML = `
      <div class="divine-box">
        <p class="eyebrow">${z.angel} · 轻轻猜一猜</p>
        <p class="divine-quote" id="divineQuote"><span class="caret"></span></p>
        <div id="divineAfter"></div>
      </div>`;
    const qEl = $('#divineQuote', el);
    const perChar = reduceMotion ? 1 : 58;
    const start = performance.now();
    let lastShown = 0;
    const timer = setInterval(() => {
      const shown = Math.min(guess.length, Math.floor((performance.now() - start) / perChar));
      if (shown !== lastShown) {
        qEl.innerHTML = escapeHtml(guess.slice(0, shown)) + '<span class="caret"></span>';
        if (shown - lastShown <= 3) Audio.sfx('tick');
        lastShown = shown;
      }
      if (shown >= guess.length) {
        clearInterval(timer);
        qEl.classList.add('done');
        showFeedback();
      }
    }, 30);

    function showFeedback() {
      const after = $('#divineAfter', el);
      after.innerHTML = `
        <div class="divine-feedback">
          <div class="btn-row">
            <button class="btn btn-primary" id="fbYes">你好像真的懂我</button>
            <button class="btn btn-ghost" id="fbNo">其实不是这样</button>
          </div>
        </div>`;
      $('#fbYes', after).addEventListener('click', () => {
        Audio.sfx('chime');
        after.innerHTML = `<div class="divine-feedback"><p>${rand(DIVINE_FEEDBACK.yes)}</p><button class="btn" id="fbNext">继续 <span>✦</span></button></div>`;
        $('#fbNext', after).addEventListener('click', () => sceneAngel(el, { phase: 'divine', gi: gi + 1 }));
      });
      $('#fbNo', after).addEventListener('click', () => {
        Audio.sfx('open');
        after.innerHTML = `<div class="divine-feedback"><p>${rand(DIVINE_FEEDBACK.no)}</p><button class="btn" id="fbNext">继续 <span>✦</span></button></div>`;
        $('#fbNext', after).addEventListener('click', () => sceneAngel(el, { phase: 'divine', gi: gi + 1 }));
      });
    }
  }

  /* ---------- 如果雪会替你说话 ---------- */
  function sceneSnow(el) {
    let bi = Math.floor(Math.random() * SNOW_BLESSINGS.length);
    if (bi === lastSnowBlessing) bi = (bi + 1) % SNOW_BLESSINGS.length;
    lastSnowBlessing = bi;
    const blessing = SNOW_BLESSINGS[bi];
    el.innerHTML = `
      <div class="snow-scene">
        <p class="eyebrow">IF SNOW COULD SPEAK</p>
        <div class="snow-stage">
          <div class="snow-flake" id="snowFlake">❄</div>
          ${Art.handSVG()}
        </div>
        <p class="snow-blessing" id="snowBlessing"></p>
        <div class="btn-row" id="snowNext" style="opacity:0;pointer-events:none;margin-top:18px">
          <button class="btn btn-primary" id="toMemory">继续旅程 <span>✦</span></button>
        </div>
      </div>`;
    setTimeout(() => {
      $('#snowFlake', el).style.animation = 'none';
      Audio.sfx('snow');
      const hand = $('.snow-hand', el);
      hand.classList.add('cold');
      const b = $('#snowBlessing', el);
      b.textContent = blessing;
      b.classList.add('show');
      const nx = $('#snowNext', el);
      nx.style.opacity = '1'; nx.style.pointerEvents = 'auto';
      $('#toMemory', el).addEventListener('click', () => go('memory'));
    }, reduceMotion ? 200 : 3000);
  }

  /* ---------- 年度回忆跑马灯 ---------- */
  function sceneMemory(el) {
    el.innerHTML = `
      <div class="memory-wrap">
        <p class="eyebrow">A YEAR IN LIGHT</p>
        <h2 class="scene-title" style="font-size:32px">回望这一年</h2>
        <p class="scene-sub">可以写下属于你的关键词，也可以什么都不写，只看光点轻轻掠过</p>
        <textarea class="memory-input" id="memoryInput" maxlength="120" placeholder="如果愿意，写下这一年的几个词，用空格或逗号分开…（留白亦可）"></textarea>
        <div class="btn-row" style="margin-bottom:18px">
          <button class="btn btn-primary" id="playMemory">让回忆亮起来 <span>✦</span></button>
          <button class="btn btn-ghost" id="skipMemory">跳过，直接去看四季</button>
        </div>
        <div class="memory-track"><div class="memory-strip" id="memoryStrip"></div></div>
        <p class="memory-final" id="memoryFinal"></p>
        <div class="btn-row" id="memoryAfter" style="opacity:0;pointer-events:none;margin-top:20px">
          <button class="btn btn-primary" id="toSeasons">继续去看看四季 <span>✦</span></button>
        </div>
      </div>`;
    $('#skipMemory', el).addEventListener('click', () => go('seasons'));
    $('#playMemory', el).addEventListener('click', () => {
      const raw = $('#memoryInput', el).value.trim();
      const words = raw
        ? raw.split(/[\s,，、;；]+/).filter(Boolean).slice(0, 14).map(w => [w, '你写下的'])
        : MEMORY_WORDS;
      const strip = $('#memoryStrip', el);
      const items = words.map(([w, sub]) => `<span class="memory-word">${escapeHtml(w)}<small>${sub}</small></span>`).join('');
      // 渲染两份相同内容，配合 translateX(-50%) 实现无缝循环播放
      strip.innerHTML = items + items;
      // 重启动画
      void strip.offsetWidth;
      Audio.sfx('chime');
      setTimeout(() => {
        $('#memoryFinal', el).textContent = '这一年，谢谢你走到这里。';
        $('#memoryFinal', el).classList.add('show');
        const after = $('#memoryAfter', el);
        after.style.opacity = '1'; after.style.pointerEvents = 'auto';
        $('#toSeasons', el).addEventListener('click', () => go('seasons'));
      }, reduceMotion ? 300 : 11000);
    });
  }

  /* ---------- 四季之门 ---------- */
  function sceneSeasons(el) {
    const marks = State.get('marks');
    el.innerHTML = `
      <p class="eyebrow">FIVE SEASONS · THE FOUR DOORS</p>
      <h2 class="scene-title" style="font-size:34px">四季之门</h2>
      <p class="scene-sub">走进每一季，完成一段小小的情感互动，收集四枚季节印记<br>${SEASONS.miracle.story}</p>
      <div class="doors-grid" id="doorsGrid"></div>
      <div class="fifth-gate">
        <div class="fifth-gate-ring ${State.get('miracleUnlocked') ? 'open' : ''}" id="fifthGate">${State.get('miracleUnlocked') ? '✦' : '🔒'}</div>
        <p class="fifth-gate-text" id="fifthGateText">${State.get('miracleUnlocked') ? '第五季已开启 · 点击领取奇迹' : `收集四季星愿后开启（${marks.length}/4）`}</p>
      </div>`;
    const grid = $('#doorsGrid', el);
    ['spring', 'summer', 'autumn', 'winter'].forEach((k, i) => {
      const s = SEASONS[k];
      const got = marks.includes(k);
      const card = document.createElement('button');
      card.className = 'door-card' + (got ? ' collected' : '');
      card.style.setProperty('--d-color', s.color);
      card.style.setProperty('--d-glow', s.color + '44');
      card.style.animationDelay = i * 0.08 + 's';
      card.innerHTML = `
        ${Art.seasonDoor(k, got)}
        <div class="door-title">${s.zh}</div>
        <div class="door-en">${s.en}</div>
        <div class="door-mark">${got ? '✦ ' + s.mark + '已收集' : s.interaction}</div>`;
      card.addEventListener('click', () => go('season-' + k));
      grid.appendChild(card);
    });
    $('#fifthGate', el).addEventListener('click', () => {
      if (State.get('miracleUnlocked')) playClimax(true);
      else toast('收集齐春夏秋冬四枚印记，奇迹之门才会开启');
    });
  }

  /* ---------- 四季独立互动 ---------- */
  function sceneSeasonSpace(key, el) {
    const s = SEASONS[key];
    const collected = State.hasMark(key);
    el.innerHTML = `
      <p class="eyebrow" style="color:${s.color}">${s.en} · ${s.theme}</p>
      <h2 class="scene-title" style="font-size:32px">${s.zh}之${key === 'spring' ? '花园' : key === 'summer' ? '海岸' : key === 'autumn' ? '森林' : '雪境'}</h2>
      <p class="scene-poem">「${s.quote}」</p>
      ${collected ? `
        <div class="season-space mark-earned">
          ${Art.markSigil(key)}
          <h3 style="letter-spacing:4px;font-weight:400">${s.mark} · 已收藏</h3>
          <p class="scene-sub" style="margin-top:10px">${s.bless}</p>
          <div class="btn-row"><button class="btn btn-primary" id="backSeasons">回到四季之门 <span>✦</span></button></div>
        </div>` : `
        <div class="season-space" style="--s-bg:${s.bg}">
          <p class="season-prompt">${s.prompt}</p>
          ${(s.chips.length && (key === 'summer' || key === 'autumn')) ? `
            <div class="season-chips" id="seasonChips">${s.chips.map(c => `<button class="season-chip" data-val="${c}">${c}</button>`).join('')}</div>
            <input class="season-input" id="seasonInput" maxlength="40" placeholder="或自己写下一句…" />
          ` : (key === 'summer' || key === 'autumn') ? `<input class="season-input" id="seasonInput" maxlength="40" placeholder="写下一件想放进来的事…" />` : ''}
          <div class="season-canvas-wrap" style="--s-bg:${s.bg}">
            <canvas id="seasonFx"></canvas>
            <button class="btn btn-primary season-action-btn" id="seasonDo">${key === 'spring' ? '埋下这颗种子 ✦' : key === 'summer' ? '放漂这份热爱 ✦' : key === 'autumn' ? '点亮这片枫叶 ✦' : '点亮这盏灯 ✦'}</button>
          </div>
          <div class="btn-row" style="margin-top:16px"><button class="btn btn-ghost" id="backSeasons">先回到四季之门</button></div>
        </div>`}
      `;
    $('#backSeasons', el).addEventListener('click', () => go('seasons'));

    if (collected) return;
    // 互动画布
    const canvas = $('#seasonFx', el);
    const ctx = canvas.getContext('2d');
    let w, h, particles = [], t = 0, done = false, grow = 0, lamp = 0;
    function rz() {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * Math.min(window.devicePixelRatio || 1, 2);
      canvas.height = h * Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(Math.min(window.devicePixelRatio || 1, 2), 0, 0, Math.min(window.devicePixelRatio || 1, 2), 0, 0);
    }
    rz();
    // 背景氛围粒子
    for (let i = 0; i < 60; i++) particles.push({
      x: Math.random(), y: Math.random(), r: Math.random() * 2 + 0.5,
      vy: 0.0004 + Math.random() * 0.001, p: Math.random() * 6.28
    });
    function draw() {
      t++;
      ctx.clearRect(0, 0, w, h);
      // 氛围
      for (const p of particles) {
        p.y += p.vy; if (p.y > 1) p.y = 0;
        const x = p.x * w + Math.sin(t * 0.01 + p.p) * 10;
        ctx.beginPath(); ctx.arc(x, p.y * h, p.r, 0, 6.283);
        ctx.fillStyle = s.color + '88'; ctx.fill();
      }
      const cx = w / 2, cy = h * 0.56;
      if (key === 'spring') {
        // 星光种子 → 发芽 → 开花
        if (grow > 0) {
          const g = Math.min(1, grow);
          ctx.strokeStyle = '#8fd6a0'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(cx, cy + 40); ctx.quadraticCurveTo(cx, cy + 40 - 60 * g, cx, cy + 40 - 110 * g); ctx.stroke();
          if (g > 0.4) {
            const fs = (g - 0.4) / 0.6;
            ctx.fillStyle = s.color;
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * 6.283;
              ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * 14 * fs, cy + 40 - 110 * g + Math.sin(a) * 14 * fs, 10 * fs, 6 * fs, a, 0, 6.283); ctx.fill();
            }
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy + 40 - 110 * g, 6 * fs, 0, 6.283); ctx.fill();
          }
        } else {
          ctx.fillStyle = '#fff'; ctx.shadowColor = s.color; ctx.shadowBlur = 20;
          ctx.beginPath(); ctx.arc(cx, cy + 40, 6 + Math.sin(t * 0.05) * 1.5, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
        }
      } else if (key === 'summer') {
        // 漂流瓶漂向海平线
        const bx = cx - 40 + grow * 160, by = cy + 30 - Math.sin(grow * 5) * 10;
        ctx.strokeStyle = '#9fd8ee'; ctx.lineWidth = 2;
        ctx.strokeRect(bx - 14, by - 22, 28, 44);
        ctx.fillStyle = s.color + 'aa'; ctx.fillRect(bx - 10, by - 4, 20, 22);
        ctx.beginPath(); ctx.moveTo(bx - 4, by - 22); ctx.lineTo(bx - 4, by - 32); ctx.lineTo(bx + 4, by - 32); ctx.lineTo(bx + 4, by - 22); ctx.stroke();
        ctx.strokeStyle = '#5cb8e6';
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(20, cy + 60 + i * 14);
          ctx.quadraticCurveTo(w / 2, cy + 48 + i * 14 + Math.sin(t * 0.04 + i) * 6, w - 20, cy + 60 + i * 14);
          ctx.stroke();
        }
      } else if (key === 'autumn') {
        // 枫叶升起融入星河
        const ly = cy + 40 - grow * 120;
        ctx.save(); ctx.translate(cx, ly); ctx.rotate(grow * 3);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * 6.283, rr = i % 2 ? 10 : 22;
          ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath(); ctx.fill(); ctx.restore();
      } else if (key === 'winter') {
        // 雪夜的一盏灯
        const g = Math.max(0.12, lamp);
        const lg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30 + 130 * g);
        lg.addColorStop(0, `rgba(255,235,190,${0.85 * g})`);
        lg.addColorStop(0.4, `rgba(188,217,242,${0.25 * g})`);
        lg.addColorStop(1, 'rgba(188,217,242,0)');
        ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);
        // 灯柱与灯罩
        ctx.strokeStyle = '#7a8ba8'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx, cy + 20); ctx.lineTo(cx, cy + 80); ctx.stroke();
        ctx.fillStyle = `rgba(255,230,170,${0.4 + 0.6 * g})`;
        ctx.shadowColor = '#ffdca0'; ctx.shadowBlur = 24 * g;
        ctx.beginPath(); ctx.arc(cx, cy + 12, 9, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
      }
      if (!done) requestAnimationFrame(draw);
    }
    draw();

    let chosen = '';
    $$('.season-chip', el).forEach(chip => chip.addEventListener('click', () => {
      $$('.season-chip', el).forEach(c => c.classList.remove('sel'));
      chip.classList.add('sel');
      chosen = chip.dataset.val;
      const inp = $('#seasonInput', el);
      if (inp) inp.value = chosen;
    }));

    $('#seasonDo', el).addEventListener('click', () => {
      const inp = $('#seasonInput', el);
      if (inp) chosen = inp.value.trim() || chosen;
      Audio.sfx('mark');
      const btn = $('#seasonDo', el);
      btn.style.display = 'none';
      if (key === 'spring') {
        grow = 0.001;
        const t0 = performance.now();
        const gi = setInterval(() => { grow = Math.min(1, (performance.now() - t0) / 2000); if (grow >= 1) { clearInterval(gi); finish(); } }, 30);
      } else if (key === 'summer' || key === 'autumn') {
        grow = 0.001;
        const t0 = performance.now();
        const gi = setInterval(() => { grow = Math.min(1, (performance.now() - t0) / 1600); if (grow >= 1) { clearInterval(gi); finish(); } }, 30);
      } else {
        lamp = 0.12;
        const t0 = performance.now();
        const gi = setInterval(() => { lamp = Math.min(1, 0.12 + (performance.now() - t0) / 1200); if (lamp >= 1) { clearInterval(gi); finish(); } }, 30);
      }
    });
    function finish() {
      done = true;
      const allDone = State.collectMark(key);
      toast(`✦ 收集到「${s.mark}」${chosen ? ' · ' + chosen : ''}`);
      setTimeout(() => { if (allDone) playClimax(false); else go('seasons'); }, 1400);
    }
  }

  /* ---------- 第五季开启高潮 ---------- */
  function playClimax(fromGate) {
    const ov = $('#climaxOverlay');
    ov.classList.add('show');
    const cv = $('#climaxCanvas');
    const ctx = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w, h, t = 0, active = true;
    function rz() {
      w = window.innerWidth; h = window.innerHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    rz();
    const cols = [SEASONS.spring.color, SEASONS.summer.color, SEASONS.autumn.color, SEASONS.winter.color];
    const icons = ['🌸','🌊','🍁','❄'];
    function draw() {
      if (!active) return;
      t++;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      const p = Math.min(1, t / 260); // 0..1 汇聚进度
      // 四枚印记从四方向飞向中心
      cols.forEach((c, i) => {
        const a = (i / 4) * 6.283 - Math.PI / 4;
        const dist = (1 - Math.min(1, p * 1.5)) * Math.min(w, h) * 0.42;
        const x = cx + Math.cos(a) * dist;
        const y = cy + Math.sin(a) * dist;
        const r = 40 + 20 * Math.sin(t * 0.05 + i);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.8; ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
        ctx.globalAlpha = 1; ctx.font = '28px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(icons[i], x, y);
      });
      // 融合后的金色星星
      if (p > 0.55) {
        const q = (p - 0.55) / 0.45;
        const R = 20 + q * 44;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 3.5);
        g.addColorStop(0, `rgba(255,244,210,${0.9 * q})`);
        g.addColorStop(0.4, `rgba(240,207,148,${0.5 * q})`);
        g.addColorStop(1, 'rgba(240,207,148,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 3.5, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#fff6dc'; ctx.font = `${R}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('✦', cx, cy);
      }
      requestAnimationFrame(draw);
    }
    draw();
    const txt = $('#climaxText');
    setTimeout(() => { txt.textContent = SEASONS.miracle.unlockQuote; txt.classList.add('show'); }, reduceMotion ? 100 : 2800);
    const finish = () => {
      active = false;
      ov.classList.remove('show');
      State.set('miracleUnlocked', true);
      go('miracle');
    };
    $('#climaxSkip').onclick = finish;
    if (!fromGate) setTimeout(finish, reduceMotion ? 1200 : 7200);
    else setTimeout(finish, reduceMotion ? 1200 : 6400);
  }

  /* ---------- 圣诞星球 / 礼物 / 随机抽信 ---------- */
  function sceneMiracle(el) {
    el.innerHTML = `
      <div class="gift-hero">
        <p class="eyebrow">THE FIFTH SEASON · MIRACLE</p>
        <h2 class="scene-title" style="font-size:34px">圣诞星球</h2>
        <p class="scene-poem">「${SEASONS.miracle.quote}」</p>
        <p class="gift-tree-hint">第五季的礼物，是一棵会发光的圣诞树</p>
        <div class="gift-box-stage" id="giftBox">${Art.giftBox(false)}</div>
        <div class="btn-row">
          <button class="btn btn-primary" id="openGift">拆开这份礼物 · 走进圣诞树 <span>✦</span></button>
        </div>
        <div class="btn-row" style="margin-top:14px">
          <button class="btn" id="drawLetter">随机抽一封信</button>
          <button class="btn btn-ghost" id="toStarLetter">来自光年外的一封信</button>
          <button class="btn btn-ghost" id="toWish">去星愿许愿池</button>
        </div>
      </div>`;
    const box = $('#giftBox', el);
    box.addEventListener('click', openGift);
    $('#openGift', el).addEventListener('click', openGift);
    function openGift() {
      // 第五季的礼物 = 那棵圣诞树；点开后先选一束花，带着花语走进圣诞树
      if (box.classList.contains('open')) { showFlowerPicker(); return; }
      box.classList.add('shake');
      Audio.sfx('chime');
      setTimeout(() => {
        box.classList.add('open');
        box.innerHTML = Art.giftBox(true);
        toast('✦ 第五季的礼物，是一棵圣诞树');
        setTimeout(showFlowerPicker, reduceMotion ? 100 : 900);
      }, reduceMotion ? 100 : 700);
    }
    function showFlowerPicker() {
      Audio.sfx('open');
      openModal(`
        <div class="flower-picker">
          <p class="fp-eyebrow">PICK A FLOWER · 挑一束花</p>
          <h3 class="fp-title">选一束花，陪你走进圣诞树</h3>
          <p class="fp-sub">每一朵花都藏着一首歌，会在你走进时，轻轻响起</p>
          <div class="fp-grid">
            ${FLOWER_CHOICES.map(f => `
              <button class="fp-item" data-key="${f.key}">
                <span class="fp-icon">${f.icon}</span>
                <span class="fp-name">${f.name}</span>
                <span class="fp-meaning">${f.meaning}</span>
                <span class="fp-song">♪ 《${f.song}》 · ${f.artist}</span>
              </button>`).join('')}
          </div>
          <div class="btn-row" style="margin-top:18px">
            <button class="btn btn-primary" id="fpGo" disabled>带上一束花走进 <span>✦</span></button>
          </div>
        </div>`);
      let chosen = null;
      $$('.fp-item').forEach(btn => {
        btn.addEventListener('click', () => {
          $$('.fp-item').forEach(b => b.classList.remove('selected'));
          btn.classList.add('selected');
          chosen = btn.dataset.key;
          const f = FLOWER_CHOICES.find(x => x.key === chosen);
          const go = $('#fpGo');
          if (go && f) {
            go.disabled = false;
            go.innerHTML = `带着「${f.name}」走进 <span>✦</span>`;
          }
          Audio.sfx('chime');
        });
      });
      $('#fpGo').addEventListener('click', () => {
        if (!chosen) return;
        Audio.sfx('wish');
        location.href = `../index.html?tree=1&flower=${chosen}`;
      });
    }
    $('#drawLetter', el).addEventListener('click', () => {
      let i = Math.floor(Math.random() * LETTERS.length);
      if (LETTERS.length > 1 && i === lastLetter) i = (i + 1) % LETTERS.length;
      lastLetter = i;
      Audio.sfx('open');
      showLetterModal(LETTERS[i], '随机抽取的一封信', i);
    });
    $('#toStarLetter', el).addEventListener('click', () => go('starletter'));
    $('#toWish', el).addEventListener('click', () => go('wish'));
  }

  function showLetterModal(letter, label, idx) {
    const fav = idx !== undefined && State.get('favoriteLetters').includes(idx);
    openModal(`
      <div class="letter-paper">
        <div class="letter-topline"><span>${label}</span><span>${letter.theme}</span></div>
        <h3 class="letter-title">${letter.title}</h3>
        <p class="letter-quote">${letter.q}</p>
        <p class="letter-sign">—— 写于第五季</p>
        <div class="wax-seal">✦</div>
      </div>
      <div class="btn-row" style="margin-top:16px">
        <button class="btn btn-ghost" id="lmAgain">再抽一封</button>
        ${idx !== undefined ? `<button class="btn btn-ghost" id="lmFav">${fav ? '★ 已收藏' : '☆ 收藏'}</button>` : ''}
        <button class="btn btn-ghost" id="lmCopy">复制文字</button>
        <button class="btn btn-primary" id="lmClose">收好 <span>✦</span></button>
      </div>`);
    $('#lmClose').addEventListener('click', closeModal);
    $('#lmAgain').addEventListener('click', () => {
      let i = Math.floor(Math.random() * LETTERS.length);
      if (i === lastLetter) i = (i + 1) % LETTERS.length;
      lastLetter = i;
      Audio.sfx('open');
      showLetterModal(LETTERS[i], '随机抽取的一封信', i);
    });
    const favBtn = $('#lmFav');
    if (favBtn) favBtn.addEventListener('click', () => {
      const on = State.toggleFavLetter(idx);
      favBtn.textContent = on ? '★ 已收藏' : '☆ 收藏';
      toast(on ? '已收藏这封信' : '已取消收藏');
    });
    $('#lmCopy').addEventListener('click', () => {
      copyText(`${letter.title}\n${letter.q}\n—— FIVE SEASONS 五季星愿`);
    });
  }

  /* ---------- 来自光年外的一封信（12 条差异化飞行路径） ---------- */
  function sceneStarLetter(el) {
    const z = ZODIACS.find(x => x.key === State.get('zodiac')) || ZODIACS[0];
    el.innerHTML = `
      <div class="gift-hero">
        <p class="eyebrow">A LETTER FROM LIGHT-YEARS AWAY</p>
        <h2 class="scene-title" style="font-size:32px">来自光年外的一封信</h2>
        <p class="scene-sub">${z.angel}把这封信托付给了星光，它从${z.zh}出发，穿过整片银河，终于抵达你面前</p>
        <div class="btn-row">
          <button class="btn btn-primary" id="watchFlight">看它穿越银河 <span>✦</span></button>
          <button class="btn btn-ghost" id="skipFlight">直接读信</button>
        </div>
        <p class="sound-hint">每一星座都有独属于自己的飞行轨迹与星尘颜色</p>
      </div>`;
    $('#watchFlight', el).addEventListener('click', () => playFlight(z));
    $('#skipFlight', el).addEventListener('click', () => showStarLetter(z));
  }
  function playFlight(z) {
    const ov = $('#flightOverlay');
    ov.classList.add('show');
    const cv = $('#flightCanvas');
    const ctx = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w, h, t = 0, active = true;
    const fp = z.flight;
    function rz() { w = innerWidth; h = innerHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr,0,0,dpr,0,0); }
    rz();
    const trail = [];
    const dur = reduceMotion ? 60 : 260;
    function pos(p) {
      // 12 星座差异化弧线：方向 / 曲率 / 螺旋 / 潮汐
      const sx = fp.from[0] * w, sy = fp.from[1] * h;
      const ex = w / 2, ey = h / 2;
      const bend = fp.curve * Math.min(w, h);
      const mx = (sx + ex) / 2 - (ey - sy) * fp.curve * 0.6;
      const my = (sy + ey) / 2 + (ex - sx) * fp.curve * 0.6;
      const u = 1 - p;
      let x = u * u * sx + 2 * u * p * mx + p * p * ex;
      let y = u * u * sy + 2 * u * p * my + p * p * ey;
      if (fp.arc === 'spiral') { x += Math.sin(p * 12) * bend * 0.25 * (1 - p); y += Math.cos(p * 12) * bend * 0.25 * (1 - p); }
      if (fp.arc === 'tide') { y += Math.sin(p * 8) * bend * 0.2 * (1 - p); }
      return { x, y };
    }
    function draw() {
      if (!active) return;
      t++;
      ctx.fillStyle = 'rgba(3,4,12,0.28)'; ctx.fillRect(0, 0, w, h);
      // 背景星
      for (let i = 0; i < 90; i++) {
        const bx = (i * 73 + t * 0.15) % w, by = (i * 41 + 19) % h;
        ctx.fillStyle = `rgba(255,255,255,${0.1 + (i % 4) * 0.06})`;
        ctx.fillRect(bx, by, 1.2, 1.2);
      }
      const p = Math.min(1, t / dur);
      const cur = pos(p);
      trail.push({ x: cur.x, y: cur.y });
      if (trail.length > 40) trail.shift();
      // 星尘轨迹
      trail.forEach((pt, i) => {
        const a = (i / trail.length) * 0.9;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 1 + (i / trail.length) * 3, 0, 6.283);
        ctx.fillStyle = fp.color; ctx.globalAlpha = a; ctx.fill();
      });
      ctx.globalAlpha = 1;
      // 发光信件光点
      const g = ctx.createRadialGradient(cur.x, cur.y, 0, cur.x, cur.y, 40);
      g.addColorStop(0, '#fff'); g.addColorStop(0.3, fp.color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cur.x, cur.y, 40, 0, 6.283); ctx.fill();
      if (p >= 1) {
        Audio.sfx('chime');
        setTimeout(() => { active = false; ov.classList.remove('show'); showStarLetter(z); }, 700);
        return;
      }
      requestAnimationFrame(draw);
    }
    draw();
    $('#flightSkip').onclick = () => { active = false; ov.classList.remove('show'); showStarLetter(z); };
  }
  function showStarLetter(z) {
    const body = rand(SNOW_BLESSINGS) + ' ' + rand(SNOW_BLESSINGS);
    openModal(`
      <div class="letter-paper">
        <div class="letter-topline"><span>${z.letterOpen}</span><span>${z.zh}</span></div>
        <h3 class="letter-title">来自光年外的一封信</h3>
        <p class="letter-quote">${body}</p>
        <p class="letter-sign">—— ${z.letterSign}</p>
        <div class="wax-seal">${z.sym}</div>
      </div>
      <div class="btn-row" style="margin-top:16px">
        <button class="btn btn-ghost" id="slCopy">复制文字</button>
        <button class="btn btn-primary" id="slClose">收好这封信 <span>✦</span></button>
      </div>`);
    $('#slClose').addEventListener('click', closeModal);
    $('#slCopy').addEventListener('click', () => copyText(`${z.letterOpen}\n${body}\n—— ${z.letterSign}`));
  }

  /* ---------- 星愿许愿池 ---------- */
  function sceneWish(el, opts) {
    const tab = (opts && opts.tab) || 'form';
    el.innerHTML = `
      <div class="pool-wrap">
        <p class="eyebrow">THE STAR WISH POOL</p>
        <h2 class="scene-title" style="font-size:32px">星愿许愿池</h2>
        <p class="scene-sub">每个人都有一个愿望，而每个愿望都值得被星光照亮</p>
        <div class="pool-visual"><canvas id="poolFx"></canvas></div>
        <div class="wish-tabs">
          <button class="btn ${tab === 'form' ? 'btn-primary' : 'btn-ghost'}" id="wtForm">许下愿望</button>
          <button class="btn ${tab === 'list' ? 'btn-primary' : 'btn-ghost'}" id="wtList">我的愿望（${State.get('wishes').length}）</button>
        </div>
        <div id="wishBody"></div>
      </div>`;
    // 池水光纹
    const cv = $('#poolFx', el), ctx = cv.getContext('2d');
    let w, h, t = 0, alive = true;
    function rz() {
      const r = cv.getBoundingClientRect();
      w = r.width; h = r.height;
      cv.width = w * Math.min(devicePixelRatio || 1, 2); cv.height = h * Math.min(devicePixelRatio || 1, 2);
      ctx.setTransform(Math.min(devicePixelRatio || 1, 2), 0, 0, Math.min(devicePixelRatio || 1, 2), 0, 0);
    }
    rz();
    function draw() {
      if (!alive) return;
      t++;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h * 0.62;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.42);
      g.addColorStop(0, 'rgba(143,211,224,0.28)'); g.addColorStop(0.6, 'rgba(90,130,200,0.1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, 40 + i * 32 + Math.sin(t * 0.02 + i) * 4, 12 + i * 8, 0, 0, 6.283);
        ctx.strokeStyle = `rgba(180,225,240,${0.35 - i * 0.06})`; ctx.lineWidth = 1; ctx.stroke();
      }
      // 旋转星星
      for (let i = 0; i < 7; i++) {
        const a = t * 0.006 + (i / 7) * 6.283;
        const x = cx + Math.cos(a) * (60 + i * 10), y = cy - 30 + Math.sin(a) * 18;
        ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 0.04 + i);
        ctx.font = '12px serif'; ctx.fillText('✦', x, y);
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    }
    draw();
    const observer = new MutationObserver(() => { if (!document.body.contains(el)) { alive = false; observer.disconnect(); } });
    observer.observe(stage, { childList: true });

    $('#wtForm', el).addEventListener('click', () => sceneWish(el, { tab: 'form' }));
    $('#wtList', el).addEventListener('click', () => sceneWish(el, { tab: 'list' }));
    if (tab === 'form') renderWishForm($('#wishBody', el));
    else renderWishList($('#wishBody', el));
  }

  function renderWishForm(box) {
    box.innerHTML = `
      <div class="wish-form" style="margin:0 auto">
        <div class="wish-field"><label for="wishTitle">愿望标题（可留空）</label><input id="wishTitle" class="wish-input" maxlength="20" placeholder="给这个愿望起个名字…"></div>
        <div class="wish-field"><label for="wishText">愿望内容 *</label><textarea id="wishText" class="wish-textarea" maxlength="200" placeholder="把还没实现的愿望，交给星空好好保存…"></textarea></div>
        <div class="wish-field"><label>愿望类别</label><div class="wish-cats" id="wishCats">${WISH_CATEGORIES.map((c, i) => `<button class="mini-btn ${i === 0 ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('')}</div></div>
        <p class="wish-privacy">✦ 隐私说明：愿望默认仅自己可见，保存在当前浏览器/设备（localStorage），不会上传到任何服务器；清理浏览器数据可能导致记录丢失。</p>
        <button class="btn btn-primary" id="submitWish" style="width:100%">让星星带走我的愿望 <span>✦</span></button>
      </div>`;
    let cat = WISH_CATEGORIES[0];
    $$('.wish-cats .mini-btn', box).forEach(b => b.addEventListener('click', () => {
      $$('.wish-cats .mini-btn', box).forEach(x => x.classList.remove('on'));
      b.classList.add('on'); cat = b.dataset.cat;
    }));
    $('#submitWish', box).addEventListener('click', () => {
      const text = $('#wishText', box).value.trim();
      const title = $('#wishTitle', box).value.trim() || '一个愿望';
      if (!text) { toast('先写下愿望内容吧'); $('#wishText', box).focus(); return; }
      const now = new Date();
      const w = {
        id: 'w' + Date.now(),
        title, text, cat,
        time: `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`,
        fav: false, done: false
      };
      State.addWish(w);
      Audio.sfx('wish');
      flyWishStar();
      toast('✦ 星星带着你的愿望，慢慢飞进了星河');
      setTimeout(() => {
        renderWishList(box);
        toast('愿望已为你收好 · 愿你慢慢实现它');
      }, reduceMotion ? 300 : 1800);
    });
  }
  function flyWishStar() {
    const s = document.createElement('div');
    s.className = 'wish-fly';
    s.textContent = '✦';
    s.style.left = '50%'; s.style.top = '65%';
    document.body.appendChild(s);
    s.animate([
      { transform: 'translate(-50%,0) scale(1)', opacity: 1 },
      { transform: 'translate(-30%,-45vh) scale(1.4)', opacity: 1, offset: 0.6 },
      { transform: 'translate(-10%,-85vh) scale(0.2)', opacity: 0 }
    ], { duration: reduceMotion ? 200 : 1700, easing: 'cubic-bezier(.2,.8,.3,1)' })
      .onfinish = () => s.remove();
  }
  function renderWishList(box) {
    const list = State.get('wishes');
    if (!list.length) {
      box.innerHTML = `<p class="scene-sub" style="margin-top:20px">还没有愿望。第一颗星，等你来点亮。</p>`;
      return;
    }
    box.innerHTML = `<div class="wish-list" id="wishList"></div>`;
    const wrap = $('#wishList', box);
    list.forEach(w => {
      const card = document.createElement('div');
      card.className = 'wish-card';
      card.innerHTML = `
        <div class="wish-card-top"><span class="wish-cat-tag">${w.cat}${w.done ? ' · 已实现' : ''}</span><span class="wish-date">${w.time}</span></div>
        <h4 class="wish-card-title">${escapeHtml(w.title)}</h4>
        <p class="wish-card-text">${escapeHtml(w.text)}</p>
        <div class="wish-card-actions">
          <button class="mini-btn ${w.fav ? 'on' : ''}" data-a="fav">${w.fav ? '★ 已收藏' : '☆ 收藏'}</button>
          <button class="mini-btn ${w.done ? 'on' : ''}" data-a="done">${w.done ? '✓ 已实现' : '标记实现'}</button>
          <button class="mini-btn" data-a="card">生成许愿卡</button>
          <button class="mini-btn" data-a="del">删除</button>
        </div>`;
      card.addEventListener('click', e => {
        const b = e.target.closest('[data-a]');
        if (!b) return;
        const a = b.dataset.a;
        if (a === 'fav') { State.updateWish(w.id, { fav: !w.fav }); renderWishList(box); }
        if (a === 'done') { State.updateWish(w.id, { done: !w.done }); Audio.sfx('chime'); renderWishList(box); }
        if (a === 'del') {
          if (confirm('确定删除这个愿望吗？删除后无法恢复。')) { State.removeWish(w.id); renderWishList(box); toast('愿望已放回星河'); }
        }
        if (a === 'card') showWishCard(w);
      });
      wrap.appendChild(card);
    });
  }
  function showWishCard(w) {
    const c = document.createElement('canvas');
    c.width = 900; c.height = 1350;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, 1350);
    bg.addColorStop(0, '#070a1c'); bg.addColorStop(0.6, '#14102b'); bg.addColorStop(1, '#0b0a1c');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 900, 1350);
    for (let i = 0; i < 220; i++) {
      ctx.beginPath(); ctx.arc(Math.random() * 900, Math.random() * 1350, Math.random() * 1.6 + 0.3, 0, 6.283);
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.7 + 0.1})`; ctx.fill();
    }
    ctx.strokeStyle = 'rgba(232,201,155,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(46, 46, 808, 1258);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8c99b'; ctx.font = 'italic 30px Georgia, serif'; ctx.fillText('FIVE SEASONS', 450, 150);
    ctx.fillStyle = '#f4eef8'; ctx.font = '500 44px "Noto Serif SC", serif'; ctx.fillText('星 愿 卡', 450, 230);
    ctx.fillStyle = '#e8c99b'; ctx.font = '22px "Noto Serif SC", serif'; ctx.fillText(w.title, 450, 340);
    ctx.fillStyle = '#f4eef8'; ctx.font = '28px "Noto Serif SC", serif';
    wrapCanvasText(ctx, w.text, 450, 440, 780, 56);
    ctx.fillStyle = '#a98d63'; ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText(`${w.cat} · ${w.time}`, 450, 1160);
    ctx.fillStyle = '#c6bcd6'; ctx.font = '20px "Noto Serif SC", serif'; ctx.fillText('「愿每个愿望，都被星光照亮」', 450, 1230);
    openModal(`
      <p class="poster-caption" style="text-align:center;color:var(--gold);margin:0 0 12px">你的许愿卡 · 长按或点击保存</p>
      <img src="${c.toDataURL('image/png')}" style="max-height:70vh;border-radius:8px;box-shadow:0 24px 60px rgba(0,0,0,.6)" alt="许愿卡">
      <div class="btn-row" style="margin-top:14px"><button class="btn btn-ghost" id="wcClose">关闭</button><button class="btn btn-primary" id="wcDown">↓ 保存许愿卡</button></div>`);
    $('#wcClose').addEventListener('click', closeModal);
    $('#wcDown').addEventListener('click', () => {
      const a = document.createElement('a'); a.download = '五季星愿-许愿卡.png'; a.href = c.toDataURL('image/png'); a.click();
      toast('许愿卡已保存 ✦');
    });
  }
  function wrapCanvasText(ctx, text, cx, y, maxW, lh) {
    const chars = Array.from(text); let line = '', yy = y;
    for (const ch of chars) {
      if (ctx.measureText(line + ch).width > maxW && line) { ctx.fillText(line, cx, yy); line = ch; yy += lh; }
      else line += ch;
    }
    if (line) ctx.fillText(line, cx, yy);
  }

  /* ============================================================
     圣诞树彩蛋（右上角星星入口）
     ============================================================ */
  let easterTimers = [];
  function openEaster() {
    State.visit('easter');
    const ov = $('#easterOverlay');
    ov.classList.add('show');
    ov.setAttribute('aria-hidden', 'false');
    Audio.scene('easter');
    $('#easterFinalStar').hidden = true;
    $('#easterFinalText').hidden = true;
    $('#easterBack').hidden = true;
    const linesBox = $('#easterLines');
    linesBox.innerHTML = '';
    easterTimers.forEach(clearTimeout); easterTimers = [];

    // 画面区叠加画布：仅慢雪 + 偶发流星（星空/银河已由写实场景图呈现，不再重复绘制星点）
    const visual = $('#easterVisual');
    const cv = $('#easterTree');
    const ctx = cv.getContext('2d');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let w, h, t = 0, active = true, lastT = 0;
    function rz() {
      w = visual.clientWidth; h = visual.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    rz();
    // 缓慢飘落的雪花（受轻微风力，克制少量）
    const flakes = [];
    const flakeCount = Math.min(38, Math.floor(w / 30));
    for (let i = 0; i < flakeCount; i++) flakes.push({
      x: Math.random(), y: Math.random(),
      r: 0.8 + Math.random() * 1.5,
      vy: 0.00016 + Math.random() * 0.0002,
      sway: Math.random() * 6.28, swAmp: 0.005 + Math.random() * 0.009,
      a: 0.18 + Math.random() * 0.32
    });
    let meteor = null, nextMeteor = 520;
    function draw() {
      if (!active) return;
      const now = performance.now();
      let dt = (now - (lastT || now)) / 16.667;
      if (!isFinite(dt) || dt <= 0) dt = 1;
      dt = Math.min(dt, 3);
      lastT = now; t += dt;
      ctx.clearRect(0, 0, w, h);

      // 偶发流星（细而有节制，只在画面上半部）
      if (!meteor && t > nextMeteor) {
        meteor = { x: (0.15 + Math.random() * 0.6) * w, y: (0.04 + Math.random() * 0.16) * h, life: 0, ang: Math.PI * (0.72 + Math.random() * 0.12), len: 60 + Math.random() * 50 };
      }
      if (meteor) {
        meteor.life += dt;
        const p = meteor.life / 44;
        const mx = meteor.x - Math.cos(meteor.ang) * meteor.len * p * 2.2;
        const my = meteor.y - Math.sin(meteor.ang) * meteor.len * p * 2.2;
        const fade = Math.sin(Math.min(1, p) * Math.PI);
        const g = ctx.createLinearGradient(mx, my, mx + Math.cos(meteor.ang) * meteor.len, my + Math.sin(meteor.ang) * meteor.len);
        g.addColorStop(0, `rgba(255,250,235,${0.5 * fade})`);
        g.addColorStop(1, 'rgba(255,250,235,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(meteor.ang) * meteor.len, my + Math.sin(meteor.ang) * meteor.len); ctx.stroke();
        if (p >= 1) { meteor = null; nextMeteor = t + 460 + Math.random() * 480; }
      }

      // 慢雪（受风力左右轻摆）
      for (const f of flakes) {
        f.y += f.vy * dt;
        if (f.y > 1.03) { f.y = -0.03; f.x = Math.random(); }
        const fx = (f.x + Math.sin(t * 0.008 + f.sway) * f.swAmp) * w;
        ctx.fillStyle = `rgba(240,245,255,${f.a})`;
        ctx.beginPath(); ctx.arc(fx, f.y * h, f.r, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(draw);
    }
    draw();
    addEventListener('resize', rz);

    // 逐行出现文字（淡入，不闪烁）
    EASTER_LINES.forEach((line, i) => {
      easterTimers.push(setTimeout(() => {
        const p = document.createElement('p');
        p.className = 'easter-line';
        p.textContent = line;
        linesBox.appendChild(p);
        requestAnimationFrame(() => p.classList.add('show'));
        Audio.sfx('tick');
      }, reduceMotion ? i * 100 : 1100 + i * 1900));
    });
    easterTimers.push(setTimeout(() => {
      $('#easterFinalStar').hidden = false;
    }, reduceMotion ? 800 : 1100 + EASTER_LINES.length * 1900));

    $('#easterFinalStar').onclick = () => {
      Audio.sfx('wish');
      const wrap = $('#easterVisual');
      if (wrap) { wrap.classList.remove('wish'); void wrap.offsetWidth; wrap.classList.add('wish'); }
      $('#easterFinalStar').hidden = true;
      const ft = $('#easterFinalText');
      ft.textContent = EASTER_FINAL;
      ft.hidden = false;
      $('#easterBack').hidden = false;
    };
    $('#easterBack').onclick = closeEaster;
    function closeEaster() {
      active = false;
      removeEventListener('resize', rz);
      ov.classList.remove('show');
      ov.setAttribute('aria-hidden', 'true');
    }
    easterOverlayClose = closeEaster;
  }
  let easterOverlayClose = null;
  $('#easterBtn').addEventListener('click', openEaster);

  /* ============================================================
     情感互动星图（星域 / 足迹 / 拖动缩放 / 键盘可达）
     ============================================================ */
  /* 十六进制颜色 → rgb 字符串 */
  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  /* 银河星空背景：深空 + 银河带 + 星域星云 + 星点 + 偶发流星 */
  function drawGalaxy(cv) {
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    // 深空底
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.45, w * 0.75);
    bg.addColorStop(0, '#0e0e28'); bg.addColorStop(0.55, '#08081c'); bg.addColorStop(1, '#02030c');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    // 银河带：斜向星云光斑
    const neb = [
      [w * 0.18, h * 0.28, w * 0.24, '150,140,235'],
      [w * 0.48, h * 0.44, w * 0.30, '118,108,205'],
      [w * 0.78, h * 0.60, w * 0.22, '150,132,225'],
      [w * 0.32, h * 0.66, w * 0.18, '100,120,200']
    ];
    neb.forEach(n => {
      const g = ctx.createRadialGradient(n[0], n[1], 0, n[0], n[1], n[2]);
      g.addColorStop(0, `rgba(${n[3]},0.22)`); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n[0], n[1], n[2], 0, 6.283); ctx.fill();
    });
    // 星域光晕
    Object.values(MAP_DOMAINS).forEach(d => {
      const [r, gg, b] = hexToRgb(d.color);
      const g = ctx.createRadialGradient(d.pos[0], d.pos[1], 0, d.pos[0], d.pos[1], 190);
      g.addColorStop(0, `rgba(${r},${gg},${b},0.12)`); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(d.pos[0], d.pos[1], 190, 0, 6.283); ctx.fill();
    });
    // 星点（银河带内密集 + 全域散布，色温有差异）
    const palette = ['255,255,255', '214,228,255', '255,236,214', '205,214,255'];
    for (let i = 0; i < 900; i++) {
      const inBand = Math.random() < 0.52;
      let x, y;
      if (inBand) {
        const t = Math.random();
        const cy = h * (0.12 + t * 0.72);
        x = w * (0.03 + t * 0.94) + (Math.random() - 0.5) * w * 0.14;
        y = cy + (Math.random() - 0.5) * h * 0.06;
      } else { x = Math.random() * w; y = Math.random() * h; }
      const big = Math.random() < 0.06;
      const size = big ? Math.random() * 1.6 + 1.1 : Math.random() * 0.9 + 0.3;
      const alpha = (inBand ? 0.35 : 0.15) + Math.random() * 0.5;
      ctx.fillStyle = `rgba(${palette[(Math.random() * palette.length) | 0]},${alpha})`;
      ctx.beginPath(); ctx.arc(x, y, size, 0, 6.283); ctx.fill();
      // 亮星加柔光
      if (big) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath(); ctx.arc(x, y, size * 3, 0, 6.283); ctx.fill();
      }
    }
    // 少量流星（细线拖尾）
    for (let i = 0; i < 5; i++) {
      const x = Math.random() * w, y = Math.random() * h * 0.5;
      const len = 40 + Math.random() * 70;
      const ang = Math.PI * (0.7 + Math.random() * 0.2);
      const g = ctx.createLinearGradient(x, y, x - Math.cos(ang) * len, y - Math.sin(ang) * len);
      g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(ang) * len, y - Math.sin(ang) * len); ctx.stroke();
    }
  }

  function buildMap() {
    const world = $('#mapWorld');
    world.innerHTML = '';
    // 银河星空背景
    const cv = document.createElement('canvas');
    cv.className = 'map-galaxy-canvas';
    cv.width = 1600; cv.height = 1100;
    world.appendChild(cv);
    drawGalaxy(cv);
    // 星域标签
    Object.entries(MAP_DOMAINS).forEach(([k, d]) => {
      const lbl = document.createElement('div');
      lbl.className = 'map-domain-label';
      lbl.style.left = d.pos[0] + 'px'; lbl.style.top = d.pos[1] + 'px';
      lbl.style.setProperty('--d-color', d.color);
      lbl.textContent = d.zh;
      world.appendChild(lbl);
    });
    // 连线 SVG
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'map-svg');
    svg.setAttribute('viewBox', '0 0 1600 1100');
    MAP_LINKS.forEach(([a, b]) => {
      const na = MAP_NODES.find(n => n.id === a), nb = MAP_NODES.find(n => n.id === b);
      if (!na || !nb) return;
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', na.x); line.setAttribute('y1', na.y);
      line.setAttribute('x2', nb.x); line.setAttribute('y2', nb.y);
      line.setAttribute('stroke', 'rgba(232,201,155,0.3)');
      line.setAttribute('stroke-width', '1.3');
      line.setAttribute('opacity', '0.65');
      svg.appendChild(line);
    });
    world.appendChild(svg);
    // 节点
    MAP_NODES.forEach(n => {
      const btn = document.createElement('button');
      const unlocked = isNodeUnlocked(n);
      const visited = State.hasVisited(n.id) || (n.need === 'seasons4' && State.get('miracleUnlocked'));
      btn.className = 'map-node' + (unlocked ? '' : ' locked') + (visited ? ' visited' : '') + (n.id === curScene ? ' current' : '');
      btn.style.left = n.x + 'px'; btn.style.top = n.y + 'px';
      btn.style.setProperty('--n-color', n.color);
      btn.setAttribute('aria-label', `${n.name}${unlocked ? '' : '（未解锁）'}`);
      btn.innerHTML = `<span class="map-node-dot"></span><span class="map-node-label">${n.name}</span>`;
      btn.addEventListener('click', () => showMapCard(n, unlocked));
      world.appendChild(btn);
    });
    // 图例
    $('#mapLegend').innerHTML = Object.values(MAP_DOMAINS).map(d =>
      `<span class="legend-item"><span class="legend-dot" style="background:${d.color}"></span>${d.zh}</span>`).join('');
    // 键盘列表
    const list = $('#mapList');
    list.innerHTML = '<button id="mapListBack">← 返回星图</button>' + MAP_NODES.map(n =>
      `<button data-node="${n.id}">${n.name} · ${isNodeUnlocked(n) ? (State.hasVisited(n.id) ? '已访问' : '可前往') : '未解锁'}</button>`).join('');
    $('#mapListBack', list).onclick = () => list.classList.remove('show');
    $$('[data-node]', list).forEach(b => b.onclick = () => {
      const n = MAP_NODES.find(x => x.id === b.dataset.node);
      list.classList.remove('show');
      showMapCard(n, isNodeUnlocked(n));
    });
  }
  function isNodeUnlocked(n) {
    if (!n.need) return true;
    if (n.need === 'seasons4') return State.get('miracleUnlocked');
    if (n.need === 'miracle') return State.get('miracleUnlocked');
    return true; // 已访问章节可自由回访
  }
  function showMapCard(n, unlocked) {
    const card = $('#mapCard');
    const domain = MAP_DOMAINS[n.domain];
    card.innerHTML = `
      <p class="mc-domain" style="color:${domain.color}">${domain.zh}</p>
      <h3>${n.name}</h3>
      <p>${n.desc}</p>
      ${unlocked
        ? `<button class="btn btn-primary" id="mcGo">${n.easter ? '开启彩蛋' : '前往'} <span>✦</span></button>`
        : `<button class="btn btn-ghost" disabled>${n.need === 'seasons4' || n.need === 'miracle' ? '收集四季星愿后开启' : '尚未解锁'}</button>`}`;
    card.classList.add('show');
    const goBtn = $('#mcGo', card);
    if (goBtn) goBtn.onclick = () => {
      card.classList.remove('show');
      closeMap();
      go(n.scene);
    };
  }
  function openMap() {
    buildMap();
    const ov = $('#mapOverlay');
    ov.classList.add('show');
    ov.setAttribute('aria-hidden', 'false');
    const viewport = $('#mapViewport'), world = $('#mapWorld');
    let scale = 0.72, ox = 0, oy = 0, dragging = false, sx = 0, sy = 0;
    function apply() { world.style.transform = `translate(calc(-50% + ${ox}px), calc(-50% + ${oy}px)) scale(${scale})`; }
    apply();
    viewport.onpointerdown = e => { dragging = true; sx = e.clientX - ox; sy = e.clientY - oy; };
    window.onpointermove = e => { if (dragging) { ox = e.clientX - sx; oy = e.clientY - sy; apply(); } };
    window.onpointerup = () => { dragging = false; };
    viewport.onwheel = e => { e.preventDefault(); scale = Math.max(0.4, Math.min(1.6, scale * (e.deltaY > 0 ? 0.92 : 1.08))); apply(); };
    viewport.ontouchmove = null;
    // 双指缩放
    let pinch = null;
    viewport.addEventListener('touchstart', e => { if (e.touches.length === 2) pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }, { passive: true });
    viewport.addEventListener('touchmove', e => {
      if (e.touches.length === 2 && pinch) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        scale = Math.max(0.4, Math.min(1.6, scale * (d / pinch))); pinch = d; apply();
      }
    }, { passive: true });
  }
  function closeMap() {
    const ov = $('#mapOverlay');
    ov.classList.remove('show');
    ov.setAttribute('aria-hidden', 'true');
    $('#mapCard').classList.remove('show');
  }
  $('#mapBtn').addEventListener('click', openMap);
  $('#mapClose').addEventListener('click', closeMap);

  /* ============================================================
     通用工具
     ============================================================ */
  function openModal(html) {
    $('#modalInner').innerHTML = `<button class="close-btn" id="modalX" aria-label="关闭">×</button>` + html;
    $('#modal').classList.add('show');
    $('#modal').setAttribute('aria-hidden', 'false');
    $('#modalX').addEventListener('click', closeModal);
  }
  function closeModal() {
    $('#modal').classList.remove('show');
    $('#modal').setAttribute('aria-hidden', 'true');
  }
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if ($('#modal').classList.contains('show')) closeModal();
    else if ($('#mapOverlay').classList.contains('show')) closeMap();
    else if ($('#easterOverlay').classList.contains('show') && easterOverlayClose) easterOverlayClose();
  });
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }
  function copyText(t) {
    const ta = document.createElement('textarea');
    ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    toast(ok ? '已复制到剪贴板 ✦' : '复制失败，请手动选择文字');
  }

  /* 高潮与飞行遮罩元素（动态注入） */
  const climax = document.createElement('div');
  climax.id = 'climaxOverlay'; climax.className = 'climax-overlay';
  climax.innerHTML = `<canvas id="climaxCanvas"></canvas><p class="climax-text" id="climaxText"></p><button class="btn btn-ghost climax-skip" id="climaxSkip">跳过动画</button>`;
  document.body.appendChild(climax);
  const flight = document.createElement('div');
  flight.id = 'flightOverlay'; flight.className = 'flight-overlay';
  flight.innerHTML = `<canvas id="flightCanvas"></canvas><button class="btn btn-ghost flight-skip" id="flightSkip">跳过</button>`;
  document.body.appendChild(flight);

  /* ---------- 启动 ---------- */
  const audioPref = State.get('audio') || {};
  Audio.setVolume(typeof audioPref.volume === 'number' ? audioPref.volume : 0.55);
  // 不自动播放，遵守自动播放限制；仅恢复用户上次调好的音量
  go('prologue');
  // 便于调试与自动化测试
  window.FS = { go, State, Audio };
})();
