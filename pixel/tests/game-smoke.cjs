/* Run with Node 22+ and local Chrome. Tests the playable P3 stage end to end. */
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
  fs.writeFileSync(path.join(screenshots, (name.startsWith('game-') ? 'p3-'+name.slice(5) : name) + '.png'), Buffer.from(data, 'base64'));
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
  throw new Error('P3 canvas did not become ready');
}

const state = () => evaluate('window.AlohaP3.getState()');
async function metrics(width,height,mobile=false) {
  await send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1});
  // Chrome can acknowledge the new viewport before resize() updates the canvas scale.
  await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
  assert.deepEqual(await evaluate('[innerWidth,innerHeight]'),[width,height]);
}
async function until(condition) {
  for (let i=0;i<140;i++) {
    if (await evaluate('(()=>{const s=AlohaP3.getState(),a=document.querySelector("#game").dataset.action;return '+condition+'})()')) return;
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
async function homeTest() {
  await metrics(1440,900);
  // Seed an old save in the test profile, then do every P3 action through the UI.
  const snapshot=await evaluate(`(() => {
    const old=IslandLife.fresh();
    delete old.activity; delete old.home;
    old.version=2; old.inventory={radish_seed:3,shell:2,wood:6};
    old.plots[0]={growth:0,wet:false}; old.leah={points:1,chat:0,gift:0};
    localStorage.removeItem(IslandSave.key); localStorage.removeItem(IslandSave.backup);
    localStorage.setItem(IslandSave.p2Key,JSON.stringify(old)); return JSON.stringify(old);
  })()`);
  await reload(); assert.equal((await state()).version,3);
  await click('#journal'); await click('#find-leah'); await until('s.map==="beach" && !!document.querySelector("#chat")');
  await click('#chat'); await click('#gift'); await click('#gift-shell'); await click('#confirm');
  assert.match(await evaluate('document.querySelector("#response").textContent'),/粉光/);
  await click('#story'); await click('#back'); assert.equal((await state()).leah.chime,null);
  await click('#story'); await capture('p3-story'); await click('#choose-sunset');
  await click('#close'); await reload(); assert.equal((await state()).leah.chime,'sunset');
  await click('#journal'); await click('#later'); await until('s.activity===4 && !!document.querySelector(".resident")');
  await delay(300); await click('#journal');
  const position=()=>evaluate('document.querySelector(".resident").style.cssText');
  const paused=await position(); await delay(300); assert.equal(await position(),paused);
  await click('#find-leah'); await until('!!document.querySelector("#chat")');
  assert.equal(await position(),paused); assert.equal(await evaluate('!!document.querySelector("#story")'),false);
  await click('#close'); await until('document.querySelector(".resident").style.left==="67.5%"');
  await capture('p3-pier'); await point(122,100); await until('!!document.querySelector("#buy")');
  assert.equal(await evaluate('!!document.querySelector("#chat")'),false);
  await click('#buy'); await click('#confirm'); assert.equal((await state()).coins,15); await click('#close');
  await click('#journal'); await click('#later'); await click('#journal'); await click('#find-leah');
  await until('s.map==="yard" && !!document.querySelector("#chat")');
  await click('#close'); await visit('home'); await until('!!document.querySelector("#decor-bench")');
  await click('#decor-bench'); await click('#place-1');
  await click('#decor-bench'); await click('#place-0');
  await click('#decor-flowers'); assert.equal(await evaluate('document.querySelector("#place-0").disabled'),true);
  await click('#place-2'); await click('#decor-flowers'); await click('#remove');
  await click('#decor-flowers'); await click('#place-2');
  await click('#decor-chime'); await click('#place-1'); await click('#barrel');
  await click('#done'); await reload();
  assert.deepEqual((await state()).home,{owned:['chime','bench','flowers'],places:['bench','chime','flowers'],irrigated:true});
  assert.equal((await state()).coins,5); assert.equal((await state()).activity,8);
  await point(208,180); await until('s.player.x===208 && a==="idle"'); await capture('p3-garden');
  await metrics(320,568,true); await click('#journal'); await capture('p3-journal'); await click('#visit-home');
  await until('!!document.querySelector("#decor-chime")'); await capture('p3-layout');
  await click('#decor-chime'); await capture('p3-arrange');
  assert.ok(await evaluate('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth'));
  await click('#close'); await metrics(1440,900);
  await visit('bed'); await until('!!document.querySelector("#sleep")'); await click('#sleep');
  await until('s.day===2 && s.activity===0'); await reload();
  assert.deepEqual((await state()).plots[0],{growth:0,wet:true});
  assert.equal(await evaluate('localStorage.getItem(IslandSave.p2Key)'),snapshot);
  console.log('PASS P2 migration, walk and pause, day phases, gifts, event, furniture, sprinkler, unattended shop');
}
async function run() {
  await connect(); await metrics(1440,900);
  await send('Page.navigate',{url:pathToFileURL(path.join(root,'game.html')).href});
  await waitReady(); await capture('game-yard');
  if (process.argv.includes('--home')) {
    await homeTest(); assert.deepEqual(networkRequests,[]); assert.deepEqual(exceptions,[]); return;
  }
  const start=await state();
  assert.equal(start.map,'yard'); assert.equal(start.day,1); assert.equal(start.coins,20);
  await click('#full'); await until('!!document.fullscreenElement');
  await click('#journal'); await until('!!document.querySelector("dialog[open]")');
  assert.equal(await evaluate('document.querySelector("#sound").ariaPressed'),'false');
  await click('#sound'); await until('document.querySelector("#sound").ariaPressed==="true"');
  await click('#sound'); await until('document.querySelector("#sound").ariaPressed==="false"');
  await click('#close'); assert.equal(await evaluate('document.activeElement.id'),'journal');
  await click('#full'); await until('!document.fullscreenElement');
  await hold('d','KeyD',68,260);
  assert.ok((await state()).player.x>start.player.x);
  await click('#save'); const saved=await state(); await reload(); assert.deepEqual(await state(),saved);
  await point(280,175); await until('s.player.x===280 && a==="idle"');
  await hold('w','KeyW',87,410);
  assert.equal((await state()).player.y,144,'keyboard stops at field');
  await point(70,185); await point(365,190); await until('s.player.x===364 && a==="idle"');
  await point(460,49); assert.match(await evaluate('document.querySelector("#toast").textContent'),/走不过去/);
  await point(280,122); await until('s.plots[0] && a==="idle"');
  assert.equal((await state()).inventory.radish_seed,3);
  for (const day of [1,2]) {
    await click('#can'); await until('s.plots[0].wet && a==="idle"');
    await visit('bed'); await until('!!document.querySelector("#sleep")');
    await click('#sleep'); await until('s.day==='+ (day+1));
    await reload(); assert.deepEqual((await state()).plots[0],{growth:day,wet:false});
  }
  await capture('game-harvest');
  await visit('plot0'); await until('s.inventory.radish===1 && a==="idle"');
  await click('[data-go=exit]'); await until('s.map==="beach"');
  await point(122,100); await until('!!document.querySelector("#shop")');
  await capture('game-leah');
  await click('#shop'); await click('#sell-radish');
  assert.match(await evaluate('document.querySelector("#total").textContent'),/12 金币/);
  await click('#confirm'); assert.equal((await state()).coins,32);
  await click('#buy'); await click('#plus'); await click('#confirm');
  assert.equal((await state()).coins,22); assert.equal((await state()).inventory.radish_seed,5);
  await click('#back'); await click('#chat'); await click('#chat');
  await click('#gift'); await click('#gift-radish_seed'); await click('#confirm');
  assert.equal((await state()).leah.points,2);
  await click('#drink'); await until('s.completed.includes("bar")');
  await capture('game-drink'); await reload();
  assert.deepEqual((await state()).completed,['bar']);
  await point(225,185); await until('s.player.x===224 && a==="idle"');
  await capture('game-beach');
  await click('#rod'); await until('a==="cast"');
  await click('#cancel-fish'); await until('a==="idle"');
  const beforeMiss=await state();
  await click('#rod'); await until('a==="bite"'); await until('a==="idle"');
  assert.deepEqual(await state(),beforeMiss);
  await click('#rod'); await until('a==="bite"');
  await capture('game-fishing');
  await evaluate('window.dispatchEvent(new Event("blur"))'); await delay(3150);
  await evaluate('window.dispatchEvent(new Event("focus"))'); await until('a==="bite"');
  await click('#bag'); await delay(3150); await click('#close');
  await until('a==="bite"'); await press('e','KeyE',69); await release('e','KeyE',69);
  await until('a==="idle" && (s.inventory.blue || s.inventory.coral)');
  for (const id of ['wood1','wood2','wood3']) {
    await visit(id); await until('s.picked.includes("'+id+'") && a==="idle"');
  }
  await click('#bag'); await click('#craft'); await click('#close');
  await visit('exit'); await until('s.map==="yard"');
  await visit('chest'); await until('!!document.querySelector("#install")');
  await click('#install'); await click('#store-radish_seed'); await click('#confirm');
  assert.equal((await state()).storage.radish_seed,1);
  await click('#take-radish_seed'); await click('#confirm'); await click('#close');
  await reload(); assert.equal((await state()).boxes,2); assert.deepEqual((await state()).storage,{});
  await click('#seed'); await until('s.plots[0] && a==="idle"');
  console.log('PASS third-day harvest, selling, restocking, social, fishing, collection, crafting, storage, replant');
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  for (const [w,h] of [[1280,720],[2560,1080],[1080,2340],[390,844],[844,390],[320,568]]) {
    await metrics(w,h,w<900);
    const layout=await evaluate('(()=>{const r=document.querySelector("canvas").getBoundingClientRect();return [r.width/480,document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight,[...document.querySelectorAll(".controls button,main>header button")].every(b=>{const d=b.getBoundingClientRect();return d.width>=44 && d.height>=44 && d.left>=0 && d.right<=innerWidth && d.bottom<=innerHeight})]})()');
    console.log(w,h,layout);
    if (w===390 || w===844 || w===320) await capture(w===390?'game-mobile':'game-'+w);
    assert.ok(Number.isInteger(layout[0]) && layout[0]>0 && layout[1]<=0 && layout[2]<=0 && layout[3]);
  }
  const x=(await state()).player.x;
  const p=await evaluate('(()=>{const r=document.querySelector("[data-dir=left]").getBoundingClientRect();return {x:r.x+22,y:r.y+22}})()');
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]}); await delay(220);
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.ok((await state()).player.x<x-4);
  await visit('exit'); await until('s.map==="beach"');
  await visit('shell2'); await until('s.inventory.shell===1 && a==="idle"');
  await visit('exit'); await until('s.map==="yard"');
  await click('#journal'); await click('#reset'); await click('#erase'); await reload();
  assert.deepEqual(await state(),start);
  await click('#rod'); await until('s.map==="beach" && a==="cast"');
  await click('#cancel-fish'); await click('#seed'); await until('s.map==="yard" && s.plots[0] && a==="idle"');
  await click('#journal'); await click('#import');
  const legacy=JSON.stringify({version:1,completed:['bar','tower','castle'],inventory:['椰子水','沙堡纪念章']});
  await evaluate('document.querySelector("textarea").value='+JSON.stringify(legacy));
  await click('#paste'); await click('#close'); await reload();
  assert.deepEqual((await state()).completed,['bar','tower','castle']);
  await evaluate('localStorage.setItem(IslandSave.backup,localStorage.getItem(IslandSave.key));localStorage.setItem(IslandSave.key,"{")');
  await reload(); assert.deepEqual((await state()).completed,['bar','tower','castle']);
  await homeTest();
  await evaluate('localStorage.setItem(IslandSave.key,JSON.stringify({version:IslandLife.fresh().version+1}))'); await reload();
  await click('#save'); assert.match(await evaluate('document.querySelector("#warning").innerText'),/较新/);
  assert.deepEqual(networkRequests,[]); assert.deepEqual(exceptions,[]);
  console.log('PASS offline Chrome, keyboard, touch, 6 layouts, reset');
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
