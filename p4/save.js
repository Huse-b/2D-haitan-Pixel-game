const IslandSave = (() => {
  'use strict';
  const key = 'aloha-pixel-p4-v5', backup = key + '-backup';
  const weatherKey = 'aloha-pixel-p4-v4';
  const p3Key = 'aloha-pixel-p3-v3';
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
  function migrate(life,raw,version) {
    const old=parse(raw);
    if (old?.version!==version || !Number.isSafeInteger(old.day) || !old.leah || !Array.isArray(old.plots) ||
        !['yard','beach'].includes(old.map) || (version>2 && old.activity>8) ||
        (version===4 && old.weather!==life.weatherFor(old.day))) return null;
    const {lanterns,home}=life.fresh();
    const state={...old, version:5, weather:life.weatherFor(old.day), lanterns};
    if (version===2) Object.assign(state,{activity:0,home,leah:{...old.leah,lastGift:null,chime:null}});
    state.plots=old.plots.map(p=>p===null?null:{...p,crop:'radish'});
    if (!life.valid(state)) return null;
    if (state.weather==='rain') for (const p of state.plots) if (life.cropAction(p)==='water') p.wet=true;
    return state;
  }
  const migrateP3 = (life,raw) => migrate(life,raw,3);
  const migrateP2 = (life,raw) => migrate(life,raw,2);

  function open(life, getStorage) {
    let primary, spare;
    let state = life.fresh(), notice = '', warning = '';
    try {
      const store = getStorage();
      primary = store.getItem(key);
      spare = store.getItem(backup);
      const current = parse(primary), previous = parse(spare);
      if (current?.version > 5 || previous?.version > 5) warning = protectedSave;
      if (life.valid(current)) state = current;
      else if (life.valid(previous)) {
        state = previous;
        notice = '已从备用存档恢复';
      } else if (primary !== null || spare !== null) {
        warning ||= '存档损坏，已保留原档。可在手账重置后保存新进度';
      } else {
        const source = [[weatherKey,4,'天气预览'],[p3Key,3,'P3'],[p2Key,2,'P2']].find(([k])=>
          store.getItem(k)!==null || store.getItem(k+'-backup')!==null);
        if (source) {
          const [k,version,name]=source;
          const migrated=migrate(life,store.getItem(k),version) || migrate(life,store.getItem(k+'-backup'),version);
          if (migrated) {
            state=migrated;
            notice='已接续 '+name+' 进度，旧档已保留';
          } else warning=name+' 存档无法读取，已保留原档。可在手账重置开始 P4';
        } else {
          const old = [prototypeKey, prototypeKey + '-backup'].map(k => parse(store.getItem(k))).find(o =>
            o?.version === 1 && ['yard','beach'].includes(o.map) && Number.isSafeInteger(o.day) && o.day > 0 &&
            Number.isSafeInteger(o.coins) && o.coins >= 0 && Number.isInteger(o.inventory?.radish_seed) &&
            o.inventory.radish_seed >= 0 && o.inventory.radish_seed <= 1188);
          if (old) {
            state.day = old.day;
            state.weather = life.weatherFor(old.day);
            state.coins = old.coins;
            state.map = old.map;
            if (old.map === 'beach') state.player = { x: 40, y: 184, dir: 'right' };
            state.inventory = old.inventory.radish_seed ? { radish_seed: old.inventory.radish_seed } : {};
            notice = '已迁移试走版进度，位置已调整到安全落点';
          }
          const merged = importPreview(life, state, store.getItem(legacyKey));
          if (merged) { state = merged; notice = '已导入手绘版的到访记录与纪念物'; }
        }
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
  return { key, backup, weatherKey, p3Key, p2Key, legacyKey, prototypeKey, open, importPreview, migrateP2, migrateP3 };
})();
if (typeof module !== 'undefined') module.exports = IslandSave;
