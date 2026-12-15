const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../life.js');
const S = require('../save.js');
const P4 = require('../../p4/life.js');
const oldSave = require('../../p4/save.js');
const P3 = require('../../pixel/life.js');
const world = require('../../p4/world.js');
const shore = require('../shore.js');

const beach = () => ({...L.fresh(),map:'beach',player:{...world.maps.beach.spawn}});
function apply(s,...args) {
  const before=structuredClone(s), result=L.act(s,...args);
  assert.deepEqual(s,before);
  assert.ok(result.ok,result.message);
  assert.ok(L.valid(result.state));
  return result.state;
}
function reject(s,...args) {
  const before=structuredClone(s), result=L.act(s,...args);
  assert.equal(result.ok,false);
  assert.equal(result.state,s);
  assert.deepEqual(s,before);
  return result.message;
}
function storage(entries={}) {
  const data=new Map(Object.entries(entries));
  return {
    getItem:k=>data.get(k)??null,
    setItem:(k,v)=>data.set(k,v),
    removeItem:k=>data.delete(k),
  };
}
const open = store => S.open(L,()=>store);
const slots = store => [store.getItem(S.key),store.getItem(S.backup)];

test('a full bag blocks pickups but leaves both friends and every decoration available',()=>{
  const full={...beach(),inventory:{wood:1188},activity:3,coins:0};
  assert.equal(L.slots(full.inventory),12);
  assert.match(reject(full,'pick','shell1'),/背包/);
  let s=apply(full,'wave');
  assert.notEqual(L.greetingAt(s,'tower'),L.greetingAt(full,'tower'));
  assert.deepEqual(apply(s,'wave'),s);
  s=apply(s,'pat');
  assert.notEqual(L.greetingAt(s,'castle'),L.greetingAt(full,'castle'));
  assert.deepEqual(apply(s,'pat'),s);
  for (const style of ['pennant','shell','star']) {
    s=apply(s,'decorate',style);
    assert.deepEqual(s.sand,{reinforced:true,style});
  }
  s=apply(s,'badge');
  assert.deepEqual(s,{...full,completed:['tower','castle'],sand:{reinforced:true,style:'star'}});
  assert.match(reject(s,'pick','wood2'),/背包/);
});

test('the badge may come first, is unique and still allows play afterwards',()=>{
  const start=beach(), s=apply(start,'badge');
  assert.deepEqual(s,{...start,completed:['castle']});
  assert.match(reject(s,'badge'),/已经/);
  const decorated=apply(s,'decorate','shell');
  assert.deepEqual(decorated.sand,{reinforced:false,style:'shell'});
  const built=apply(apply(decorated,'pat'),'wave');
  assert.deepEqual(built.completed,['castle','tower']);
  assert.deepEqual(built.sand,{reinforced:true,style:'shell'});
  assert.match(reject(built,'badge'),/已经/);
});

test('friends are on the beach only and invalid sand data cannot replace a save',()=>{
  for (const map of ['yard','cove']) for (const action of ['wave','pat','decorate','badge']) {
    assert.match(reject({...L.fresh(),map},action,'star'),/海滩/);
  }
  const s=beach(), store=storage(), session=open(store);
  assert.equal(session.save(s),'');
  const invalid=[null,undefined,{},[],true,{reinforced:1,style:null},{reinforced:false}];
  for (const style of [0,{},['star'],'__proto__','constructor','other']) {
    assert.match(reject(s,'decorate',style),/装饰/);
    invalid.push({reinforced:true,style});
  }
  for (const sand of invalid) {
    const bad={...s,sand};
    assert.equal(L.valid(bad),false);
    assert.match(reject(bad,'wave'),/异常/);
    assert.match(session.save(bad),/异常/);
  }
  assert.deepEqual(slots(store),[JSON.stringify(s),null]);
});

