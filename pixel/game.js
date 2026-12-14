(async () => {
  'use strict';
  const life = IslandLife, world = IslandWorld;
  const $ = selector => document.querySelector(selector);
  const canvas = $('#game'), camera = $('#camera'), dialog = $('dialog'), panel = $('#panel');
  const session = IslandSave.open(life, () => localStorage);
  let s = session.state;
  world.safe(s);
  const map = () => world.maps[s.map];
  const find = id => map().targets.find(t => t.id === id);
  const action = t => life.cropAction(s.plots[t.index]);
  const cropNames = {plant:'播种', water:'浇水', rest:'已浇水', harvest:'收获'};
  const verb = t => t.index != null ? cropNames[action(t)] : t.at ? '捡起' :
    ({bed:'睡觉', chest:'整理', clerk:'交谈', fishing:'抛竿', exit:t.label})[t.id];
  const art = IslandRender.create(canvas);
  const scene = {time:0,walk:0,fx:null,fish:null,wave:null,goal:null,opened:false};
  let path = [], held = new Map(), dirty = false, saveAge = 0, scale = 1;
  let waitStep = 0, last = 0, blurred = false, toastLeft = 0, tool = s.map==='beach'?'rod':'seed';
  let soundOn = false;
  const busy = () => dialog.open || scene.fx || scene.fish;
  const icon = n => '<i aria-hidden="true" style="--n:' + n + '"></i>';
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
  function markers() {
    const layer = $('#markers');
    layer.replaceChildren();
    const plot = s.map==='yard' && field();
    const labels = s.map === 'yard' ? [
      ['bed',126,20,'小屋'], ['chest',214,91,'储物箱'], [plot.id,328,90,'菜地 · '+verb(plot)], ['exit',447,133,'海滩'],
    ] : [['exit',29,140,'院落'], ['clerk',122,20,'莉亚 · 商店'], ['fishing',345,22,'钓鱼']];
    for (const [id,x,y,label] of labels) {
      const el = document.createElement('button');
      el.textContent = label;
      el.dataset.go = id;
      el.tabIndex = -1; // The location menu includes keyboard access to all points, even off camera.
      el.style.left = x/4.8+'%'; el.style.top = y/2.7+'%';
      el.onclick = () => go(find(id));
      layer.append(el);
    }
  }
  function prompt() {
    const t=world.nearest(s), f=scene.fish, goal=scene.goal;
    const text = f ? (f.bite ? '咬钩啦！按 E 或点收线' : '等浮标下沉，再按收线') :
      goal ? (goal.label ? '前往 '+goal.label : '走向标记处') :
      t ? (t.id==='exit' || t.id==='bed' ? t.label : t.label + ' · ' + verb(t)) : '点地面行走，点物件互动 · 点地名选路线';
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
    $('#day').textContent = s.day;
    $('#coins').textContent = s.coins;
    $('#seed b').textContent = s.inventory.radish_seed || 0;
    for (const b of document.querySelectorAll('.tools button')) b.setAttribute('aria-pressed',String(tool===b.id));
    markers(); prompt(); follow();
  }
  function stop() {
    held.clear(); path = []; scene.goal = null; scene.walk = 0;
    waitStep = 0;
    prompt();
  }
  function perform(type,id,n) {
    const result = life.act(s,type,id,n);
    if (result.ok) {
      s = result.state;
      persist();
      IslandSound.play(type);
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
    if (t.id==='exit') {
      s.map=map().to;
      IslandSound.coast(s.map);
      s.player={...map().spawn};
      tool=s.map==='yard'?'seed':'rod';
      scene.wave=null;
      persist(); refresh(); toast(map().name);
      if (t.nextTool) use(t.nextTool);
    } else if (t.id==='bed') sleep();
    else if (t.id==='chest') chest();
    else if (t.id==='clerk') { scene.wave={age:0}; clerk(); }
    else if (t.id==='fishing') {
      tool='rod';
      scene.fish={age:0,wait:1400+Math.random()*1300,bite:false};
      IslandSound.play('cast');
      $('#toast').textContent='';
      refresh();
    } else if (t.at) perform('pick',t.id);
    else {
      if (action(t)==='plant') tool='seed';
      if (action(t)==='water') tool='can';
      perform(action(t),t.index);
    }
  }
  function go(t) {
    if (busy()) return;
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
      perform('catch',Math.random()<.5?'blue':'coral');
      prompt();
      return;
    }
    if (scene.goal) return stop();
    const t=world.nearest(s);
    if (t) go(t); else destinations();
  }
  function cancelFishing() {
    scene.fish=null; prompt(); toast('已收竿，随时可以再来');
  }
  function use(id) {
    if (busy()) return;
    if ((id==='rod') !== (s.map==='beach')) {
      return go({...find('exit'), nextTool:id});
    }
    const t = id==='rod' ? find('fishing') : map().targets.find(t => t.index!=null && action(t)===(id==='seed'?'plant':'water'));
    tool=id; refresh();
    if (!t) return toast(id==='seed'?'没有空地啦':'现在没有需要浇水的作物');
    go(t);
  }

  function page(title,html='') {
    held.clear();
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
    for (const t of map().targets) {
      if (s.picked.includes(t.id)) continue;
      const label = t.at ? t.label+' '+t.id.slice(-1) : t.label;
      const detail = t.id==='exit' ? '→' : t.id==='clerk' ? '聊天 / 买卖' : verb(t);
      addButton('go-'+t.id,label+'<small>'+detail+'</small>',()=>{dialog.close(); go(t);}, t.id==='exit');
    }
  }
  function sleep() {
    const watered = s.plots.filter(p=>p?.wet).length;
    page('小屋 · 休息','<p>睡到第 '+(s.day+1)+' 天？浇过水的 '+watered+' 块菜地会继续生长，没浇水的保持原样。海滩上会有新的漂流木和贝壳。</p>');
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
      if (r.ok) {back(); $('#response').textContent=(type==='gift'?life.greetings.gift+' ':'')+r.message;}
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
    if (!any) note(type==='sell'?'可以把萝卜、贝壳或钓到的鱼卖给莉亚。':'这里空空的。');
  }
  function shop() {
    page('莉亚的商店','<p>可用 '+s.coins+' 金币　·　背包 '+life.slots(s.inventory)+' / 12 格</p>');
    const seed=life.items.radish_seed;
    addButton('buy',icon(seed.icon)+seed.name+'<small>买入 · '+seed.buy+' 金币/'+seed.unit+'</small>',()=>quantity('buy','radish_seed',shop),true);
    note('出售收获'); list('sell',shop);
    addButton('back','返回交谈',()=>clerk());
  }
  function gifts() {
    page('给莉亚送礼','<p>每天首次送礼增加 1 点友好度。可以先挑选数量。</p>');
    list('gift',clerk);
    addButton('back','返回交谈',()=>clerk());
  }
  function clerk() {
    page('莉亚 · 友好度 '+s.leah.points,'<p class="quote"><span class="portrait"></span>'+life.greeting(s)+'</p>');
    addButton('shop',icon(11)+'买卖物品',shop,true);
    addButton('chat',s.leah.chat===s.day?'再聊一会儿':'聊聊天',()=>{
      const r=perform('chat'); clerk(); $('#response').textContent=life.greetings.chat+' '+r.message;
    });
    addButton('gift',s.leah.gift===s.day?'今天已送礼':'挑一件礼物',gifts).disabled=s.leah.gift===s.day;
    if (!s.completed.includes('bar')) addButton('drink',icon(5)+'来一杯椰子水',()=>{dialog.close(); perform('drink');});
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
  function journal() {
    page('小岛手账 · 第 '+s.day+' 天');
    note('小萝卜浇水后睡一觉算一天，累计两天就能收。去海滩找莉亚卖收获、买种子。');
    note('菜地　'+s.plots.map((p,i)=>(i+1)+' '+(p?cropNames[life.cropAction(p)]:'空地')).join('　'));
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
    addButton('reset','重置像素版进度',()=>{
      page('重置像素版？','<p>将清空当前像素版进度和备用存档，手绘样片记录会保留。此操作无法撤销。</p>');
      addButton('back','取消',journal,true);
      addButton('erase','确认重置',()=>{
        const next=life.fresh(), error=session.save(next,true);
        if (error) {$('#response').textContent=error; return;}
        s=next; dirty=false; tool='seed'; scene.fish=scene.fx=scene.wave=null;
        IslandSound.coast(s.map);
        $('#warning').textContent=''; dialog.close(); stop(); refresh(); toast('重新开始第 1 天');
      });
    });
  }

  function importPage() {
    page('旧版纪念记录','<p>只合并手绘版到访记录与纪念物。可读取同一浏览器的旧档，或导入旧档 JSON。</p><textarea aria-label="手绘版存档" placeholder="粘贴手绘版存档 JSON"></textarea>');
    function merge(raw) {
      const next=IslandSave.importPreview(life,s,raw);
      if (!next) { $('#response').textContent='未找到有效的手绘版记录'; return; }
      s=next; const ok=persist(); journal();
      $('#response').textContent=ok?'纪念记录已合并，原档已保留':'记录已临时合并，未能保存';
    }
    addButton('legacy','读取浏览器旧档',()=>{
      try { merge(localStorage.getItem(IslandSave.legacyKey)); }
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
    if (dir && world.nearest(s)?.id==='exit' && find('exit').dir===dir &&
        (s.map==='yard'?next.x>=456:next.x<=20)) return arrive(find('exit'));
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
  catch (error) { $('#warning').textContent='地图加载失败，请完整解压 pixel 文件夹并重新打开。'; console.error(error); return; }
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
    go(world.hit(s,x,y)||{x,y});
  };
  for (const b of document.querySelectorAll('.tools button')) b.onclick=()=>use(b.id);
  $('#close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{if (!dialog.open) scene.opened=false;});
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
  window.AlohaP2={getState:()=>structuredClone(s)};
  canvas.dataset.ready='true';
  requestAnimationFrame(frame);
})();
