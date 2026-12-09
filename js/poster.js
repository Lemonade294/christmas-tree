/* ============================================================
   一键生成贺卡海报
   把「当前圣诞树截图 + 手绘插画 + 信件名句」拼成一张精美海报
   输出为 PNG，可下载保存 / 长按分享
   ============================================================ */

(function (global) {
  'use strict';

  const W = 1080, H = 1620; // 9:16 竖版

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // 加载 SVG 字符串为 Image
  function svgToImage(svg) {
    return new Promise((resolve, reject) => {
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => { resolve(img); URL.revokeObjectURL(url); };
      img.onerror = () => { reject(new Error('svg load fail')); URL.revokeObjectURL(url); };
      img.src = url;
    });
  }

  function wrapText(ctx, text, maxWidth) {
    const chars = Array.from(text);
    const lines = [];
    let line = '';
    for (const ch of chars) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  /**
   * 生成海报
   * @param {object} opt
   *   - gift: 当前礼物对象 {name, icon, title, poem, lit, net}
   *   - illustrationSVG: 当前手绘插画 SVG 字符串
   *   - treeCanvas: 圣诞树 canvas 元素
   *   - accent: 主题色 hex
   * @returns {Promise<HTMLCanvasElement>}
   */
  async function generate(opt) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const accent = opt.accent || '#ffb3d9';

    // 背景：深色渐变 + 星点
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#07070f');
    bg.addColorStop(0.55, '#0e0a1c');
    bg.addColorStop(1, '#141028');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 160; i++) {
      const x = Math.random() * W, y = Math.random() * H;
      const r = Math.random() * 1.8 + 0.3;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.283);
      ctx.fillStyle = `rgba(255,240,250,${Math.random() * 0.6 + 0.1})`;
      ctx.fill();
    }

    // 顶部金框
    ctx.strokeStyle = 'rgba(232,201,155,0.5)';
    ctx.lineWidth = 2;
    roundRect(ctx, 40, 40, W - 80, H - 80, 16);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232,201,155,0.22)';
    roundRect(ctx, 52, 52, W - 104, H - 104, 12);
    ctx.stroke();

    // 标题
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8c99b';
    ctx.font = 'italic 34px Georgia, serif';
    ctx.fillText('A Letter For You', W / 2, 130);
    ctx.fillStyle = '#f7f0f7';
    ctx.font = '500 40px "Noto Serif SC", serif';
    ctx.fillText('冬日来信', W / 2, 186);

    // 圣诞树截图区域（圆形裁切）
    if (opt.treeCanvas) {
      const cx = W / 2, cy = 520, R = 320;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 6.283);
      ctx.clip();
      // 圆形区域底色
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      rg.addColorStop(0, '#171029');
      rg.addColorStop(1, '#05050c');
      ctx.fillStyle = rg;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      try {
        // 按比例把树 canvas 画进圆内（取中间区域）
        const tw = opt.treeCanvas.width, th = opt.treeCanvas.height;
        const targetSize = R * 2;
        const scale = Math.max(targetSize / tw, targetSize / th);
        const dw = tw * scale, dh = th * scale;
        ctx.globalAlpha = 0.95;
        ctx.drawImage(opt.treeCanvas, cx - dw / 2, cy - dh / 2 + 40, dw, dh);
        ctx.globalAlpha = 1;
      } catch (e) { /* canvas 跨域等情况跳过 */ }
      ctx.restore();
      // 圆环描边
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 6.283);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 24;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // 手绘插画（画在左下小圆里）
    if (opt.illustrationSVG) {
      try {
        const img = await svgToImage(opt.illustrationSVG);
        const ix = 150, iy = 900, is = 150;
        ctx.save();
        ctx.translate(ix - is / 2, iy - is / 2);
        ctx.globalAlpha = 0.95;
        ctx.drawImage(img, 0, 0, is, is);
        ctx.restore();
      } catch (e) { /* 忽略插画加载失败 */ }
    }

    // 礼物名 + 标题
    ctx.textAlign = 'left';
    const textX = 250;
    ctx.fillStyle = accent;
    ctx.font = '600 30px "Noto Serif SC", serif';
    ctx.fillText((opt.gift?.icon || '❄') + '  ' + (opt.gift?.name || '礼物'), textX, 885);
    ctx.fillStyle = '#f7f0f7';
    ctx.font = '500 34px "Noto Serif SC", serif';
    ctx.fillText(opt.gift?.title || '写给你的信', textX, 940);

    // 分隔线
    ctx.strokeStyle = 'rgba(232,201,155,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(90, 990);
    ctx.lineTo(W - 90, 990);
    ctx.stroke();

    // 三句名句
    const gift = opt.gift || {};
    const quotes = [
      { q: gift.poem?.[0], from: gift.poem?.[1] },
      { q: gift.lit?.[0],  from: gift.lit?.[1] },
      { q: gift.net?.[0],  from: gift.net?.[1] }
    ].filter(x => x.q);

    let y = 1050;
    ctx.textAlign = 'left';
    quotes.forEach((item, idx) => {
      ctx.fillStyle = '#ffe6f2';
      ctx.font = '26px "Noto Serif SC", serif';
      const lines = wrapText(ctx, item.q, W - 220);
      lines.forEach(line => {
        ctx.fillText(line, 100, y);
        y += 42;
      });
      ctx.fillStyle = 'rgba(232,201,155,0.75)';
      ctx.font = 'italic 20px "Noto Serif SC", serif';
      ctx.fillText('—— ' + (item.from || ''), W - 100 - ctx.measureText('—— ' + (item.from || '')).width, y + 4);
      y += 60;
    });

    // 底部落款
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(201,189,212,0.7)';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText('Merry Christmas · 愿你被温柔以待', W / 2, H - 110);

    return canvas;
  }

  /**
   * 触发下载
   */
  function download(canvas, filename) {
    const link = document.createElement('a');
    link.download = filename || '冬日来信-贺卡.png';
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  global.Poster = { generate, download };
})(window);
