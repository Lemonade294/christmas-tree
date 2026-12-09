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
  }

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

  /* ---------- 信件 ---------- */
  function showLetter(gift, index) {
    const art = ART[gift.art] || ART.default;
    $('#letterIllustration').innerHTML = art;
    $('#letterIndex').textContent = 'NO.' + String(index + 1).padStart(2, '0');
    $('#letterTitle').textContent = gift.title;

    const lines = [
      { q: gift.poem[0], from: gift.poem[1] },
      { q: gift.lit[0],  from: gift.lit[1] },
      { q: gift.net[0],  from: gift.net[1] }
    ];
    $('#letterBody').innerHTML = lines.map(l => `
      <div class="letter-line">
        <span class="letter-quote">${l.q}</span>
        <span class="letter-source">—— ${l.from}</span>
      </div>`).join('');

    openOverlay('#letterModal');
  }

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
    }, 1100);
  });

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
    FLOWERS.forEach((f, i) => {
      const btn = document.createElement('button');
      btn.className = 'flower-item';
      btn.dataset.key = f.key;
      btn.style.animationDelay = (i % 5) * 0.06 + 's';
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
          <p class="flower-card-words">${f.words}</p>
          <p class="flower-card-mood">♪ ${f.mood} · 正在播放</p>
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
    FlowerMusic.play(f.key);
    updateFlowerStates();
    updateFlowerCard(f);
    toast(`♪ ${f.name} · ${f.mood}`);
  }

  /* ---------- 启动 ---------- */
  initStarfield();
  initSnow();
  renderGifts();
  renderColors();
  renderFlowers();
  renderLettersWall();

  // 首屏轻提示
  setTimeout(() => {
    if (!tree.hasInteracted) toast('✦ 点右上角星星，开启这棵树的秘密');
  }, 2600);
})();
