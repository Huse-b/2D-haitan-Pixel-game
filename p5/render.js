/* The renderer samples animation clocks only. Rewards and saves happen in game.js. */
const IslandRender = (() => {
  'use strict';
  const files = {
    '../p5/art': 'mark milo visitor tower flag castle tokens crab',
    '../p4/art': 'seasonal plants lamps lights cove cove-seasons yard-seasons ground-seasons',
    assets: 'ground tide palm-trunk palm-leaves bar counter boards garden shadow tiles radish',
    island: 'yard house chest sign strand sail hero leah icons stroll decor',
  };
  const images = {};
  async function load() {
    await Promise.all(Object.entries(files).flatMap(([base,names]) => names.split(' ').map(name => {
      const image = images[name] = new Image();
      image.src = base + '/' + name + '.png';
      return image.decode();
    })));
  }
  const directions = ['down','left','right','up'];
  const phase = (age, length, frames) => Math.min(frames-1, Math.floor(age*frames/length));
  function create(canvas) {
    const ctx = canvas.getContext('2d', {alpha:false});
    ctx.imageSmoothingEnabled = false;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    function draw(name,x,y,width=images[name].width,index=0,height=images[name].height) {
      const im = images[name];
      const columns=im.width/width;
      ctx.drawImage(im, index%columns*width,Math.floor(index/columns)*height,width,height, Math.round(x),Math.round(y),width,height);
    }
    function rect(x,y,w,h,color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x),Math.round(y),w,h);
    }
    const ink = '#302339', light = '#fffbe4', sea = '#195953';
    function sparkle(x,y) {
      rect(x-2,y,5,1,light); rect(x,y-2,1,5,light);
      rect(x,y,1,1,'#f5af45');
    }
    function ground(s,name) {
      const index=IslandLife.calendar(s.day).index;
      if (index) draw(name+'-seasons',0,0,480,index-1);
      else draw(name,0,0);
    }
    function yard(s,opened) {
      ground(s,'yard');
      draw('house',0,0);
      if (s.boxes > 1) draw('chest',217,110,32);
      draw('chest',196,109,32,Number(opened));
      if (s.home.irrigated) draw('decor',389,99,44,4);
      for (const x of IslandWorld.spaces) {
        rect(x-21,223,42,16,'#744054'); rect(x-20,222,40,16,'#d59663');
        for (let y=222;y<=234;y+=4) {
          rect(x-19,y,38,3,'#f4c487'); rect(x-18,y,36,1,'#ffda99');
          rect(x-16,y+1,1,1,'#925031'); rect(x+15,y+1,1,1,'#925031');
        }
      }
      s.plots.forEach((plot,i) => {
        const x = 280+i*32;
        // Omit the tile's dark rim inside each bed so four plots read as four.
        const soil = (plot?.wet?4:3)*16;
        for (const dx of [-13,0]) for (const y of [107,117,127]) {
          ctx.drawImage(images.tiles,soil+2,3,13,10,x+dx,y,13,10);
        }
        if (!plot) return;
        const stage = IslandLife.cropAction(plot)==='harvest' ? 3 : plot.growth === 0 ? 0 : plot.wet ? 2 : 1;
        if (plot.crop==='radish') draw('radish',x-8,112,16,stage);
        else {
          const frame=plot.crop==='pumpkin'?4+plot.growth:stage;
          draw('plants',x-12,108,24,frame);
        }
        if (plot.wet) {
          rect(x+8,129,1,2,light); rect(x+7,131,3,3,'#50c9ed'); rect(x+8,131,1,2,light);
        }
        if (stage === 3) sparkle(x+9,112);
      });
    }
    function palm(x,y,time) {
      draw('palm-trunk',x,y);
      draw('palm-leaves',x+(time ? Math.round(Math.sin(x+time/900)) : 0),y);
    }
    function leah(actor,time,wave) {
      const {x,y,walk,dir}=actor;
      if (!actor.counter) draw('shadow',x-16,y-6);
      if (walk && !wave) {
        draw('stroll',x-16,y-44,32,directions.indexOf(dir)*6+Math.floor(walk/125)%6);
      } else {
        const frame=wave ? (wave.drink ? 10 : 4)+phase(wave.age,780,6) : [0,1,2,3][Math.floor(time/150)%24] || 0;
        draw('leah',x-16,y-44,32,frame);
      }
    }
    function companions(s,time,fx,lookUp) {
      const still=reduce.matches, waving=fx?.type==='wave', pat=fx?.type==='pat';
      const cheer=fx?.type==='decorate' || fx?.type==='badge';
      const mark=waving ? (still?6:4+phase(fx.age,fx.length,6)) : Math.floor(time/750)%4;
      draw('tower',378,38,64);
      draw('flag',420,19,24,Math.floor(time/230)%4);
      draw('mark',394,50,32,mark);
      draw('tower',378,38,64,1);
      const built=s.sand.reinforced;
      draw('castle',242,115,44,Number(built));
      if (s.sand.style) {
        const index=Object.keys(BeachLife.styles).indexOf(s.sand.style);
        const lift=fx?.type==='decorate' && !still ? 8*(1-Math.min(1,fx.age/450)) : 0;
        draw('tokens',256,104-4*Number(built)-lift,16,index);
      }
      if (built) {
        const peek=pat && !still ? 4*Math.sin(Math.PI*fx.age/fx.length) : 0;
        draw('crab',256,137-peek,16,Math.floor(time/380)%3);
      }
      let milo=Math.floor(time/185)%6;
      if (lookUp!=null) milo=still?9:6+phase(time-lookUp,480,4);
      if (cheer) milo=still?12:10+phase(fx.age,fx.length,6);
      if (pat) milo=still?3:fx.age<560?phase(fx.age,560,6):10+phase(fx.age-560,fx.length-560,6);
      draw('shadow',220,141);
      draw('milo',220,102,32,milo);
      if ((pat || cheer) && !still) {
        for (let i=0;i<9;i++) {
          const t=fx.age/560-.31-i*.04;
          if (t<=0 || t>=1) continue;
          const x=249+(i*5-9)*t, y=143-((i%4)*4+8)*Math.sin(Math.PI*t);
          rect(x,y,2,2,'#d98c3d'); rect(x,y-1,2,1,light);
        }
        if (fx.age>400 && fx.age<820) {sparkle(276,117); sparkle(251,112);}
      }
    }
    function beach(s,time,wave,actor,fx,lookUp) {
      ground(s,'ground');
      draw('tide',0,0,480,Math.floor(time/450)%4);
      draw('sail',228+16*Math.sin(time/5500),6+Math.sin(time/930));
      // Skip the original static crab and its sand shadow, now at the castle door.
      for (const [x,y,w,h] of [[0,0,480,135],[0,135,243,10],[261,135,219,10],[0,145,480,125]]) {
        ctx.drawImage(images.strand,x,y,w,h,x,y,w,h);
      }
      palm(-18,32,time); palm(158,23,time); palm(398,42,time);
      draw('bar',47,31);
      if (actor.counter) leah(actor,time,wave);
      draw('counter',47,31);
      draw('boards',32,104);
      draw('garden',0,0);
      draw('sign',4,147);
      companions(s,time,fx,lookUp);
      for (const spot of IslandWorld.maps.beach.targets) {
        if (!spot.at || s.picked.includes(spot.id)) continue;
        const [x,y] = spot.at;
        rect(x-6,y+3,13,3,'#d59663');
        draw('icons',x-8,y-10,16,IslandLife.items[IslandLife.spots[spot.id]].icon);
        if (time && (time+x*20)%3200<280) sparkle(x+8,y-9);
      }
    }
    function line(x,y,u,v,color) {
      const n = Math.max(Math.abs(u-x),Math.abs(v-y));
      for (let i=0; i<=n; i++) rect(x+(u-x)*i/n,y+(v-y)*i/n,1,1,color);
    }
    function angle(x,y,fish,fx,time,side) {
      const reach = fish ? Math.min(1,fish.age/400) : Math.max(0,1-fx.age/360);
      const u = x+side*(14+Math.round(40*reach)), v = y+Math.round(8*reach+Math.sin(time/300)*2);
      const tipX = x+side*(10+Math.round(14*reach)), tipY = y-36+Math.round(8*reach);
      line(x+8*side,y-15,tipX,tipY,ink); line(x+9*side,y-15,tipX+side,tipY,'#ffda6a');
      line(tipX,tipY,u,v,light);
      rect(u-5,v+1,11,1,'#b3f4dd'); rect(u-2,v-4,5,6,ink);
      rect(u-1,v-3,3,2,light); rect(u-1,v-1,3,2,'#ed4653');
      if (fish?.bite) {
        rect(u-2,v-20,5,9,ink); rect(u-2,v-10,5,5,ink);
        rect(u-1,v-19,3,7,'#ffda6a'); rect(u-1,v-9,3,3,'#ffda6a');
      }
    }
    function hero(p,time,walk,fx,fish) {
      const {x,y,dir} = p, d = directions.indexOf(dir);
      let frame = d*8 + (walk ? 2+Math.floor(walk/88)%6 : Number(time%3650>3500));
      if (fish) frame = 54+d*4+phase(fish.age,440,4);
      else if (fx?.type === 'catch' && fx.age < 400) frame = 70+d*4+phase(fx.age,400,4);
      else if (fx?.type === 'water') frame = 38+d*4+phase(fx.age,fx.length,4);
      else if (fx?.type === 'plant') frame = d*8+1;
      else if (fx && !['pat','wave','decorate'].includes(fx.type)) frame = 32+phase(Math.max(0,fx.age-fx.delay),fx.length-fx.delay,6);
      draw('shadow',x-16,y-6);
      if (fx && ['pat','wave','decorate'].includes(fx.type)) {
        const step=reduce.matches?3:phase(fx.age,fx.length,6);
        draw('visitor',x-16,y-44,32,step+(fx.type==='wave'?0:6));
      } else draw('hero',x-16,y-44,32,frame,48);
      if (fx?.type==='badge') draw('tokens',x-8,y-53,16,3);
      if (fish || (fx?.type==='catch' && fx.age<400)) angle(x,y,fish,fx,time,dir==='left'?-1:1);
      if (!fx) return;
      if (fx.icon != null && fx.age >= fx.delay) {
        const lift = reduce.matches ? 0 : Math.min(7,(fx.age-fx.delay)/26);
        draw(fx.icon>=15?'seasonal':'icons',x-8,Math.max(0,y-49-lift),16,fx.icon>=15?fx.icon-15:fx.icon);
      }
      if (fx.type === 'water' && !reduce.matches) {
        for (let i=0; i<6; i++) {
          const t = fx.age/330-i*.105;
          if (t<0 || t>1) continue;
          const u=x+11+(fx.x-x-11+i*2-5)*t, v=y-18+(122-y+18)*t-10*Math.sin(t*Math.PI);
          rect(u,v,2,3,'#50c9ed'); rect(u,v,1,1,light);
        }
      }
    }
    function cove(s,time) {
      ground(s,'cove');
      for (let i=0;i<28;i++) {
        const y=28+(Math.floor(time/28)+i*29)%43;
        rect(349+i*17%58,y,1,4+i%4,'rgba(255,255,245,.85)');
      }
      for (let i=0;i<20;i++) {
        const x=354+(i*41)%122, y=83+(i*53)%181;
        rect(x+3*Math.sin(time/640+i),y,4+i%4,1,'#b3f4dd');
      }
    }
    function glow(x,y,size) {
      // Quantised bands keep edges aligned with logical pixels.
      for (let j=0;j<4;j++) {
        const r=size-j*size/5;
        for (let dy=-Math.floor(r);dy<=r;dy+=2) {
          const dx=Math.round(Math.sqrt(r*r-dy*dy));
          rect(x-dx,y+dy,2*dx+1,2,'rgba(255,218,106,.082)');
        }
      }
    }
    // Darken the setting more than the player and her tools. The second pass unifies foregrounds.
    function sky(s) {
      if (IslandLife.night(s)) rect(0,0,480,270,'rgba(18,27,79,.39)');
    }
    function dusk(s,time) {
      const period=IslandLife.period(s);
      if (period===1) rect(0,0,480,270,'rgba(255,218,106,.06)');
      if (period===2) rect(0,0,480,270,'rgba(202,75,70,.23)');
      if (period!==3) return;
      rect(0,0,480,270,'rgba(18,27,79,.26)');
      if (s.map==='yard') {
        for (const x of [87,165]) {
          glow(x,104,27);
          for (const dx of [-10,1]) for (const dy of [-9,2]) rect(x+dx,104+dy,9,8,'#ffda6a');
        }
      } else if (s.map==='beach') {
        for (const x of [74,169]) {glow(x,93,25); draw('lamps',x-8,81,16,1);}
      } else {
        for (const x of [114,131,148,165,182]) {
          const y=72+Math.floor(7*(1-((x-148)/36)**2));
          glow(x,y+10,16); draw('lamps',x-8,y,16,x===131||x===165?1:0);
        }
        if (IslandLife.lit(s)) {
          const season=IslandLife.calendar(s.day).index;
          for (const [x,y] of [[314,205],[348,196],[382,220],[417,198],[454,181],[435,150],[394,124],[454,263]]) {
            const u=x+Math.round(3*Math.sin(time/1800+y)), v=y+Math.round(Math.sin(time/650+x));
            glow(u,v-8,19);
            for (let i=0;i<5;i++) rect(u-5+i+Math.sin(time/460+i),v+4+i*3,11-2*i,1,'rgba(255,218,106,.72)');
            draw('lights',u-12,v-20,24,season);
          }
        }
      }
      for (let i=0;i<23;i++) {
        const x=(i*127+61)%465+6*Math.sin(i+time/1160), y=92+i*43%161+4*Math.cos(time/815+i);
        if (s.map==='cove' && x>276) continue;
        const alpha=.6+.35*Math.sin(i+time/530);
        rect(x-1,y-1,4,4,'rgba(255,218,106,.22)'); rect(x,y,2,2,'rgba(255,240,155,'+alpha+')');
      }
    }
    function weather(kind,time) {
      if (kind === 'cloudy') {
        rect(0,0,480,270,'rgba(43,56,86,.12)');
        return;
      }
      if (kind !== 'rain') return;
      rect(0,0,480,270,'rgba(36,58,86,.16)');
      const drift = Math.floor(time/18);
      for (let i=0; i<42; i++) {
        const x=(i*47+drift*3)%480, y=(i*29+drift*5)%270;
        rect(x,y,1,6,'rgba(179,244,221,.78)');
        if (i%3===0) rect(x-1,y+6,2,1,'rgba(255,251,228,.75)');
      }
    }
    return function render(s,{time,walk,fx,fish,wave,goal,opened,actor,lookUp}) {
      if (reduce.matches) time=0;
      if (s.map==='yard') yard(s,opened);
      else if (s.map==='beach') beach(s,time,wave,actor,fx,lookUp);
      else cove(s,time);
      sky(s);
      if (goal) {
        const {x,y}=goal;
        rect(x-7,y-2,15,4,sea); rect(x-5,y-4,11,8,sea);
        rect(x-6,y-1,13,2,light); rect(x-4,y-3,9,6,light); rect(x-3,y-1,7,2,sea);
      }
      const visiting=actor.map===s.map && !actor.counter;
      if (visiting && actor.y<=s.player.y) leah(actor,time,wave);
      hero(s.player,time,walk,fx,fish);
      if (visiting && actor.y>s.player.y) leah(actor,time,wave);
      if (s.map==='yard') s.home.places.forEach((id,i)=>{
        if (!id) return;
        const frame=IslandLife.furniture[id].frame + Number(id==='chime' && s.leah.chime==='sunset');
        draw('decor',IslandWorld.spaces[i]-22,188,44,frame);
      });
      if (s.map==='beach') {
        palm(-38,190,time); palm(422,145,time);
        ctx.drawImage(images.garden,0,221,480,49,0,221,480,49);
      }
      weather(s.weather,time);
      dusk(s,time);
    };
  }
  return {load,create};
})();
