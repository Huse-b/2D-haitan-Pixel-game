const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../life.js');
const W = require('../world.js');
const S = require('../save.js');

function apply(state,...args) {
  const before=structuredClone(state), result=L.act(state,...args);
  assert.deepEqual(state,before);
  assert.ok(result.ok,result.message);
  assert.ok(L.valid(result.state));
  return result.state;
}
function rejected(state,...args) {
  const before=structuredClone(state), r=L.act(state,...args);
  assert.equal(r.ok,false);
  assert.strictEqual(r.state,state);
  assert.deepEqual(state,before);
}
function storage() {
  const data=new Map();
  return {
    getItem:k=>data.get(k)??null,
    setItem:(k,v)=>data.set(k,v),
    removeItem:k=>data.delete(k),
  };
}

test('two watered nights, one unwatered plot, and replenishing seeds',()=>{
  let s=apply(apply(L.fresh(),'plant',0),'plant',1);
  rejected(s,'plant',1); rejected(s,'harvest',0);
  for (const day of [1,2]) {
    s=apply(s,'water',0);
    rejected(s,'water',0);
    s=apply(s,'sleep');
    assert.deepEqual(s.plots[0],{growth:day,wet:false});
    assert.deepEqual(s.plots[1],{growth:0,wet:false});
  }
  assert.equal(s.day,3); rejected(s,'water',0);
  s=apply(s,'harvest',0); rejected(s,'harvest',0);
  s=apply(apply(s,'sell','radish'),'buy','radish_seed',2);
  assert.deepEqual(s.inventory,{radish_seed:4}); assert.equal(s.coins,22);
});

test('invalid inputs, funds and empty stocks never change state',()=>{
  const s=L.fresh();
  for (const n of [0,-1,1.5,100,NaN,Infinity,'1',null]) rejected(s,'buy','radish_seed',n);
  for (const args of [['buy','radish_seed',5],['sell','radish_seed'],['sell','radish'],['gift','wood'],
    ['water',0],['plant',4],['plant',-1],['buy','constructor'],['pick','nowhere'],['craft'],['install']]) rejected(s,...args);
});

test('99 per stack, full bag preserves resources, crops, fish, materials and coins',()=>{
  let s=L.fresh(); s.inventory={radish_seed:11*99,wood:4};
  assert.equal(L.slots(s.inventory),12);
  s.plots[0]={growth:2,wet:false}; s.storage={shell:1};
  for (const args of [['craft'],['pick','shell1'],['harvest',0],['catch','blue'],['buy','radish_seed'],['take','shell']]) rejected(s,...args);
  s=apply(s,'pick','wood1'); assert.equal(s.inventory.wood,5);
  s=apply(s,'store','radish_seed',99); assert.equal(L.slots(s.inventory),11);
  s=apply(s,'harvest',0); assert.equal(L.slots(s.inventory),12);
});

test('forage once per spot and day, make a box when ingredients free the last slot',()=>{
  let s=L.fresh(); s.inventory={radish_seed:11*99};
  for (const spot of ['wood1','wood2','wood3']) {s=apply(s,'pick',spot); rejected(s,'pick',spot);}
  s=apply(s,'craft'); assert.equal(s.inventory.wood,undefined); assert.equal(s.inventory.chest,1);
  s.storage={shell:12*99}; rejected(s,'store','radish_seed');
  s=apply(s,'install'); assert.equal(s.boxes,2); rejected(s,'install');
  s=apply(s,'store','radish_seed',7); s=apply(s,'take','radish_seed',7);
  assert.equal(s.inventory.radish_seed,11*99);
  s=apply(s,'sleep'); assert.equal(s.picked.length,0); s=apply(s,'pick','wood3');
});

test('fish and shells have independent prices',()=>{
  let s=apply(L.fresh(),'pick','shell1');
  for (const id of ['blue','coral']) s=apply(s,'catch',id);
  for (const id of ['blue','coral','shell']) s=apply(s,'sell',id);
  assert.equal(s.coins,43);
});

test('chat and gifts counted separately per day, gift quantity, permanent keepsake',()=>{
  let s=apply(L.fresh(),'drink'); rejected(s,'drink');
  s=apply(apply(s,'chat'),'chat'); assert.equal(s.leah.points,1);
  s=apply(s,'gift','radish_seed',2); rejected(s,'gift','radish_seed');
  assert.equal(s.inventory.radish_seed,2); assert.equal(L.greeting(s),L.greetings.familiar);
  s=apply(apply(s,'sleep'),'chat'); assert.equal(L.greeting(s),L.greetings.friend);
  rejected(s,'drink'); assert.deepEqual(s.completed,['bar']);
});

