/* Install only on the P5 page. All routes still use IslandWorld's 4 px collision grid. */
const BeachStops = (()=>{
  'use strict';
  const tower={id:'tower',label:'马克 · 救生塔',verb:'问候',hit:[378,40,441,130],x:412,y:156,dir:'up',radius:18};
  const castle={id:'castle',label:'米洛 · 沙堡',verb:'玩沙',hit:[225,102,284,150],x:248,y:176,dir:'up',radius:18};
  function install(world) {
    const beach=world.maps.beach;
    if (beach.targets.some(t=>t.id==='tower')) return;
    beach.blocked.push([378,80,437,130],[225,118,284,150]);
    const target=id=>beach.targets.find(t=>t.id===id);
    target('fishing').hit=[308,24,377,131]; // Between shell1 and the tower, including their click margins.
    target('fishing').dir='left'; // Cast into the water on the open side of the pier.
    // Leave each shell visible beside the new structures, retaining existing pickup IDs.
    for (const [id,x,y] of [['shell1',296,116],['shell2',380,148]]) {
      Object.assign(target(id),{at:[x,y],x,y:y+16,hit:[x-11,y-12,x+11,y+10]});
    }
    beach.targets.push(tower,castle);
  }
  return {install,tower,castle};
})();
if (typeof module!=='undefined') module.exports=BeachStops;
