/* ============================================================
   粒子圣诞树 v3
   锐利荧光核心 · 粗细螺旋 · 底部星云 · 帧率无关旋转
   + 粒子汇聚成形 · 树顶心跳 · 长按许愿 · 时间感知光色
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

      // —— 汇聚动画 ——
      this.assemble = 0;              // 0 全部聚在中心，1 完全成形
      this.assembleTarget = 1;        // 打开信封后置 1
      this.assembleStart = null;

      // —— 心跳 ——
      this.heartBPM = 68;             // 基础心率
      this.heartBoost = 0;            // 许愿时临时加速（0~1）
      this.wishFlash = 0;            // 许愿回应闪光
      this.heartScale = 1;

      // —— 时间感知环境光 ——
      this.ambient = { rgb: '255,179,217', strength: 0.14 };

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
      // 心形中心（屏幕坐标），用于长按命中检测
      this.heartCX = this.cx;
      this.heartCY = this.cy - this.treeH * 1.09 * (this.fov / (this.fov + this.treeH * 0.35));
      this.heartR = this.treeH * 0.12 * 0.95;
    }

    /* ---------- 粒子生成 ---------- */
    build() {
      const P = [];
      const layers = 20;

      // ① 螺旋树冠
      for (let layer = 0; layer < layers; layer++) {
        const t = layer / (layers - 1);
        const y = -(1 - t) * this.treeH;
        const radius = Math.pow(t, 0.80) * this.maxR;
        const thickness = 0.55 + 0.45 * Math.pow(Math.sin(layer * 0.68 + 0.4), 2);
        const count = Math.floor(120 + t * 240);
        const phase = layer * 0.38;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + phase;
          const localThick = 0.65 + 0.35 * Math.pow(Math.sin(a * 2 + layer), 2);
          const r = Math.max(0, radius + (Math.random() - 0.5) * this.maxR * 0.018);
          P.push(this.mk(Math.cos(a) * r, y + (Math.random() - 0.5) * this.treeH * 0.007,
            Math.sin(a) * r, (1.2 + Math.random() * 1.6) * thickness * localThick,
            0.85 + Math.random() * 0.15, 'tree'));
        }
      }

      // ② 高亮螺旋灯串
      for (let s = 0; s < 2; s++) {
        for (let i = 0; i < 300; i++) {
          const t = i / 300;
          const y = -(1 - t) * this.treeH * 0.99;
          const radius = Math.pow(t, 0.80) * this.maxR * 1.015;
          const a = t * Math.PI * 2 * 4.2 + s * Math.PI;
          P.push(this.mk(Math.cos(a) * radius, y, Math.sin(a) * radius,
            1.7 + Math.random() * 1.7, 1.0, 'light'));
        }
      }

      // ③ 顶部心形
      const heartTopY = -this.treeH * 1.09;
      const hs = this.treeH * 0.12 / 17;
      for (let i = 0; i < 300; i++) {
        const t = (i / 300) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        P.push(this.mk(hx * hs + (Math.random() - 0.5) * 1.6,
          heartTopY - hy * hs + (Math.random() - 0.5) * 1.6,
          (Math.random() - 0.5) * 5, 1.5 + Math.random() * 1.6, 1.0, 'heart'));
      }

      // ④ 闪烁星点
      for (let i = 0; i < 160; i++) {
        const t = Math.random();
        const radius = Math.pow(t, 0.8) * this.maxR * 1.02;
        const a = Math.random() * Math.PI * 2;
        P.push(this.mk(Math.cos(a) * radius, -(1 - t) * this.treeH, Math.sin(a) * radius,
          2.2 + Math.random() * 2.0, 1.0, 'spark'));
      }

      // ⑤ 树干
      for (let i = 0; i < 60; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * this.maxR * 0.10;
        P.push(this.mk(Math.cos(a) * r, 2 + Math.random() * this.treeH * 0.09,
          Math.sin(a) * r, 1.2 + Math.random() * 2, 0.55, 'trunk'));
      }

      // ⑥ 底部宇宙星云
      for (let i = 0; i < 1150; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.pow(Math.random(), 0.5) * this.maxR * 2.95;
        P.push(this.mk(Math.cos(a) * r,
          this.treeH * 0.01 + (Math.random() - 0.5) * 16,
          Math.sin(a) * r, 0.6 + Math.random() * 1.35,
          0.22 + Math.random() * 0.55, 'ground'));
      }

      this.particles = P;
    }

    // 单粒子工厂：附带汇聚起点（中心随机球）+ 出场延迟
    mk(x, y, z, size, bright, kind) {
      const a = Math.random() * Math.PI * 2;
      const rr = Math.pow(Math.random(), 0.5) * this.maxR * 0.12;
      return {
        x, y, z, size, bright, kind,
        ox: Math.cos(a) * rr, oy: (Math.random() - 0.5) * this.treeH * 0.1, oz: Math.sin(a) * rr,
        phase: Math.random() * 6.28,
        speed: 0.5 + Math.random() * 1.6,
        delay: Math.random() * 0.35      // 汇聚错峰
      };
    }

    /* ---------- 发光贴图 ---------- */
    makeSprites() {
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
      sx.strokeStyle = 'rgba(255,255,255,0.55)';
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

    setAmbient(ambient) {
      this.ambient = ambient;
    }

    /* ---------- 汇聚：打开信封后调用 ---------- */
    startAssemble() {
      this.assemble = 0;
      this.assembleStart = performance.now();
      this.assembleTarget = 1;
    }

    /* ---------- 许愿：心跳加速 + 闪光回应 ---------- */
    makeWish() {
      this.heartBoost = 1;
      this.wishFlash = 1;
      // 2.6 秒后心跳缓缓恢复
      clearTimeout(this._wishTimer);
      this._wishTimer = setTimeout(() => { this.heartBoost = 0; }, 2600);
    }

    // 命中检测：屏幕坐标是否落在心形上
    isHeartAt(x, y) {
      const dx = x - this.heartCX;
      const dy = y - this.heartCY;
      return dx * dx + dy * dy <= this.heartR * this.heartR;
    }

    /* ---------- 事件 ---------- */
    bindEvents() {
      let holdTimer = null;
      let heldOnHeart = false;

      const down = (x, y) => {
        this.dragging = true;
        this.lastPointer = { x, y };
        this.velocityY = 0;
        this.velocityX = 0;
        this.hasInteracted = true;
        const hint = document.getElementById('dragHint');
        if (hint) hint.classList.add('hide');

        // 长按爱心许愿
        if (this.assemble > 0.6 && this.isHeartAt(x, y)) {
          heldOnHeart = true;
          const tip = document.getElementById('wishHint');
          if (tip) tip.classList.add('show');
          holdTimer = setTimeout(() => {
            if (heldOnHeart) {
              this.makeWish();
              if (global.SFX) global.SFX.wish();
              if (tip) { tip.textContent = '✦ 愿望已收到，星星替你记着'; }
              setTimeout(() => { if (tip) { tip.classList.remove('show'); setTimeout(() => { if (tip) tip.textContent = '长按爱心 · 许个愿'; }, 600); } }, 2200);
            }
          }, 900);
        }
      };
      const move = (x, y) => {
        if (!this.dragging) return;
        const dx = x - this.lastPointer.x;
        const dy = y - this.lastPointer.y;
        // 长按爱心时冻结旋转，方便"专注许愿"
        if (!(heldOnHeart && holdTimer)) {
          this.rotationY += dx * 0.006;
          const targetX = Math.max(-0.5, Math.min(0.5, this.rotationX + dy * 0.003));
          this.rotationX += (targetX - this.rotationX) * 0.5;
          this.velocityY = this.velocityY * 0.6 + dx * 0.0009 * 0.4;
          this.velocityX = this.velocityX * 0.6 + dy * 0.0004 * 0.4;
        }
        this.lastPointer = { x, y };
      };
      const up = () => {
        this.dragging = false;
        heldOnHeart = false;
        clearTimeout(holdTimer);
        const tip = document.getElementById('wishHint');
        if (tip) tip.classList.remove('show');
      };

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

    /* ---------- 渲染（帧率无关） ---------- */
    loop(now) {
      now = now || performance.now();
      let dt = (now - (this.lastT || now)) / (1000 / 60);
      if (!isFinite(dt) || dt <= 0) dt = 1;
      dt = Math.min(dt, 3.5);
      this.lastT = now;
      this.t += dt;

      // 汇聚进度（约 2.6 秒完成，easeOut）
      if (this.assembleStart !== null && this.assemble < 1) {
        const p = Math.min(1, (now - this.assembleStart) / 2600);
        this.assemble = 1 - Math.pow(1 - p, 3);
      }

      // 心跳：BPM 68 基准，许愿时加速；用双峰正弦模拟"咚-哒"
      const bpm = this.heartBPM * (1 + this.heartBoost * 0.45);
      const phase = (this.t / 60) * bpm * Math.PI * 2;
      const beat = Math.pow(Math.max(0, Math.sin(phase)), 6) + 0.45 * Math.pow(Math.max(0, Math.sin(phase - 0.55)), 8);
      this.heartScale = 1 + beat * 0.16;
      if (this.wishFlash > 0) this.wishFlash = Math.max(0, this.wishFlash - 0.02 * dt);

      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);

      if (!this.dragging) {
        this.rotationY += this.velocityY * dt;
        this.rotationX += this.velocityX * dt;
        this.velocityY += (0.0026 - this.velocityY) * (1 - Math.pow(0.988, dt));
        this.velocityX *= Math.pow(0.94, dt);
        this.rotationX += (-0.05 - this.rotationX) * (1 - Math.pow(0.99, dt));
      }

      // 时间感知环境光（极淡的径向晕染）
      ctx.save();
      const amb = ctx.createRadialGradient(this.cx, this.cy * 0.85, 0, this.cx, this.cy * 0.85, this.maxR * 3.4);
      amb.addColorStop(0, `rgba(${this.ambient.rgb},${this.ambient.strength})`);
      amb.addColorStop(0.5, `rgba(${this.ambient.rgb},${this.ambient.strength * 0.35})`);
      amb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = amb;
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.restore();

      // 底部宇宙星云雾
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
      const A = this.assemble;
      const rendered = [];

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        // 汇聚：从 ox/oy/oz 插到目标位置（带错峰）
        const localA = Math.max(0, Math.min(1, (A - p.delay) / (1 - p.delay)));
        const px = p.ox + (p.x - p.ox) * localA;
        const py = p.oy + (p.y - p.oy) * localA;
        const pz = p.oz + (p.z - p.oz) * localA;

        const x1 = px * cosY - pz * sinY;
        const z1 = px * sinY + pz * cosY;
        const y1 = py * cosX - z1 * sinX;
        const z2 = py * sinX + z1 * cosX;
        const scale = this.fov / (this.fov + z2 + this.treeH * 0.35);
        if (scale <= 0.15) continue;

        const sx = this.cx + x1 * scale;
        const sy = this.cy + y1 * scale;
        if (sx < -40 || sx > this.w + 40 || sy < -40 || sy > this.h + 40) continue;

        const twinkle = 0.55 + 0.45 * Math.sin(this.t * 0.025 * p.speed + p.phase);
        const depthFade = Math.max(0.45, Math.min(1, 1 - (z2 + this.maxR) / (this.maxR * 3.4)));
        let alpha = p.bright * twinkle * depthFade * (0.25 + 0.75 * localA);
        if (p.kind === 'ground') alpha *= 0.55;
        if (p.kind === 'light') alpha = Math.min(1, alpha * 1.25);
        if (p.kind === 'spark') alpha = Math.min(1, alpha * 1.15);

        // 心形按心跳缩放；许愿瞬间整体放大
        let size = p.size * scale;
        if (p.kind === 'heart') size *= this.heartScale * (1 + this.wishFlash * 0.25);
        if (p.kind === 'heart') alpha = Math.min(1, alpha + this.wishFlash * 0.4);

        rendered.push({
          sx, sy, size,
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
          const s = r.size * 2.3;
          ctx.globalAlpha = Math.min(1, r.alpha * 0.9);
          ctx.drawImage(img, r.sx - s / 2, r.sy - s / 2, s, s);
        } else {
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