test('P3 resident schedule, chime event and dynamic home targets',()=>{
  assert.equal(L.period({activity:0}),0);
  assert.equal(L.period({activity:4}),1);
  assert.equal(L.period({activity:8}),2);
  assert.deepEqual(W.schedule(1,0),{map:'beach',label:'酒吧',counter:true,x:122,y:124,dir:'down'});
  assert.deepEqual(W.schedule(1,1),{map:'beach',label:'栈桥边',x:324,y:148,dir:'down'});
  assert.deepEqual(W.schedule(2,1),{map:'beach',label:'野餐垫旁',x:112,y:196,dir:'down'});
  assert.deepEqual(W.schedule(1,2),{map:'yard',label:'小屋门前',x:168,y:168,dir:'down'});
  const actor=W.resident(1,2);
  assert.equal(actor.map,'yard');
  assert.ok(W.targets({...L.fresh(),map:'yard'},actor).some(t=>t.id==='home'));

  let s=L.fresh();
  s.leah.points=3;
  s=apply(s,'chime','lagoon');
  assert.deepEqual(s.leah.chime,'lagoon');
  assert.deepEqual(s.home.owned,['chime']);
  assert.match(L.conversation(s),/挂在院子里/);
  s=apply(s,'place','chime',2);
  assert.match(L.conversation(s),/风铃/);
  rejected(s,'chime','sunset');
});

test('P3 furniture placement and irrigation carry across the next morning',()=>{
  let s=L.fresh();
  s.inventory={wood:6,shell:1};
  s=apply(s,'build','bench');
  s=apply(s,'build','flowers');
  assert.deepEqual(s.home.owned,['bench','flowers']);
  s=apply(s,'place','bench',1);
  s=apply(s,'place','flowers',2);
  s=apply(s,'place','bench',3);
  assert.deepEqual(s.home.places,[null,'flowers','bench']);
  s=apply(s,'remove','flowers');
  assert.deepEqual(s.home.places,[null,null,'bench']);

  let irrigated=L.fresh();
  irrigated.inventory={wood:3,radish_seed:1};
  irrigated=apply(irrigated,'build','barrel');
  irrigated=apply(irrigated,'plant',0);
  irrigated=apply(irrigated,'sleep');
  assert.equal(irrigated.day,2);
  assert.deepEqual(irrigated.plots[0],{growth:0,wet:true});
});

test('P3 migrates a P2 save into a fresh home without changing the old slot',()=>{
  const store=storage();
  const old=L.fresh();
  delete old.activity;
  delete old.home;
  old.version=2;
  delete old.leah.lastGift;
  delete old.leah.chime;
  store.setItem(S.p2Key,JSON.stringify(old));
  const session=S.open(L,()=>store);
  assert.equal(session.state.version,3);
  assert.deepEqual(session.state.home,{owned:[],places:[null,null,null],irrigated:false});
  assert.deepEqual(JSON.parse(store.getItem(S.p2Key)),old);
  assert.match(session.notice,/P2/);
  const raw=store.getItem(S.p2Key);
  store.setItem(S.p2Key+'-backup',raw);
  store.setItem(S.p2Key,'{');
  const recovered=S.open(L,()=>store);
  assert.deepEqual(recovered.state,session.state);
  assert.equal(recovered.save(recovered.state),'');
  assert.equal(recovered.save(L.fresh(),true),'');
  assert.equal(store.getItem(S.p2Key),'{');
  assert.equal(store.getItem(S.p2Key+'-backup'),raw);
});

test('P3 advances only on successful activities, with optional rest and no forced end of day',()=>{
  let s=apply(L.fresh(),'plant',0);
  s=apply(apply(s,'chat'),'gift','radish_seed');
  assert.equal(s.activity,0);
  rejected(s,'chime','sunset');
  s=apply(s,'water',0); rejected(s,'water',0);
  s=apply(s,'pick','shell1'); rejected(s,'pick','shell1');
  s=apply(s,'catch','blue');
  assert.equal(s.activity,3);
  s=apply(s,'pick','wood1');
  assert.equal(L.period(s),1);
  s=apply(s,'restUntil'); rejected(s,'restUntil');
  s=apply(s,'catch','coral');
  assert.equal(s.activity,8); assert.equal(s.day,1);
  s=apply(apply(s,'sleep'),'chat');
  assert.equal(s.activity,0); assert.equal(s.day,2);
  s=apply(s,'chime','sunset');
  s=apply(apply(apply(s,'water',0),'sleep'),'harvest',0);
  assert.equal(s.activity,1);
  assert.equal(s.leah.chime,'sunset');
});