test('the castle persists through the festival, rain, crop growth and a new season',()=>{
  let s={...beach(),day:4,weather:L.weatherFor(4),activity:11};
  s=apply(apply(s,'decorate','pennant'),'badge');
  s=apply({...s,map:'yard'},'buy','tomato_seed');
  s=apply(s,'plant',1,1,'tomato');
  s=apply(s,'water',1);
  assert.equal(L.festivalOpen(s),true);
  assert.deepEqual(L.fishPool(s,'cove'),['moon']);
  s=apply({...s,map:'cove'},'light');
  assert.equal(s.inventory.tomato_seed,2);
  assert.deepEqual(s.lanterns,[4,0,0,0]);
  s=apply(s,'sleep');
  assert.equal(L.calendar(s.day).season,'夏');
  assert.deepEqual(s.plots[1],{crop:'tomato',growth:1,wet:true});
  assert.deepEqual(L.fishPool(s,'cove'),['silver']);
  s=apply(apply(s,'sleep'),'harvest',1);
  assert.equal(s.inventory.tomato,2);
  assert.deepEqual(s.sand,{reinforced:false,style:'pennant'});
  assert.match(reject({...s,map:'beach'},'badge'),/已经/);
});

test('P4 primary and backup keep existing visits, crops and picked IDs across a P5 reset',()=>{
  const old={...P4.fresh(),map:'beach',day:5,weather:'rain',lanterns:[4,0,0,0],
    completed:['bar','tower','castle'],picked:['shell1'],storage:{wood:4},activity:7};
  old.plots[0]={crop:'pumpkin',growth:1,wet:true};
  const raw=JSON.stringify(old);
  for (const [primary,backup] of [[raw,JSON.stringify(P4.fresh())],['{',raw],[null,raw]]) {
    const store=storage({[oldSave.key]:primary,[oldSave.backup]:backup});
    const session=open(store);
    assert.match(session.notice,/P4/);
    if (primary!==raw) assert.match(session.notice,/备用/);
    assert.deepEqual(session.state,{...old,version:6,sand:{reinforced:false,style:null}});
    assert.deepEqual(apply(session.state,'wave'),session.state);
    reject(session.state,'badge'); reject(session.state,'pick','shell1');
    assert.equal(session.save(session.state),'');
    assert.equal(session.save(apply(session.state,'pat')),'');
    assert.deepEqual(JSON.parse(store.getItem(S.backup)),session.state);
    assert.equal(session.save(L.fresh(),true),'');
    assert.deepEqual(open(store).state,L.fresh());
    assert.equal(store.getItem(S.backup),null);
    assert.equal(store.getItem(oldSave.key),primary);
    assert.equal(store.getItem(oldSave.backup),backup);
  }
});

test('P3 backup and preview keepsakes can be carried over without changing old slots',()=>{
  const preview=JSON.stringify({version:1,completed:['tower'],inventory:['沙堡纪念章']});
  const older=JSON.stringify({...P3.fresh(),coins:8,completed:['bar']});
  const store=storage({[S.legacyKey]:preview});
  assert.deepEqual(open(store).state.completed,['tower','castle']);
  store.setItem(oldSave.p3Key,'{'); store.setItem(oldSave.p3Key+'-backup',older);
  const session=open(store);
  assert.match(session.notice,/P3/);
  assert.equal(session.state.coins,8);
  const s=apply({...session.state,map:'beach'},'decorate','star');
  const merged=S.importPreview(L,s,preview);
  assert.deepEqual(merged,{...s,completed:['bar','tower','castle']});
  assert.deepEqual(S.importPreview(L,merged,preview),merged);
  assert.equal(S.importPreview(L,s,'{}'),null);
  assert.equal(session.save(merged),'');
  assert.deepEqual(open(store).state,merged);
  assert.equal(session.save(L.fresh(),true),'');
  assert.equal(store.getItem(S.legacyKey),preview);
  assert.equal(store.getItem(oldSave.p3Key),'{');
  assert.equal(store.getItem(oldSave.p3Key+'-backup'),older);
});

test('a missing or damaged main save recovers the backup and preserves it on repair',()=>{
  const original=apply(apply(beach(),'pat'),'badge'), raw=JSON.stringify(original);
  const badDate={...original,leah:{...original.leah,lastGift:'wood',gift:{toString:null}}};
  for (const primary of [null,'{',JSON.stringify({...original,sand:{}}),JSON.stringify({version:{toString:null}}),JSON.stringify(badDate)]) {
    const store=storage({[S.key]:primary,[S.backup]:raw});
    const session=open(store);
    assert.match(session.notice,/备用/);
    assert.equal(session.warning,'');
    assert.deepEqual(session.state,original);
    assert.equal(session.save(session.state),'');
    assert.deepEqual(slots(store),[raw,raw]);
    assert.equal(session.save(apply(original,'wave')),'');
    assert.equal(store.getItem(S.backup),raw);
  }
});

