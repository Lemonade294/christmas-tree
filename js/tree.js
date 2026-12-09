/* ============================================================
   粒子圣诞树 v2
   锐利荧光核心 · 粗细变化的螺旋笔触 · 底部宇宙星云 · 拖拽旋转 · 换色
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
      this.rotationX = -0.05;
      this.velocityY = 0.0026;
      this.velocityX = 0;
      this.dragging = false;
      this.lastPointer = { x: 0, y: 0 };
      this.color = { hex: '#ffb3d9', rgb: '255,179,217', glow: '255,105,180' };
      this.sprite = null;
      this.sparkSprite = null;
      this.t = 0;
      this.hasInteracted = false;

      this.resize();
      this.build();
      this.makeSprites();
      this.bindEvents();
      this.loop();
    }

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
      this.cy = h * 0.64;
      this.treeH = Math.min(h * 0.58, 620);
      this.maxR = this.treeH * 0.36;
      this.fov = Math.max(700, this.treeH * 1.6);
    }

    /* ---------- 粒子生成 ---------- */
    build() {
      const P = [];
      const layers = 20;

      // ① 螺旋树冠：一圈圈，线条粗细随层数与角度平滑波动（更密更亮）
      for (let layer = 0; layer < layers; layer++) {
        const t = layer / (layers - 1);              // 0 顶 1 底
        const y = -(1 - t) * this.treeH;
        const radius = Math.pow(t, 0.80) * this.maxR;
        const thickness = 0.55 + 0.45 * Math.pow(Math.sin(layer * 0.68 + 0.4), 2);
        const count = Math.floor(120 + t * 240);
        const phase = layer * 0.38;

        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + phase;
          const localThick = 0.65 + 0.35 * Math.pow(Math.sin(a * 2 + layer), 2);
          const r = Math.max(0, radius + (Math.random() - 0.5) * this.maxR * 0.018);
          P.push({
            x: Math.cos(a) * r,
            y: y + (Math.random() - 0.5) * this.treeH * 0.007,
            z: Math.sin(a) * r,
            size: (1.2 + Math.random() * 1.6) * thickness * localThick,
            phase: Math.random() * 6.28,
            speed: 0.5 + Math.random() * 1.6,
            bright: 0.85 + Math.random() * 0.15,
            kind: 'tree'
          });
        }
      }

      // ② 两条高亮螺旋灯串：更亮、更锐
      for (let s = 0; s < 2; s++) {
        for (let i = 0; i < 300; i++) {
          const t = i / 300;
          const y = -(1 - t) * this.treeH * 0.99;
          const radius = Math.pow(t, 0.80) * this.maxR * 1.015;
          const a = t * Math.PI * 2 * 4.2 + s * Math.PI;
          P.push({
            x: Math.cos(a) * radius,
            y,
            z: Math.sin(a) * radius,
            size: 1.7 + Math.random() * 1.7,
            phase: Math.random() * 6.28,
            speed: 1.0 + Math.random() * 1.8,
            bright: 1.0,
            kind: 'light'
          });
        }
      }

      // ③ 顶部心形（心形参数方程）—— 放大、空心轮廓清晰
      const heartTopY = -this.treeH * 1.09;
      const hs = this.treeH * 0.12 / 17;
      for (let i = 0; i < 300; i++) {
        const t = (i / 300) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        P.push({
          x: hx * hs + (Math.random() - 0.5) * 1.6,
          y: heartTopY - hy * hs + (Math.random() - 0.5) * 1.6,
          z: (Math.random() - 0.5) * 5,
          size: 1.5 + Math.random() * 1.6,
          phase: Math.random() * 6.28,
          speed: 0.8 + Math.random() * 1.6,
          bright: 1.0,
          kind: 'heart'
        });
      }

      // ④ 闪烁星点：散布在树上的"亮晶晶"
      for (let i = 0; i < 160; i++) {
        const t = Math.random();
        const radius = Math.pow(t, 0.8) * this.maxR * 1.02;
        const a = Math.random() * Math.PI * 2;
        P.push({
          x: Math.cos(a) * radius,
          y: -(1 - t) * this.treeH,
          z: Math.sin(a) * radius,
          size: 2.2 + Math.random() * 2.0,
          phase: Math.random() * 6.28,
          speed: 1.4 + Math.random() * 2.0,
          bright: 1.0,
          kind: 'spark'
        });
      }

      // ⑤ 树干
      for (let i = 0; i < 60; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * this.maxR * 0.10;
        P.push({
          x: Math.cos(a) * r,
          y: 2 + Math.random() * this.treeH * 0.09,
          z: Math.sin(a) * r,
          size: 1.2 + Math.random() * 2,
          phase: Math.random() * 6.28,
          speed: 0.5 + Math.random(),
          bright: 0.55,
          kind: 'trunk'
        });
      }

      // ⑥ 底部宇宙星云：范围大幅铺开，中心密、边缘疏
      for (let i = 0; i < 1150; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.pow(Math.random(), 0.5) * this.maxR * 2.95;
        P.push({
          x: Math.cos(a) * r,
          y: this.treeH * 0.01 + (Math.random() - 0.5) * 16,
          z: Math.sin(a) * r,
          size: 0.6 + Math.random() * 1.35,
          phase: Math.random() * 6.28,
          speed: 0.4 + Math.random() * 1.4,
          bright: 0.22 + Math.random() * 0.55,
          kind: 'ground'
        });
      }

      this.particles = P;
    }

    /* ---------- 发光贴图：锐利核心 + 快速衰减光晕 ---------- */
    makeSprites() {
      // 普通粒子：白亮核心 → 颜色 → 快速淡出
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0.00, 'rgba(255,255,255,1)');
      g.addColorStop(0.10, 'rgba(255,250,254,1)');
      g.addColorStop(0.20, `rgba(${this.color.rgb},1)`);
      g.addColorStop(0.40, `rgba(${this.color.rgb},0.72)`);
      g.addColorStop(0.62, `rgba(${this.color.glow},0.22)`);
      g.addColorStop(1.00, `rgba(${this.color.glow},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      this.sprite = c;

      // 星点：更锐、更白，十字星芒
      const s = document.createElement('canvas');
      s.width = s.height = 64;
      const sx = s.getContext('2d');
      const sg = sx.createRadialGradient(32, 32, 0, 32, 32, 32);
      sg.addColorStop(0.00, 'rgba(255,255,255,1)');
      sg.addColorStop(0.08, 'rgba(255,255,255,0.95)');
      sg.addColorStop(0.18, `rgba(${this.color.rgb},0.7)`);
      sg.addColorStop(0.45, `rgba(${this.color.glow},0.12)`);
      sg.addColorStop(1.00, `rgba(${this.color.glow},0)`);
      sx.fillStyle = sg;
      sx.fillRect(0, 0, 64, 64);
      sx.strokeStyle = `rgba(255,255,255,0.55)`;
      sx.lineWidth = 1;
      sx.beginPath();
      sx.moveTo(32, 8); sx.lineTo(32, 56);
      sx.moveTo(8, 32); sx.lineTo(56, 32);
      sx.stroke();
      this.sparkSprite = s;
    }

    setColor(color) {
      this.color = color;
      this.makeSprites();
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
        // 俯仰也做低通 → 松手前就不会有生硬的顿挫
        const targetX = Math.max(-0.5, Math.min(0.5, this.rotationX + dy * 0.003));
        this.rotationX += (targetX - this.rotationX) * 0.5;
        // 释放速度做平滑（低通），松手后的惯性不再突兀
        this.velocityY = this.velocityY * 0.6 + dx * 0.0009 * 0.4;
        this.velocityX = this.velocityX * 0.6 + dy * 0.0004 * 0.4;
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

    /* ---------- 渲染（帧率无关：所有增量按真实时间缩放） ---------- */
    loop(now) {
      now = now || performance.now();
      // dt 归一化到 60fps 的帧数倍率：1 = 恰好 1/60 秒
      let dt = (now - (this.lastT || now)) / (1000 / 60);
      if (!isFinite(dt) || dt <= 0) dt = 1;
      dt = Math.min(dt, 3.5);                 // 掉帧时限制步长，防止旋转跳变
      this.lastT = now;
      this.t += dt;

      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);

      if (!this.dragging) {
        this.rotationY += this.velocityY * dt;
        this.rotationX += this.velocityX * dt;
        // 指数平滑按 dt 折算 → 任何刷新率下减速曲线完全一致
        this.velocityY += (0.0026 - this.velocityY) * (1 - Math.pow(0.988, dt));
        this.velocityX *= Math.pow(0.94, dt);
        this.rotationX += (-0.05 - this.rotationX) * (1 - Math.pow(0.99, dt));
      }

      // 底部宇宙星云雾（压扁的径向渐变）
      ctx.save();
      ctx.translate(this.cx, this.cy + 26);
      ctx.scale(1, 0.26);
      const neb = ctx.createRadialGradient(0, 0, 0, 0, 0, this.maxR * 2.7);
      neb.addColorStop(0, `rgba(${this.color.rgb},0.14)`);
      neb.addColorStop(0.35, `rgba(${this.color.glow},0.05)`);
      neb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = neb;
      ctx.beginPath();
      ctx.arc(0, 0, this.maxR * 2.7, 0, 6.283);
      ctx.fill();
      ctx.restore();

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
        if (sx < -40 || sx > this.w + 40 || sy < -40 || sy > this.h + 40) continue;

        // 闪烁更明显 → 亮晶晶
        const twinkle = 0.55 + 0.45 * Math.sin(this.t * 0.025 * p.speed + p.phase);
        const depthFade = Math.max(0.45, Math.min(1, 1 - (z2 + this.maxR) / (this.maxR * 3.4)));
        let alpha = p.bright * twinkle * depthFade;
        if (p.kind === 'ground') alpha *= 0.55;
        if (p.kind === 'light') alpha = Math.min(1, alpha * 1.25);
        if (p.kind === 'spark') alpha = Math.min(1, alpha * 1.15);

        rendered.push({
          sx, sy,
          size: p.size * scale,
          alpha: Math.max(0.03, Math.min(1, alpha)),
          spark: p.kind === 'spark',
          heart: p.kind === 'heart'
        });
      }

      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < rendered.length; i++) {
        const r = rendered[i];
        const img = r.spark ? this.sparkSprite : this.sprite;
        if (r.heart) {
          // 心形：只画锐利核心，不叠柔光晕，避免过曝糊成一团
          const s = r.size * 2.3;
          ctx.globalAlpha = Math.min(1, r.alpha * 0.9);
          ctx.drawImage(img, r.sx - s / 2, r.sy - s / 2, s, s);
        } else {
          // 其它粒子：柔光晕 + 锐利核心 → 纯黑背景上更"亮晶晶"
          const s = r.size * 2.9;
          ctx.globalAlpha = Math.min(1, r.alpha * 0.32);
          ctx.drawImage(img, r.sx - s * 1.5 / 2, r.sy - s * 1.5 / 2, s * 1.5, s * 1.5);
          ctx.globalAlpha = Math.min(1, r.alpha * 1.35);
          ctx.drawImage(img, r.sx - s / 2, r.sy - s / 2, s, s);
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      requestAnimationFrame((n) => this.loop(n));
    }
  }

  global.ParticleTree = ParticleTree;
})(window);
