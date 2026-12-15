const BeachSave = (() => {
  'use strict';
  const previousLife = typeof module==='undefined' ? IslandLife : require('../p4/life.js');
  const previousSave = typeof module==='undefined' ? IslandSave : require('../p4/save.js');
  const key = 'aloha-pixel-p5-v6', backup = key + '-backup';
  const unavailable = '无法写入浏览器存储，本次仍可玩，关闭后进度可能丢失';
  const protectedSave = '存档来自较新版本，已保护原档，本次进度仅临时保留';
  const parse = raw => { try { return JSON.parse(raw); } catch { return null; } };
  // Malformed JSON fields must not prevent reading the other slot.
  const newer = version => (typeof version==='number' || typeof version==='string') && version>6;

  function open(life, getStorage) {
    let primary, spare;
    let state = life.fresh(), notice = '', warning = '';
    try {
      const store = getStorage();
      primary = store.getItem(key);
      spare = store.getItem(backup);
      const current = parse(primary), previous = parse(spare);
      if (newer(current?.version) || newer(previous?.version)) warning = protectedSave;
      if (life.valid(current)) state = current;
      else if (life.valid(previous)) {
        state = previous;
        notice = '已从备用存档恢复';
      } else if (primary !== null || spare !== null) {
        warning ||= '存档损坏，已保留原档。可在手账重置后保存新进度';
      } else {
        // Read the P4 session, including its migrations, without calling its writer.
        const older = previousSave.open(previousLife, getStorage);
        state = life.migrate(older.state);
        warning = older.warning.replace('开始 P4','开始 P5');
        if (!warning) {
          const fromP4 = store.getItem(previousSave.key)!==null || store.getItem(previousSave.backup)!==null;
          notice = fromP4 ? '已接续 P4 进度，旧档已保留' + (older.notice?'（备用档）':'') : older.notice;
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
  return { key, backup, p4Key:previousSave.key, legacyKey:previousSave.legacyKey, open, importPreview:previousSave.importPreview };
})();
if (typeof module !== 'undefined') module.exports = BeachSave;
