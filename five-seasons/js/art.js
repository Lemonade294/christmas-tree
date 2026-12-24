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

  /* ============================================================
     十二位卡通天使 · 统一 Q 版风格 + 星座差异化造型
     圆润大眼 · 腮红 · 柔和渐变 · 各自发型/头饰/裙装/手持物
     ============================================================ */
  const ANGEL_DESIGNS = {
    aries:      { hair:'short', hc:'#d96a4c', dress:'#e8815f', acc:'flame',  item:'flame' },
    taurus:     { hair:'bun',   hc:'#8a6a48', dress:'#9db87f', acc:'flower', item:'wheat' },
    gemini:     { hair:'twin',  hc:'#cfd8e2', dress:'#7fb8d8', acc:'bow',    item:'twin'  },
    cancer:     { hair:'long',  hc:'#4a4a68', dress:'#9fb4d8', acc:'moon',   item:'shell' },
    leo:        { hair:'curl',  hc:'#d8a84a', dress:'#e8b34a', acc:'crown',  item:'sun'   },
    virgo:      { hair:'braid', hc:'#a8885a', dress:'#a8c098', acc:'wheat',  item:'wheat' },
    libra:      { hair:'curl',  hc:'#b0785a', dress:'#e8a8c0', acc:'scale',  item:'scale' },
    scorpio:    { hair:'long',  hc:'#3a2a3e', dress:'#a85570', acc:'rose',   item:'rose'  },
    sagittarius:{ hair:'pony',  hc:'#7a5a3a', dress:'#7aa8d0', acc:'bow',    item:'arrow' },
    capricorn:  { hair:'bob',   hc:'#4a4a5e', dress:'#6a7a94', acc:'horn',   item:'star'  },
    aquarius:   { hair:'long',  hc:'#8fc0d8', dress:'#7aa8c8', acc:'wave',   item:'drop'  },
    pisces:     { hair:'wave',  hc:'#c0a0c8', dress:'#9a80b8', acc:'fish',   item:'fish'  }
  };

  // 通用后发（覆盖头顶至后颈，柔和渐层）
  function hairBack(hc, id) {
    return `<path d="M100 158 C 96 106, 122 88, 150 88 C 178 88, 204 106, 200 158 C 188 116, 168 104, 150 104 C 132 104, 112 116, 100 158 Z" fill="${hc}"/>
      <path d="M100 158 C 96 106, 122 88, 150 88 C 178 88, 204 106, 200 158 C 192 120, 172 108, 150 108 C 128 108, 108 120, 100 158 Z" fill="#ffffff" opacity="0.18"/>`;
  }
  // 各发型特征（刘海/发辫/马尾）
  function hairStyle(key, hc) {
    switch (key) {
      case 'short': return `<path d="M106 148 C 112 122, 128 112, 150 112 C 172 112, 188 122, 194 148 C 184 130, 168 124, 150 124 C 132 124, 116 130, 106 148 Z" fill="${hc}"/><path d="M108 146 C 120 130, 134 124, 150 124 C 166 124, 180 130, 192 146" fill="none" stroke="#ffffff" stroke-width="1.4" opacity="0.5"/>`;
      case 'bun': return `<circle cx="120" cy="104" r="15" fill="${hc}"/><circle cx="180" cy="104" r="15" fill="${hc}"/><path d="M108 148 C 118 128, 134 120, 150 120 C 166 120, 182 128, 192 148 C 180 132, 164 126, 150 126 C 136 126, 120 132, 108 148 Z" fill="${hc}"/>`;
      case 'twin': return `<path d="M106 150 C 112 128, 126 118, 150 118 C 174 118, 188 128, 194 150 C 186 134, 170 128, 150 128 C 130 128, 114 134, 106 150 Z" fill="${hc}"/><circle cx="92" cy="186" r="11" fill="${hc}"/><circle cx="208" cy="186" r="11" fill="${hc}"/><path d="M92 196 Q 88 216 96 226 M208 196 Q 212 216 204 226" stroke="${hc}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      case 'long': return `<path d="M106 150 C 110 130, 126 120, 150 120 C 174 120, 190 130, 194 150 C 188 134, 170 128, 150 128 C 130 128, 112 134, 106 150 Z" fill="${hc}"/><path d="M100 156 C 96 200, 98 224, 106 246 M200 156 C 204 200, 202 224, 194 246" stroke="${hc}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
      case 'curl': return `<path d="M108 148 C 116 126, 132 118, 150 118 C 168 118, 184 126, 192 148 C 182 130, 166 124, 150 124 C 134 124, 118 130, 108 148 Z" fill="${hc}"/><path d="M100 160 C 90 180, 94 196, 106 200 M200 160 C 210 180, 206 196, 194 200" stroke="${hc}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M96 176 Q 100 168 106 172 M204 176 Q 200 168 194 172" stroke="${hc}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      case 'pony': return `<path d="M108 148 C 116 126, 132 118, 150 118 C 168 118, 184 126, 192 148 C 182 132, 166 126, 150 126 C 134 126, 118 132, 108 148 Z" fill="${hc}"/><path d="M150 96 C 162 78, 184 72, 200 80 C 196 92, 186 98, 176 98" fill="${hc}"/><path d="M176 98 C 172 116, 166 128, 158 136" stroke="${hc}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
      case 'bob': return `<path d="M104 150 C 106 122, 126 112, 150 112 C 174 112, 194 122, 196 150 C 190 126, 172 118, 150 118 C 128 118, 110 126, 104 150 Z" fill="${hc}"/><path d="M102 154 C 98 184, 100 200, 106 212 M198 154 C 202 184, 200 200, 194 212" stroke="${hc}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
      case 'braid': return `<path d="M108 148 C 116 126, 132 118, 150 118 C 168 118, 184 126, 192 148 C 182 130, 166 124, 150 124 C 134 124, 118 130, 108 148 Z" fill="${hc}"/><path d="M98 158 L 90 200 L 100 214 L 92 232 M202 158 L 210 200 L 200 214 L 208 232" stroke="${hc}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      default: return `<path d="M106 148 C 112 124, 128 116, 150 116 C 172 116, 188 124, 194 148 C 186 132, 168 126, 150 126 C 132 126, 114 132, 106 148 Z" fill="${hc}"/><path d="M100 160 C 92 190, 96 210, 104 232 M200 160 C 208 190, 204 210, 196 232" stroke="${hc}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    }
  }
  // 头饰
  function accessory(key, c) {
    switch (key) {
      case 'flame': return `<path d="M138 96 Q 142 86 138 78 Q 148 88 148 96 Z" fill="#ffcf6b"/><path d="M152 96 Q 156 84 152 74 Q 162 86 162 96 Z" fill="#ff9e5c"/><path d="M144 98 Q 146 90 144 84 Q 156 92 156 98 Z" fill="#ff6b4a"/>`;
      case 'flower': return `<g fill="#fff" opacity=".92"><circle cx="150" cy="96" r="4" fill="#f6c96b"/><circle cx="140" cy="90" r="4"/><circle cx="160" cy="90" r="4"/><circle cx="138" cy="102" r="4"/><circle cx="162" cy="102" r="4"/></g>`;
      case 'bow': return `<path d="M150 96 L 150 84 M150 84 Q 136 76 130 84 Q 140 90 150 84 M150 84 Q 164 76 170 84 Q 160 90 150 84" stroke="#ffd3e0" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      case 'moon': return `<path d="M150 76 Q 168 92 150 110 Q 132 92 150 76 Z" fill="#f6e8a0" stroke="#e8d070" stroke-width="1"/><circle cx="144" cy="92" r="2.5" fill="#e8d070"/>`;
      case 'crown': return `<path d="M132 88 L 136 72 L 146 82 L 150 68 L 154 82 L 164 72 L 168 88 Z" fill="#f6cf6b" stroke="#e8b34a" stroke-width="1"/><circle cx="150" cy="70" r="2" fill="#ff7b8a"/>`;
      case 'wheat': return `<path d="M138 92 L 140 82 M146 88 L 146 78 M154 88 L 154 78 M160 92 L 158 82" stroke="#e8cf8a" stroke-width="2.4" stroke-linecap="round"/><path d="M136 78 L 140 84 M140 78 L 144 84 M150 74 L 154 80 M154 74 L 158 80" stroke="#f0dca0" stroke-width="1.6" stroke-linecap="round"/>`;
      case 'scale': return `<path d="M150 78 L 150 88 M150 88 L 136 100 M150 88 L 164 100 M136 100 Q 136 106 144 106 Q 152 106 152 100 M164 100 Q 164 106 156 106 Q 148 106 148 100" stroke="#e8c99b" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      case 'rose': return `<path d="M150 92 Q 142 82 150 72 Q 158 82 150 92 Z" fill="#e8688f"/><circle cx="150" cy="84" r="3" fill="#ff9eb8"/>`;
      case 'bow2': return `<path d="M150 82 L 150 96 M150 82 L 136 88 M150 82 L 164 88" stroke="#e8c99b" stroke-width="2.4" stroke-linecap="round"/>`;
      case 'horn': return `<path d="M134 92 Q 126 70 140 60 M166 92 Q 174 70 160 60" stroke="#e0d6c0" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      case 'wave': return `<path d="M132 94 Q 140 88 148 94 T 168 94" stroke="#bfe0f0" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M136 100 Q 144 94 152 100" stroke="#9fd0e8" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      case 'fish': return `<path d="M150 88 Q 140 84 150 80 Q 160 84 150 88 Z" fill="#ffd3e0"/><path d="M150 96 Q 144 92 150 88 Q 156 92 150 96 Z" fill="#c0e0f0"/>`;
      default: return '';
    }
  }
  // 手持物（精致小符号）
  function item(key) {
    switch (key) {
      case 'flame': return `<path d="M236 250 Q 240 240 236 230 Q 248 240 248 252 Q 248 262 240 262 Q 232 262 232 252 Q 232 248 236 250 Z" fill="#ff9e5c"/><path d="M240 252 Q 242 244 240 238 Q 250 246 250 252 Q 250 258 244 258 Q 238 258 238 252 Z" fill="#ffcf6b"/>`;
      case 'wheat': return `<path d="M236 264 L 234 250 M244 264 L 246 250" stroke="#e8cf8a" stroke-width="2.6" stroke-linecap="round"/><path d="M232 246 L 236 252 L 240 246 M244 246 L 248 252 L 252 246" stroke="#f0dca0" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
      case 'twin': return `<circle cx="234" cy="252" r="5" fill="#fff"/><circle cx="246" cy="246" r="3.5" fill="#fff"/><path d="M234 252 L 246 246" stroke="#fff" stroke-width="1" opacity=".6"/>`;
      case 'shell': return `<path d="M236 264 Q 228 252 236 240 Q 244 252 236 264 Z" fill="#f6e8d0" stroke="#e0c8a0" stroke-width="1"/><path d="M236 244 L 236 260" stroke="#e0c8a0" stroke-width="1"/>`;
      case 'sun': return `<circle cx="240" cy="252" r="7" fill="#f6cf6b"/><path d="M240 240 L240 236 M240 264 L240 268 M228 252 L224 252 M252 252 L256 252 M232 244 L228 240 M248 244 L252 240 M232 260 L228 264 M248 260 L252 264" stroke="#f6cf6b" stroke-width="1.6" stroke-linecap="round"/>`;
      case 'scale': return `<path d="M240 236 L 240 252 M240 252 L 228 264 M240 252 L 252 264 M228 264 Q 228 270 236 270 Q 244 270 244 264 M252 264 Q 252 270 244 270 Q 236 270 236 264" stroke="#e8c99b" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      case 'rose': return `<path d="M240 252 Q 232 242 240 232 Q 248 242 240 252 Z" fill="#e8688f"/><circle cx="240" cy="244" r="3" fill="#ff9eb8"/><path d="M240 252 L 240 262" stroke="#8a9a6a" stroke-width="2"/>`;
      case 'arrow': return `<path d="M232 264 L 248 240" stroke="#e8cf9a" stroke-width="2.4" stroke-linecap="round"/><path d="M248 240 L 242 236 M248 240 L 252 244" stroke="#e8cf9a" stroke-width="2" stroke-linecap="round"/>`;
      case 'star': return `<path d="M240 236 L 243 244 L 252 245 L 245 251 L 247 260 L 240 255 L 233 260 L 235 251 L 228 245 L 237 244 Z" fill="#fff"/>`;
      case 'drop': return `<path d="M240 240 Q 236 250 240 258 Q 244 250 240 240 Z" fill="#9fd0e8" stroke="#7ab8d8" stroke-width="1"/>`;
      case 'fish': return `<path d="M240 252 Q 232 246 240 240 Q 248 246 240 252 Z" fill="#ffd3e0"/><path d="M240 252 L 244 256 L 240 260 L 236 256 Z" fill="#c0e0f0"/>`;
      default: return `<circle cx="240" cy="252" r="5" fill="#fff"/>`;
    }
  }

  function angelFigure(z, idx) {
    const D = ANGEL_DESIGNS[z.key] || ANGEL_DESIGNS.aries;
    const c = z.color;
    const hc = D.hc, dress = D.dress;
    const id = 'ag' + z.key + idx;
    const haloY = 78;
    return `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${z.angel} · ${z.zh} 的卡通天使">
      <defs>
        <radialGradient id="${id}bg" cx="50%" cy="30%" r="72%">
          <stop offset="0%" stop-color="${c}" stop-opacity="0.30"/>
          <stop offset="55%" stop-color="${c}" stop-opacity="0.08"/>
          <stop offset="100%" stop-color="#070716" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${id}wing" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
          <stop offset="55%" stop-color="${c}" stop-opacity="0.5"/>
          <stop offset="100%" stop-color="${c}" stop-opacity="0.08"/>
        </linearGradient>
        <linearGradient id="${id}dress" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
          <stop offset="50%" stop-color="${dress}" stop-opacity="0.92"/>
          <stop offset="100%" stop-color="${dress}" stop-opacity="0.55"/>
        </linearGradient>
        <radialGradient id="${id}skin" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stop-color="#fff3e8"/>
          <stop offset="100%" stop-color="#ffdcc6"/>
        </radialGradient>
        <filter id="${id}glow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="300" height="400" fill="url(#${id}bg)"/>
      ${Array.from({length:24},(_,i)=>`<circle cx="${(i*59+19)%300}" cy="${(i*43+17)%400}" r="${(i%3)*0.5+0.4}" fill="#fff" opacity="${0.12+(i%4)*0.07}"/>`).join('')}

      <!-- 羽翼（卡通多层羽毛，环于身侧） -->
      <g opacity="0.92">
        <path d="M120 262 C 86 252, 62 216, 70 176 C 94 198, 110 228, 122 252 Z" fill="url(#${id}wing)" stroke="${c}" stroke-width="1" stroke-opacity="0.55"/>
        <path d="M180 262 C 214 252, 238 216, 230 176 C 206 198, 190 228, 178 252 Z" fill="url(#${id}wing)" stroke="${c}" stroke-width="1" stroke-opacity="0.55"/>
        <path d="M92 216 Q 80 204 78 190 M100 232 Q 88 224 86 212" stroke="#ffffff" stroke-width="1.8" fill="none" opacity="0.5" stroke-linecap="round"/>
        <path d="M208 216 Q 220 204 222 190 M200 232 Q 212 224 214 212" stroke="#ffffff" stroke-width="1.8" fill="none" opacity="0.5" stroke-linecap="round"/>
      </g>

      <!-- 星座徽记悬浮于光环上方（指定符号字体避免 emoji 渲染） -->
      <text x="150" y="58" text-anchor="middle" font-size="24" fill="${c}" font-family="'Segoe UI Symbol','Apple Symbols','Noto Sans Symbols 2','DejaVu Sans',Georgia,serif" filter="url(#${id}glow)">${z.sym}</text>
      <ellipse cx="150" cy="${haloY}" rx="50" ry="11" fill="none" stroke="${c}" stroke-width="1.6" opacity="0.75" filter="url(#${id}glow)"/>

      <!-- 身体（Q 版小身） -->
      <path d="M116 342 C 112 300, 120 254, 150 254 C 180 254, 188 300, 184 342 Z" fill="url(#${id}dress)"/>
      <path d="M136 256 C 134 284, 138 310, 142 340 M164 256 C 166 284, 162 310, 158 340" stroke="#ffffff" stroke-width="1.4" opacity="0.4" fill="none"/>
      <!-- 领口 -->
      <path d="M132 256 Q 150 246 168 256" stroke="#ffffff" stroke-width="2.4" fill="none" opacity="0.7"/>
      <!-- 手臂 -->
      <path d="M122 272 Q 104 286 98 302" stroke="#ffdcc6" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M178 272 Q 196 286 202 302" stroke="#ffdcc6" stroke-width="8" fill="none" stroke-linecap="round"/>

      <!-- 头（后发 → 脸 → 前发/刘海） -->
      ${hairBack(hc, id)}
      <circle cx="150" cy="166" r="46" fill="url(#${id}skin)"/>
      <!-- 眼睛（大眼 + 高光 + 眼神光） -->
      <ellipse cx="132" cy="166" rx="10" ry="13" fill="#3a2a32"/>
      <ellipse cx="168" cy="166" rx="10" ry="13" fill="#3a2a32"/>
      <circle cx="135" cy="160" r="3.6" fill="#ffffff"/>
      <circle cx="171" cy="160" r="3.6" fill="#ffffff"/>
      <circle cx="130" cy="171" r="1.8" fill="#ffffff" opacity="0.8"/>
      <circle cx="166" cy="171" r="1.8" fill="#ffffff" opacity="0.8"/>
      <!-- 睫毛 -->
      <path d="M122 158 Q 132 152 142 156 M158 156 Q 168 152 178 158" stroke="#3a2a32" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <!-- 眉毛 -->
      <path d="M122 148 Q 132 144 142 147 M158 147 Q 168 144 178 148" stroke="#3a2a32" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.75"/>
      <!-- 腮红 -->
      <ellipse cx="116" cy="186" rx="9" ry="5" fill="#ffb3c1" opacity="0.55"/>
      <ellipse cx="184" cy="186" rx="9" ry="5" fill="#ffb3c1" opacity="0.55"/>
      <!-- 嘴（微笑） -->
      <path d="M142 192 Q 150 199 158 192" stroke="#c96a6a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      ${hairStyle(D.hair, hc)}

      <!-- 头饰 -->
      ${accessory(D.acc, c)}

      <!-- 手持物（悬于右手上方） -->
      <g transform="translate(-30,54)">${item(D.item)}</g>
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
