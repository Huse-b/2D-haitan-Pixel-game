(() => {
  'use strict';
  const { layers, palette } = window.AlohaBoard;
  const byId = id => document.getElementById(id);
  const canvas = document.querySelector('canvas');
  const context = canvas.getContext('2d', { alpha: false });
  context.imageSmoothingEnabled = false;
  const viewport = byId('viewport');
  const surface = byId('surface');
  const dialog = document.querySelector('dialog');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const images = new Map();
  const names = ['小萝卜种子', '浇水壶', '小萝卜', '贝壳', '蓝鳍鱼', '椰子水'];
  let playing = !motion.matches;
  let scale = 1;
  let autoFit = true;
  let selected;
  let elapsed = 0;
  let timer;
  let waveStart = -Infinity;
  let focusPoint = [240, 135];
  let ready = false;

  function layout() {
    const compact = innerHeight <= 500;
    const available = document.body.clientWidth - parseFloat(getComputedStyle(document.body).paddingLeft)
      - parseFloat(getComputedStyle(document.body).paddingRight);
    const space = Math.max(270, innerHeight - (compact ? 126 : 164));
    const fitScale = Math.min(6, Math.max(1, Math.floor(Math.min(available / 480, space / 270))));
    if (autoFit) scale = fitScale;
    const width = Math.min(available, Math.max(480 * fitScale, 720));
    document.querySelector('main').style.width = width + 'px';
    viewport.style.width = Math.min(width, scale * 480) + 'px';
    viewport.style.height = Math.min(space, scale * 270) + 'px';
    surface.style.width = 480 * scale + 'px';
    surface.style.height = 270 * scale + 'px';
    surface.style.setProperty('--tile', 16 * scale + 'px');
    byId('scale').textContent = scale + '×';
    byId('minus').disabled = scale === 1;
    byId('plus').disabled = scale === 6;
    viewport.scrollLeft = focusPoint[0] * scale - viewport.clientWidth / 2;
    viewport.scrollTop = focusPoint[1] * scale - viewport.clientHeight / 2;
  }

  function zoom(next) {
    if (!selected) focusPoint = [(viewport.scrollLeft + viewport.clientWidth/2) / scale,
      (viewport.scrollTop + viewport.clientHeight/2) / scale];
    autoFit = !next;
    if (next) scale = Math.min(6, Math.max(1, next));
    layout();
  }
  byId('minus').onclick = () => zoom(scale - 1);
  byId('plus').onclick = () => zoom(scale + 1);
  byId('actual').onclick = () => zoom(1);
  byId('fit').onclick = () => zoom(0);
  window.addEventListener('resize', () => {
    layout();
    if (ready && !selected) hint();
  });
  byId('toggle-grid').onclick = event => {
    const grid = byId('grid');
    grid.hidden = !grid.hidden;
    event.currentTarget.setAttribute('aria-pressed', String(!grid.hidden));
  };

  function draw() {
    if (!ready) return;
    const wave = Math.floor((elapsed - waveStart) / 150);
    const automatic = Math.floor((elapsed % 8000 - 1600) / 150);
    const greeting = wave < 6 ? wave : wave < 20 ? -1 : automatic;
    const frames = {
      tide: Math.floor(elapsed / 450) % 4,
      player: Number(elapsed % 4000 > 3750),
      clerk: greeting >= 0 && greeting < 6 ? greeting + 2 : Number(elapsed % 5300 > 5100),
    };
    for (const [id, x, y, width, frame] of layers) {
      const image = images.get(id);
      const sx = (frames[id] ?? frame) * width;
      context.drawImage(image, sx, 0, width, image.height, x, y, width, image.height);
    }
    canvas.dataset.clerk = frames.clerk;
    canvas.dataset.tide = frames.tide;
  }

  function updateMotion() {
    clearInterval(timer);
    const control = byId('motion');
    control.querySelector('use').setAttribute('href', playing ? '#pause-icon' : '#play-icon');
    control.querySelector('span').textContent = playing ? '暂停' : '播放';
    if (!ready || !playing || document.hidden || dialog.open) return;
    timer = setInterval(() => {
      elapsed += 50;
      draw();
    }, 50);
  }
  byId('motion').onclick = () => { playing = !playing; updateMotion(); };
  document.addEventListener('visibilitychange', updateMotion);
  motion.addEventListener('change', () => { playing = !motion.matches; updateMotion(); });

  function hint(text) {
    byId('hint').textContent = text || (innerWidth < 500 ? '左右滑动查看全景，点选人物或菜地看细节' : '点选人物、菜地或物品，查看像素细节');
  }
  function clearSelection() {
    selected?.setAttribute('aria-pressed', 'false');
    selected = null;
    hint();
  }
  function target(id, x, y, w, h, text) {
    const button = document.createElement('button');
    button.id = id;
    button.setAttribute('aria-label', text);
    button.setAttribute('aria-pressed', 'false');
    Object.assign(button.style, { left: x/480*100 + '%', top: y/270*100 + '%',
      width: w/480*100 + '%', height: h/270*100 + '%' });
    button.onclick = () => {
      const repeat = selected === button;
      clearSelection();
      if (repeat && id !== 'clerk') return;
      selected = button;
      button.setAttribute('aria-pressed', 'true');
      focusPoint = [x+w/2, y+h/2];
      hint(text);
      if (id === 'clerk' && playing) { waveStart = elapsed; draw(); }
    };
    byId('targets').append(button);
  }
  target('clerk', 99, 82, 46, 40, '莉亚 · 32×48 帧格，柜台前沿独立遮挡');
  target('player', 212, 143, 44, 44, '主角 · 32×48 帧格，脚底锚点 (16, 44)');
  target('field', 304, 190, 64, 36, '小萝卜 · 从左到右为播种、幼苗、生长、成熟，上干下湿');
  names.forEach((name, i) => target('item-' + i, 175 + i*22, 239, 20, 20, name + ' · 16×16 透明图标'));
  canvas.onclick = clearSelection;
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !dialog.open) clearSelection();
  });

  const groups = ['轮廓与肤色', '木材与茅草', '沙滩', '棕榈', '草地', '海水', '浪花', '花果与阴影'];
  palette.forEach((color, index) => {
    const button = document.createElement('button');
    const label = groups[Math.floor(index/8)] + ' ' + color.toUpperCase();
    button.style.background = color;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.onclick = () => {
      dialog.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
      button.setAttribute('aria-pressed','true');
      byId('sample').textContent = label;
    };
    byId('swatches').append(button);
  });
  byId('colors').onclick = () => { dialog.showModal(); updateMotion(); };
  byId('close').onclick = () => dialog.close();
  dialog.onclose = updateMotion;

  async function start() {
    layout();
    await Promise.all([...new Set(layers.map(row => row[0]))].map(async id => {
      const image = new Image();
      image.src = 'assets/' + id + '.png';
      await image.decode();
      images.set(id, image);
    }));
    ready = true;
    draw();
    updateMotion();
    hint();
    canvas.dataset.ready = 'true';
  }
  start().catch(error => {
    byId('targets').hidden = true;
    hint('无法加载像素素材，请检查 assets 目录是否完整。');
    console.error(error);
  });
})();
