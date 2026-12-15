# ALOHA 海岛 · P5 海滩伙伴

[离线试玩](game.html) · [手账](screenshots/p5-journal.png) · [竖屏对话](screenshots/p5-mobile-first.png) · [横屏对话](screenshots/p5-landscape.png) · [返回 P4](../p4/game.html)

P5 已于 2026-12-15 通过用户验收。把 `pixel/`、`p4/` 和 `p5/` 放在同一目录下，用 Chrome 或 Edge 打开 `p5/game.html`。无需联网或启动服务器。

![海滩中央的米洛和沙堡，右侧的栈桥与马克的救生塔](screenshots/p5-beach.png)

## 去海滩找伙伴

1. 按 **J** 或点「手账」，选「马克 · 救生塔」。主角会走到塔前。读完[今天的鱼讯](screenshots/p5-mark.png)，点「挥手问好」看[马克的回应](screenshots/p5-wave.png)。再按 **E**，可以请他指路去萤火湾钓鱼。白天下雨时有银线鱼，夜里有月光鳐。
2. 打开手账，选「米洛 · 沙堡」。点「一起补沙」，看[小螃蟹从门里探头](screenshots/p5-pat.png)。按 **E** 或点「玩沙」重新打开对话，给塔顶换上珊瑚旗、珍珠贝或海星。
3. 任何时候都可以选「收下沙堡纪念章」。[纪念章](screenshots/p5-badge.png)只收一次，直接记入手账。即使没补过沙、没选装饰或背包已满，也可以领取。刷新页面或回家睡一觉，再来看看[沙堡和手账记录](screenshots/p5-mobile.png)。

两处都可以跳过，顺序随意。挥手、补沙和换装饰可以重复，不花金币、不消耗物品，也不推进时段。马克和米洛各自在塔上和沙堡旁，莉亚仍按[四季花灯的日程](../p4/README.md)活动。赶路时点「停下」或按 **E** 可中途停下，钓鱼时按 **Esc** 或点「收竿离开」即可继续逛。

在海滩也能直接点人物、沙堡或上方的名字。点顶部地名可以选本地图的地点。用方向键或 **WASD** 移动，**E** 或空格互动，**B** 打开背包，**1 / 2 / 3** 使用种子、浇水壶、鱼竿。海滩[栈桥向左抛竿](screenshots/p5-pier.png)，萤火湾向右。声音默认关闭，可从手账开启。

## 本地存档

- **首次接续**　P5 没有主档和备用档时，先读取同一浏览器可访问的 P4 记录，再按 [P4 的接续顺序](../p4/README.md#本地存档)查找更早的进度。旧档里已有的救生塔到访记录、沙堡纪念章和当天采集记录都有效，沙堡初始为未补沙、无装饰。旧位置落在新建筑内时，主角回到海滩入口。
- **单独保存**　P5 主档为 `aloha-pixel-p5-v6`，备用档为 `aloha-pixel-p5-v6-backup`。确认动作时即保存，刷新后无需等动画重播。P4 和更早版本的原档保留。不同浏览器、配置或本地文件路径可能隔离存储。手账里的导入功能只合并手绘样片的到访记录与纪念物。
- **异常与重置**　主档损坏时优先尝试备用档。两份都不能读取时会提示并保留原档。遇到更新的版本或其他窗口已改档时，写入和重置都会被拦住。存储不可用时仍能玩，本次进度可能丢失。「手账 → 重置 P5 海滩伙伴 → 确认重置」会写入 P5 新档并清除 P5 备用档，刷新后从新档继续。

## 开发验证

沿用 [P3 的本机开发环境](../pixel/README.md)。从项目根目录运行以下命令。浏览器检查使用独立临时配置，可通过 `ALOHA_CHROME_PATH` 指定 Chrome。图集检查默认使用 `D:/youxi-skill/create-game-assets/scripts`，可通过 `ALOHA_ASSET_SCRIPTS` 改路径。

~~~powershell
python -B p5/art/check.py
node --test --test-reporter=spec pixel/tests/life.test.cjs p4/tests/life.test.cjs p5/tests/life.test.cjs
node p5/tests/game-smoke.cjs
~~~

- [像素绘制脚本](art/build.py)和[图集清单](art/manifest.json)对应 9 张透明 PNG。仅重绘时运行 `python -B p5/art/build.py`。[图集检查](art/check.py)覆盖尺寸、帧格、透明度、调色板与角色脚底。[动作预览](screenshots/p5-frames.png)和[图集预览](screenshots/p5-sheet.png)可用于核对姿势与分层。
- [P5 的 12 项测试](tests/life.test.cjs)覆盖满背包、重复操作、跨季、旧档接续、损坏恢复、写入失败、多窗口冲突、采集和路线。加上 P3 的 17 项和 P4 的 11 项，共 40 项。
- [Chrome 离线流程](tests/game-smoke.cjs)覆盖 P4 接档、两位伙伴、触控、减少动态效果、钓鱼、跨日、刷新恢复和重置。检查 1440×900、1280×720、2560×1080、1080×2340、844×390、667×375、568×320、320×568、375×667、350×805 和 390×844。手机尺寸和触控均为浏览器模拟，真机性能、操作手感及音频实听待验证。
