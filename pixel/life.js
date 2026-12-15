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
  };
  const giftLines = {
    shell:'呀，内侧还泛着粉光！穿根线，正好能做风铃。',
    radish:'还带着泥呢！切成薄片，今晚就拌一盘沙拉。',
    radish_seed:'我想种在窗台上，等第一片叶子冒出来就告诉你。',
    wood:'这块木头被海浪磨得真光滑，正好用来挂贝壳。',
    blue:'蓝鳍鱼！我去挤点青柠汁，趁新鲜把它腌起来。',
    coral:'这条鲷鱼的颜色，和我发间的花真像。',
    chest:'装下我收集的贝壳绰绰有余，谢谢你！',
  };
  const chimes = { lagoon:'浅海蓝', sunset:'晚霞红' };
  const furniture = {
    bench:{name:'木长椅', frame:0, wood:2},
    flowers:{name:'扶桑花箱', frame:1, wood:1, shell:1},
    chime:{name:'贝壳风铃', frame:2},
  };
  const irrigation = {wood:3, coins:10};
  const period = s => Math.floor(s.activity / 4);
  const times = ['早晨','午后','傍晚'];
  function conversation(s) {
    if (s.leah.chime) return s.home.places.includes('chime') ?
      '刚才风一吹，我听见了！咱们做的那串风铃，比海浪还先认出我。' :
      '那串'+chimes[s.leah.chime]+'的风铃，挂在院子里一定好听。';
    if (s.leah.lastGift && s.leah.gift === s.day) return giftLines[s.leah.lastGift];
    if (period(s)===2) return '我来看看菜地。你在院子里种了什么？';
    if (period(s)===1) return s.day%2 ? '站在这里，能听到水拍在栈桥底下的声音。' : '坐下来吃块西瓜吧，我特意留了最甜的那一片。';
    return greetings.chat;
  }
  const greeting = s => greetings[s.leah.points >= 3 ? 'friend' : s.completed.includes('bar') || s.leah.points ? 'familiar' : 'welcome'];
  function fresh() {
    return {
      version: 3, activity: 0, day: 1, map: 'yard', player: { x: 232, y: 192, dir: 'down' }, coins: 20,
      inventory: { radish_seed: 4 }, tools: ['watering_can', 'fishing_rod'], storage: {}, boxes: 1,
      plots: [null, null, null, null], picked: [], completed: [],
      leah: { points: 0, chat: 0, gift: 0, lastGift: null, chime: null },
      home: { owned: [], places: [null, null, null], irrigated: false },
    };
  }
  function uniqueList(arr, dictionary) {
    return Array.isArray(arr) && new Set(arr).size === arr.length &&
      arr.every(id => typeof id === 'string' && Object.hasOwn(dictionary, id));
  }
  function valid(s) {
    if (!record(s) || s.version !== 3 || !natural(s.activity) || s.activity > 8 || !record(s.leah) || !record(s.home)) return false;
    const {owned, places, irrigated} = s.home;
    const {lastGift, chime} = s.leah;
    if (typeof irrigated !== 'boolean' || !uniqueList(owned,furniture) || !Array.isArray(places) || places.length!==3 ||
        !uniqueList(places.filter(id=>id!==null),furniture) || !places.every(id=>id===null || owned.includes(id)) ||
        (lastGift !== null && !(typeof lastGift==='string' && Object.hasOwn(items,lastGift) && s.leah.gift>0)) ||
        (chime !== null && !(typeof chime==='string' && Object.hasOwn(chimes,chime) && s.leah.points>=3)) ||
        owned.includes('chime') !== (chime !== null)) return false;
    return natural(s.day) && s.day >= 1 && natural(s.coins) &&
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
      s.activity = 0;
      if (s.home.irrigated) for (const plot of s.plots) if (plot && plot.growth < 2) plot.wet = true;
      s.picked = [];
      s.map = 'yard';
      s.player = { x: 128, y: 156, dir: 'down' };
      message = '早安！今天是第 ' + s.day + ' 天';
    } else if (type === 'restUntil') {
      if (period(s)===2) return fail('已经是傍晚，回屋睡觉才会进入明天');
      s.activity = (period(s)+1)*4;
      message = '歇了一会儿，已经是'+times[period(s)]+'了';
    } else if (type === 'chime') {
      if (s.leah.points < 3 || s.leah.chime || typeof id!=='string' || !Object.hasOwn(chimes,id)) return fail('现在无法制作风铃');
      s.leah.chime = id;
      s.home.owned.push('chime');
      message = '收下了'+chimes[id]+'风铃，回院落就能摆放';
    } else if (type === 'build') {
      if (s.map !== 'yard') return fail('请先回院落');
      const barrel = id==='barrel';
      if (barrel ? s.home.irrigated : !['bench','flowers'].includes(id) || s.home.owned.includes(id)) return fail('无法重复建造');
      const recipe = barrel ? irrigation : furniture[id];
      if ((bag.wood||0)<recipe.wood || (bag.shell||0)<(recipe.shell||0) || s.coins<(recipe.coins||0)) return fail('材料或金币不足');
      add('wood',-recipe.wood);
      if (recipe.shell) add('shell',-recipe.shell);
      if (barrel) {
        s.coins -= recipe.coins;
        s.home.irrigated = true;
        message = '浇灌桶已安装，从明早开始自动浇水';
      } else {
        s.home.owned.push(id);
        message = furniture[id].name+'做好了，选个位置吧';
      }
    } else if (type === 'place' || type === 'remove') {
      if (s.map!=='yard' || !s.home.owned.includes(id) || n>3) return fail('无法摆放这件家具');
      const places = s.home.places, old = places.indexOf(id);
      if (type === 'remove') {
        if (old===-1) return fail('家具已经收好');
        places[old] = null;
        message = '已收起'+furniture[id].name;
      } else {
        if (places[n-1]) return fail('这个位置已占用');
        if (old!==-1) places[old] = null;
        places[n-1] = id;
        message = '摆好了'+furniture[id].name;
      }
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
          s.leah.lastGift = id;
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
    if (['water','harvest','catch','pick'].includes(type)) s.activity = Math.min(8,s.activity+1);
    if (!valid(s)) return fail('数量超出范围');
    return { ok: true, state: s, message, reward };
  }
  return { items, spots, keepsakes, greetings, greeting, slots, amount, fresh, valid, cropAction, act,
    giftLines, conversation, chimes, furniture, irrigation, period, times };
})();
if (typeof module !== 'undefined') module.exports = IslandLife;
