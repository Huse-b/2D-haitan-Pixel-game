/* Deterministic rules shared by the offline game and node:test. */
const IslandLife = (() => {
  'use strict';
  const items = {
    radish_seed: { name: '萝卜种子', unit: '粒', icon: 0, buy: 5 },
    radish: { name: '小萝卜', unit: '个', icon: 2, sell: 12 },
    shell: { name: '贝壳', unit: '枚', icon: 3, sell: 3 },
    wood: { name: '漂流木', unit: '根', icon: 6 },
    blue: { name: '蓝鳍鱼', unit: '条', icon: 4, sell: 8 },
    coral: { name: '珊瑚鲷', unit: '条', icon: 7, sell: 12 },
    chest: { name: '储物箱', unit: '只', icon: 8 },
  };
  const spots = { shell1: 'shell', shell2: 'shell', wood1: 'wood', wood2: 'wood', wood3: 'wood' };
  const keepsakes = { bar: '椰子水', tower: '救生塔', castle: '沙堡纪念章' };
  const slots = bag => Object.values(bag).reduce((n, count) => n + Math.ceil(count / 99), 0);
  const amount = (id, n) => n + ' ' + items[id].unit + items[id].name;
  const natural = n => Number.isSafeInteger(n) && n >= 0;
  const record = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const validBag = (bag, capacity) => record(bag) && Object.entries(bag).every(([id, n]) =>
    Object.hasOwn(items, id) && natural(n) && n > 0) && slots(bag) <= capacity;
  const greetings = {
    welcome: '初次见面，我是莉亚。想喝杯刚开的椰子水吗？',
    familiar: '今天的风里有花香。你从院子里一路走过来的吧？',
    friend: '你来啦！我给你留了靠海的座位，一起听会儿浪声吧。',
    chat: '我喜欢退潮的时候。仔细听，贝壳在沙子上滚动，像一串小风铃。',
    gift: '谢谢你！我想把今天这份心意也记进手账。',
  };
  const greeting = s => greetings[s.leah.points >= 3 ? 'friend' : s.completed.includes('bar') || s.leah.points ? 'familiar' : 'welcome'];
  function fresh() {
    return {
      version: 2, day: 1, map: 'yard', player: { x: 232, y: 192, dir: 'down' }, coins: 20,
      inventory: { radish_seed: 4 }, tools: ['watering_can', 'fishing_rod'], storage: {}, boxes: 1,
      plots: [null, null, null, null], picked: [], completed: [],
      leah: { points: 0, chat: 0, gift: 0 },
    };
  }
  function uniqueList(arr, dictionary) {
    return Array.isArray(arr) && new Set(arr).size === arr.length &&
      arr.every(id => typeof id === 'string' && Object.hasOwn(dictionary, id));
  }
  function valid(s) {
    return record(s) && s.version === 2 && natural(s.day) && s.day >= 1 && natural(s.coins) &&
      ['yard','beach'].includes(s.map) && record(s.player) && Number.isFinite(s.player.x) &&
      Number.isFinite(s.player.y) && ['up','right','down','left'].includes(s.player.dir) &&
      Array.isArray(s.tools) && s.tools.length === 2 && s.tools.includes('watering_can') && s.tools.includes('fishing_rod') &&
      natural(s.boxes) && s.boxes > 0 && natural(s.boxes * 12) && validBag(s.inventory, 12) &&
      validBag(s.storage, s.boxes * 12) && Array.isArray(s.plots) && s.plots.length === 4 &&
      s.plots.every(p => p === null || (record(p) && [0, 1, 2].includes(p.growth) &&
        typeof p.wet === 'boolean' && !(p.growth === 2 && p.wet))) &&
      uniqueList(s.picked, spots) && uniqueList(s.completed, keepsakes) && record(s.leah) &&
      natural(s.leah.points) && ['chat','gift'].every(k => natural(s.leah[k]) && s.leah[k] <= s.day);
  }
  function cropAction(p) {
    return !p ? 'plant' : p.growth === 2 ? 'harvest' : p.wet ? 'rest' : 'water';
  }
  // Build a candidate state. Only successful, capacity-checked results may replace the live state.
  function act(state, type, id, n = 1) {
    const fail = message => ({ ok: false, state, message });
    if (!natural(n) || n < 1 || n > 99) return fail('每次数量请填 1 至 99 的整数');
    const s = structuredClone(state);
    const bag = s.inventory;
    const add = (item, count, where = bag) => {
      where[item] = (where[item] || 0) + count;
      if (!where[item]) delete where[item];
    };
    let message, reward;
    if (['plant','water','harvest','rest'].includes(type)) {
      if (!natural(id) || id >= 4 || cropAction(s.plots[id]) !== type) return fail('地块状态已变化');
      if (type === 'plant') {
        if (!bag.radish_seed) return fail('没有种子了，莉亚那里有卖');
        add('radish_seed', -1);
        s.plots[id] = { growth: 0, wet: false };
        message = '播种成功，再给它浇点水吧';
      } else if (type === 'water') {
        s.plots[id].wet = true;
        message = '浇好啦，睡一觉它就会长大';
      } else if (type === 'harvest') {
        add('radish', 1);
        reward = 'radish';
        s.plots[id] = null;
        message = '收获了 1 个小萝卜';
      } else return fail('今天已浇水，明天再来看看');
    } else if (type === 'sleep') {
      for (const plot of s.plots) if (plot?.wet) { plot.growth++; plot.wet = false; }
      s.day++;
      s.picked = [];
      s.map = 'yard';
      s.player = { x: 128, y: 156, dir: 'down' };
      message = '早安！今天是第 ' + s.day + ' 天';
    } else if (type === 'pick') {
      if (!Object.hasOwn(spots, id) || s.picked.includes(id)) return fail('今天已经捡过了');
      s.picked.push(id);
      reward = spots[id];
      add(reward, 1);
      message = '捡到 ' + amount(reward, 1);
    } else if (type === 'catch') {
      if (!['blue','coral'].includes(id)) return fail('鱼儿游远了');
      reward = id;
      add(id, 1);
      message = '钓到了 ' + amount(id, 1) + '！';
    } else if (type === 'drink') {
      if (s.completed.includes('bar')) return fail('见面礼已经收下了');
      s.completed.push('bar');
      message = '莉亚送的椰子水已放入纪念收藏';
    } else if (type === 'chat') {
      const first = s.leah.chat !== s.day;
      if (first) { s.leah.chat = s.day; s.leah.points++; }
      message = first ? '与莉亚的友好度 +1' : '今天已经聊过天了';
    } else if (type === 'craft') {
      if ((bag.wood || 0) < 3) return fail('制作储物箱需要 3 根漂流木');
      add('wood', -3);
      add('chest', 1);
      message = '做好了 1 只储物箱，去院落的箱子旁安装吧';
    } else if (type === 'install') {
      if (!bag.chest) return fail('请先制作储物箱');
      add('chest', -1);
      s.boxes++;
      message = '储物空间增加 12 格';
    } else {
      if (!Object.hasOwn(items, id)) return fail('请选择物品');
      const item = items[id];
      const from = type === 'take' ? s.storage : bag;
      if (type !== 'buy' && (from[id] || 0) < n) return fail('物品数量不足');
      switch (type) {
        case 'buy':
          if (!item.buy || item.buy * n > s.coins) return fail('金币不足或不可购买');
          s.coins -= item.buy * n;
          add(id, n);
          message = '买入 ' + amount(id, n) + '，花费 ' + item.buy * n + ' 金币';
          break;
        case 'sell':
          if (!item.sell) return fail('这件物品不出售');
          add(id, -n);
          s.coins += item.sell * n;
          message = '卖出 ' + amount(id, n) + '，获得 ' + item.sell * n + ' 金币';
          break;
        case 'gift':
          if (s.leah.gift === s.day) return fail('今天已经送过礼了');
          add(id, -n);
          s.leah.gift = s.day;
          s.leah.points++;
          message = '送出 ' + amount(id, n) + '，友好度 +1';
          break;
        case 'take': case 'store':
          add(id, -n, from);
          add(id, n, type === 'take' ? bag : s.storage);
          message = (type === 'take' ? '取出 ' : '存入 ') + amount(id, n);
          break;
        default: return fail('没有这个操作');
      }
    }
    if (slots(bag) > 12) return fail('背包装不下，去院落存一些物品吧');
    if (slots(s.storage) > s.boxes * 12) return fail('储物箱装满了');
    if (!valid(s)) return fail('数量超出范围');
    return { ok: true, state: s, message, reward };
  }
  return { items, spots, keepsakes, greetings, greeting, slots, amount, fresh, valid, cropAction, act };
})();
if (typeof module !== 'undefined') module.exports = IslandLife;
