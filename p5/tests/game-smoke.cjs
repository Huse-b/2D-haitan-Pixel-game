/* Run with Node 22+ and local Chrome. Tests the P5 companions end to end. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');

const root = path.resolve(__dirname, '..');
const screenshots = path.join(root, 'screenshots');
fs.mkdirSync(screenshots, { recursive: true });
const profile = fs.mkdtempSync(path.join(root, '.test-game-chrome-'));
const chrome = spawn(process.env.ALOHA_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', ...(process.env.ALOHA_ISOLATED_TEST === '1' ? ['--no-sandbox'] : []),
  '--no-default-browser-check', '--disable-gpu', '--in-process-gpu', '--no-first-run',
  '--disable-background-networking', '--disable-sync', '--disable-component-update',
  '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'
], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });

let ws;
let session;
let id = 0;
const pending = new Map();
const networkRequests = [], exceptions = [];

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const requestId = ++id;
    const timer = setTimeout(() => reject(new Error('Timeout ' + method)), 12000);
    pending.set(requestId, message => {
      clearTimeout(timer);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    });
    ws.send(JSON.stringify({ id: requestId, method, params, sessionId: method.startsWith('Browser.') ? undefined : session }));
  });
}

async function evaluate(expression) {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
  return result.value;
}

async function press(key, code, vk) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
}

async function release(key, code, vk) {
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
}

async function hold(key, code, vk, milliseconds) {
  await press(key, code, vk);
  await delay(milliseconds);
  await release(key, code, vk);
}

async function click(selector) {
  const point = await evaluate(`(() => {
    const b=document.querySelector(${JSON.stringify(selector)});
    if (!b || b.disabled || !b.getClientRects().length) return null;
    b.scrollIntoView({block:'center',inline:'center'});
    const r=b.getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2};
  })()`);
  if (!point) {
    const ui=await evaluate('[innerWidth,innerHeight,document.querySelector("#map-name").textContent,document.querySelector("#game").dataset.action,document.querySelector("dialog[open]")?.innerText]');
    throw new Error('Cannot click '+selector+' '+JSON.stringify(ui));
  }
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
}

async function capture(name) {
  await delay(80);
  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(path.join(screenshots, name + '.png'), Buffer.from(data, 'base64'));
}

async function connect() {
  const endpoint = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Chrome startup timeout')), 15000);
    chrome.once('error', reject);
    let stderr = '';
    chrome.stderr.on('data', chunk => {
      stderr += chunk;
      const match = stderr.match(/DevTools listening on (ws:[/][/][^ ]+[/]devtools[/]browser[/][a-f0-9-]+)/);
      if (match) { clearTimeout(timer); resolve(match[1]); }
    });
  });
  ws = new WebSocket(endpoint);
  ws.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.exceptionThrown') {exceptions.push(message.params.exceptionDetails);console.error(exceptions.at(-1));}
    if (pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); }
    if (message.method === 'Network.requestWillBeSent' && /^https?:/.test(message.params.request.url)) networkRequests.push(message.params.request.url);
  };
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  ({ sessionId: session } = await send('Target.attachToTarget', { targetId, flatten: true }));
  for (const name of ['Page', 'Runtime', 'Network']) await send(name + '.enable');
}

async function waitReady() {
  for (let i = 0; i < 100; i++) {
    if (await evaluate('document.querySelector("#game")?.dataset.ready === "true"')) return;
    await delay(60);
  }
  throw new Error('P5 canvas did not become ready');
}

const state = () => evaluate('(window.AlohaP5 ?? window.AlohaP4).getState()');
async function metrics(width,height,mobile=false) {
  await send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1});
  // Chrome can acknowledge the new viewport before resize() updates the canvas scale.
  await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
  assert.deepEqual(await evaluate('[innerWidth,innerHeight]'),[width,height]);
}
async function until(condition) {
  for (let i=0;i<140;i++) {
    if (await evaluate('(()=>{const s=(window.AlohaP5 ?? window.AlohaP4).getState(),a=document.querySelector("#game").dataset.action;return '+condition+'})()')) return;
    await delay(55);
  }
  const ui=await evaluate('[document.querySelector("#game").dataset.action,document.querySelector("#prompt").textContent,document.querySelector("#toast").textContent,document.querySelector("dialog").innerText]');
  throw new Error(condition+' failed '+JSON.stringify([await state(),ui]));
}
async function reload() {
  await evaluate('document.querySelector("#game").dataset.ready="reloading"');
  await send('Page.reload'); await waitReady();
}
async function visit(id) {
  await click('#map-name'); await click('dialog[open] #go-'+id);
}
async function point(x,y) {
  const pos=await evaluate('(()=>{const r=document.querySelector("canvas").getBoundingClientRect();return {x:r.x+r.width*'+x+'/480,y:r.y+r.height*'+y+'/270}})()');
  for (const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...pos,button:'left',clickCount:1});
}
async function openGame(file) {
  await evaluate('document.querySelector("#game")?.setAttribute("data-ready","reloading")');
  await send('Page.navigate',{url:pathToFileURL(path.join(root,file)).href});
  await waitReady();
}
async function tap(selector) {
  const {x,y}=await evaluate(`(()=>{
    const el=document.querySelector('${selector}');
    el.scrollIntoView({block:'center'});
    const r=el.getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2};
  })()`);
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
async function layout() {
  const bad=await evaluate(`(()=>{
    const d=document.querySelector('dialog[open]');
    const issues=[];
    if (document.documentElement.scrollWidth>innerWidth || document.documentElement.scrollHeight>innerHeight+1) issues.push('page overflow');
    if (d && d.scrollWidth>d.clientWidth) issues.push('dialog overflow');
    if (d?.dataset.friend) {
      if (d.scrollHeight>d.clientHeight) issues.push('friend choices require scrolling');
      // Convert the scene bounds, including the player's feet, to viewport pixels.
      const g=document.querySelector('#game').getBoundingClientRect(), r=d.getBoundingClientRect();
      const [left,top,right,bottom]=d.dataset.friend==='castle' ? [220,100,286,180] : [378,19,444,160];
      const scale=g.width/480;
      if (r.left<g.left+right*scale && r.right>g.left+left*scale &&
          r.top<g.top+bottom*scale && r.bottom>g.top+top*scale) issues.push('dialog covers '+d.dataset.friend);
      if (r.top<0 || r.bottom>innerHeight || r.left<0 || r.right>innerWidth) issues.push('dialog outside viewport');
    }
    const labels=[...document.querySelectorAll('#markers button')].map(b=>b.getBoundingClientRect());
    if(labels.some((r,i)=>labels.slice(i+1).some(t=>r.left<t.right && t.left<r.right && r.top<t.bottom && t.top<r.bottom))) issues.push('labels overlap');
    for (const b of document.querySelectorAll('.controls button, main>header button,dialog[open] button')) {
      if (b.offsetWidth<44 || b.offsetHeight<44) issues.push(b.id+' too small');
    }
    return issues;
  })()`);
  assert.deepEqual(bad,[],JSON.stringify([await evaluate('[innerWidth,innerHeight]'),bad]));
}
const idle=()=>until('a==="idle" && !document.querySelector("dialog[open]")');
const opened=id=>until('!!document.querySelector("dialog[open] #'+id+'")');
const key=(name,vk)=>hold(name.toLowerCase(),'Key'+name,vk,35);
const sizes=[[1440,900,false],[1280,720,false],[2560,1080,false],[1080,2340,true],
  [844,390,true],[667,375,true],[568,320,true],[320,568,true],[375,667,true],[350,805,true],[390,844,true]];

async function checkSaveRecovery() {
  // Seed only the temporary Chrome profile. Use the normal UI to claim the badge.
  const readSlots=()=>evaluate('[localStorage.getItem(BeachSave.key),localStorage.getItem(BeachSave.backup)]');
  await evaluate(`localStorage.setItem(BeachSave.key,JSON.stringify({
    ...BeachLife.fresh(),map:'beach',player:{x:248,y:176,dir:'up'},inventory:{wood:1188},activity:3
  }))`);
  await reload();
  const full=await state();
  await click('#interact'); await opened('badge'); await click('#badge');
  await until('s.completed.includes("castle") && a==="idle"');
  assert.deepEqual(await state(),{...full,completed:['castle']});
  await point(303,116); await until('document.querySelector("#toast").textContent.includes("背包")');
  const kept=await state();
  assert.deepEqual(kept.picked,[]); assert.equal(kept.activity,3);
  assert.deepEqual(kept.inventory,full.inventory);
  await click('#save');
  const [latest,previous]=await readSlots();
  assert.deepEqual(JSON.parse(latest),kept);
  assert.deepEqual(JSON.parse(previous).completed,['castle']);
  await evaluate('localStorage.setItem(BeachSave.key,"{")');
  await reload();
  assert.match(await evaluate('document.querySelector("#toast").textContent'),/备用/);
  assert.deepEqual(await state(),JSON.parse(previous));
  assert.deepEqual(await readSlots(),[previous,previous]);
  await visit('castle'); await opened('badge');
  assert.ok(await evaluate('document.querySelector("#badge").disabled'));
  await click('#close'); await idle();
  await evaluate('localStorage.setItem(BeachSave.key,"{"); localStorage.setItem(BeachSave.backup,"[]")');
  await reload(); await click('#save');
  assert.match(await evaluate('document.querySelector("#warning").textContent'),/损坏/);
  assert.deepEqual(await readSlots(),['{','[]']);
  await click('#journal'); await click('#reset'); await click('#back'); await click('#close');
  assert.deepEqual(await readSlots(),['{','[]']);
  await evaluate('localStorage.setItem(BeachSave.backup,JSON.stringify({version:7}))');
  await reload(); await click('#journal'); await click('#reset'); await click('#erase');
  assert.match(await evaluate('document.querySelector("#response").textContent'),/较新/);
  assert.deepEqual(await readSlots(),['{',JSON.stringify({version:7})]);
  console.log('PASS full bag, direct badge, backup recovery, corrupt and newer save protection');
}

async function run() {
  await connect(); await metrics(1440,900);
  await openGame('../p4/game.html');
  await click('#seed'); await until('s.plots[0] && a==="idle"');
  await click('#can'); await until('s.plots[0].wet && a==="idle"');
  await click('#save');
  const original=await state();
  const oldSlots=()=>evaluate('[localStorage.getItem(IslandSave.key),localStorage.getItem(IslandSave.backup)]');
  const old=await oldSlots();
  await openGame('game.html');
  assert.deepEqual(await state(),{...original,version:6,sand:{reinforced:false,style:null}});
  await key('J',74); await opened('visit-tower'); await capture('p5-journal');
  await click('#visit-tower'); await until('s.map==="beach" && a==="moving"');
  await key('E',69); await idle(); assert.deepEqual((await state()).completed,[]);
  await point(408,77); await opened('wave'); await layout();
  assert.equal(await evaluate('document.activeElement.id'),'close');
  await capture('p5-mark');
  for (const size of sizes) { await metrics(...size); await layout(); }
  await metrics(1440,900);
  await click('#leave'); assert.deepEqual((await state()).completed,[]);
  await key('E',69); await opened('wave'); await click('#wave');
  await until('a==="wave"'); await delay(315); await capture('p5-wave');
  await key('E',69); await idle();
  await click('[data-go=tower]'); await opened('wave');
  assert.match(await evaluate('document.querySelector(".quote").innerText'),/又见面/);
  await click('#wave'); await idle(); assert.deepEqual((await state()).completed,['tower']);
  await point(265,137); await opened('pat'); await delay(500); await capture('p5-milo');
  for (const size of sizes) {
    await metrics(...size); await layout();
    if (size[0]===568) await capture('p5-landscape');
  }
  await capture('p5-mobile-first');
  await metrics(1440,900);
  await hold('Escape','Escape',27,50); await idle();
  assert.deepEqual((await state()).sand,{reinforced:false,style:null});
  await key('E',69); await opened('pat'); await click('#pat'); await until('a==="pat"');
  await delay(520); await capture('p5-pat'); await idle();
  assert.deepEqual((await state()).completed,['tower']);
  for (const style of ['pennant','shell','star']) {
    await click('#interact'); await opened('pat'); await click('#trim-'+style); await idle();
    assert.equal((await state()).sand.style,style);
  }
  await visit('castle'); await opened('badge'); await click('#badge'); await until('a==="badge"');
  await delay(280); await capture('p5-badge'); await reload();
  const decorated=await state(); assert.deepEqual(decorated.completed,['tower','castle']);
  assert.deepEqual(decorated.sand,{reinforced:true,style:'star'});
  assert.deepEqual(decorated.inventory,original.inventory); assert.equal(decorated.activity,original.activity);
  await capture('p5-beach');
  console.log('PASS P4 transfer, wave, castle, keepsakes, reload');
  for (const [w,h,m] of sizes) {
    await metrics(w,h,m); await layout();
    await click('#interact'); await opened('pat'); await layout();
    assert.ok(await evaluate('document.querySelector("#badge").disabled && document.querySelector("#trim-star").disabled'));
    if (w===390) await capture('p5-mobile');
    await click('#close'); await idle();
    await click('#journal'); await layout();
    assert.equal(await evaluate('document.querySelector("dialog[open]").hasAttribute("data-friend")'),false);
    await click('#close');
  }
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await tap('#interact'); await opened('pat'); await tap('#trim-shell'); await until('s.sand.style==="shell" && a==="idle"');
  await tap('#journal'); await opened('visit-tower'); await tap('#visit-tower'); await opened('wave');
  await tap('#wave'); await until('a==="wave"'); await capture('p5-mobile-wave'); await idle();
  await send('Emulation.setTouchEmulationEnabled',{enabled:false});
  await send('Emulation.setEmulatedMedia',{features:[]});
  console.log('PASS',sizes.length,'layouts, touch, reduced motion');
  await metrics(1440,900);
  await point(380,148); await until('s.picked.includes("shell2") && a==="idle"');
  await point(296,116); await until('s.picked.includes("shell1") && a==="idle"');
  await click('#rod'); await until('a==="cast"'); await delay(540); await capture('p5-pier');
  assert.equal((await state()).player.dir,'left');
  await until('a==="bite"'); await key('E',69); await idle();
  assert.equal((await state()).activity,4);
  await click('#journal'); await click('#find-leah'); await opened('chat'); await click('#chat'); await click('#close');
  await visit('tower'); await opened('wave'); await click('#bay-fish'); await until('a==="cast" && s.map==="cove"');
  assert.equal((await state()).player.dir,'right'); await click('#cancel-fish');
  await click('#journal'); await click('#visit-castle'); await opened('pat'); await click('#pat'); await idle();
  await click('#journal'); await click('#go-sleep'); await opened('sleep'); await click('#sleep');
  await until('s.day===2'); await reload(); const tomorrow=await state();
  assert.equal(tomorrow.plots[0].growth,1); assert.deepEqual(tomorrow.sand,{reinforced:true,style:'shell'});
  assert.deepEqual(tomorrow.completed,decorated.completed); assert.deepEqual(tomorrow.picked,[]);
  await click('#journal'); await click('#reset'); await click('#erase'); await reload();
  assert.deepEqual((await state()).completed,[]); assert.deepEqual(await oldSlots(),old);
  await checkSaveRecovery();
  assert.deepEqual(await oldSlots(),old);
  await openGame('../p4/game.html'); assert.deepEqual(await state(),original);
  assert.deepEqual(networkRequests,[]); assert.deepEqual(exceptions,[]);
  console.log('PASS both shells, pier, Leah, bay, sleep, reset, P4 intact, offline, no exceptions');
}

run().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (ws && ws.readyState === 1) await send('Browser.close').catch(() => {});
  if (ws) ws.close();
  if (chrome.exitCode === null && chrome.pid) {
    const stop = setTimeout(() => chrome.kill(), 1500);
    await new Promise(resolve => chrome.once('close', resolve));
    clearTimeout(stop);
  }
  if (path.dirname(profile) === root && path.basename(profile).startsWith('.test-game-chrome-')) {
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
  }
});
