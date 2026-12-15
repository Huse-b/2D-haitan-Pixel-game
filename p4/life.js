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
    tomato_seed: { name: '番茄种子', unit: '粒', icon: 15, buy: 8 },
    tomato: { name: '番茄', unit: '个', icon: 16, sell: 9 },
    pumpkin_seed: { name: '南瓜种子', unit: '粒', icon: 17, buy: 10 },
    pumpkin: { name: '南瓜', unit: '个', icon: 18, sell: 26 },
    sunfish: { name: '金鳞鱼', unit: '条', icon: 19, sell: 10 },
    jade: { name: '翡翠鲈', unit: '条', icon: 20, sell: 11 },
    silver: { name: '银线鱼', unit: '条', icon: 21, sell: 15 },
    moon: { name: '月光鳐', unit: '条', icon: 22, sell: 16 },
  };
  const crops = {
    radish: { days:2, yield:1 }, tomato: { days:2, yield:2 }, pumpkin: { days:3, yield:1 },
  };
  const seasons = ['春','夏','秋','冬'];
  const seasonLength = 4;
  function calendar(day) {
    const index = Math.floor((day-1)/seasonLength)%seasons.length;
    const date = (day-1)%seasonLength+1;
    return { index, season:seasons[index], date, festival:date===seasonLength, crop:index<2?'tomato':'pumpkin' };
  }
  const stock = day => ['radish_seed',calendar(day).crop+'_seed'];
  const seeds = s => Object.keys(crops).filter(crop=>s.inventory[crop+'_seed']);
  const spots = { shell1: 'shell', shell2: 'shell', wood1: 'wood', wood2: 'wood', wood3: 'wood' };
  const keepsakes = { bar: '椰子水', tower: '救生塔', castle: '沙堡纪念章' };
  const slots = bag => Object.values(bag).reduce((n, count) => n + Math.ceil(count / 99), 0);
  const amount = (id, n) => n + ' ' + items[id].unit + items[id].name;
  const natural = n => Number.isSafeInteger(n) && n >= 0;
  const record = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const validBag = (bag, capacity) => record(bag) && Object.entries(bag).every(([id, n]) =>
    Object.hasOwn(items, id) && natural(n) && n > 0) && slots(bag) <= capacity;
  const greetings = {
    invite: '每到换季，我都会折一盏花灯。想和我一起送它去海上吗？',
    night: '你也来听瀑布吗？水声一响，岸边的萤火虫就亮起来了。',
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
    tomato_seed:'等藤爬上窗框，我就有一扇小绿窗了。',
    tomato:'两片面包，几片番茄。明早来和我一起吃吧？',
    pumpkin_seed:'把它种在篱笆边，藤就有地方爬啦。',
    pumpkin:'我想把瓜肉熬成浓汤，再拿瓜壳雕盏小灯。',
    sunfish:'这鳞片亮得，像把一小片太阳捧在手里。',
    jade:'瞧，鱼背的绿和湾里的睡莲一模一样。',
    silver:'雨里才肯出来的小家伙，辛苦你啦！',
    moon:'月光鳐！你看它的翅膀，游起来像在飞。',
  };
  const chimes = { lagoon:'浅海蓝', sunset:'晚霞红' };
  const weathers = {clear:'晴朗', cloudy:'多云', rain:'小雨'};
  const forecast = ['clear','cloudy','rain','clear','rain'];
  const weatherFor = day => forecast[(day-1)%forecast.length];
  const furniture = {
    bench:{name:'木长椅', frame:0, wood:2},
    flowers:{name:'扶桑花箱', frame:1, wood:1, shell:1},
    chime:{name:'贝壳风铃', frame:2},
  };
  const irrigation = {wood:3, coins:10};
  const period = s => Math.floor(s.activity / 4);
  const times = ['早晨','午后','傍晚','夜晚'];
  const night = s => period(s)===times.length-1;
  const festivalOpen = s => calendar(s.day).festival && night(s);
  const lit = s => s.lanterns[calendar(s.day).index]===s.day;
  function fishPool(s, map=s.map) {
    if (map==='beach') return ['blue','coral'];
    if (map!=='cove') return [];
    if (night(s)) return ['moon'];
    if (s.weather==='rain') return ['silver'];
    return [calendar(s.day).index<2?'sunfish':'jade'];
  }
  function conversation(s) {
    if (festivalOpen(s)) return lit(s) ? '看，水上最亮的那盏，是我们一起点的。' : '我把灯芯都安好了。一起去灯亭点亮今晚的第一盏灯吧！';
    if (night(s)) return '天黑以后，萤火湾里会游过一对对月光鳐。';
    if (s.weather==='rain' && !s.leah.chime) return '院子里的菜喝饱雨水了。趁雨还没停，去萤火湾找银线鱼吧。';
    if (s.leah.chime) return s.home.places.includes('chime') ?
      '刚才风一吹，我听见了！咱们做的那串风铃，比海浪还先认出我。' :
      '那串'+chimes[s.leah.chime]+'的风铃，挂在院子里一定好听。';
    if (s.leah.lastGift && s.leah.gift === s.day) return giftLines[s.leah.lastGift];
    if (period(s)===2) return '我来看看菜地。你在院子里种了什么？';
    if (period(s)===1) return s.day%2 ? '站在这里，能听到水拍在栈桥底下的声音。' : '坐下来吃块西瓜吧，我特意留了最甜的那一片。';
    return greetings.chat;
  }
  function greeting(s) {
    if (festivalOpen(s)) return conversation(s);
    if (night(s)) return greetings.night;
    return greetings[s.leah.points >= 3 ? 'friend' : s.completed.includes('bar') || s.leah.points ? 'familiar' : 'welcome'];
  }
  function fresh() {
    return {
      version: 5, activity: 0, day: 1, weather: weatherFor(1), map: 'yard', player: { x: 232, y: 192, dir: 'down' }, coins: 20,
      lanterns: [0,0,0,0],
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
    if (!record(s) || s.version !== 5 || !natural(s.activity) || s.activity > 12 ||
        !natural(s.day) || s.day < 1 || s.weather !== weatherFor(s.day) || !record(s.leah) || !record(s.home)) return false;
    if (!Array.isArray(s.lanterns) || s.lanterns.length!==seasons.length ||
        !s.lanterns.every((day,i)=>day===0 || (natural(day) && day<=s.day && calendar(day).festival &&
          calendar(day).index===i && (day<s.day || night(s))))) return false;
    const {owned, places, irrigated} = s.home;
    const {lastGift, chime} = s.leah;
    if (typeof irrigated !== 'boolean' || !uniqueList(owned,furniture) || !Array.isArray(places) || places.length!==3 ||
        !uniqueList(places.filter(id=>id!==null),furniture) || !places.every(id=>id===null || owned.includes(id)) ||
        (lastGift !== null && !(typeof lastGift==='string' && Object.hasOwn(items,lastGift) && s.leah.gift>0)) ||
        (chime !== null && !(typeof chime==='string' && Object.hasOwn(chimes,chime) && s.leah.points>=3)) ||
        owned.includes('chime') !== (chime !== null)) return false;
    return natural(s.coins) &&
      ['yard','beach','cove'].includes(s.map) && record(s.player) && Number.isFinite(s.player.x) &&
      Number.isFinite(s.player.y) && ['up','right','down','left'].includes(s.player.dir) &&
      Array.isArray(s.tools) && s.tools.length === 2 && s.tools.includes('watering_can') && s.tools.includes('fishing_rod') &&
      natural(s.boxes) && s.boxes > 0 && natural(s.boxes * 12) && validBag(s.inventory, 12) &&
      validBag(s.storage, s.boxes * 12) && Array.isArray(s.plots) && s.plots.length === 4 &&
      s.plots.every(p => p === null || (record(p) && typeof p.crop==='string' && Object.hasOwn(crops,p.crop) &&
        natural(p.growth) && p.growth<=crops[p.crop].days && typeof p.wet === 'boolean' &&
        !(p.growth===crops[p.crop].days && p.wet))) &&
      uniqueList(s.picked, spots) && uniqueList(s.completed, keepsakes) && record(s.leah) &&
      natural(s.leah.points) && ['chat','gift'].every(k => natural(s.leah[k]) && s.leah[k] <= s.day);
  }
  function cropAction(p) {
    return !p ? 'plant' : p.growth === crops[p.crop].days ? 'harvest' : p.wet ? 'rest' : 'water';
  }
  // Build a candidate state. Only successful, capacity-checked results may replace the live state.
  function act(state, type, id, n = 1, crop = 'radish') {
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
        if (!seeds(s).includes(crop)) return fail('没有这种种子了，去海滩商店看看吧');
        add(crop+'_seed', -1);
        s.plots[id] = { crop, growth: 0, wet: s.weather==='rain' };
        message = '种下'+items[crop].name+(s.plots[id].wet?'，雨水已浇透菜地':'，再给它浇点水吧');
      } else if (type === 'water') {
        s.plots[id].wet = true;
        message = '浇好啦，睡一觉它就会长大';
      } else if (type === 'harvest') {
        reward = s.plots[id].crop;
        const count = crops[reward].yield;
        add(reward, count);
        s.plots[id] = null;
        message = '收获了 '+amount(reward,count);
      } else return fail('今天已浇水，明天再来看看');
    } else if (type === 'sleep') {
      for (const plot of s.plots) if (plot?.wet) { plot.growth++; plot.wet = false; }
      s.day++;
      s.activity = 0;
      s.weather = weatherFor(s.day);
      if (s.home.irrigated || s.weather==='rain') for (const plot of s.plots) {
        if (cropAction(plot)==='water') plot.wet = true;
      }
      s.picked = [];
      s.map = 'yard';
      s.player = { x: 128, y: 156, dir: 'down' };
      const today=calendar(s.day);
      message = '早安！'+today.season+'季第 '+today.date+' 天'+(today.festival?' · 今晚萤火湾有花灯节':s.weather==='rain'?' · 雨水已浇透菜地':'');
    } else if (type === 'restUntil') {
      if (night(s)) return fail('已经是夜晚，回屋睡觉才会进入明天');
      s.activity = (period(s)+1)*4;
      message = '歇了一会儿，已经是'+times[period(s)]+'了';
    } else if (type === 'light') {
      if (s.map!=='cove' || !festivalOpen(s)) return fail('每季最后一晚来萤火湾点灯吧');
      if (lit(s)) return fail('今晚的花灯已经点亮了');
      s.lanterns[calendar(s.day).index]=s.day;
      s.leah.points++;
      reward=calendar(s.day+1).crop+'_seed';
      add(reward,2);
      message = '花灯点亮了！友好度 +1，收到 '+amount(reward,2);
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
      if (!fishPool(s).includes(id)) return fail('鱼儿游远了');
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
          if (!stock(s.day).includes(id)) return fail('这种种子当季没有进货');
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
    if (['water','harvest','catch','pick'].includes(type)) s.activity = Math.min(12,s.activity+1);
    if (!valid(s)) return fail('数量超出范围');
    return { ok: true, state: s, message, reward };
  }
  return { items, spots, keepsakes, greetings, greeting, slots, amount, fresh, valid, cropAction, act,
    giftLines, conversation, chimes, furniture, irrigation, weathers, weatherFor, period, times,
    crops, seeds, stock, calendar, seasons, seasonLength, night, festivalOpen, lit, fishPool };
})();
if (typeof module !== 'undefined') module.exports = IslandLife;
