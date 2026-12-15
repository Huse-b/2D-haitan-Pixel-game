const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../life.js');
const P3 = require('../../pixel/life.js');
const S = require('../save.js');

function apply(state,...args) {
  const before=structuredClone(state), result=L.act(state,...args);
  assert.deepEqual(state,before);
  assert.ok(result.ok,result.message);
  assert.ok(L.valid(result.state));
  return result.state;
}
function storage() {
  const data=new Map();
  return {
    getItem:k=>data.get(k)??null,
    setItem:(k,v)=>data.set(k,v),
    removeItem:k=>data.delete(k),
  };
}

test('P4 weather follows the in-game day and is saved as plain state',()=>{
  let s=L.fresh();
  assert.equal(s.weather,'clear');
  for (const expected of ['cloudy','rain','clear','rain']) {
    s=apply(s,'sleep');
    assert.equal(s.weather,expected);
  }
  assert.equal(L.weatherFor(1),'clear');
  assert.equal(L.weatherFor(3),'rain');
  for (const weather of ['storm','clear',['rain'],null,undefined]) {
    assert.equal(L.valid({...s,weather}),false);
  }
  assert.equal(apply(s,'sleep').weather,'clear');
  s=apply(s,'plant',0);
  s=apply(s,'restUntil');
  assert.equal(s.weather,'rain');
  assert.deepEqual(apply(s,'sleep').plots[0],{crop:'radish',growth:1,wet:false});
});

test('P4 migrates a P2 save into a fresh home without changing the old slot',()=>{
  const store=storage();
  const old=L.fresh();
  delete old.activity;
  delete old.home; delete old.weather; old.day=2;
  old.version=2;
  delete old.leah.lastGift;
  delete old.leah.chime;
  store.setItem(S.p2Key,JSON.stringify(old));
  const session=S.open(L,()=>store);
  assert.equal(session.state.version,5);
  assert.equal(session.state.weather,'cloudy');
  assert.deepEqual(session.state.home,{owned:[],places:[null,null,null],irrigated:false});
  assert.deepEqual(JSON.parse(store.getItem(S.p2Key)),old);
  assert.match(session.notice,/P2/);
});

test('unavailable, damaged and future versions remain protected',()=>{
  const denied=S.open(L,()=>{throw Error('denied');});
  assert.ok(L.valid(denied.state)); assert.match(denied.save(denied.state),/无法写入/);
  const store=storage();
  const future=JSON.stringify({version:L.fresh().version+1});
  for (const raw of ['{',future]) {
    store.setItem(S.key,raw);
    const session=S.open(L,()=>store);
    assert.ok(session.warning); assert.ok(session.save(L.fresh()));
    assert.equal(store.getItem(S.key),raw);
    if (raw===future) assert.ok(session.save(L.fresh(),true));
    else assert.equal(session.save(L.fresh(),true),'');
  }
});

test('migrate preview and prototype records once, never reset the original',()=>{
  const store=storage();
  const old=JSON.stringify({version:1,completed:['bar','tower','castle'],inventory:['椰子水','沙堡纪念章'],soundEnabled:false});
  store.setItem(S.legacyKey,old);
  store.setItem(S.prototypeKey,JSON.stringify({version:1,day:5,coins:7,map:'beach',inventory:{radish_seed:0}}));
  const session=S.open(L,()=>store), s=session.state;
  assert.equal(s.weather,'rain');
  assert.equal(s.day,5); assert.equal(s.map,'beach'); assert.equal(s.coins,7);
  assert.deepEqual(s.inventory,{}); assert.deepEqual(s.completed,['bar','tower','castle']);
  assert.deepEqual(S.importPreview(L,s,old),s);
  assert.equal(S.importPreview(L,s,'{}'),null); assert.equal(L.act(s,'drink').ok,false);
  assert.equal(session.save(s),''); assert.equal(session.save(L.fresh(),true),'');
  assert.equal(store.getItem(S.legacyKey),old);
  assert.deepEqual(S.open(L,()=>store).state,L.fresh());
});

