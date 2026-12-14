const IslandWorld = (() => {
  'use strict';
  const directions = { up:[0,-1], right:[1,0], down:[0,1], left:[-1,0] };
  // A target has a clickable rectangle, an approach point and a facing direction.
  function target(id, label, hit, x, y, dir = 'up', radius = 21) {
    return { id, label, hit, x, y, dir, radius };
  }
  const maps = {
    yard: {
      name: '小屋院落', spawn: {x:416,y:180,dir:'left'}, to: 'beach',
      blocked: [[0,0,479,67],[12,60,241,140],[249,62,403,79],[260,100,396,140],
        [22,56,62,157],[406,68,479,129],[42,205,144,244],[362,226,480,269],[0,220,40,270]],
      targets: [
        target('bed','回屋睡觉',[51,20,192,139],128,156),
        target('chest','储物箱',[194,104,246,144],212,156),
        ...[280,312,344,376].map((x,i) => ({ ...target('plot'+i, '菜地 '+(i+1), [x-16,98,x+15,141],x,168,'up',21), index:i })),
        target('exit','去海滩',[432,134,479,209],456,176,'right',22),
      ],
    },
    beach: {
      name: 'ALOHA 海滩', spawn: {x:40,y:184,dir:'right'}, to: 'yard',
      blocked: [[0,0,224,156],[0,145,63,164],[432,106,480,165],[62,207,146,243],
        [0,207,57,270],[416,216,480,270],[293,185,393,201],[12,165,39,180]],
      targets: [
        target('exit','回院落',[0,148,42,205],20,184,'left',17),
        target('clerk','莉亚 · 酒吧',[48,36,189,151],124,168),
        target('fishing','栈桥钓鱼',[303,24,390,131],344,60,'right',18),
        ...[['shell1',264,120],['wood1',300,152],['shell2',396,144],['wood2',180,192],['wood3',380,224]].map(([id,x,y]) =>
          ({ ...target(id,id.startsWith('wood')?'漂流木':'贝壳',[x-15,y-15,x+15,y+11],x,y+16,'up',22), at:[x,y] })),
      ],
    },
  };
  const inside = ([l,t,r,b],x,y) => x>=l && x<=r && y>=t && y<=b;
  function free(map,x,y) {
    if (x<12 || x>468 || y<48 || y>244 || maps[map].blocked.some(r=>inside(r,x,y))) return false;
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
  function nearest(s) {
    let best, distance = Infinity;
    for (const t of maps[s.map].targets) {
      if (s.picked.includes(t.id)) continue;
      const d = Math.hypot(t.x-s.player.x, t.y-s.player.y);
      if (d <= t.radius && d < distance) { best=t; distance=d; }
    }
    return best;
  }
  function hit(s,x,y) {
    return maps[s.map].targets.find(t => !s.picked.includes(t.id) && inside(t.hit,x,y));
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
  return { maps, free, safe, nearest, hit, step, route };
})();
if (typeof module !== 'undefined') module.exports = IslandWorld;
