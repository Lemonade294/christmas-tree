/* ============================================================
   交互层：星空 / 飘雪 / 菜单 / 礼物 / 信件 / 颜色 / 树洞
   ============================================================ */

(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- 星空 ---------- */
  function initStarfield() {
    const canvas = $('#starfield');
    const ctx = canvas.getContext('2d');
    let w, h, stars = [], dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = [];
      const count = Math.floor((w * h) / 5200);
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 1.2 + 0.2,
          a: Math.random() * 0.6 + 0.1,
          s: Math.random() * 0.02 + 0.004,
          p: Math.random() * 6.28
        });
      }
    }

    let t = 0;
    function draw() {
      t++;
      ctx.clearRect(0, 0, w, h);
      for (const st of stars) {
        const alpha = Math.max(0.05, st.a * (0.65 + 0.35 * Math.sin(t * st.s + st.p)));
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, 6.283);
        ctx.fillStyle = `rgba(255,240,250,${alpha})`;
        ctx.fill();
      }
      requestAnimationFrame(draw);
    }
    resize(); draw();
    window.addEventListener('resize', resize);
  }

  /* ---------- 飘雪 ---------- */
  function initSnow() {
    const canvas = $('#snow');
    const ctx = canvas.getContext('2d');
    let w, h, flakes = [], dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      flakes = [];
      const count = Math.floor(w / 14);
      for (let i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 2.2 + 0.6,
          vy: Math.random() * 0.55 + 0.18,
          vx: (Math.random() - 0.5) * 0.3,
          a: Math.random() * 0.4 + 0.15,
          p: Math.random() * 6.28
        });
      }
    }

    let t = 0;
    function draw() {
      t++;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(t * 0.012 + f.p) * 0.22;
        if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
        if (f.x < -6) f.x = w + 6;
        if (f.x > w + 6) f.x = -6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, 6.283);
        ctx.fillStyle = `rgba(255,255,255,${f.a})`;
        ctx.fill();
      }
      requestAnimationFrame(draw);
    }
    resize(); draw();
    window.addEventListener('resize', resize);
  }

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ---------- 遮罩 ---------- */
  function openOverlay(sel) {
    const el = $(sel);
    if (!el) return;
    el.classList.add('show');
    el.setAttribute('aria-hidden', 'false');
  }
  function closeOverlay(sel) {
    const el = $(sel);
    if (!el) return;
    el.classList.remove('show');
    el.setAttribute('aria-hidden', 'true');
  }
  function closeAll() {
    $$('.overlay.show').forEach(el => {
      el.classList.remove('show');
      el.setAttribute('aria-hidden', 'true');
    });
    closeMenu();
    if ($('#fiveSeasons')?.classList.contains('show')) closeFiveSeasons();
  }

  /* ---------- 五季星愿 · 回到旅程 ---------- */
  function openFiveSeasons() {
    // 跳回五季星愿主旅程（圣诞树是第五季的礼物，可随时回到旅程）
    if (globalThis.SFX) SFX.stamp();
    location.href = 'five-seasons/index.html';
  }
  function closeFiveSeasons() {
    const wrap = $('#fiveSeasons');
    wrap.classList.remove('show');
    wrap.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    // 延迟卸载 iframe，停止五季星愿内部的音频与动画
    setTimeout(() => {
      const frame = $('#fsFrame');
      if (frame) frame.setAttribute('src', 'about:blank');
    }, 420);
  }
  $('#fsBack').addEventListener('click', closeFiveSeasons);

  /* ---------- 菜单 ---------- */
  const menuToggle = $('#menuToggle');
  const menuPanel = $('#menuPanel');
  function closeMenu() {
    menuPanel.classList.remove('show');
    menuPanel.setAttribute('aria-hidden', 'true');
    menuToggle.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }
  menuToggle.addEventListener('click', e => {
    e.stopPropagation();
    const open = menuPanel.classList.toggle('show');
    menuToggle.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuPanel.setAttribute('aria-hidden', String(!open));
  });
  document.addEventListener('click', e => {
    if (!menuPanel.contains(e.target) && !menuToggle.contains(e.target)) closeMenu();
  });

  $$('.menu-item').forEach(item => {
    item.addEventListener('click', () => {
      closeMenu();
      const action = item.dataset.action;
      if (action === 'gifts') openOverlay('#giftWindow');
      if (action === 'colors') openOverlay('#colorPanel');
      if (action === 'hole') { renderLettersWall(); openOverlay('#holePanel'); }
      if (action === 'flowers') { openOverlay('#flowerPanel'); }
      if (action === 'five-seasons') { openFiveSeasons(); }
    });
  });

  $$('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closeOverlay(btn.closest('.overlay') ? '#' + btn.closest('.overlay').id : null));
  });
  $$('.overlay').forEach(ov => {
    ov.addEventListener('click', e => { if (e.target === ov) closeOverlay('#' + ov.id); });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });

  /* ---------- 礼物橱窗 ---------- */
  function renderGifts() {
    const grid = $('#giftGrid');
    grid.innerHTML = '';
    GIFTS.forEach((gift, i) => {
      const btn = document.createElement('button');
      btn.className = 'gift-item';
      btn.style.animationDelay = (i % 8) * 0.045 + 's';
      btn.innerHTML = `
        <span class="gift-hang"></span>
        <span class="gift-icon">${gift.icon}</span>
        <span class="gift-name">${gift.name}</span>`;
      btn.addEventListener('click', () => showLetter(gift, i));
      grid.appendChild(btn);
    });
  }

  /* ---------- 信件（打字机逐字浮现） ---------- */
  let typeTimer = null;
  let currentGift = null;
  let currentGiftIndex = 0;

  function showLetter(gift, index) {
    currentGift = gift;
    currentGiftIndex = index;
    const art = ART[gift.art] || ART.default;
    $('#letterIllustration').innerHTML = art;
    $('#letterIndex').textContent = 'NO.' + String(index + 1).padStart(2, '0');
    $('#letterTitle').textContent = gift.title;

    const lines = [
      { q: gift.poem[0], from: gift.poem[1] },
      { q: gift.lit[0],  from: gift.lit[1] },
      { q: gift.net[0],  from: gift.net[1] }
    ];
    const body = $('#letterBody');
    // 先建结构，文字留空
    body.innerHTML = lines.map(l => `
      <div class="letter-line">
        <span class="letter-quote" data-text="${l.q.replace(/"/g, '&quot;')}"></span>
        <span class="letter-source" data-text="—— ${l.from.replace(/"/g, '&quot;')}"></span>
      </div>`).join('');

    openOverlay('#letterModal');

    // 打字机：按行逐字
    clearInterval(typeTimer);
    const quotes = Array.from(body.querySelectorAll('[data-text]'));
    let li = 0, ci = 0;
    quotes.forEach(el => el.textContent = '');
    typeTimer = setInterval(() => {
      if (li >= quotes.length) { clearInterval(typeTimer); return; }
      const el = quotes[li];
      const full = el.dataset.text;
      if (ci < full.length) {
        el.textContent += full[ci];
        ci++;
        if (globalThis.SFX && ci % 2 === 0) SFX.tick();
      } else {
        li++; ci = 0;
      }
    }, 42);
  }

  /* ---------- 一键生成贺卡 ---------- */
  async function sharePoster() {
    if (!currentGift || !globalThis.Poster) return;
    const btn = $('#letterShare');
    btn.disabled = true;
    btn.textContent = '✦ 正在绘制…';
    toast('正在把这片星光装进贺卡…');
    try {
      const art = ART[currentGift.art] || ART.default;
      const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ffb3d9';
      const canvas = await Poster.generate({
        gift: currentGift,
        illustrationSVG: art,
        treeCanvas: $('#tree'),
        accent
      });
      $('#posterImage').src = canvas.toDataURL('image/png');
      openOverlay('#posterModal');
      if (globalThis.SFX) SFX.wish();
    } catch (e) {
      toast('贺卡生成失败，请重试');
    } finally {
      btn.disabled = false;
      btn.textContent = '✦ 生成贺卡 · 分享';
    }
  }
  $('#letterShare').addEventListener('click', sharePoster);
  $('#posterDownload').addEventListener('click', () => {
    const img = $('#posterImage');
    if (!img.src) return;
    const link = document.createElement('a');
    link.download = '冬日来信-贺卡.png';
    link.href = img.src;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast('贺卡已保存 ✦');
  });

  /* ---------- 颜色 ---------- */
  const tree = new ParticleTree($('#tree'));
  tree.setColor(COLORS[0]);

  function renderColors() {
    const grid = $('#colorGrid');
    grid.innerHTML = '';
    COLORS.forEach((c, i) => {
      const btn = document.createElement('button');
      btn.className = 'color-swatch' + (i === 0 ? ' active' : '');
      btn.innerHTML = `
        <span class="color-dot" style="background:${c.hex};color:${c.hex}"></span>
        <span class="color-name">${c.name}</span>`;
      btn.addEventListener('click', () => {
        $$('.color-swatch').forEach(s => s.classList.remove('active'));
        btn.classList.add('active');
        document.documentElement.style.setProperty('--accent', c.hex);
        document.documentElement.style.setProperty('--accent-rgb', c.rgb);
        tree.setColor(c);
        $('#colorPreviewDot').style.background = c.hex;
        $('#colorPreviewDot').style.boxShadow = `0 0 12px ${c.hex}`;
        $('#colorPreviewName').textContent = c.name + (i === 0 ? ' · 默认' : '');
        if (globalThis.SFX) SFX.colorSlide();
        toast(`树已换上「${c.name}」`);
      });
      grid.appendChild(btn);
    });
  }

  /* ---------- 树洞 ---------- */
  const HOLE_KEY = 'xmas_tree_hole_v1';
  function loadLetters() {
    try {
      const raw = localStorage.getItem(HOLE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data)) return data;
      }
    } catch (e) { /* 忽略损坏数据 */ }
    const seeds = SEED_LETTERS.map((s, i) => ({ id: 'seed-' + i, text: s.text, time: s.time }));
    try { localStorage.setItem(HOLE_KEY, JSON.stringify(seeds)); } catch (e) {}
    return seeds;
  }
  function saveLetters(list) {
    try { localStorage.setItem(HOLE_KEY, JSON.stringify(list)); } catch (e) {}
  }
  let letters = loadLetters();

  const holeInput = $('#holeInput');
  const envelope = $('#envelopePreview');
  const envelopePaper = $('#envelopePaper');
  const charCount = $('#holeCharCount');

  holeInput.addEventListener('input', () => {
    const v = holeInput.value;
    charCount.textContent = `${v.length} / 200`;
    envelopePaper.textContent = v || '在这里写下你的心事…';
    envelope.classList.remove('sealed');
  });

  $('#sealBtn').addEventListener('click', () => {
    const text = holeInput.value.trim();
    if (!text) { toast('先写点什么，再封进信封吧'); holeInput.focus(); return; }
    if (globalThis.SFX) { SFX.paper(); setTimeout(() => SFX.stamp(), 420); }
    const now = new Date();
    const time = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    letters.push({ id: 'me-' + Date.now(), text, time });
    saveLetters(letters);
    envelope.classList.add('sealed');
    toast('✦ 信封已封好，投进树洞了');
    setTimeout(() => {
      holeInput.value = '';
      charCount.textContent = '0 / 200';
      envelopePaper.textContent = '在这里写下你的心事…';
      envelope.classList.remove('sealed');
      switchTab('read');
      renderLettersWall();
      // 情绪回信：树听懂了，落下一片发光的叶子
      setTimeout(() => dropReplyLeaf(), 500);
    }, 1100);
  });

  /* ---------- 情绪回信：发光的叶子 ---------- */
  const REPLIES = [
    '你的心事，树听到了。\n今晚风很轻，愿你睡个好觉。',
    '树把你的话藏进了年轮里。\n慢慢来，好东西都在路上。',
    '别担心，银河系都听见了。\n愿你今晚的梦，是甜的。',
    '这棵树上，又多了一个懂你的人。\n先好好休息吧。'
  ];
  function dropReplyLeaf() {
    const layer = $('#leafLayer');
    const leaf = document.createElement('div');
    leaf.className = 'reply-leaf';
    const msg = REPLIES[Math.floor(Math.random() * REPLIES.length)];
    leaf.innerHTML = `
      <svg class="reply-leaf-svg" viewBox="0 0 120 180" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="leafGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fff2f8"/>
            <stop offset="55%" stop-color="#ffd6e8"/>
            <stop offset="100%" stop-color="#ff9ec8"/>
          </linearGradient>
        </defs>
        <path d="M60 8 C 20 40, 8 95, 60 172 C 112 95, 100 40, 60 8 Z" fill="url(#leafGrad)" stroke="#ff8dc0" stroke-width="1.5"/>
        <path d="M60 18 L60 160" stroke="#e86a9f" stroke-width="1.2" opacity="0.6"/>
        <path d="M60 55 L38 45 M60 80 L84 70 M60 105 L40 96 M60 130 L82 120" stroke="#e86a9f" stroke-width="1" opacity="0.5"/>
      </svg>
      <div class="reply-leaf-text">${msg.replace(/\n/g, '<br>')}</div>`;
    layer.appendChild(leaf);
    if (globalThis.SFX) SFX.leaf();
    // 触发动画
    requestAnimationFrame(() => leaf.classList.add('falling'));
    setTimeout(() => leaf.remove(), 6000);
  }

  $$('.hole-tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });
  function switchTab(name) {
    $$('.hole-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
    $('#tabWrite').classList.toggle('active', name === 'write');
    $('#tabRead').classList.toggle('active', name === 'read');
    if (name === 'read') renderLettersWall();
  }

  function renderLettersWall() {
    const wall = $('#lettersWall');
    $('#holeCount').textContent = letters.length;
    wall.innerHTML = '';
    if (!letters.length) {
      wall.innerHTML = '<div class="empty-wall">树洞还是空的。<br>写下第一封信吧。</div>';
      return;
    }
    [...letters].reverse().forEach((l, i) => {
      const el = document.createElement('div');
      el.className = 'wall-letter';
      el.style.setProperty('--tilt', ((i % 5) - 2) * 1.5 + 'deg');
      el.innerHTML = `
        <span class="wall-letter-seal">✦</span>
        <div class="wall-letter-text">${escapeHtml(l.text)}</div>
        <div class="wall-letter-meta">—— ${l.time}</div>`;
      el.addEventListener('click', () => openHoleLetter(l));
      wall.appendChild(el);
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function openHoleLetter(l) {
    $('#openLetterPaper').textContent = l.text + '\n\n　　—— ' + l.time;
    openOverlay('#openLetter');
  }

  /* ---------- 花语 ---------- */
  function renderFlowers() {
    const garden = $('#flowerGarden');
    garden.innerHTML = '';
    garden.style.gridTemplateColumns = 'repeat(6, 1fr)'; // 11 朵花排布更紧凑
    FLOWERS.forEach((f, i) => {
      const btn = document.createElement('button');
      btn.className = 'flower-item';
      btn.dataset.key = f.key;
      btn.style.animationDelay = (i % 6) * 0.05 + 's';
      btn.innerHTML = `
        <span class="flower-note">♪</span>
        <span class="flower-icon">${f.icon}</span>
        <span class="flower-name">${f.name}</span>`;
      btn.addEventListener('click', () => selectFlower(f, btn));
      garden.appendChild(btn);
    });
  }

  function updateFlowerStates() {
    $$('.flower-item').forEach(el => {
      const playing = FlowerMusic.isPlaying() && FlowerMusic.isPlaying(el.dataset.key);
      el.classList.toggle('playing', playing);
    });
  }

  function updateFlowerCard(f) {
    const card = $('#flowerCard');
    if (!f) {
      card.innerHTML = `
        <div class="flower-card-empty">
          <span class="flower-card-empty-icon">🥀</span>
          <p>点一朵花，听它把花语唱给你听</p>
        </div>`;
      return;
    }
    card.innerHTML = `
      <div class="flower-card-inner">
        <span class="flower-card-icon">${f.icon}</span>
        <div class="flower-card-text">
          <h3 class="flower-card-name">${f.name} <span class="flower-card-meaning">${f.meaning}</span></h3>
          <p class="flower-card-song">♪ 《${f.song}》 · ${f.artist}</p>
          <p class="flower-card-words">${f.words}</p>
          <p class="flower-card-mood">${f.mood} · 正在播放</p>
        </div>
        <button class="flower-stop" id="flowerStop">停下旋律</button>
      </div>`;
    $('#flowerStop').addEventListener('click', () => {
      FlowerMusic.stop();
      updateFlowerStates();
      updateFlowerCard(null);
      toast('旋律已停在风里');
    });
  }

  function selectFlower(f, btn) {
    // 再点同一朵花 → 停止
    if (FlowerMusic.isPlaying(f.key)) {
      FlowerMusic.stop();
      updateFlowerStates();
      updateFlowerCard(null);
      toast('旋律已停在风里');
      return;
    }
    FlowerMusic.play(f.key, f.file || '');
    updateFlowerStates();
    updateFlowerCard(f);
    toast(`♪ 《${f.song}》 · ${f.artist}`);
  }

  /* ---------- 特调饮品：元素 + 鸡尾酒杯 ---------- */
  const DRINK_ELEMENTS = [
    { name: '晚霞', icon: '🌅', c: '#ff9e8a' },
    { name: '书本', icon: '📖', c: '#d8b98a' },
    { name: '酒',   icon: '🍷', c: '#c0476c' },
    { name: '月光', icon: '🌙', c: '#bcd3f5' },
    { name: '樱花', icon: '🌸', c: '#ffb7d5' },
    { name: '初雪', icon: '❄️', c: '#daeafb' },
    { name: '深海', icon: '🌊', c: '#5aa9d6' },
    { name: '星河', icon: '🌌', c: '#9b86e0' },
    { name: '咖啡', icon: '☕', c: '#a9794f' },
    { name: '蜂蜜', icon: '🍯', c: '#f0c25e' },
    { name: '薄荷', icon: '🌿', c: '#8fd6b0' },
    { name: '火焰', icon: '🔥', c: '#ff8a5c' },
    { name: '羽毛', icon: '🪶', c: '#e8e0d2' },
    { name: '墨',   icon: '🖋️', c: '#8a93b8' }
  ];
  let selectedEls = [];   // 存元素 index
  let drinkName = '';

  // 生成马天尼鸡尾酒杯 SVG（三色液体渐变）
  function cocktailSVG(els, animate) {
    const cols = els.map(i => DRINK_ELEMENTS[i]?.c || '#ffb3d9');
    const c1 = cols[0] || '#ffb3d9', c2 = cols[1] || '#ffd1e6', c3 = cols[2] || '#ff85c0';
    const gid = 'gd' + Math.random().toString(36).slice(2, 8);
    const liquidClass = animate ? 'gd-liquid' : '';
    return `<svg class="gd-glass" viewBox="0 0 90 110" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="52%" stop-color="${c2}"/>
          <stop offset="100%" stop-color="${c3}"/>
        </linearGradient>
        <clipPath id="${gid}c"><polygon points="10,14 80,14 45,60"/></clipPath>
      </defs>
      <!-- 杯中液体 -->
      <g clip-path="url(#${gid}c)">
        <polygon class="${liquidClass}" points="10,14 80,14 45,60" fill="url(#${gid})" opacity="0.92"/>
        <circle cx="34" cy="30" r="3" fill="#fff" opacity="0.5"/>
        <circle cx="52" cy="38" r="2" fill="#fff" opacity="0.45"/>
        <circle cx="45" cy="24" r="1.6" fill="#fff" opacity="0.6"/>
      </g>
      <!-- 杯身 -->
      <polygon points="10,14 80,14 45,60" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="2"/>
      <line x1="45" y1="60" x2="45" y2="88" stroke="rgba(255,255,255,0.7)" stroke-width="2.5"/>
      <ellipse cx="45" cy="90" rx="20" ry="4" fill="none" stroke="rgba(255,255,255,0.7)" stroke-width="2"/>
      <!-- 杯沿高光 -->
      <line x1="12" y1="15" x2="78" y2="15" stroke="#fff" stroke-width="1" opacity="0.55"/>
    </svg>`;
  }

  function renderDrinkElements() {
    const box = $('#drinkElements');
    box.innerHTML = '';
    DRINK_ELEMENTS.forEach((el, i) => {
      const btn = document.createElement('button');
      btn.className = 'drink-el' + (selectedEls.includes(i) ? ' selected' : '');
      btn.dataset.idx = i;
      btn.innerHTML = `<span class="drink-el-ico">${el.icon}</span><span class="drink-el-name">${el.name}</span>`;
      btn.addEventListener('click', () => {
        const at = selectedEls.indexOf(i);
        if (at >= 0) selectedEls.splice(at, 1);
        else {
          if (selectedEls.length >= 3) selectedEls.shift(); // 满 3 个则挤掉最早的
          selectedEls.push(i);
        }
        renderDrinkElements();
        updateDrinkFormula();
      });
      box.appendChild(btn);
    });
  }

  function updateDrinkFormula() {
    const slots = $$('.drink-formula .slot');
    slots.forEach((s, i) => {
      if (i < 3) {
        const el = selectedEls[i];
        if (el !== undefined) {
          s.textContent = DRINK_ELEMENTS[el].icon;
          s.classList.add('filled');
        } else {
          s.textContent = '？';
          s.classList.remove('filled');
        }
      }
    });
    const result = slots[3];
    result.textContent = drinkName || '?';
  }

  function previewDrink() {
    if (selectedEls.length < 3) { toast('先选满三样东西吧'); return; }
    if (!drinkName.trim()) { toast('给这杯特调取个名字'); $('#drinkName').focus(); return; }
    drinkName = drinkName.trim();
    updateDrinkFormula();
    const box = $('#drinkCocktail');
    box.innerHTML = `
      <div class="drink-preview-card" style="position:relative">
        ${cocktailSVG(selectedEls, true)}
        <span class="drink-preview-name">${drinkName}</span>
      </div>`;
    // 揉碎动画：三个元素飞入酒杯
    const card = box.querySelector('.drink-preview-card');
    const rect = card.getBoundingClientRect();
    selectedEls.forEach((ei, k) => {
      const p = document.createElement('span');
      p.className = 'mix-particle';
      p.textContent = DRINK_ELEMENTS[ei].icon;
      p.style.left = (12 + k * 22) + 'px';
      p.style.top = '0px';
      p.style.setProperty('--dx', (30 - k * 14) + 'px');
      p.style.setProperty('--dy', '46px');
      p.style.setProperty('--dx2', (36 - k * 12) + 'px');
      p.style.setProperty('--rot', (k % 2 ? 120 : -110) + 'deg');
      p.style.animationDelay = (k * 0.22) + 's';
      card.appendChild(p);
    });
    if (globalThis.SFX) SFX.wish();
    toast(`✦ 「${drinkName}」调好了`);
  }

  function initDrinkBuilder() {
    const builder = $('#drinkBuilder');
    $('#drinkBuilderHead').addEventListener('click', () => {
      const open = builder.classList.toggle('open');
      $('#drinkBuilderHead').setAttribute('aria-expanded', String(open));
    });
    $('#drinkName').addEventListener('input', e => {
      drinkName = e.target.value.trim();
      updateDrinkFormula();
    });
    $('#drinkMixBtn').addEventListener('click', previewDrink);
    renderDrinkElements();
    updateDrinkFormula();
  }

  // 收信人侧：渲染拆开后的特调（带揉碎动画）
  function renderReceivedDrink(drink) {
    const stage = $('#geDrinkStage');
    if (!drink || !Array.isArray(drink.e) || drink.e.length < 3) { stage.innerHTML = ''; return; }
    const els = drink.e;
    const name = drink.n || '无名特调';
    const formula = els.map(i => `<span class="ico">${DRINK_ELEMENTS[i]?.icon || '✦'}</span> ${DRINK_ELEMENTS[i]?.name || '?'}`).join(' + ');
    stage.innerHTML = `
      <div class="gd-card">
        <div class="gd-glass-wrap mixing">${cocktailSVG(els, true)}</div>
        <div class="gd-info">
          <div class="gd-label">✦ 附赠的一杯特调 ✦</div>
          <div class="gd-name">${name}</div>
          <div class="gd-formula">${formula}</div>
          <div class="gd-poem">把三样东西揉碎，倒进这只杯子，敬你。</div>
        </div>
      </div>`;
  }

  /* ---------- 时间感知环境光 ---------- */
  function applyTimeAmbient() {
    const h = new Date().getHours();
    let period, ambient;
    if (h >= 5 && h < 9) {        // 清晨：清透晨光粉
      period = 'morning';
      ambient = { rgb: '255,205,220', strength: 0.16 };
    } else if (h >= 9 && h < 17) { // 白天：中性暖粉
      period = 'day';
      ambient = { rgb: '255,222,235', strength: 0.09 };
    } else if (h >= 17 && h < 21) {// 黄昏：暖金
      period = 'dusk';
      ambient = { rgb: '255,190,160', strength: 0.16 };
    } else {                      // 深夜：极光紫
      period = 'aurora';
      ambient = { rgb: '150,120,220', strength: 0.18 };
    }
    document.body.dataset.time = period;
    if (tree) tree.setAmbient(ambient);
  }

  /* ---------- 纯前端专属链接 ---------- */
  function encodeShare(name, msg, drink) {
    const payload = { n: name, m: msg, t: Date.now() };
    if (drink && drink.e && drink.e.length >= 3) payload.d = drink;
    const json = JSON.stringify(payload);
    // UTF-8 安全的 base64
    return btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeShare(code) {
    try {
      let s = code.replace(/-/g, '+').replace(/_/g, '/');
      while (s.length % 4) s += '=';
      return JSON.parse(decodeURIComponent(escape(atob(s))));
    } catch (e) { return null; }
  }

  $('#giftLinkBtn').addEventListener('click', () => {
    const text = holeInput.value.trim();
    if (!text) { toast('先写下想对 TA 说的话'); holeInput.focus(); return; }
    const name = $('#giftFriendName').value.trim() || '你';
    const drink = (selectedEls.length >= 3 && drinkName.trim())
      ? { e: selectedEls.slice(), n: drinkName.trim() }
      : null;
    const code = encodeShare(name, text, drink);
    const url = location.origin + location.pathname + '#letter=' + code;
    const copy = () => {
      // 用临时 textarea + execCommand，同步可靠（不依赖异步 clipboard 权限）
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) toast('✦ 专属链接已复制，发给 TA 吧');
      else { window.prompt('复制这条专属链接，发给 TA：', url); }
      // 同时把链接显示在 toast 之外的可读处（防止复制失败时用户找不到）
      console.log('专属链接：', url);
    };
    if (globalThis.SFX) SFX.wish();
    copy();
  });

  // 收到专属链接：显示锁住的信封（文字完全藏在信纸里）
  let giftOpenBound = false;
  let giftTypeTimer = null;
  function showGiftEnvelope(data) {
    if (!data || !data.m) return false;
    const name = data.n || '你';
    const msg = data.m;
    const ge = $('#giftEnvelope');

    // 重置到锁住状态
    clearInterval(giftTypeTimer);
    ge.classList.remove('leaving', 'opening');
    $('#geSealName').textContent = name;
    $('#geNameLabel').textContent = name;
    $('#geToName').textContent = name;
    $('#geLetterText').textContent = '';
    $('#geLetterText').classList.remove('done');
    $('#geDrinkStage').innerHTML = '';
    ge.classList.add('show');
    ge.setAttribute('aria-hidden', 'false');
    $('#intro').style.display = 'none';

    // 拆开以后，逐字浮现正文（打字机），然后渲染特调
    function revealLetter() {
      const textEl = $('#geLetterText');
      let ci = 0;
      giftTypeTimer = setInterval(() => {
        if (ci < msg.length) {
          textEl.textContent += msg[ci++];
          if (ci % 2 === 0 && globalThis.SFX) SFX.tick();
        } else {
          clearInterval(giftTypeTimer);
          textEl.classList.add('done');
          // 正文写完后，特调带着揉碎动画登场
          renderReceivedDrink(data.d);
          if (globalThis.SFX && data.d) SFX.wish();
        }
      }, 55);
    }

    if (!giftOpenBound) {
      giftOpenBound = true;
      // 第一次点击：拆封 → 停留欣赏信件（不自动跳走）
      $('#geOpen').addEventListener('click', () => {
        if (globalThis.SFX) { SFX.resume(); SFX.paper(); setTimeout(() => SFX.stamp(), 320); }
        ge.classList.add('opening');
        setTimeout(revealLetter, 900); // 信纸升起后再开始写字
      });
      // 第二次点击：收好信 → 才点亮树
      $('#geContinue').addEventListener('click', () => {
        clearInterval(giftTypeTimer);
        if (globalThis.SFX) SFX.wish();
        tree.startAssemble();
        ge.classList.add('leaving');
        setTimeout(() => {
          ge.classList.remove('show', 'opening');
          tree.hasInteracted = true;
          toast('✦ ' + name + '，这封信与这棵树，都是给你的');
        }, 1000);
      });
    }
    return true;
  }
  function checkIncomingLetter() {
    const m = location.hash.match(/[#&]letter=([^&]+)/);
    if (!m) return false;
    return showGiftEnvelope(decodeShare(m[1]));
  }
  // 页面内点击专属链接时，hash 变化但不会重载 → 监听处理
  window.addEventListener('hashchange', () => {
    const m = location.hash.match(/[#&]letter=([^&]+)/);
    if (m) showGiftEnvelope(decodeShare(m[1]));
  });

  /* ---------- 从五季星愿「选一束花」而来：直接进树 + 自动播放花语 ---------- */
  function enterTreeWithFlower(key) {
    const f = FLOWERS.find(x => x.key === key);
    // 跳过开屏信封，直接让星光汇聚成树
    const intro = $('#intro');
    if (intro) intro.style.display = 'none';
    tree.startAssemble();
    tree.hasInteracted = false;
    if (f) {
      openOverlay('#flowerPanel');
      // 高亮这束被选中带进来的花
      $$('.flower-item').forEach(el => el.classList.toggle('selected', el.dataset.key === key));
      // 尝试自动播放（可能被浏览器自动播放策略拦截）
      FlowerMusic.play(f.key, f.file || '');
      updateFlowerStates();
      updateFlowerCard(f);
      setTimeout(() => {
        if (FlowerMusic.isPlaying(key)) {
          toast(`♡ 这束「${f.name}」陪你一起走进来 —— ${f.meaning}`);
        } else {
          // 自动播放被拦截：引导用户点一下这朵花
          toast(`♡ 点一下这朵「${f.name}」，让花语轻轻响起`);
        }
      }, 700);
    }
  }

  /* ---------- 开屏：打开信封 → 汇聚成树 ---------- */
  function bindIntro() {
    const intro = $('#intro');
    $('#introOpen').addEventListener('click', (e) => {
      e.stopPropagation();
      if (globalThis.SFX) { SFX.resume(); SFX.paper(); setTimeout(() => SFX.stamp(), 350); }
      intro.classList.add('opening');
      setTimeout(() => {
        tree.startAssemble();
        intro.classList.add('leaving');
        setTimeout(() => {
          intro.style.display = 'none';
          tree.hasInteracted = false;
          setTimeout(() => {
            if (!tree.hasInteracted) toast('✦ 点右上角星星，开启这棵树的秘密');
          }, 1800);
        }, 1100);
      }, 1200);
    });
  }

  /* ---------- 控制台彩蛋 ---------- */
  function consoleEgg() {
    const treeArt = `
            /\\\\
           /  \\\\
          / /\\\\\\ \\
         / /    \\ \\
        / /  /\\  \\ \\
       / /  /  \\  \\ \\
      /_/  /____\\  \\_\\
          /|    |\\
         / | || | \\\\
           | || |
        __| || |__
       /_________\\
          \\  ||  /
           \\ || /
            \\||/
             \\/`;
    console.log('%c' + treeArt, 'color:#ffb3d9;font-family:monospace;line-height:1.1;text-shadow:0 0 8px #ff85c0;');
    console.log('%c嘿，别找了，真正的浪漫在页面里，不在代码里。', 'color:#e8c99b;font-size:13px;letter-spacing:1px;');
  }

  /* ---------- 启动 ---------- */
  initStarfield();
  initSnow();
  renderGifts();
  renderColors();
  renderFlowers();
  renderLettersWall();
  initDrinkBuilder();
  applyTimeAmbient();
  consoleEgg();

  // 若有专属链接，走"锁住的信封"流程；若带 flower 参数（从五季星愿选花而来）直接进树播花语；否则走普通开屏
  const hasIncoming = checkIncomingLetter();
  const flowerParam = new URLSearchParams(location.search).get('flower');
  if (hasIncoming) {
    // 专属链接流程（已在 checkIncomingLetter 内处理）
  } else if (flowerParam) {
    enterTreeWithFlower(flowerParam);
  } else {
    bindIntro();
  }

  // 每 10 分钟刷新一次时间光色
  setInterval(applyTimeAmbient, 10 * 60 * 1000);
})();
