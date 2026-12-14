/* Run with Node 22+. New temporary Chrome profile, local files only. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const root = path.resolve(__dirname, '..');
const screenshots = path.join(root, 'screenshots');
fs.mkdirSync(screenshots, { recursive: true });
const profile = fs.mkdtempSync(path.join(root, '.test-chrome-'));
const chrome = spawn(process.env.ALOHA_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', ...(process.env.ALOHA_ISOLATED_TEST === '1' ? ['--no-sandbox'] : []), '--no-default-browser-check', '--disable-gpu', '--in-process-gpu', '--no-first-run', '--disable-background-networking', '--disable-sync',
  '--disable-component-update', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank',
], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
let ws, session;
let id = 0;
const pending = new Map();
const failures = [];

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const current = ++id;
    const timeout = setTimeout(() => reject(new Error('Timeout ' + method)), 12000);
    pending.set(current, msg => {
      clearTimeout(timeout);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    });
    ws.send(JSON.stringify({ id: current, method, params, sessionId: method.startsWith('Browser.') ? undefined : session }));
  });
}
async function evaluate(expression) {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue:true, awaitPromise:true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
  return result.value;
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
    const msg = JSON.parse(event.data);
    if (pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') failures.push(msg.params.exceptionDetails.text);
    if (msg.method === 'Network.requestWillBeSent' && /^https?:/.test(msg.params.request.url)) failures.push(msg.params.request.url);
  };
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  const { targetId } = await send('Target.createTarget',{ url:'about:blank' });
  ({ sessionId:session } = await send('Target.attachToTarget',{ targetId,flatten:true }));
  for (const name of ['Page', 'Runtime', 'Network']) await send(name + '.enable');
}
async function click(selector) {
  const point = await evaluate('(() => {const b = document.querySelector(' + JSON.stringify(selector) + '); b.scrollIntoView({block:"nearest",inline:"nearest"});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()');
  for (const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent', {type, ...point, button:'left', clickCount:1});
}
async function capture(name) {
  await delay(90);
  const { data } = await send('Page.captureScreenshot', {format:'png',captureBeyondViewport:false});
  fs.writeFileSync(path.join(screenshots, name + '.png'),Buffer.from(data,'base64'));
}
async function resize(width,height) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile: width<900, deviceScaleFactor:1 });
  await delay(120);
}
async function run() {
  await connect();
  await resize(1440,900);
  await send('Emulation.setEmulatedMedia',{ features:[{name:'prefers-reduced-motion',value:'reduce'}] });
  await send('Page.navigate',{ url:pathToFileURL(path.join(root,'index.html')).href });
  for(let n=0;n<100;n++) {
    if(await evaluate('document.querySelector("canvas")?.dataset.ready === "true"')) break;
    await delay(60);
  }
  assert.equal(await evaluate('document.querySelector("canvas")?.dataset.ready'), 'true');
  assert.equal(await evaluate('document.querySelector("#motion").innerText.trim()'), '播放');
  await click('#actual');
  await delay(100);
  const clip = await evaluate('(() => { const {x,y,width,height}=document.querySelector("canvas").getBoundingClientRect();return {x:Math.round(x),y:Math.round(y),width,height,scale:1}; })()');
  const native = await send('Page.captureScreenshot',{format:'png',clip});
  fs.writeFileSync(path.join(screenshots,'native.png'),Buffer.from(native.data,'base64'));
  require('node:child_process').execFileSync('python', ['-B','-c',
    "from PIL import Image, ImageChops; a,b=[Image.open(p).convert('RGB') for p in ('screenshots/native.png','assets/style-board.png')]; assert a.size==b.size and not ImageChops.difference(a,b).getbbox(), 'native pixels differ'"], { cwd:root, windowsHide:true });
  await click('#fit');
  await capture('desktop');
  console.log('PASS offline first frame matches PNG, reduced motion starts paused');
  await send('Emulation.setEmulatedMedia',{ features:[{name:'prefers-reduced-motion',value:'no-preference'}] });
  await delay(100);
  assert.equal(await evaluate('document.querySelector("#motion").innerText.trim()'), '暂停');
  await click('#clerk');
  assert.ok(await evaluate('Number(document.querySelector("canvas").dataset.clerk) >= 2'));
  await capture('wave');
  await delay(1100);
  assert.ok(await evaluate('Number(document.querySelector("canvas").dataset.clerk) < 2'));
  await click('#motion');
  const frozen = await evaluate('document.querySelector("canvas").dataset.tide');
  await delay(600);
  assert.equal(await evaluate('document.querySelector("canvas").dataset.tide'),frozen);
  await click('#field');
  assert.ok((await evaluate('document.querySelector("#hint").textContent')).includes('成熟'));
  await click('#toggle-grid');
  assert.equal(await evaluate('document.querySelector("#grid").hidden'),false);
  await click('#plus');
  await capture('detail');
  await click('#actual');
  assert.equal(await evaluate('document.querySelector("canvas").offsetWidth'),480);
  await click('#toggle-grid');
  await click('#fit');
  await click('#colors');
  assert.equal(await evaluate('document.querySelectorAll("#swatches button").length'),64);
  await click('#swatches button');
  assert.ok((await evaluate('document.querySelector("output").value')).includes('#302339'));
  await capture('palette');
  await click('#close');
  await click('#item-2');
  assert.ok((await evaluate('document.querySelector("#hint").textContent')).includes('小萝卜'));
  await click('#item-2');
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
  console.log('PASS wave, pause, crop and item details, zoom, grid and palette');
  for (const [w,h] of [[1280,720],[2560,1080],[1080,2340],[390,844],[844,390],[320,568]]) {
    await resize(w,h);
    await capture('view-' + w);
    const result = await evaluate(`(() => {
      const canvas = document.querySelector('canvas');
      const scale = canvas.offsetWidth/480;
      return {scale, noBlur:!canvas.getContext('2d').imageSmoothingEnabled && getComputedStyle(canvas).imageRendering==='pixelated',
        over:document.documentElement.scrollWidth-innerWidth, bottom:document.querySelector('main>footer').getBoundingClientRect().bottom,
        correctHeight: canvas.offsetHeight === scale * 270};
    })()`);
    console.log(w,h,result);
    assert.ok(result.noBlur && result.correctHeight && Number.isInteger(result.scale));
    assert.ok(result.over <= 0 && result.bottom <= h + 1);
  }
  assert.deepEqual(failures,[]);
  console.log('PASS 6 viewport sizes, no external HTTP or browser exceptions');
}
run().catch(error => { console.error(error,failures); process.exitCode=1; }).finally(async () => {
  if (ws?.readyState === 1) await send('Browser.close').catch(() => {});
  ws?.close();
  if (chrome.exitCode === null && chrome.pid) {
    const stop = setTimeout(() => chrome.kill(),1500);
    await new Promise(resolve => chrome.once('close',resolve));
    clearTimeout(stop);
  }
  if(path.dirname(profile)===root && path.basename(profile).startsWith('.test-chrome-')) {
    fs.rmSync(profile,{ recursive:true, force:true, maxRetries:5, retryDelay:150 });
  }
});