test('P3 primary or backup keeps the whole garden, social progress and day through P4 reset',()=>{
  const old=P3.fresh();
  old.day=3; old.activity=6; old.coins=8;
  old.leah={points:4,chat:2,gift:3,lastGift:'shell',chime:'lagoon'};
  old.home={owned:['chime','flowers'],places:[null,'chime','flowers'],irrigated:true};
  old.plots[1]={growth:1,wet:true};
  old.picked=['wood2']; old.storage={wood:3};
  assert.ok(P3.valid(old));
  const raw=JSON.stringify(old);
  const expected={...old,plots:[null,{crop:'radish',growth:1,wet:true},null,null],version:5,lanterns:[0,0,0,0],weather:'rain'};
  assert.deepEqual(S.migrateP3(L,JSON.stringify({...old,weather:'clear'})),expected);
  for (const [main,backup] of [[raw,JSON.stringify(P3.fresh())],['{',raw],[null,raw]]) {
    const store=storage();
    if (main!==null) store.setItem(S.p3Key,main);
    store.setItem(S.p3Key+'-backup',backup);
    store.setItem(S.p2Key,'{');
    const session=S.open(L,()=>store);
    assert.match(session.notice,/P3/);
    assert.deepEqual(session.state,expected);
    assert.equal(session.save(session.state),'');
    assert.equal(session.save(apply(session.state,'sleep')),'');
    assert.deepEqual(JSON.parse(store.getItem(S.backup)),expected);
    assert.equal(session.save(L.fresh(),true),'');
    assert.deepEqual(S.open(L,()=>store).state,L.fresh());
    assert.equal(store.getItem(S.backup),null);
    assert.equal(store.getItem(S.p3Key),main);
    assert.equal(store.getItem(S.p3Key+'-backup'),backup);
    assert.equal(store.getItem(S.p2Key),'{');
  }
});

test('invalid P3 or weather data is preserved, and a newer P4 backup blocks reset',()=>{
  const store=storage();
  const raw=JSON.stringify({...P3.fresh(),day:{toString:null}});
  store.setItem(S.p3Key,raw);
  const damaged=S.open(L,()=>store);
  assert.match(damaged.warning,/P3/);
  assert.ok(damaged.save(L.fresh()));
  assert.equal(store.getItem(S.key),null);
  assert.equal(store.getItem(S.p3Key),raw);
  const valid=JSON.stringify(L.fresh()), future=JSON.stringify({version:6});
  store.setItem(S.key,JSON.stringify({...L.fresh(),weather:'rain'}));
  store.setItem(S.backup,valid);
  const recovered=S.open(L,()=>store);
  assert.match(recovered.notice,/备用/);
  assert.equal(recovered.save(recovered.state),'');
  store.setItem(S.backup,future);
  const guarded=S.open(L,()=>store);
  assert.match(guarded.save(L.fresh(),true),/较新/);
  assert.equal(store.getItem(S.backup),future);
  assert.equal(store.getItem(S.key),valid);
});

const W = require('../world.js');
const onDay = (day,activity=0,map='yard') => ({...L.fresh(),day,activity,map,weather:L.weatherFor(day)});

test('three maps, four daily stops and return routes are walkable at 4px steps',()=>{
  for (const [map,{targets,spawn}] of Object.entries(W.maps)) {
    assert.ok(W.free(map,spawn.x,spawn.y));
    for (const t of targets) {
      assert.ok(W.route(map,spawn,t.x,t.y),map+' '+t.id);
      if (!t.to) continue;
      const landing=t.landing || W.maps[t.to].spawn;
      const back=W.gateway(t.to,map);
      assert.equal(back.to,map);
      assert.ok(W.free(t.to,landing.x,landing.y));
      assert.ok(W.route(t.to,landing,back.x,back.y));
    }
  }
  assert.equal(W.gateway('yard','cove').to,'beach');
  assert.equal(W.gateway('cove','yard').to,'beach');
  assert.equal(W.free('cove',380,156),false);
  for (const day of [1,2]) {
    let actor;
    for (let i=0;i<4;i++) {
      actor=W.resident(day,i,actor);
      do {
        const t=W.contact(actor);
        assert.ok(t && W.free(actor.map,t.x,t.y));
        W.advance(actor,62.5);
      } while (actor.path.length);
      const t=W.contact(actor);
      assert.ok(W.route(actor.map,W.maps[actor.map].spawn,t.x,t.y));
    }
  }
});

