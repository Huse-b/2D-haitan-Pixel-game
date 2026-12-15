(async () => {
  'use strict';
  const life = BeachLife, world = IslandWorld;
  BeachStops.install(world);
  const $ = selector => document.querySelector(selector);
  const canvas = $('#game'), camera = $('#camera'), dialog = $('dialog'), panel = $('#panel');
  const session = BeachSave.open(life, () => localStorage);
  let s = session.state;
  world.safe(s);
  const map = () => world.maps[s.map];
  const targets = () => world.targets(s,scene.actor);
  const find = id => targets().find(t => t.id === id);
  const action = t => life.cropAction(s.plots[t.index]);
  const cropNames = {plant:'播种', water:'浇水', rest:'已浇水', harvest:'收获'};
  const verb = t => t.verb ? t.verb : t.index != null ? cropNames[action(t)] : t.at ? '捡起' :
    ({bed:'睡觉', chest:'整理', home:'布置', shop:'买卖', clerk:'交谈', fishing:'抛竿', festival:life.festivalOpen(s) && !life.lit(s)?'点灯':'查看', exit:t.label, cove:t.label})[t.id];
  const art = IslandRender.create(canvas);
  const scene = {time:0,walk:0,fx:null,fish:null,wave:null,goal:null,opened:false,actor:world.resident(s.day,life.period(s))};
  let path = [], held = new Map(), dirty = false, saveAge = 0, scale = 1;
  let waitStep = 0, last = 0, blurred = false, toastLeft = 0, tool = s.map==='yard'?'seed':'rod';
  let soundOn = false;
  const busy = () => dialog.open || scene.fx || scene.fish;
  const icon = n => '<i aria-hidden="true" '+(n>=15?'class="seasonal" ':'')+'style="--n:' + (n>=15?n-15:n) + '"></i>';
  function toast(message) {
    $('#toast').textContent = message;
    toastLeft = 2150;
  }
  function persist() {
    dirty = false;
    saveAge = 0;
    const error = session.save(s);
    $('#warning').textContent = error;
    return !error;
  }
  function resize() {
    const w = document.body.clientWidth, h = window.innerHeight;
    const double = (w>=984 && h>=720) || (w>=350 && w<700 && h>=805);
    scale = w>=1470 && h>=1020 ? 3 : double ? 2 : 1;
    document.querySelector('main').style.setProperty('--scale',scale);
    follow();
    if (dialog.open && dialog.dataset.friend) positionFriendDialog();
  }
  function follow() {
    const offset = Math.max(0, Math.min(480*scale-camera.parentElement.clientWidth,
      Math.round(s.player.x*scale-camera.parentElement.clientWidth/2)));
    camera.style.transform = 'translateX(-' + offset + 'px)';
  }
  function field() {
    const plots = map().targets.filter(t => t.index != null);
    return ['harvest','water','plant','rest'].map(a => plots.find(t => action(t)===a)).find(Boolean);
  }
  function markResident() {
    const el=$('#markers .resident');
    if (!el) return;
    el.style.left=scene.actor.x/4.8+'%';
    el.style.top=(scene.actor.y-46)/2.7+'%';
  }
  function markers() {
    const layer = $('#markers');
    layer.replaceChildren();
    const plot = s.map==='yard' && field();
    const labels = s.map === 'yard' ? [
      ['bed',126,20,'小屋'], ['home',304,250,'布置院落'], ['chest',214,91,'储物箱'], [plot.id,328,90,'菜地 · '+verb(plot)], ['exit',447,133,'海滩'],
    ] : s.map==='cove' ? [
      ['exit',30,129,'海滩'],['festival',148,19,life.lit(s)?'已点灯':life.festivalOpen(s)?'花灯节 · 点灯':'花灯亭'],
      ['fishing',332,97,life.items[life.fishPool(s)[0]].name+' · 钓鱼'],
    ] : [['cove',224,240,'萤火湾 ↓'],['exit',29,140,'院落'], scene.actor.counter ? ['clerk',122,20,'莉亚 · 商店'] : ['shop',122,20,'自助商店'], ['castle',254,81,'米洛'],
      ['fishing',342,17,'钓鱼'], ['tower',405,17,'马克']];
    if (!scene.actor.counter && scene.actor.map===s.map) labels.push(['clerk',0,0,'莉亚']);
    for (const [id,x,y,label] of labels) {
      const el = document.createElement('button');
      el.textContent = label;
      el.dataset.go = id;
      el.tabIndex = -1; // The location menu includes keyboard access to all points, even off camera.
      el.style.left = x/4.8+'%'; el.style.top = y/2.7+'%';
      el.onclick = () => go(find(id));
      if (id==='clerk' && !scene.actor.counter) el.className='resident';
      layer.append(el);
    }
    markResident();
  }
  function prompt() {
    const t=world.nearest(s,scene.actor), f=scene.fish, goal=scene.goal;
    const text = f ? (f.bite ? '咬钩啦！按 E 或点收线' : '等浮标下沉，再按收线') :
      goal ? (goal.label ? '前往 '+goal.label : '走向标记处') :
      t ? (t.to || t.id==='bed' ? t.label : t.label + ' · ' + verb(t)) : '点地面行走，点物件互动 · 点地名选路线';
    if ($('#prompt').textContent !== text) $('#prompt').textContent = text;
    const title = f ? (f.bite ? '收线' : '等候') : goal ? '停下' : t ? verb(t) : '地点';
    if ($('#interact span').textContent !== title) $('#interact span').textContent = title;
    $('#interact').disabled = !!scene.fx || !!(f && !f.bite);
    $('#line').hidden = !f;
    if (f) $('#bite').textContent = f.bite ? '咬钩啦！' : '等待咬钩';
    $('#line progress').hidden = !f?.bite;
    canvas.dataset.action = scene.fx?.type || (f ? (f.bite?'bite':'cast') : goal?'moving':'idle');
  }
  function refresh() {
    $('#map-name').textContent = map().name;
    const today=life.calendar(s.day);
    $('#season').textContent=today.season+'季';
    $('#day').textContent=today.date;
    $('#sky').classList.toggle('seasonal',life.night(s));
    $('#sky').style.setProperty('--n',life.night(s)?8:10);
    $('#journal').classList.toggle('festival',today.festival && !life.lit(s));
    const options=life.seeds(s);
    $('#seed').title='去空地播种 · '+(options.map(id=>life.items[id].name).join(' / ') || '种子用完了');
    $('#period').textContent = life.times[life.period(s)];
    $('#weather').textContent = life.weathers[s.weather];
    $('#coins').textContent = s.coins;
    const count=options.reduce((n,id)=>n+s.inventory[id+'_seed'],0);
    $('#seed b').textContent=count;
    $('#seed').setAttribute('aria-label',$('#seed').title+'，共 '+count+' 粒');
    for (const b of document.querySelectorAll('.tools button')) b.setAttribute('aria-pressed',String(tool===b.id));
    markers(); prompt(); follow();
  }
  function stop() {
    held.clear(); path = []; scene.goal = null; scene.walk = 0;
    waitStep = 0;
    prompt();
  }
  function perform(...args) {
    const [type,id]=args;
    const result = life.act(s,...args);
    if (result.ok) {
      if (life.period(result.state)!==life.period(s) || s.day!==result.state.day) {
        scene.actor=world.resident(result.state.day,life.period(result.state),scene.actor);
        scene.wave=null;
        if (type!=='sleep') result.message+=' · 莉亚去'+scene.actor.label+'了';
      }
      s = result.state;
      persist();
      const sounds={wave:'chat',pat:'plant',decorate:'gift',badge:'harvest'};
      IslandSound.play(sounds[type] || type);
      if (Object.hasOwn(sounds,type)) {
        scene.fx={type, age:0, length:type==='pat'?1050:900, delay:0};
      }
      if (['plant','water','harvest','pick','catch','drink'].includes(type)) {
        const delay = type==='catch' ? 400 : type==='drink' ? 460 : 0;
        const image = type==='drink' ? 5 : life.items[result.reward]?.icon;
        scene.fx = {type, age:0, length:delay+(type==='plant'?310:580), delay, icon:image, x:type==='water'?280+32*id:0};
        if (type==='drink') scene.wave = {drink:true,age:0};
      }
      refresh();
    }
    if (dialog.open) $('#response').textContent = result.message;
    else toast(result.message);
    return result;
  }
  function arrive(t) {
    stop();
    if (!t?.id) return;
    s.player.dir=t.dir;
    dirty=true;
    if (t.to) {
      s.map=t.to;
      IslandSound.coast(s.map);
      s.player={...(t.landing || map().spawn)};
      tool=s.map==='yard'?'seed':'rod';
      scene.wave=null;
      persist(); refresh(); toast(map().name);
      if (t.nextTool) use(t.nextTool);
      if (t.nextStop) travel(t.destination,t.nextStop);
    } else if (t.id==='bed') sleep();
    else if (t.id==='chest') chest();
    else if (t.id==='home') garden();
    else if (t.id==='shop') shop();
    else if (t.id==='festival') festival();
    else if (t.id==='tower' || t.id==='castle') meet(t);
    else if (t.id==='clerk') { scene.wave={age:0}; clerk(); }
    else if (t.id==='fishing') {
      tool='rod';
      scene.fish={age:0,wait:1400+Math.random()*1300,bite:false};
      IslandSound.play('cast');
      $('#toast').textContent='';
      refresh();
    } else if (t.at) perform('pick',t.id);
    else {
      if (action(t)==='plant') return plant(t.index);
      if (action(t)==='water') tool='can';
      perform(action(t),t.index);
    }
  }
  function plant(index) {
    tool='seed'; refresh();
    const options=life.seeds(s);
    const sow=crop=>perform('plant',index,1,crop);
    if (options.length<=1) return sow(options[0]);
    page('菜地 '+(index+1)+' · 选种','<p>种子四季都能播种。'+(s.weather==='rain'?'今天的雨会替你浇水。':'浇过水再睡觉，作物才会长大。')+'</p>');
    for (const crop of options) {
      const seed=crop+'_seed', item=life.items[seed];
      addButton('plant-'+crop,icon(item.icon)+item.name+' × '+s.inventory[seed]+'<small>'+cropInfo(crop)+'</small>',()=>{dialog.close(); sow(crop);});
    }
  }
  function cropInfo(crop) {
    const info=life.crops[crop];
    return info.days+' 天收 '+info.yield+' 个';
  }
  function go(t) {
    if (busy() || !t) return;
    const route=world.route(s.map,s.player,t.x,t.y);
    if (!route) { toast('这里走不过去，试试旁边的空地'); return; }
    stop(); canvas.focus({preventScroll:true});
    if (!route.length) { arrive(t); return; }
    scene.goal=t; path=route;
    prompt();
  }
  function interact() {
    if (dialog.open || scene.fx) return;
    if (scene.fish) {
      if (!scene.fish.bite) return;
      scene.fish=null;
      const pool=life.fishPool(s);
      perform('catch',pool[Math.floor(Math.random()*pool.length)]);
      prompt();
      return;
    }
    if (scene.goal) return stop();
    const t=world.nearest(s,scene.actor);
    if (t) go(t); else destinations();
  }
  function cancelFishing() {
    scene.fish=null; prompt(); toast('已收竿，随时可以再来');
  }
  function use(id) {
    if (busy()) return;
    const destination=id==='rod' ? (s.map==='yard'?'beach':s.map) : 'yard';
    if (destination!==s.map) {
      return go({...world.gateway(s.map,destination), nextTool:id});
    }
    const t = id==='rod' ? find('fishing') : map().targets.find(t => t.index!=null && action(t)===(id==='seed'?'plant':'water'));
    tool=id; refresh();
    if (!t) return toast(id==='seed'?'没有空地啦':'现在没有需要浇水的作物');
    go(t);
  }

  function page(title,html='',friend=null) {
    held.clear();
    // A new page can open before the previous dialog's queued close event.
    if (friend) {
      dialog.dataset.friend=friend;
      positionFriendDialog();
    } else delete dialog.dataset.friend;
    scene.lookUp=friend==='castle'?scene.time:null;
    $('#heading').textContent=title;
    $('#response').textContent='';
    panel.innerHTML=html;
    if (!dialog.open) dialog.showModal();
    else $('#close').focus({preventScroll:true});
    dialog.scrollTop=0;
  }
  function addButton(id,html,fn,primary=false) {
    const b=document.createElement('button');
    b.id=id; b.innerHTML=html; b.classList.toggle('primary',primary);
    b.onclick=fn;
    panel.append(b);
    return b;
  }
  function note(text) {
    const p=document.createElement('p'); p.textContent=text; panel.append(p);
  }
  function destinations() {
    if (scene.fish || scene.fx) return toast('结束当前动作后再出发');
    page(map().name+' · 去哪里？','<p>选好地点就会走过去，抵达后互动。途中可点停下。</p>');
    for (const t of targets()) {
      if (s.picked.includes(t.id)) continue;
      const label = t.at ? t.label+' '+t.id.slice(-1) : t.label;
      const plot=s.plots[t.index];
      const detail = t.to ? '→' : t.id==='clerk' ? '聊天 / 赠礼' :
        plot ? life.items[plot.crop].name+' · '+verb(t) : verb(t);
      addButton('go-'+t.id,label+'<small>'+detail+'</small>',()=>{dialog.close(); go(t);}, !!t.to);
    }
  }
  function forecast() {
    const strip=document.createElement('div');
    strip.id='forecast';
    for (const [label,kind] of [['今天',s.weather],['明天',life.weatherFor(s.day+1)]]) {
      const item=document.createElement('span');
      item.textContent=label+' · '+life.weathers[kind];
      strip.append(item);
    }
    panel.append(strip);
    if (s.weather==='rain' || life.weatherFor(s.day+1)==='rain') note('小雨会浇透当天的菜地，新播的种子也能喝到雨水。');
  }
  function sleep() {
    const watered = s.plots.filter(p=>p?.wet).length;
    page('小屋 · 休息','<p>睡到第 '+(s.day+1)+' 天？浇过水的 '+watered+' 块菜地会继续生长，没浇水的保持原样。海滩上会有新的漂流木和贝壳。</p>');
    forecast();
    const today=life.calendar(s.day);
    if (today.festival) note('明天进入'+life.calendar(s.day+1).season+'季，作物照常生长。'+(life.lit(s)?'花灯已点亮。':'今晚萤火湾有花灯节，错过可等下季。'));
    else if (life.calendar(s.day+1).festival) note('明晚萤火湾有花灯节。');
    addButton('sleep',icon(14)+'睡到明天',()=>{dialog.close(); perform('sleep');},true);
    addButton('stay','再逛一会儿',()=>dialog.close());
  }
  const verbs={store:'存入',take:'取出',buy:'买入',sell:'卖出',gift:'赠送'};
  function quantity(type,id,back) {
    const item=life.items[id], name=verbs[type];
    const price=type==='sell'?item.sell:type==='buy'?item.buy:0;
    const max=Math.min(99,type==='buy'?Math.floor(s.coins/price):(type==='take'?s.storage:s.inventory)[id]);
    page(name+' · '+ item.name, '<p>'+ (price?'单价 '+price+' 金币 / '+item.unit+'　现有 '+s.coins+' 金币':'每次最多 '+max+' '+item.unit) +
      '</p><div class="quantity"><button id="minus" aria-label="减少">−</button><input id="count" aria-label="数量" type="number" inputmode="numeric" value="1" min="1" max="'+max+'"><button id="plus" aria-label="增加">＋</button></div><p id="total"></p>');
    const input=$('#count');
    const confirm=addButton('confirm',icon(item.icon)+'确认'+name,()=>{
      const r=perform(type,id,input.valueAsNumber);
      if (r.ok) {back(); $('#response').textContent=(type==='gift'?life.giftLines[id]+' ':'')+r.message;}
    },true);
    addButton('back','返回',()=>back());
    function update() {
      const n=input.valueAsNumber;
      $('#minus').disabled=n<=1; $('#plus').disabled=n>=max;
      confirm.disabled=!input.value || !input.validity.valid || n>max;
      $('#total').textContent = max===0 ? '金币不足' : confirm.disabled ? '请填写 1 到 '+max+' 之间的整数' :
        name+' '+life.amount(id,n)+(price?' · 合计 '+n*price+' 金币':'')+(type==='gift'?' · 今日友好度 +1':'');
    }
    input.oninput=update;
    $('#minus').onclick=()=>{input.stepDown(); update();};
    $('#plus').onclick=()=>{input.stepUp(); update();};
    update();
  }
  function list(type,back) {
    const items=type==='take'?s.storage:s.inventory;
    let any=false;
    for (const [id,n] of Object.entries(items)) {
      const item=life.items[id];
      if (type==='sell' && !item.sell) continue;
      any=true;
      addButton(type+'-'+id,icon(item.icon)+item.name+' × '+n+'<small>'+verbs[type]+(type==='sell'?' · '+item.sell+' 金币/'+item.unit:'')+'</small>',()=>quantity(type,id,back));
    }
    if (!any) note(type==='sell'?'可以把收成、贝壳或钓到的鱼卖给莉亚。':'这里空空的。');
  }
  function shop() {
    page('莉亚的商店','<p>可用 '+s.coins+' 金币　·　背包 '+life.slots(s.inventory)+' / 12 格</p>');
    if (!scene.actor.counter) note('莉亚去了'+scene.actor.label+'，可以在柜台自助买卖。');
    note('春夏有番茄，秋冬有南瓜。买回的种子随时都能种。');
    for (const id of life.stock(s.day)) {
      const seed=life.items[id];
      addButton(id==='radish_seed'?'buy':'buy-'+id,icon(seed.icon)+seed.name+
        '<small>'+cropInfo(id.split('_')[0])+' · '+seed.buy+' 金币/粒</small>',()=>quantity('buy',id,shop),true);
    }
    note('出售收获'); list('sell',shop);
    if (scene.actor.counter) addButton('back','返回交谈',clerk);
    else findLeah();
  }
  function gifts() {
    page('给莉亚送礼','<p>每天首次送礼增加 1 点友好度。可以先挑选数量。</p>');
    list('gift',clerk);
    addButton('back','返回交谈',()=>clerk());
  }
  function clerk() {
    page('莉亚 · 友好度 '+s.leah.points);
    noteLeah(life.greeting(s));
    if (life.festivalOpen(s)) addButton('join','一起去花灯亭',()=>travel('cove','festival'),true);
    if (scene.actor.counter) addButton('shop',icon(11)+'买卖物品',shop,true);
    if (s.leah.points>=3 && !s.leah.chime) addButton('story',icon(3)+'一起做风铃',story,true);
    addButton('chat',s.leah.chat===s.day?'再聊一会儿':'聊聊天',()=>{
      const r=perform('chat'); clerk(); $('#response').textContent=life.conversation(s)+' '+r.message;
    });
    addButton('gift',s.leah.gift===s.day?'今天已送礼':'挑一件礼物',gifts).disabled=s.leah.gift===s.day;
    if (scene.actor.counter && !s.completed.includes('bar')) addButton('drink',icon(5)+'来一杯椰子水',()=>{dialog.close(); perform('drink');});
  }
  function travel(mapId,id) {
    dialog.close();
    go(s.map===mapId ? find(id) : {...world.gateway(s.map,mapId),destination:mapId,nextStop:id});
  }
  function findLeah() {
    const actor=scene.actor;
    addButton('find-leah','去找莉亚 · '+actor.label,()=>travel(actor.map,'clerk'),true).disabled=!!(scene.fish || scene.fx);
  }
  const decor = frame => '<span aria-hidden="true" class="decor" style="--frame:'+frame+'"></span>';
  function story() {
    page('莉亚 · 风里的信','<p class="quote"><span class="portrait"></span>小时候，我总把贝壳串在窗前。风一吹，就知道爸爸的船要回来了。现在我多串了一副，想挂在你家。挑根绳子吧！</p>');
    note('莉亚备好了材料。选定后会一直保留这个颜色。');
    for (const [id,name] of Object.entries(life.chimes)) {
      addButton('choose-'+id,decor(id==='lagoon'?2:3)+name,()=>{
        const r=perform('chime',id);
        if (!r.ok) return;
        page('风里的信 · '+name, '<p class="quote"><span class="portrait"></span>'+(id==='lagoon'?'像清晨的海水。以后听到它响，就想起我们一起捡贝壳的日子吧。':'和我发间的花一个颜色！以后我经过你家，一眼就能认出来。')+'</p>');
        note(r.message);
        addButton('decorate','去布置院落',()=>travel('yard','home'),true);
        addButton('back','再聊几句',clerk);
      });
    }
    addButton('back','改天再做',clerk);
  }
  const positions=['左侧','中间','右侧'];
  function furnitureIcon(id) {
    return decor(life.furniture[id].frame+Number(id==='chime' && s.leah.chime==='sunset'));
  }
  function arrange(id) {
    const old=s.home.places.indexOf(id);
    page('摆放 · '+life.furniture[id].name,'<p>选择木台上的空位。移动和收起都不消耗材料。</p>');
    function change(type,n) {
      const r=perform(type,id,n);
      garden(); $('#response').textContent=r.message;
    }
    const row=document.createElement('div'); row.className='garden'; panel.append(row);
    s.home.places.forEach((placed,i)=>{
      const b=addButton('place-'+i,positions[i]+(placed?furnitureIcon(placed):furnitureIcon(id))+
        '<small>'+(placed?(old===i?'当前位置':'已占用'):'放这里')+'</small>',()=>change('place',i+1),!placed);
      b.disabled=!!placed; row.append(b);
    });
    if (old!==-1) addButton('remove','收起这件家具',()=>change('remove'));
    addButton('back','返回院落',garden);
  }
  function garden() {
    const wood=s.inventory.wood||0, shells=s.inventory.shell||0;
    page('布置院落','<p class="materials">漂流木 '+wood+' 根　贝壳 '+shells+' 枚　金币 '+s.coins+'</p>');
    note('木台从左到右 · '+s.home.places.map(id=>life.furniture[id]?.name||'空位').join(' / '));
    for (const [id,item] of Object.entries(life.furniture)) {
      const owned=s.home.owned.includes(id);
      if (id==='chime' && !owned) { note('贝壳风铃 · 找友好度达到 3 的莉亚一起制作'); continue; }
      const price=item.wood+' 木'+(item.shell?' + '+item.shell+' 贝壳':'');
      const label=owned ? (s.home.places.includes(id)?'移动 / 收起':'摆放') : '制作 · '+price;
      const b=addButton('decor-'+id,furnitureIcon(id)+item.name+'<small>'+label+'</small>',()=>{
        if (owned || perform('build',id).ok) arrange(id);
      });
      b.disabled=!owned && (wood<item.wood || shells<(item.shell||0));
    }
    const cost=life.irrigation;
    if (s.home.irrigated) note('浇灌桶已安装。每天清晨，未成熟的作物会自动浇水。');
    else {
      note('浇灌桶从明早起自动浇灌未成熟作物。新播种的当天仍可手动浇水。');
      addButton('barrel',decor(4)+'安装浇灌桶<small>'+cost.wood+' 木 + '+cost.coins+' 金币</small>',()=>{
        const r=perform('build','barrel'); garden(); $('#response').textContent=r.message;
      }).disabled=wood<cost.wood || s.coins<cost.coins;
    }
    addButton('done','看看院子',()=>dialog.close(),true);
  }
  function chest() {
    scene.opened=true;
    page('院落储物箱','<p>箱内 '+life.slots(s.storage)+' / '+s.boxes*12+' 格</p>');
    if (s.inventory.chest) addButton('install',icon(8)+'安装储物箱 · 增加 12 格',()=>{
      const r=perform('install'); chest(); $('#response').textContent=r.message;
    },true);
    list('take',chest);
    note('背包 '+life.slots(s.inventory)+' / 12 格'); list('store',chest);
  }
  function bag() {
    page('背包 · '+life.slots(s.inventory)+' / 12 格','<div class="slots"></div>');
    const grid=$('.slots');
    for (const [id,n] of Object.entries(s.inventory)) {
      for (let left=n; left>0; left-=99) {
        const cell=document.createElement('div'), item=life.items[id];
        cell.innerHTML=icon(item.icon)+'<b>'+Math.min(99,left)+'</b><span>'+item.name+'</span>';
        grid.append(cell);
      }
    }
    while (grid.childElementCount<12) grid.append(document.createElement('div'));
    note('工具单独携带。到院落的储物箱旁可以存取物品。');
    note('制作配方 · 3 根漂流木换 1 只储物箱');
    addButton('craft',icon(8)+'制作储物箱 · 已有 '+(s.inventory.wood||0)+' 根木头',()=>{
      const r=perform('craft'); bag(); $('#response').textContent=r.message;
    },true).disabled=(s.inventory.wood||0)<3;
  }
  function festival() {
    const today=life.calendar(s.day), open=life.festivalOpen(s), lit=life.lit(s);
    const seed=life.calendar(s.day+1).crop+'_seed';
    page(today.season+'季 · 花灯亭');
    function watch() {
      dialog.close();
      const {x,y}=find('fishing');
      go({x,y,label:'湾口看花灯'});
    }
    if (open) {
      noteLeah(lit ? life.conversation(s) : life.greetings.invite);
      if (!lit) {
        note('一起点灯会增加 1 点友好度。莉亚还准备了 '+life.amount(seed,2)+'，给下个季节的菜地。');
        addButton('light',icon(life.items[seed].icon)+'和莉亚一起点灯',()=>{
          const result=perform('light');
          if (result.ok) {
            if (camera.parentElement.clientWidth<480*scale) watch();
            else dialog.close();
            toast(result.message);
          }
        },true);
      } else addButton('watch','走到湾口看花灯',watch,true);
    } else {
      note(today.festival?'今晚有花灯节，歇到夜晚就能点灯。':'每季第 '+life.seasonLength+' 天夜晚，莉亚会带着种子来这里放花灯。还有 '+(life.seasonLength-today.date)+' 天。');
      addButton('calendar','打开手账',journal,true);
    }
    note('湾口鱼讯 · 春夏金鳞鱼，秋冬翡翠鲈。雨中可钓银线鱼，入夜只见月光鳐。');
    addButton('fish-here','去钓'+life.items[life.fishPool(s)[0]].name,()=>travel('cove','fishing'));
    addButton('leave','再逛一会儿',()=>dialog.close());
  }
  function noteLeah(text) {
    const quote=document.createElement('p'); quote.className='quote';
    const portrait=document.createElement('span'); portrait.className='portrait';
    quote.append(portrait,text); panel.append(quote);
  }
  const portrait = id => '<span class="friend '+id+'" aria-hidden="true"></span>';
  const token = i => '<i class="token" aria-hidden="true" style="--n:'+i+'"></i>';
  function positionFriendDialog() {
    const feet=canvas.getBoundingClientRect().top+(s.player.y+4)*scale;
    dialog.style.setProperty('--feet',Math.ceil(feet+6)+'px');
  }
  function meet(t) {
    const visited=s.completed.includes(t.id);
    function respond(type,id) {
      if (!dialog.open) return;
      dialog.close();
      perform(type,id);
    }
    page(t.label,'<p class="quote">'+portrait(t.id)+life.greetingAt(s,t.id)+'</p>',t.id);
    if (t.id==='tower') {
      const fish=life.items[life.fishPool(s,'cove')[0]];
      const sea=life.night(s)?'夜里的湾口有微光':s.weather==='rain'?'雨点落进水里，鱼群游到浅滩了':
        s.weather==='cloudy'?'云遮住了太阳，水面的反光淡了':'今天海面很亮，能看见鱼群在水下转弯';
      note(sea+'。现在去萤火湾能钓到'+fish.name+'。');
      addButton('wave',visited?'再向马克挥挥手':'挥手问好',()=>respond('wave'),true);
      addButton('bay-fish',icon(fish.icon)+'去萤火湾钓鱼<small>'+fish.name+'</small>',()=>travel('cove','fishing'));
    } else {
      addButton('pat',s.sand.reinforced?'再添把沙':'一起补沙',()=>respond('pat'),true);
      note('塔顶装饰随时可换，不消耗物品。');
      const row=document.createElement('div'); row.className='garden trims'; panel.append(row);
      Object.entries(life.styles).forEach(([id,name],i)=>{
        const selected=s.sand.style===id;
        const b=addButton('trim-'+id,token(i)+name,()=>respond('decorate',id));
        b.setAttribute('aria-pressed',String(selected)); b.disabled=selected; row.append(b);
      });
      addButton('badge',token(3)+(visited?'沙堡纪念章已收下':'收下沙堡纪念章')+'<small>手账</small>',()=>respond('badge')).disabled=visited;
    }
    addButton('leave','再逛一会儿',()=>dialog.close());
  }
  function companions() {
    const busyNow=!!(scene.fish || scene.fx);
    addButton('visit-tower',portrait('tower')+'马克 · 救生塔<small>'+
      (s.completed.includes('tower')?'已问候':'去挥手')+'</small>',()=>travel('beach','tower')).disabled=busyNow;
    const roof=life.styles[s.sand.style] || (s.sand.reinforced?'已补沙':'玩沙');
    addButton('visit-castle',portrait('castle')+'米洛 · 沙堡<small>'+roof+(s.completed.includes('castle')?' · 已领章':'')+
      '</small>',()=>travel('beach','castle')).disabled=busyNow;
  }
  function journal() {
    const period=life.period(s);
    const today=life.calendar(s.day), fish=life.fishPool(s,'cove')[0];
    page(today.season+'季第 '+today.date+' 天 · '+life.times[period]+' · 累计 '+s.day+' 天');
    forecast();
    const title=life.lit(s)?'花灯已点亮':today.festival?(life.night(s)?'花灯节 · 去点灯':'今晚花灯节'):'距花灯节 '+(life.seasonLength-today.date)+' 天';
    addButton('visit-cove',icon(life.items[fish].icon)+'萤火湾<small>'+title+'</small>',()=>travel('cove','festival'),true).disabled=!!(scene.fish || scene.fx);
    companions();
    note('湾口可钓'+life.items[fish].name+'。'+today.season+'季商店供应萝卜和'+life.items[today.crop].name+'种子。');
    if (!life.night(s)) {
      note('浇水、采收、捡拾或钓到鱼共 4 次进入下一时段。还差 '+(4-s.activity%4)+' 次，也可以直接休息。');
      addButton('later','歇到'+life.times[period+1]+' · 不跨日',()=>{
        dialog.close(); stop(); perform('restUntil');
      }).disabled=!!(scene.fish || scene.fx);
    } else note('夜晚可以继续活动，回小屋睡觉才会进入明天。');
    addButton('go-sleep','回小屋休息',()=>travel('yard','bed')).disabled=!!(scene.fish || scene.fx);
    findLeah();
    note('莉亚'+life.times.map((name,i)=>name+'在'+world.schedule(s.day,i).label).join('，')+'。');
    note('四季花灯 · '+life.seasons.map((name,i)=>name+(s.lanterns[i]?' ✓':' ○')).join('　')+'。每季第 '+life.seasonLength+' 天夜晚可点灯。');
    note(s.leah.chime ? '与莉亚的约定 · '+life.chimes[s.leah.chime]+'风铃' :
      s.leah.points>=3 ? '莉亚想和你一起做一串风铃。' : '和莉亚成为朋友后，听听她的风铃故事。');
    if (s.leah.lastGift) note('最近一次送礼 · 第 '+s.leah.gift+' 天送了'+life.items[s.leah.lastGift].name);
    addButton('visit-home','布置院落 · '+s.home.places.filter(Boolean).length+' / 3　'+(s.home.irrigated?'已装浇灌桶':'制作家具'),()=>travel('yard','home')).disabled=!!(scene.fish || scene.fx);
    note('浇水后睡一觉算一天，换季不会枯萎。海滩酒吧可卖收获、买种子。');
    note('菜地　'+s.plots.map((p,i)=>(i+1)+' '+(p?life.items[p.crop].name+' '+p.growth+'/'+life.crops[p.crop].days+' '+cropNames[life.cropAction(p)]:'空地')).join('　'));
    note('莉亚 · 友好度 '+s.leah.points+'　'+(s.leah.chat===s.day?'已聊天':'未聊天')+' / '+(s.leah.gift===s.day?'已送礼':'未送礼'));
    note('到访与纪念　'+(s.completed.map(k=>life.keepsakes[k]).join('、')||'还没有记录'));
    note('方向键或 WASD 移动，空格或 E 互动，1 / 2 / 3 使用工具。点顶部地名可以前往远处。');
    const sound=addButton('sound',soundOn?'关闭声音':'开启海浪与操作音',async()=>{
      sound.disabled=true;
      try {
        soundOn=await IslandSound.toggle(s.map);
        sound.textContent=soundOn?'关闭声音':'开启海浪与操作音';
        sound.setAttribute('aria-pressed',String(soundOn));
      } catch { $('#response').textContent='当前浏览器无法启用声音'; }
      finally { sound.disabled=false; }
    });
    sound.setAttribute('aria-pressed',String(soundOn));
    addButton('import','导入手绘样片记录',importPage);
    addButton('reset','重置 P5 海滩伙伴',()=>{
      page('重置海滩伙伴？','<p>将清空 P5 海滩伙伴的进度和备用存档。P4 和更早版本的记录会保留。此操作无法撤销。</p>');
      addButton('back','取消',journal,true);
      addButton('erase','确认重置',()=>{
        const next=life.fresh(), error=session.save(next,true);
        if (error) {$('#response').textContent=error; return;}
        s=next; scene.actor=world.resident(s.day,0); dirty=false; tool='seed'; scene.fish=scene.fx=scene.wave=null;
        IslandSound.coast(s.map);
        $('#warning').textContent=''; dialog.close(); stop(); refresh(); toast('重新开始第 1 天');
      });
    });
  }

  function importPage() {
    page('旧版纪念记录','<p>只合并手绘版到访记录与纪念物。可读取同一浏览器的旧档，或导入旧档 JSON。</p><textarea aria-label="手绘版存档" placeholder="粘贴手绘版存档 JSON"></textarea>');
    function merge(raw) {
      const next=BeachSave.importPreview(life,s,raw);
      if (!next) { $('#response').textContent='未找到有效的手绘版记录'; return; }
      s=next; const ok=persist(); journal();
      $('#response').textContent=ok?'纪念记录已合并，原档已保留':'记录已临时合并，未能保存';
    }
    addButton('legacy','读取浏览器旧档',()=>{
      try { merge(localStorage.getItem(BeachSave.legacyKey)); }
      catch { $('#response').textContent='浏览器存储不可用'; }
    });
    addButton('paste','合并粘贴的记录',()=>merge($('textarea').value));
    addButton('select-file','选择 JSON 文件',()=>$('#file').click());
    $('#file').onchange=async e=>{
      const file=e.target.files[0], current=$('#select-file');
      e.target.value='';
      if (!file) return;
      try {
        const raw=file.size<65536 ? await file.text() : '';
        if (dialog.open && current && current.isConnected) merge(raw);
      } catch { $('#response').textContent='文件读取失败'; }
    };
    addButton('back','返回手账',journal);
  }
  function move(dir) {
    if (busy()) return;
    const next=dir?world.step(s.player,dir):path.shift();
    if (!next) return;
    const gate=dir && world.nearest(s,scene.actor);
    if (gate?.to && gate.dir===dir && (dir==='down'?next.y>=gate.y:dir==='right'?next.x>=gate.x:next.x<=gate.x)) return arrive(gate);
    s.player.dir=next.dir;
    dirty=true;
    if (world.free(s.map,next.x,next.y)) {
      s.player=next;
      scene.walk+=30;
      follow();
    } else scene.walk=0;
    if (!dir && !path.length) arrive(scene.goal);
    prompt();
  }
  function startMove(key,dir) {
    if (busy() || held.has(key)) return;
    if (scene.goal) stop();
    held.set(key,dir); move(dir); waitStep=30;
  }
  function release(key) {
    if (held.delete(key) && !held.size) scene.walk=0;
  }
  function tick(dt) {
    scene.time+=dt;
    if (scene.wave && (scene.wave.age+=dt)>=780) scene.wave=null;
    if (dialog.open) return;
    if (scene.goal?.id!=='clerk' && !scene.wave && world.advance(scene.actor,dt) && scene.actor.map===s.map) {
      markResident(); prompt();
    }
    if (toastLeft>0 && (toastLeft-=dt)<=0) $('#toast').textContent='';
    if (scene.fx && (scene.fx.age+=dt)>=scene.fx.length) {scene.fx=null; prompt();}
    const f=scene.fish;
    if (f) {
      f.age+=dt;
      if (!f.bite && f.age>=f.wait) {f.bite=true; prompt(); IslandSound.play('bite');}
      if (f.bite) {
        $('#line progress').value=3-(f.age-f.wait)/1000;
        if (f.age>=f.wait+3000) {
          scene.fish=null; prompt(); toast('鱼儿溜走了，可以重新抛竿');
        }
      }
    }
    if (held.size || path.length) {
      waitStep-=dt;
      while (waitStep<=0 && (held.size || path.length)) {
        move(Array.from(held.values()).at(-1));
        waitStep+=30;
      }
    }
    if (dirty && (saveAge+=dt)>450) persist();
  }
  function frame(now) {
    if (!document.hidden && !blurred) {
      tick(last ? Math.min(90,now-last) : 0);
      art(s,scene);
      last=now;
    }
    requestAnimationFrame(frame);
  }
  function suspend() {
    IslandSound.pause(blurred || document.hidden);
    held.clear(); scene.walk=0; last=0;
    if (dirty) persist();
  }
  try { await IslandRender.load(); }
  catch (error) { $('#warning').textContent='地图加载失败，请完整解压 pixel、p4 和 p5 文件夹并重新打开。'; console.error(error); return; }
  window.addEventListener('resize',resize);
  window.addEventListener('blur',()=>{blurred=true; suspend();});
  window.addEventListener('focus',()=>{blurred=false; last=0; IslandSound.pause(document.hidden);});
  document.addEventListener('visibilitychange',suspend);
  window.addEventListener('pagehide',suspend);
  const keys = {ArrowUp:'up',KeyW:'up',ArrowLeft:'left',KeyA:'left',ArrowDown:'down',KeyS:'down',ArrowRight:'right',KeyD:'right'};
  window.addEventListener('keydown',e=>{
    if (dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code==='Space' && e.target.closest('button')) return;
    if (keys[e.code]) {
      e.preventDefault();
      if (!e.repeat) {canvas.focus({preventScroll:true}); startMove(e.code,keys[e.code]);}
    } else if (!e.repeat) {
      if (e.code==='Space' || e.code==='KeyE') {e.preventDefault(); interact();}
      else if (e.code==='Escape') {if (scene.fish) cancelFishing(); else stop();}
      else if (/^Digit[123]$/.test(e.code)) use(['seed','can','rod'][Number(e.code.at(-1))-1]);
      else if (e.code==='KeyB') bag();
      else if (e.code==='KeyJ') journal();
    }
  });
  window.addEventListener('keyup',e=>release(e.code));
  for (const button of document.querySelectorAll('[data-dir]')) {
    button.onpointerdown=e=>{
      if (e.button!==0) return;
      e.preventDefault(); button.setPointerCapture(e.pointerId);
      startMove(e.pointerId,button.dataset.dir);
    };
    button.onlostpointercapture=button.onpointerup=button.onpointercancel=e=>release(e.pointerId);
    button.onclick=e=>{if (e.detail===0) {startMove('tap',button.dataset.dir); release('tap');}};
  }
  canvas.onclick=e=>{
    if (scene.fish?.bite) return interact();
    const r=canvas.getBoundingClientRect();
    const x=(e.clientX-r.left)/scale,y=(e.clientY-r.top)/scale;
    go(world.hit(s,x,y,scene.actor)||{x,y});
  };
  for (const b of document.querySelectorAll('.tools button')) b.onclick=()=>use(b.id);
  $('#close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{if (!dialog.open) {
    scene.opened=false;
    scene.lookUp=null;
    delete dialog.dataset.friend;
  }});
  $('#interact').onclick=interact;
  $('#bag').onclick=bag; $('#journal').onclick=journal;
  $('#map-name').onclick=destinations;
  $('#cancel-fish').onclick=cancelFishing;
  $('#save').onclick=()=>{ if (persist()) toast('进度已保存到此浏览器'); };
  $('#full').onclick=async()=>{
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {toast('当前浏览器无法切换全屏');}
  };
  $('#warning').textContent=session.warning;
  if (session.notice) {toast(session.notice); persist();}
  resize(); refresh(); art(s,scene);
  window.AlohaP5={getState:()=>structuredClone(s)};
  canvas.dataset.ready='true';
  requestAnimationFrame(frame);
})();
