/* P5 keeps the P4 economy intact. Only edition-specific data crosses this adapter. */
const BeachLife = (() => {
  'use strict';
  const base = typeof module === 'undefined' ? IslandLife : require('../p4/life.js');
  const styles = { pennant:'珊瑚旗', shell:'珍珠贝', star:'海星' };
  const migrate = state => ({...state, version:6, sand:{ reinforced:false, style:null }});
  const fresh = () => migrate(base.fresh());
  const asP4 = ({sand, ...state}) => ({...state, version:5});
  function valid(s) {
    const sand=s?.sand;
    // P4 compares the gift date before checking its type when a gift is present.
    return s?.version===6 && Number.isSafeInteger(s.leah?.gift) && !!sand && !Array.isArray(sand) && typeof sand.reinforced==='boolean' &&
      (sand.style===null || (typeof sand.style==='string' && Object.hasOwn(styles,sand.style))) && base.valid(asP4(s));
  }
  const lines = {
    markFirst:'嘿，我是马克！那边就是萤火湾。看见塔上的小旗了吗？我用它跟船打招呼。',
    markAgain:'又见面啦！你挥手的时候，远处那艘小帆船也摇了摇。',
    miloFirst:'我叫米洛。沙堡里的小螃蟹又把门挖大了！来添把沙，还是给它挑个屋顶？',
    miloBuilt:'小螃蟹已经搬进来了。听，沙墙里窸窸窣窣的，准是在挖第二扇门！',
    miloAgain:'你来啦！那枚沙堡章还在吧？小螃蟹想给它的新家换个样子。',
    firstWave:'马克朝你挥了挥手，手账记下了救生塔',
    wave:'马克笑着向你挥手',
    pat:'你们拍实了沙墙，小螃蟹探出了头',
    badge:'米洛送的沙堡纪念章已放入手账',
  };
  function greetingAt(s,id) {
    if (id==='tower') return lines[s.completed.includes(id)?'markAgain':'markFirst'];
    return lines[s.completed.includes('castle')?'miloAgain':s.sand.reinforced?'miloBuilt':'miloFirst'];
  }
  function act(state,type,id,...args) {
    const fail=message=>({ok:false,state,message});
    if (!valid(state)) return fail('进度异常');
    if (!['wave','pat','decorate','badge'].includes(type)) {
      const result=base.act(asP4(state),type,id,...args);
      return {...result,state:result.ok ? {...result.state,version:6,sand:{...state.sand}} : state};
    }
    if (state.map!=='beach') return fail('先去海滩找伙伴吧');
    const next=structuredClone(state);
    let message=lines[type];
    if (type==='wave' && !next.completed.includes('tower')) {
      next.completed.push('tower');
      message=lines.firstWave;
    } else if (type==='badge') {
      if (next.completed.includes('castle')) return fail('沙堡纪念章已经收下了');
      next.completed.push('castle');
    } else if (type==='pat') {
      next.sand.reinforced=true;
    } else if (type==='decorate') {
      if (typeof id!=='string' || !Object.hasOwn(styles,id)) return fail('请选择沙堡装饰');
      next.sand.style=id;
      message='米洛把'+styles[id]+'放上了塔顶';
    }
    return {ok:true,state:next,message};
  }
  return {...base, fresh,valid,migrate,act,styles,greetingAt};
})();
if (typeof module!=='undefined') module.exports=BeachLife;