test('P3 all resident routes and conversation stops remain accessible on both days',()=>{
  for (const day of [1,2]) {
    let actor=W.resident(day,0);
    for (const period of [1,2]) {
      actor=W.resident(day,period,actor);
      const map=actor.map, start=W.maps[map].spawn;
      assert.ok(actor.path.length);
      do {
        assert.ok(W.free(map,actor.x,actor.y));
        const target=W.contact(actor);
        assert.ok(target && W.free(map,target.x,target.y));
        assert.equal(W.hit({map,picked:[]},actor.x,actor.y-15,actor).id,'clerk');
      } while (W.advance(actor,62.5));
      const end=W.schedule(day,period), target=W.contact(actor);
      assert.deepEqual([actor.x,actor.y],[end.x,end.y]);
      assert.ok(W.route(map,start,target.x,target.y));
      assert.equal(W.nearest({map,player:target,picked:[]},actor).id,'clerk');
      assert.equal(W.hit({map:'beach',picked:[]},122,110,actor).id,'shop');
    }
  }
});

test('P3 checks supplies, occupied spaces, duplicate builds and growth after irrigation',()=>{
  let s=L.fresh();
  rejected(s,'build','bench'); rejected(s,'build','barrel');
  s.inventory={wood:6,shell:1,radish_seed:1};
  rejected({...s,coins:9},'build','barrel');
  rejected({...s,map:'beach'},'build','bench');
  s=apply(apply(s,'build','bench'),'place','bench',1);
  rejected(s,'build','bench');
  s=apply(s,'build','flowers'); rejected(s,'place','flowers',1);
  s=apply(s,'build','barrel'); rejected(s,'build','barrel');
  assert.deepEqual(s.inventory,{radish_seed:1}); assert.equal(s.coins,10);
  s=apply(s,'plant',0);
  for (const growth of [0,1,2]) {
    s=apply(s,'sleep');
    assert.deepEqual(s.plots[0],{growth,wet:growth<2});
  }
  assert.equal(L.valid({...s,home:{...s.home,places:['bench','bench',null]}}),false);
  assert.equal(L.valid({...s,home:{...s.home,places:['chime',null,null]}}),false);
  assert.equal(L.valid({...s,leah:{...s.leah,chime:'sunset'}}),false);
});

test('saved worlds, recovery and stale windows',()=>{
  const store=storage(), first=S.open(L,()=>store), stale=S.open(L,()=>store);
  const a=apply(first.state,'plant',0), b=apply(a,'water',0);
  assert.equal(first.save(a),''); assert.equal(first.save(b),'');
  assert.match(stale.save(a),/其他窗口/);
  assert.deepEqual(S.open(L,()=>store).state,b);
  store.setItem(S.key,'{'); const recovered=S.open(L,()=>store);
  assert.deepEqual(recovered.state,a); assert.match(recovered.notice,/备用/);
  assert.equal(recovered.save(a),''); assert.deepEqual(JSON.parse(store.getItem(S.key)),a);
  assert.equal(recovered.save(L.fresh(),true),''); assert.equal(store.getItem(S.backup),null);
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
  assert.equal(s.day,5); assert.equal(s.map,'beach'); assert.equal(s.coins,7);
  assert.deepEqual(s.inventory,{}); assert.deepEqual(s.completed,['bar','tower','castle']);
  assert.deepEqual(S.importPreview(L,s,old),s);
  assert.equal(S.importPreview(L,s,'{}'),null); rejected(s,'drink');
  assert.equal(session.save(s),''); assert.equal(session.save(L.fresh(),true),'');
  assert.equal(store.getItem(S.legacyKey),old);
  assert.deepEqual(S.open(L,()=>store).state,L.fresh());
});

test('invalid saved numbers, plots and items are rejected',()=>{
  for (const change of [{day:0},{coins:-1},{inventory:{wood:2.5}},{storage:{mystery:1}},
    {plots:[null,null,null,{growth:2,wet:true}]},{picked:['shell1','shell1']},{tools:[]}]) {
    assert.equal(L.valid({...L.fresh(),...change}),false);
  }
});

test('every interaction can be reached without crossing obstacles, both ways',()=>{
  for (const [map,def] of Object.entries(W.maps)) {
    const s={...L.fresh(),map,player:{x:0,y:0,dir:'up'}};
    W.safe(s); assert.deepEqual(s.player,def.spawn);
    for (const t of def.targets) {
      const path=W.route(map,s.player,t.x,t.y);
      assert.ok(path,t.id);
      let prev=s.player;
      for (const p of path) {
        assert.ok(W.free(map,p.x,p.y)); assert.deepEqual(W.step(prev,p.dir),p); prev=p;
      }
      assert.equal(W.nearest({...s,player:prev}).id,t.id);
      assert.ok(W.route(map,prev,s.player.x,s.player.y));
    }
  }
  assert.equal(W.route('yard',L.fresh().player,280,120),null);
  assert.equal(W.free('beach',300,60),false);
});
