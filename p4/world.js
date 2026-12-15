const IslandWorld = (() => {
  'use strict';
  const directions = { up:[0,-1], right:[1,0], down:[0,1], left:[-1,0] };
  // A target has a clickable rectangle, an approach point and a facing direction.
  function target(id, label, hit, x, y, dir = 'up', radius = 21) {
    return { id, label, hit, x, y, dir, radius };
  }
  const spaces = [260, 304, 348];
  const maps = {
    yard: {
      name: '小屋院落', spawn: {x:416,y:180,dir:'left'},
      blocked: [[0,0,479,67],[12,60,241,140],[249,62,403,79],[260,100,396,140],
        [22,56,62,157],[406,68,479,129],[42,205,144,244],[362,226,480,269],[0,220,40,270],
        [233,212,371,246],[396,123,424,145]],
      targets: [
        target('bed','回屋睡觉',[51,20,192,139],128,156),
        target('home','布置院落',[238,205,370,247],304,204,'down',18),
        target('chest','储物箱',[194,104,246,144],212,156),
        ...[280,312,344,376].map((x,i) => ({ ...target('plot'+i, '菜地 '+(i+1), [x-16,98,x+15,141],x,168,'up',21), index:i })),
        {...target('exit','去海滩',[432,134,479,209],456,176,'right',22), to:'beach'},
      ],
    },
    beach: {
      name: 'ALOHA 海滩', spawn: {x:40,y:184,dir:'right'},
      blocked: [[0,0,224,156],[0,145,63,164],[432,106,480,165],[62,207,146,243],
        [0,207,57,270],[416,216,480,270],[293,185,393,201],[12,165,39,180]],
      targets: [
        {...target('exit','回院落',[0,148,42,205],20,184,'left',17), to:'yard'},
        {...target('cove','去萤火湾',[181,218,266,269],224,240,'down',20), to:'cove'},
        target('clerk','莉亚 · 酒吧',[48,36,189,151],124,168),
        target('fishing','栈桥钓鱼',[303,24,390,131],344,60,'right',18),
        ...[['shell1',264,120],['wood1',300,152],['shell2',396,144],['wood2',180,192],['wood3',380,224]].map(([id,x,y]) =>
          ({ ...target(id,id.startsWith('wood')?'漂流木':'贝壳',[x-15,y-15,x+15,y+11],x,y+16,'up',22), at:[x,y] })),
      ],
    },
    cove: {
      name:'萤火湾', spawn:{x:56,y:184,dir:'right'},
      blocked:[[0,0,279,111],[0,112,65,153],[88,110,210,134],[0,213,100,270],
        [212,222,290,270],[238,110,280,135],[0,154,36,176]],
      targets:[
        {...target('exit','回海滩',[0,134,46,206],20,184,'left',18), to:'beach', landing:{x:224,y:208,dir:'up'}},
        target('festival','花灯亭',[82,30,220,137],148,152),
        target('fishing','湾口钓鱼',[278,120,365,184],328,156,'right'),
      ],
    },
  };
  // The beach is the junction. Resolve moving targets after each crossing.
  function gateway(map,destination) {
    const exits=maps[map].targets.filter(t=>t.to);
    return exits.find(t=>t.to===destination) || exits.find(t=>t.to==='beach');
  }
  const inside = ([l,t,r,b],x,y) => x>=l && x<=r && y>=t && y<=b;
  function free(map,x,y) {
    if (x<12 || x>468 || y<48 || y>244 || maps[map].blocked.some(r=>inside(r,x,y))) return false;
    if (map==='cove' && x>276) return x<=336 && y>=148 && y<=168;
    if (map === 'beach') {
      if ((x>=328 && x<=360 && y>=52) || (x>=320 && x<=368 && y>=52 && y<=64)) return true;
      const coast = Math.round(78 + .07*x + 6*Math.sin(x/32) + 3*Math.sin(x/15) + 1.4*Math.sin(x/7));
      if (y < coast+10) return false;
    }
    return true;
  }
  const snap = x => 4*Math.round(x/4);
  function safe(state) {
    const x = snap(state.player.x), y = snap(state.player.y);
    state.player = free(state.map,x,y) ? {...state.player,x,y} : {...maps[state.map].spawn};
  }
  const counter = maps.beach.targets.find(t=>t.id==='clerk');
  const shop = {...counter, id:'shop', label:'自助商店'};
  // A stop names the resident's feet. The player's approach point is separate.
  function schedule(day, period) {
    if (!period) return {map:'beach', label:'酒吧', counter:true, x:122,y:124,dir:'down'};
    if (period===3) return {map:'cove',label:'花灯亭旁',x:192,y:156,dir:'down'};
    if (period===2) return {map:'yard',label:'小屋门前', x:168,y:168,dir:'down'};
    return day%2 ? {map:'beach',label:'栈桥边', x:324,y:148,dir:'down'} :
      {map:'beach',label:'野餐垫旁', x:112,y:196,dir:'down'};
  }
  function resident(day,period,previous) {
    const stop=schedule(day,period);
    const actor={...stop, path:[], elapsed:0, walk:0};
    if (!previous || stop.counter) return actor;
    const start=previous.map!==stop.map ? maps[stop.map].spawn :
      previous.counter ? {x:192,y:160,dir:'right'} : previous;
    const path=route(stop.map,start,stop.x,stop.y);
    if (path?.length) Object.assign(actor,{x:start.x,y:start.y,dir:start.dir,path});
    return actor;
  }
  function advance(actor,dt) {
    if (!actor.path.length) return false;
    actor.elapsed+=dt;
    let moved=false;
    while (actor.elapsed>=62.5 && actor.path.length) {
      actor.elapsed-=62.5;
      actor.walk+=62.5;
      Object.assign(actor,actor.path.shift());
      moved=true;
    }
    if (!actor.path.length) { actor.dir='down'; actor.walk=0; }
    return moved;
  }
  function contact(actor) {
    if (actor.counter) return counter;
    const {x,y,map}=actor;
    for (const [dx,dy,dir] of [[0,24,'up'],[-24,0,'right'],[24,0,'left'],[0,-24,'down']]) {
      if (free(map,x+dx,y+dy)) return target('clerk','莉亚 · '+(actor.path.length?'散步中':actor.label),[x-12,y-33,x+12,y+4],x+dx,y+dy,dir,20);
    }
  }
  function targets(s,actor) {
    if (!actor || actor.counter) return maps[s.map].targets;
    const list=maps[s.map].targets.map(t=>t===counter ? shop : t);
    if (actor.map===s.map) list.unshift(contact(actor));
    return list;
  }
  function nearest(s,actor) {
    let best, distance = Infinity;
    for (const t of targets(s,actor)) {
      if (s.picked.includes(t.id)) continue;
      const d = Math.hypot(t.x-s.player.x, t.y-s.player.y);
      if (d <= t.radius && d < distance) { best=t; distance=d; }
    }
    return best;
  }
  function hit(s,x,y,actor) {
    if (s.map==='yard' && s.home?.irrigated && inside([396,112,424,145],x,y)) return maps.yard.targets.find(t=>t.id==='home');
    return targets(s,actor).find(t => !s.picked.includes(t.id) && inside(t.hit,x,y));
  }
  // Four-pixel steps share the same collision predicate for keyboard and pointer paths.
  const step = (p, dir) => ({x:p.x+directions[dir][0]*4, y:p.y+directions[dir][1]*4, dir});
  function route(map,start,x,y) {
    x=snap(x); y=snap(y);
    if (!free(map,x,y)) return null;
    const key = p => p.y*480 + p.x;
    const parent = new Map([[key(start),null]]), queue=[start];
    for (let i=0; i<queue.length; i++) {
      let p = queue[i];
      if (p.x===x && p.y===y) {
        const path=[];
        while (p!==start) { path.push(p); p=parent.get(key(p)); }
        return path.reverse();
      }
      for (const dir of Object.keys(directions)) {
        const next=step(p,dir), k=key(next);
        if (parent.has(k) || !free(map,next.x,next.y)) continue;
        parent.set(k,p);
        queue.push(next);
      }
    }
    return null;
  }
  return { maps, gateway, free, safe, nearest, hit, step, route, spaces, schedule, resident, advance, targets, contact };
})();
if (typeof module !== 'undefined') module.exports = IslandWorld;
