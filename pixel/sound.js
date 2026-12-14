/* Synthesized locally. Only create an audio device in response to a user gesture. */
const IslandSound = (() => {
  'use strict';
  let ctx, master, surf, effects, enabled=false, voices=0;
  function gain(level,output) {
    const node=ctx.createGain(); node.gain.value=level; node.connect(output); return node;
  }
  function init() {
    ctx=new AudioContext();
    master=gain(.48,ctx.destination);
    surf=gain(0,master);
    effects=gain(.17,master);
    const noise=ctx.createBuffer(1,ctx.sampleRate*9,ctx.sampleRate);
    const samples=noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) {
      const t=i*2*Math.PI/samples.length;
      const swell=.44+.22*Math.sin(2*t)+.1*Math.sin(3*t+1);
      samples[i]=(Math.random()*2-1)*swell;
    }
    const ocean=ctx.createBufferSource(), filter=ctx.createBiquadFilter();
    filter.type='lowpass'; filter.frequency.value=950;
    ocean.buffer=noise; ocean.loop=true;
    ocean.connect(filter); filter.connect(surf); ocean.start();
  }
  function coast(map) {
    if (surf) surf.gain.setTargetAtTime(map==='beach' ? .52 : .14,ctx.currentTime,.35);
  }
  const notes={plant:[294],water:[587,440,392],pick:[523,659],harvest:[523,659,784],
    cast:[392,330],bite:[880,1175],catch:[659,784,988],craft:[262,330,392],
    sleep:[392,523,659,784],drink:[494,660],gift:[523,784],chat:[440,523],
    store:[330],take:[392],buy:[784,523],sell:[523,784],install:[392,523]};
  function play(action) {
    if (!enabled || ctx.state!=='running') return;
    const pitch=.985+.03*Math.random();
    for (const [i,hz] of (notes[action]||[]).entries()) {
      if (voices>=6) break;
      const at=ctx.currentTime+i*.09, osc=ctx.createOscillator(), env=gain(0,effects);
      osc.frequency.value=hz*pitch;
      env.gain.setValueAtTime(0,at); env.gain.linearRampToValueAtTime(1,at+.011);
      env.gain.exponentialRampToValueAtTime(.001,at+.25);
      osc.connect(env); voices++;
      osc.onended=()=>{voices--; osc.disconnect(); env.disconnect();};
      osc.start(at); osc.stop(at+.26);
    }
  }
  async function toggle(map) {
    if (!ctx) init();
    if (enabled) await ctx.suspend(); else await ctx.resume();
    enabled=!enabled; coast(map); play('pick');
    return enabled;
  }
  function pause(hidden) {
    if (enabled) (hidden ? ctx.suspend() : ctx.resume()).catch(()=>{});
  }
  return {toggle,play,pause,coast};
})();
