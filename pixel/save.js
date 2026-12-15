const IslandSave = (() => {
  'use strict';
  const key = 'aloha-pixel-p3-v3', backup = key + '-backup';
  const p2Key = 'aloha-pixel-p2-v2';
  const prototypeKey = 'aloha-pixel-p2-v1', legacyKey = 'aloha-beach-preview-v1';
  const unavailable = '无法写入浏览器存储，本次仍可玩，关闭后进度可能丢失';
  const protectedSave = '存档来自较新版本，已保护原档，本次进度仅临时保留';
  const parse = raw => { try { return JSON.parse(raw); } catch { return null; } };

  function importPreview(life, state, text) {
    const old = parse(text);
    if (old?.version !== 1 || !Array.isArray(old.completed) || !Array.isArray(old.inventory) ||
        !old.completed.every(k => typeof k === 'string' && Object.hasOwn(life.keepsakes,k)) ||
        !old.inventory.every(k => ['椰子水','沙堡纪念章'].includes(k))) return null;
    const completed = new Set([...state.completed, ...old.completed]);
    for (const id of ['bar','castle']) if (old.inventory.includes(life.keepsakes[id])) completed.add(id);
    return { ...state, completed: [...completed] };
  }

  // Copy only verified older worlds. Never write to the old slots.
  function migrateP2(life, raw) {
    const old = parse(raw);
    if (old?.version !== 2 || !old.leah) return null;
    const state = { ...old, version:3, activity:0, home:life.fresh().home,
      leah:{...old.leah, lastGift:null, chime:null} };
    return life.valid(state) ? state : null;
  }

  function open(life, getStorage) {
    let primary, spare;
    let state = life.fresh(), notice = '', warning = '';
    try {
      const store = getStorage();
      primary = store.getItem(key);
      spare = store.getItem(backup);
      const current = parse(primary), previous = parse(spare);
      if (current?.version > 3 || previous?.version > 3) warning = protectedSave;
      if (life.valid(current)) state = current;
      else if (life.valid(previous)) {
        state = previous;
        notice = '已从备用存档恢复';
      } else if (primary !== null || spare !== null) {
        warning ||= '存档损坏，已保留原档。可在手账重置后保存新进度';
      } else if (store.getItem(p2Key)!==null || store.getItem(p2Key+'-backup')!==null) {
        const migrated = migrateP2(life,store.getItem(p2Key)) || migrateP2(life,store.getItem(p2Key+'-backup'));
        if (migrated) {
          state = migrated;
          notice = '已接续 P2 进度，旧档已保留';
        } else warning='P2 存档无法读取，已保留原档。可在手账重置开始 P3';
      } else {
        const old = [prototypeKey, prototypeKey + '-backup'].map(k => parse(store.getItem(k))).find(o =>
          o?.version === 1 && ['yard','beach'].includes(o.map) && Number.isSafeInteger(o.day) && o.day > 0 &&
          Number.isSafeInteger(o.coins) && o.coins >= 0 && Number.isInteger(o.inventory?.radish_seed) &&
          o.inventory.radish_seed >= 0 && o.inventory.radish_seed <= 1188);
        if (old) {
          state.day = old.day;
          state.coins = old.coins;
          state.map = old.map;
          if (old.map === 'beach') state.player = { x: 40, y: 184, dir: 'right' };
          state.inventory = old.inventory.radish_seed ? { radish_seed: old.inventory.radish_seed } : {};
          notice = '已迁移试走版进度，位置已调整到安全落点';
        }
        const merged = importPreview(life, state, store.getItem(legacyKey));
        if (merged) { state = merged; notice = '已导入手绘版的到访记录与纪念物'; }
      }
    } catch { warning = unavailable; }

    function save(next, reset = false) {
      if (!life.valid(next)) return '进度异常，未覆盖本地存档';
      if (warning === protectedSave || (warning && warning !== unavailable && !reset)) return warning;
      try {
        const store = getStorage();
        if (store.getItem(key) !== primary || store.getItem(backup) !== spare)
          return '其他窗口已更改存档，本次没有覆盖，请重新打开游戏';
        const text = JSON.stringify(next);
        if (primary === text && !reset) return '';
        if (!reset && life.valid(parse(primary)) && spare !== primary) {
          store.setItem(backup, primary);
          spare = primary;
        }
        store.setItem(key, text);
        primary = text;
        warning = '';
        if (reset) { store.removeItem(backup); spare = null; }
        return '';
      } catch { return unavailable; }
    }
    return { state, notice, warning, save };
  }
  return { key, backup, p2Key, legacyKey, prototypeKey, open, importPreview, migrateP2 };
})();
if (typeof module !== 'undefined') module.exports = IslandSave;