test('P4 rain waters only dry crops without advancing growth or replacing v4',()=>{
  const store=storage(), old=onDay(3,8);
  delete old.lanterns; old.version=4;
  old.plots=[{growth:2,wet:false},{growth:0,wet:false},{growth:1,wet:true},null];
  const raw=JSON.stringify(old);
  store.setItem(S.weatherKey,'{'); store.setItem(S.weatherKey+'-backup',raw);
  store.setItem(S.p3Key,JSON.stringify(P3.fresh()));
  const session=S.open(L,()=>store);
  assert.match(session.notice,/天气预览/);
  assert.deepEqual(session.state.plots.map(L.cropAction),['harvest','rest','rest','plant']);
  assert.equal(session.state.activity,8);
  assert.equal(session.save(session.state),'');
  assert.deepEqual(S.open(L,()=>store).state,session.state);
  assert.equal(session.save(L.fresh(),true),'');
  assert.equal(store.getItem(S.weatherKey+'-backup'),raw);
  assert.equal(store.getItem(S.weatherKey),'{');
});

test('each crop survives a season boundary, honours rain and sells its actual yield',()=>{
  for (const [crop,day,days,count,price] of [['tomato',8,2,2,9],['pumpkin',16,3,1,26]]) {
    let s=apply(onDay(day),'buy',crop+'_seed');
    assert.ok(!L.act(s,'buy',crop==='tomato'?'pumpkin_seed':'tomato_seed').ok);
    s=apply(s,'plant',0,1,crop);
    assert.equal(s.plots[0].wet,day===8);
    for (let i=0;i<days;i++) {
      if (L.cropAction(s.plots[0])==='water') s=apply(s,'water',0);
      assert.ok(!L.act(s,'water',0).ok);
      s=apply(s,'sleep');
      assert.equal(s.plots[0].growth,i+1);
    }
    assert.equal(L.cropAction(s.plots[0]),'harvest');
    assert.equal(s.plots[0].wet,false);
    const full={...s,inventory:{wood:1188}};
    assert.equal(L.act(full,'harvest',0).state,full);
    s=apply(s,'harvest',0);
    assert.equal(s.inventory[crop],count);
    assert.equal(apply(s,'sell',crop,count).coins,s.coins+count*price);
  }
  for (const id of Object.keys(L.items)) assert.ok(L.giftLines[id]);
});

test('cove fishing depends on season, rain and night, and never forces sleep',()=>{
  for (const [day,fish] of [[1,'sunfish'],[3,'silver'],[9,'jade'],[13,'silver'],[14,'jade']]) {
    let s=onDay(day,11,'cove');
    assert.equal(L.act(s,'catch','moon').ok,false);
    s=apply(s,'catch',fish);
    assert.equal(s.activity,12);
    assert.equal(L.act(s,'catch',fish).ok,false);
    assert.equal(L.act(s,'restUntil').ok,false);
    s=apply(s,'catch','moon');
    assert.equal(s.activity,12); assert.equal(s.day,day);
    assert.equal(apply(s,'sleep').activity,0);
    assert.equal(L.act({...s,map:'beach'},'catch','moon').ok,false);
  }
});

test('festival is optional, capacity-safe, saved once per festival and returns next year',()=>{
  const store=storage(); let s=onDay(4,8,'cove');
  assert.ok(!L.act(s,'light').ok);
  s=apply(s,'restUntil');
  assert.ok(!L.act({...s,map:'beach'},'light').ok);
  const full={...s,inventory:{wood:1188}};
  assert.equal(L.act(full,'light').state,full);
  for (const day of [4,8,12,16,20]) {
    s={...s,day,weather:L.weatherFor(day)};
    const seed=L.calendar(day+1).crop+'_seed', count=s.inventory[seed]||0;
    s=apply(s,'light');
    assert.equal(s.inventory[seed],count+2);
    assert.equal(s.leah.points,day/4);
    assert.equal(S.open(L,()=>store).save(s),'');
    s=S.open(L,()=>store).state;
    assert.equal(L.act(s,'light').ok,false);
    assert.equal(L.lit(apply(s,'sleep')),false);
  }
  assert.deepEqual(s.lanterns,[20,8,12,16]);
  for (const lanterns of [null,[1,0,0,0],[4,4,4,4],[36,0,0,0]]) assert.ok(!L.valid({...s,lanterns}));
});