test('two damaged saves block automatic writes and older imports until explicit reset',()=>{
  const p4=JSON.stringify({...P4.fresh(),coins:99});
  const store=storage({[S.key]:'{',[S.backup]:'null',[S.p4Key]:p4});
  const session=open(store);
  assert.match(session.warning,/损坏/);
  assert.deepEqual(session.state,L.fresh());
  assert.match(session.save(beach()),/损坏/);
  assert.deepEqual(slots(store),['{','null']);
  assert.equal(session.save(L.fresh(),true),'');
  assert.deepEqual(slots(store),[JSON.stringify(L.fresh()),null]);
  assert.equal(store.getItem(S.p4Key),p4);
});

test('a newer version in either slot prevents both saving and resetting',()=>{
  const raw=JSON.stringify(beach()), future=JSON.stringify({version:7});
  for (const [main,backup] of [[raw,future],[future,raw],[future,null],[null,future]]) {
    const store=storage({[S.key]:main,[S.backup]:backup}), session=open(store);
    assert.match(session.warning,/较新/);
    assert.match(session.save(L.fresh()),/较新/);
    assert.match(session.save(L.fresh(),true),/较新/);
    assert.deepEqual(slots(store),[main,backup]);
  }
});

test('denied storage stays playable and interrupted writes can retry with a valid backup',()=>{
  const denied=S.open(L,()=>{throw Error('denied');});
  assert.match(denied.warning,/无法写入/);
  assert.match(denied.save(apply(denied.state,'plant',0)),/无法写入/);
  const raw=JSON.stringify(beach());
  for (const key of [S.key,S.backup]) {
    const store=storage({[S.key]:raw}), set=store.setItem;
    const session=open(store), next=apply(session.state,'wave');
    store.setItem=(k,v)=>{ if (k===key) throw Error('quota'); set(k,v); };
    assert.match(session.save(next),/无法写入/);
    assert.equal(store.getItem(S.key),raw);
    assert.deepEqual(open(store).state,beach());
    store.setItem=set;
    assert.equal(session.save(next),'');
    assert.deepEqual(slots(store),[JSON.stringify(next),raw]);
  }
});

test('other windows changing either slot block stale saves and resets',()=>{
  for (const key of [S.key,S.backup]) {
    const store=storage({[S.key]:JSON.stringify(beach())}), first=open(store);
    store.setItem(key,JSON.stringify(apply(beach(),'badge')));
    const changed=slots(store);
    assert.match(first.save(apply(first.state,'wave')),/其他窗口/);
    assert.match(first.save(L.fresh(),true),/其他窗口/);
    assert.deepEqual(slots(store),changed);
  }
});

test('new stops, pickup sprites and exits are accessible without clicking the pier',()=>{
  const {targets,spawn,blocked}=world.maps.beach;
  const before=[targets.length,blocked.length];
  shore.install(world); shore.install(world);
  assert.deepEqual([targets.length,blocked.length],before.map(n=>n+2));
  for (const t of targets) {
    assert.ok(world.route('beach',spawn,t.x,t.y),t.id);
    if (t.at) {
      const [x,y]=t.at;
      for (const dx of [-7,0,7]) assert.equal(world.hit(beach(),x+dx,y)?.id,t.id);
      assert.notEqual(world.hit(apply(beach(),'pick',t.id),x,y)?.id,t.id);
    }
    if (t.to) {
      const back=world.gateway(t.to,'beach');
      const landing=back.landing||spawn;
      assert.ok(world.route('beach',landing,shore.castle.x,shore.castle.y));
      assert.ok(world.route('beach',landing,shore.tower.x,shore.tower.y));
    }
  }
  for (const [x,y,id] of [[408,104,'tower'],[264,132,'castle']]) {
    assert.equal(world.hit(beach(),x,y).id,id);
    const s={...beach(),player:{x,y,dir:'up'}};
    world.safe(s);
    assert.deepEqual(s.player,spawn);
  }
  assert.equal(world.hit(beach(),344,60).dir,'left');
  for (const day of [1,2]) {
    const leah=world.resident(day,1,world.resident(day,0));
    assert.ok(leah.path.length);
    do {
      world.advance(leah,62.5);
      const t=world.contact(leah);
      assert.ok(t && world.free('beach',t.x,t.y));
    } while (leah.path.length);
  }
});
