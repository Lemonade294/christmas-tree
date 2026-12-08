/* ============================================================
   粒子圣诞树：3D 螺旋粒子 + 顶部心形 + 拖拽旋转 + 换色
   ============================================================ */

(function (global) {
  'use strict';

  class ParticleTree {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: true });
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.particles = [];
      this.rotationY = 0;
      this.rotationX = -0.06;
      this.velocityY = 0.0026;
      this.velocityX = 0;
      this.dragging = false;
      this.lastPointer = { x: 0, y: 0 };
      this.color = { hex: '#ffb3d9', rgb: '255,179,217', glow: '255,105,180' };
      this.sprite = null;
      this.t = 0;
      this.hasInteracted = false;

      this.resize();
      this.build();
      this.makeSprite();
      this.bindEvents();
      this.loop();
    }

    /* ---------- 尺寸 ---------- */
    resize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.w = w;
      this.h = h;
      this.canvas.width = w * this.dpr;
      this.canvas.height = h * this.dpr;
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.cx = w / 2;
      this.cy = h * 0.60;
      this.treeH = Math.min(h * 0.60, 640);
      this.maxR = this.treeH * 0.33;
      this.fov = Math.max(700, this.treeH * 1.6);
    }

    /* ---------- 生成粒子 ---------- */
    build() {
      const P = [];
      const layers = 17;

      // 螺旋树冠：每层一圈粒子，逐层收窄并带上移相位，形成螺旋纹路
      for (let layer = 0; layer < layers; layer++) {
        const t = layer / (layers - 1);              // 0 顶 1 底
        const y = -(1 - t) * this.treeH;             // 顶部 y=-treeH，底部 y=0
        const radius = Math.pow(t, 0.78) * this.maxR; // 顶部半径小，底部半径大（正锥）
        const count = Math.floor(46 + t * 150);
        const phase = layer * 0.55;

        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + phase;
          const jitter = (Math.random() - 0.5) * this.maxR * 0.045;
          const r = Math.max(0, radius + jitter);
          P.push({
            x: Math.cos(a) * r,
            y: y + (Math.random() - 0.5) * this.treeH * 0.018,
            z: Math.sin(a) * r,
            size: 2.2 + Math.random() * 2.6,
            phase: Math.random() * Math.PI * 2,
            speed: 0.6 + Math.random() * 1.2,
            bright: 0.55 + Math.random() * 0.45,
            kind: 'tree'
          });
        }
      }

      // 螺旋上的“灯串”——更亮的粒子，沿螺旋上升
      for (let s = 0; s < 3; s++) {
        for (let i = 0; i < 150; i++) {
          const t = i / 150;
          const y = -(1 - t) * this.treeH * 0.98;
          const radius = Math.pow(t, 0.78) * this.maxR * 1.02;
          const a = t * Math.PI * 2 * 3.2 + s * (Math.PI * 2 / 3);
          P.push({
            x: Math.cos(a) * radius,
            y,
            z: Math.sin(a) * radius,
            size: 2.6 + Math.random() * 2.2,
            phase: Math.random() * 6.28,
            speed: 1.2 + Math.random() * 1.5,
            bright: 0.9,
            kind: 'light'
          });
        }
      }

      // 顶部心形（心形参数方程）
      const heartTopY = -this.treeH * 1.03;
      const hs = this.treeH * 0.075;
      for (let i = 0; i < 260; i++) {
        const t = (i / 260) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const scale = hs / 17;
        P.push({
          x: hx * scale + (Math.random() - 0.5) * 3,
          y: heartTopY - hy * scale + (Math.random() - 0.5) * 3,
          z: (Math.random() - 0.5) * 8,
          size: 2.0 + Math.random() * 2.4,
          phase: Math.random() * 6.28,
          speed: 0.8 + Math.random() * 1.6,
          bright: 0.95,
          kind: 'heart'
        });
      }

      // 树干
      for (let i = 0; i < 90; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * this.maxR * 0.12;
        P.push({
          x: Math.cos(a) * r,
          y: 2 + Math.random() * this.treeH * 0.10,
          z: Math.sin(a) * r,
          size: 1.8 + Math.random() * 2,
          phase: Math.random() * 6.28,
          speed: 0.5 + Math.random(),
          bright: 0.5,
          kind: 'trunk'
        });
      }

      // 地面散落的光点
      for (let i = 0; i < 420; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.pow(Math.random(), 0.6) * this.maxR * 1.75;
        P.push({
          x: Math.cos(a) * r,
          y: this.treeH * 0.02 + Math.random() * 6,
          z: Math.sin(a) * r,
          size: 1 + Math.random() * 2,
          phase: Math.random() * 6.28,
          speed: 0.4 + Math.random() * 1.4,
          bright: 0.3 + Math.random() * 0.5,
          kind: 'ground'
        });
      }

      this.particles = P;
    }

    /* ---------- 发光点贴图 ---------- */
    makeSprite() {
      const c = document.createElement('canvas');
      c.width = c.height = 48;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
      g.addColorStop(0, 'rgba(255,255,255,0.98)');
      g.addColorStop(0.14, `rgba(${this.color.rgb},0.95)`);
      g.addColorStop(0.42, `rgba(${this.color.rgb},0.34)`);
      g.addColorStop(1, `rgba(${this.color.glow},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 48, 48);
      this.sprite = c;
    }

    setColor(color) {
      this.color = color;
      this.makeSprite();
    }

    /* ---------- 事件 ---------- */
    bindEvents() {
      const down = (x, y) => {
        this.dragging = true;
        this.lastPointer = { x, y };
        this.velocityY = 0;
        this.velocityX = 0;
        this.hasInteracted = true;
        const hint = document.getElementById('dragHint');
        if (hint) hint.classList.add('hide');
      };
      const move = (x, y) => {
        if (!this.dragging) return;
        const dx = x - this.lastPointer.x;
        const dy = y - this.lastPointer.y;
        this.rotationY += dx * 0.006;
        this.rotationX = Math.max(-0.5, Math.min(0.5, this.rotationX + dy * 0.003));
        this.velocityY = dx * 0.0009;
        this.velocityX = dy * 0.0004;
        this.lastPointer = { x, y };
      };
      const up = () => { this.dragging = false; };

      this.canvas.addEventListener('pointerdown', e => { down(e.clientX, e.clientY); this.canvas.setPointerCapture(e.pointerId); });
      this.canvas.addEventListener('pointermove', e => move(e.clientX, e.clientY));
      this.canvas.addEventListener('pointerup', up);
      this.canvas.addEventListener('pointercancel', up);
      this.canvas.addEventListener('wheel', e => {
        e.preventDefault();
        this.hasInteracted = true;
        const hint = document.getElementById('dragHint');
        if (hint) hint.classList.add('hide');
        this.rotationY += e.deltaY * 0.0012;
      }, { passive: false });

      window.addEventListener('resize', () => { this.resize(); this.build(); });
    }

    /* ---------- 渲染 ---------- */
    loop() {
      this.t += 1;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);

      if (!this.dragging) {
        this.rotationY += this.velocityY;
        this.rotationX += this.velocityX;
        this.velocityY += (0.0026 - this.velocityY) * 0.012; // 回到匀速自转
        this.velocityX *= 0.94;
        this.rotationX += (-0.06 - this.rotationX) * 0.01;   // 缓慢回正
      }

      const cosY = Math.cos(this.rotationY), sinY = Math.sin(this.rotationY);
      const cosX = Math.cos(this.rotationX), sinX = Math.sin(this.rotationX);
      const rendered = [];

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        // Y 轴旋转
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;
        // X 轴旋转
        const y1 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;
        const scale = this.fov / (this.fov + z2 + this.treeH * 0.35);
        if (scale <= 0.15) continue;

        const sx = this.cx + x1 * scale;
        const sy = this.cy + y1 * scale;
        if (sx < -30 || sx > this.w + 30 || sy < -30 || sy > this.h + 30) continue;

        const twinkle = 0.72 + 0.28 * Math.sin(this.t * 0.02 * p.speed + p.phase);
        const depthFade = Math.max(0.35, Math.min(1, 1 - (z2 + this.maxR) / (this.maxR * 3.2)));
        let alpha = p.bright * twinkle * depthFade;
        if (p.kind === 'ground') alpha *= 0.55;
        if (p.kind === 'light') alpha = Math.min(1, alpha * 1.25);

        rendered.push({
          sx, sy,
          size: p.size * scale * (p.kind === 'heart' ? 1.15 : 1),
          alpha: Math.max(0.04, Math.min(1, alpha))
        });
      }

      // 远→近
      rendered.sort((a, b) => b.size - a.size);
      ctx.globalCompositeOperation = 'lighter';
      const sprite = this.sprite;
      for (let i = 0; i < rendered.length; i++) {
        const r = rendered[i];
        ctx.globalAlpha = r.alpha;
        const s = r.size * 3.2;
        ctx.drawImage(sprite, r.sx - s / 2, r.sy - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      requestAnimationFrame(() => this.loop());
    }
  }

  global.ParticleTree = ParticleTree;
})(window);
