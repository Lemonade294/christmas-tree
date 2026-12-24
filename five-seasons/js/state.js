/* ============================================================
   状态管理 · localStorage 持久化
   记录星座、访问章节、四季印记、第五季解锁、收藏信件、愿望、偏好
   ============================================================ */

(function (global) {
  'use strict';

  const KEY = 'five_seasons_state_v1';
  const DEFAULT = {
    zodiac: null,            // 选中的星座 key
    visited: [],             // 已访问章节 id
    marks: [],               // 已收集季节印记 ['spring',...]
    miracleUnlocked: false,  // 第五季是否解锁
    favoriteLetters: [],     // 收藏信件索引
    wishes: [],              // 愿望列表
    audio: { enabled: false, volume: 0.55, muted: false },
    reducedMotion: false,
    firstRun: true
  };

  let available = true;
  try { localStorage.setItem('__fs_test', '1'); localStorage.removeItem('__fs_test'); }
  catch (e) { available = false; }

  let data = load();

  function load() {
    if (!available) return Object.assign({}, DEFAULT);
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return Object.assign({}, DEFAULT);
      const parsed = JSON.parse(raw);
      return Object.assign({}, DEFAULT, parsed);
    } catch (e) { return Object.assign({}, DEFAULT); }
  }
  function save() {
    if (!available) return;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }

  const State = {
    get: k => data[k],
    all: () => data,
    set(k, v) { data[k] = v; save(); },
    update(obj) { Object.assign(data, obj); save(); },
    visit(id) { if (!data.visited.includes(id)) { data.visited.push(id); save(); } },
    hasVisited(id) { return data.visited.includes(id); },
    collectMark(season) {
      if (!data.marks.includes(season)) { data.marks.push(season); save(); }
      if (data.marks.length >= 4) data.miracleUnlocked = true;
      save();
      return data.marks.length >= 4;
    },
    hasMark(season) { return data.marks.includes(season); },
    addWish(w) { data.wishes.unshift(w); save(); },
    updateWish(id, patch) {
      const w = data.wishes.find(x => x.id === id);
      if (w) { Object.assign(w, patch); save(); }
      return w;
    },
    removeWish(id) { data.wishes = data.wishes.filter(x => x.id !== id); save(); },
    toggleFavLetter(i) {
      const at = data.favoriteLetters.indexOf(i);
      if (at >= 0) data.favoriteLetters.splice(at, 1);
      else data.favoriteLetters.push(i);
      save();
      return at < 0;
    },
    reset() { data = Object.assign({}, DEFAULT); save(); },
    available: () => available
  };

  global.State = State;
})(window);
