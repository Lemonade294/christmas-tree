/* ============================================================
   统一视觉资产生成器（SVG）
   星座星图 / 十二位统一风格天使 / 四季之门 / 印记 / 礼盒 / 手
   占位组件均带统一角色规范，config 中可替换真实立绘
   ============================================================ */

(function (global) {
  'use strict';

  /* 星座星图：真实感星点层次 + 克制连线 */
  function zodiacChart(z, w, h) {
    w = w || 220; h = h || 96;
    const pts = z.stars.map(([x, y], i) => {
      const px = 12 + (x / 100) * (w - 24);
      const py = 8 + (y / 100) * (h - 16);
      const r = i % 3 === 0 ? 2.3 : (i % 2 === 0 ? 1.6 : 1.1);
      return { px, py, r, op: 0.6 + (i % 4) * 0.1 };
    });
    const lines = z.lines.map(([a, b]) =>
      `<line x1="${pts[a].px}" y1="${pts[a].py}" x2="${pts[b].px}" y2="${pts[b].py}" stroke="${z.color}" stroke-width="0.7" opacity="0.5"/>`
    ).join('');
    const dots = pts.map(p =>
      `<circle cx="${p.px}" cy="${p.py}" r="${p.r * 3}" fill="${z.color}" opacity="0.12"/>` +
      `<circle cx="${p.px}" cy="${p.py}" r="${p.r}" fill="#fff" opacity="${p.op}"/>`
    ).join('');
    // 背景微星
    let bg = '';
    for (let i = 0; i < 18; i++) {
      const bx = (i * 47 + 13) % w, by = (i * 29 + 7) % h;
      bg += `<circle cx="${bx}" cy="${by}" r="${(i % 3) * 0.35 + 0.3}" fill="#fff" opacity="0.18"/>`;
    }
    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${bg}${lines}${dots}</svg>`;
  }

  /* 十二位统一风格天使占位组件
     统一规范：3:4 画幅、人物居中占比、顶光、同款羽翼结构、星座符号在额顶
     差异：主色/辅色、姿态手势、头饰、背景星云、星座符号
     替换入口：在 data.js 的 angelArt 配置真实立绘 URL 即可覆盖 */
  function angelFigure(z, idx) {    const c = z.color;
    const id = 'ag' + z.key;
    // 姿态差异（4 种手势 / 头饰微调，避免只是换色）
    const pose = idx % 4;
    const wingPath = pose % 2 === 0
      ? 'M150 250 C 70 200, 40 120, 62 80 C 95 110, 120 165, 150 215 Z M150 250 C 230 200, 260 120, 238 80 C 205 110, 180 165, 150 215 Z'
      : 'M150 245 C 60 210, 30 140, 55 92 C 100 130, 125 180, 150 215 Z M150 245 C 240 210, 270 140, 245 92 C 200 130, 175 180, 150 215 Z';
    const armL = pose === 0 ? 'M120 300 Q 95 340 80 330' : (pose === 1 ? 'M120 300 Q 100 270 78 250' : 'M120 300 Q 90 320 102 355');
    const armR = pose === 2 ? 'M180 300 Q 205 270 225 250' : 'M180 300 Q 210 325 224 348';
    const haloY = 128;
    return `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="${id}bg" cx="50%" cy="35%" r="70%">
          <stop offset="0%" stop-color="${c}" stop-opacity="0.35"/>
          <stop offset="55%" stop-color="${c}" stop-opacity="0.08"/>
          <stop offset="100%" stop-color="#070716" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${id}wing" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
          <stop offset="60%" stop-color="${c}" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="${c}" stop-opacity="0.05"/>
        </linearGradient>
        <linearGradient id="${id}robe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f6f0ff"/>
          <stop offset="45%" stop-color="${c}" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="${c}" stop-opacity="0.25"/>
        </linearGradient>
        <filter id="${id}glow"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="300" height="400" fill="url(#${id}bg)"/>
      <!-- 背景星云微星 -->
      ${Array.from({length:26},(_,i)=>`<circle cx="${(i*53+17)%300}" cy="${(i*37+23)%400}" r="${(i%3)*0.5+0.4}" fill="#fff" opacity="${0.15+(i%4)*0.08}"/>`).join('')}
      <!-- 顶光 -->
      <ellipse cx="150" cy="70" rx="110" ry="26" fill="${c}" opacity="0.12" filter="url(#${id}glow)"/>
      <!-- 羽翼（统一设计语言） -->
      <path d="${wingPath}" fill="url(#${id}wing)" stroke="${c}" stroke-width="0.8" opacity="0.85"/>
      <!-- 光环 -->
      <ellipse cx="150" cy="${haloY}" rx="46" ry="11" fill="none" stroke="${c}" stroke-width="1.5" opacity="0.8" filter="url(#${id}glow)"/>
      <!-- 长袍 -->
      <path d="M150 235 C 110 250, 96 320, 82 390 L 218 390 C 204 320, 190 250, 150 235 Z" fill="url(#${id}robe)"/>
      <path d="M150 235 L 150 386" stroke="#fff" stroke-width="0.7" opacity="0.4"/>
      <!-- 手臂 -->
      <path d="${armL}" fill="none" stroke="#f6f0ff" stroke-width="7" stroke-linecap="round" opacity="0.9"/>
      <path d="${armR}" fill="none" stroke="#f6f0ff" stroke-width="7" stroke-linecap="round" opacity="0.9"/>
      <!-- 头与发 -->
      <circle cx="150" cy="178" r="26" fill="#f7e9df"/>
      <path d="M124 176 C 122 146, 178 146, 176 176 C 168 160, 132 160, 124 176 Z" fill="${c}" opacity="0.85"/>
      <path d="M126 178 Q 118 210 128 232 M174 178 Q 182 210 172 232" stroke="${c}" stroke-width="5" fill="none" opacity="0.7" stroke-linecap="round"/>
      <!-- 额顶星座符号 -->
      <text x="150" y="112" text-anchor="middle" font-size="22" fill="${c}" filter="url(#${id}glow)">${z.sym}</text>
      <!-- 手中星点 -->
      <circle cx="${pose===1?78:82}" cy="${pose===1?250:330}" r="4" fill="#fff" filter="url(#${id}glow)"/>
      <circle cx="${pose===2?225:224}" cy="${pose===2?250:348}" r="4" fill="#fff" filter="url(#${id}glow)"/>
    </svg>`;
  }

  /* 四季之门 */
  function seasonDoor(key, collected) {
    const s = SEASONS[key];
    const c = s.color;
    const id = 'door' + key;
    let motif = '';
    if (key === 'spring') motif = `<circle cx="60" cy="55" r="5" fill="#fff" opacity=".8"/><path d="M60 60 Q 40 40 50 25 Q 65 35 60 60 M60 60 Q 80 40 70 25 Q 55 35 60 60" fill="${c}" opacity=".8"/>`;
    if (key === 'summer') motif = `<path d="M22 96 Q 40 86 60 96 T 98 96" fill="none" stroke="${c}" stroke-width="2"/><path d="M22 104 Q 40 94 60 104 T 98 104" fill="none" stroke="#fff" stroke-width="1" opacity=".6"/>`;
    if (key === 'autumn') motif = `<path d="M60 30 L72 48 L60 66 L48 48 Z" fill="${c}" opacity=".85"/><path d="M60 30 L60 66" stroke="#fff" stroke-width="1" opacity=".6"/>`;
    if (key === 'winter') motif = `<g stroke="#fff" stroke-width="1.4" opacity=".9"><line x1="60" y1="30" x2="60" y2="66"/><line x1="42" y1="48" x2="78" y2="48"/><line x1="47" y1="35" x2="73" y2="61"/><line x1="73" y1="35" x2="47" y2="61"/></g>`;
    return `<svg viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${c}" stop-opacity="0.5"/>
          <stop offset="100%" stop-color="${c}" stop-opacity="0.15"/>
        </linearGradient>
        <filter id="${id}g"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <path d="M20 140 L20 50 Q 60 6 100 50 L100 140 Z" fill="url(#${id})" stroke="${c}" stroke-width="1.5"/>
      <path d="M30 140 L30 54 Q 60 20 90 54 L90 140 Z" fill="none" stroke="${c}" stroke-width="0.8" opacity=".5"/>
      ${motif}
      <circle cx="102" cy="92" r="3" fill="#fff" filter="url(#${id}g)"/>
      ${collected ? `<text x="60" y="132" text-anchor="middle" font-size="12" fill="#e8c99b">✦ 已收集</text>` : ''}
    </svg>`;
  }

  /* 季节印记雕塑 */
  function markSigil(key) {
    const s = SEASONS[key];
    const c = s.color;
    return `<svg class="mark-sigil" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
      <defs><radialGradient id="ms${key}"><stop offset="0%" stop-color="${c}" stop-opacity=".9"/><stop offset="100%" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>
      <circle cx="60" cy="60" r="56" fill="url(#ms${key})" opacity=".5"/>
      <circle cx="60" cy="60" r="40" fill="none" stroke="${c}" stroke-width="1" opacity=".7"/>
      <text x="60" y="74" text-anchor="middle" font-size="40">${s.markIcon}</text>
    </svg>`;
  }

  /* 礼盒 */
  function giftBox(open) {
    return `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="gb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f0cf94"/><stop offset="100%" stop-color="#d9536f"/></linearGradient></defs>
      <rect x="35" y="80" width="110" height="76" rx="6" fill="url(#gb)" stroke="#f6e0be" stroke-width="1.5"/>
      <rect x="28" y="64" width="124" height="22" rx="4" fill="#f0cf94" stroke="#fff" stroke-width="0.8"/>
      <rect x="84" y="64" width="12" height="92" fill="#fff" opacity="0.7"/>
      <path d="M90 64 C 60 64, 52 34, 72 34 C 84 34, 90 50, 90 64 C 90 50, 96 34, 108 34 C 128 34, 120 64, 90 64 Z" fill="#d9536f" stroke="#f6e0be" stroke-width="1"/>
      ${open ? `<g fill="#fff"><circle cx="90" cy="48" r="3"/><circle cx="60" cy="40" r="2"/><circle cx="122" cy="42" r="2"/><circle cx="90" cy="20" r="2.5"/><circle cx="44" cy="52" r="1.6"/><circle cx="136" cy="54" r="1.6"/></g>` : ''}
    </svg>`;
  }

  /* 手（承接雪花） */
  function handSVG() {
    return `<svg class="snow-hand" viewBox="0 0 180 110" xmlns="http://www.w3.org/2000/svg">
      <path d="M20 98 C 30 84, 52 74, 76 72 C 92 70, 108 64, 124 58 C 132 55, 138 58, 136 64 C 134 70, 118 76, 106 80 C 126 78, 146 74, 152 80 C 156 85, 148 91, 132 94 L 44 104 Z" fill="#e9dce8" stroke="#b9a6c4" stroke-width="1"/>
      <path d="M76 72 C 92 66, 112 58, 128 52 C 136 49, 142 53, 139 59" fill="none" stroke="#b9a6c4" stroke-width="1.2"/>
    </svg>`;
  }

  /* 写实天使人像：使用生成的真实摄影级素材，SVG 作为降级 fallback */
  function angelPhoto(z) {
    return `<img class="angel-photo" src="assets/angel-${z.key}.png" alt="${z.angel} · ${z.zh} 的天使形象" loading="lazy"
      onerror="this.outerHTML='${'<span class=angel-photo-fallback>' + z.sym + '</span>'}"
      style="--a-glow:${z.glow}">`;
  }

  global.Art = { zodiacChart, angelFigure, angelPhoto, seasonDoor, markSigil, giftBox, handSVG };
})(window);
