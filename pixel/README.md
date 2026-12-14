# ALOHA 海岛 · 小岛日记

## P2 离线试玩

「小岛日记」已于 2026-12-14 通过用户验收（D-011）。

保留本目录结构，用 Chrome 或 Edge 直接打开 [game.html](game.html)。页面使用本地图片和脚本，断网也能玩。初始在[院落](screenshots/game-yard.png)，有 4 粒种子、20 金币、一把浇水壶和一支鱼竿。没有现实时间的日终。

| 想做什么 | 如何操作 |
| --- | --- |
| 探索 | 点地面行走，点物件自动靠近并互动。点顶部地名可选远处地点。方向键、WASD 或按住屏幕方向键也能走。E 或空格互动，途中可按 Esc 停下 |
| 种萝卜 | 点一块空地播种，再点一次浇水。点小屋确认睡觉。第 2 天再浇水和睡觉，第 3 天点[成熟的萝卜](screenshots/game-harvest.png)收获。漏浇会暂停生长 |
| 去海滩 | 点右侧路牌，回家点海滩左侧路牌。数字键 1、2、3 分别对应种子、水壶和鱼竿，点快捷工具也会自动走到相应地点 |
| 海钓 | 点[栈桥](screenshots/game-fishing.png)抛竿，咬钩后 3 秒内点收线或按 E。错过无损失。可以收竿离开，打开背包或手账会暂停计时 |
| 交易与交往 | 找[莉亚](screenshots/game-leah.png)卖萝卜、贝壳和两种鱼，或买种子。选好数量核对总价，再点确认。每天首次聊天和赠礼各加 1 点友好度，3 点后问候改变。[椰子水](screenshots/game-drink.png)只领一次 |
| 采集和制作 | [海滩](screenshots/game-beach.png)每天有 2 枚贝壳和 3 根漂流木。捡齐木头后打开背包制作箱子，回院落点储物箱安装，每只加 12 格。背包和初始箱子各 12 格，每格上限 99 |
| 手账与声音 | B 打开背包，J 打开手账。手账显示菜地、社交和纪念物，可按需开启合成海浪及操作音。每次打开页面默认静音 |

### 存档与恢复

确认操作后立即写入当前浏览器，走动时定期保存，也可点右上角保存。保留同一浏览器配置与文件路径。存档键为 `aloha-pixel-p2-v2`，上一次可用记录保存在同名 `-backup` 键。主档损坏时尝试恢复备用档。若存储不可用、其他窗口已写入或检测到更高版本，页面会提示，请留意临时进度可能无法保留。

首次进入时会尝试迁移同一存储空间的 P2 试走版和手绘样片 v1。浏览器可能隔离不同本地页面的存储。手账可合并手绘版 JSON 文件或粘贴旧档内容，只读取到访记录和纪念物。手绘版的救生塔与沙堡保留为纪念记录。重置需二次确认，只影响 P2 当前档与备用档。

### 实现与检查

[规则](life.js)、[存档](save.js)、[地图和寻路](world.js)、[绘制](render.js)、[音效](sound.js)与[输入和界面](game.js)各自独立。首版位置按 4 像素步长移动，画面使用 480 × 270 逻辑像素，窄屏水平跟随。小屋直接休息，莉亚固定站在柜台后。

[绘制源文件](art/island.py)沿用 P1 的画笔和色板，输出[独立图集](island/manifest.json)及[动作联系表](screenshots/game-actors.png)。按下、左、右、上排列，每向待机 2 格、行走 6 格。第 32 格起为领取，38、54、70 格起分别为浇水、抛竿、收线，编号从 0 开始。莉亚依次为待机 4 格、招手 6 格和递杯 6 格。图集由本地程序逐帧绘制，左右方向镜像并复用部分姿势。地形过渡按两张地图绘制，通用转角套件与更多居民留待扩展。

在项目根目录运行以下命令。生成和检查只更新 P2 文件，依赖说明同下方 P1。

~~~powershell
python -B pixel/art/island.py
python -B pixel/art/check_island.py
node --test pixel/tests/life.test.cjs
node pixel/tests/game-smoke.cjs
~~~

2026-12-14 通过 11 项规则和存档测试、[10 张新增 PNG 检查](screenshots/game-contact.png)及独立 Chrome 离线流程。覆盖采收补种、钓鱼取消和超时、失焦与菜单暂停、交易赠礼、制作存取、旧档导入、恢复和重置、全屏与声音开关。桌面主流程为 1440 × 900，另检查 1280 × 720、2560 × 1080、1080 × 2340、[390 × 844](screenshots/game-mobile.png)、[844 × 390](screenshots/game-844.png)和[320 × 568](screenshots/game-320.png)。本机测试进程沿用下方独立配置。触屏和窗口为浏览器模拟，未做手机真机性能测试或音频实听。

## P1 像素风格样板

样板的整体画风已于 2026-12-14 通过用户验收。后续角色、地图与物品以此样板为美术参考（D-010）。

用 Chrome 或 Edge 离线打开 [index.html](index.html)。页面和素材都在本目录。原手绘互动样片保留在开发工作区的 `preview/` 目录，未随 P1 发布。

- 点莉亚看招手，点主角、菜地或物品查看规格。点空地或按 Esc 清除选中。开启系统「减少动态效果」后默认暂停，点「播放」恢复。
- 用加减按钮逐级放大和缩小，点倍率回到 1×，点四角图标适应窗口。放大后可滚动查看。窄屏保持整数像素，横向滑动可看到画面两侧。
- 「网格」按 16 像素分格。「调色板」可点选颜色、下载 [GPL 色板](art/palette.gpl)。「保存原图」下载固定的 [480×270 首帧](assets/style-board.png)，不含网格和选中框。

## 这张图验证什么

本次用暖黄茅草屋顶、青绿海面和珊瑚红花果试色。以左上方为光源，草帽和红花分别标识主角和莉亚。人物统一采用 32×48 透明帧格，锚点为帧内 (16, 44)。下方物品每格 16×16。两排小萝卜纵向对照干湿土，横向比较播种、幼苗、生长与成熟。为看比例，院落菜地和海滩临时同框。

这是可点选的美术样板。初版帧动画包含正面待机、眨眼、莉亚招手和潮水，招手复用了手臂姿势。其他道具为固定陈设。页面没有移动、库存或存档状态。角色四向移动、工具动作、店员递物、地形过渡与两张可通行地图属于 P2 范围。

## 源文件与验证

在项目根目录运行下列命令。开发验证使用 Python 3.10+、Pillow 10–13、Node.js 22+ 和本机 Chrome。仅查看样板时无需安装。

~~~powershell
python -B pixel/art/build.py
python -B pixel/art/check.py
node pixel/tests/browser-smoke.cjs
~~~

- [art/build.py](art/build.py) 以 [art/palette.gpl](art/palette.gpl) 和同目录像素图案、绘制函数为源。固定随机种子，重建 PNG、首帧和 [scene.js](scene.js) 图层坐标。直接改导出 PNG 会在重建时被覆盖。
- [board.js](board.js) 使用 Canvas 2D 读取本地分层图集，按绘制顺序将店员夹在酒柜与吧台前沿之间。关闭图像平滑，用整数倍率显示。页面隐藏或调色板打开时暂停，关闭后恢复原播放状态。
- [art/check.py](art/check.py) 调用本机素材检查工具，默认目录为 D:/youxi-skill/create-game-assets/scripts，可用 ALOHA_ASSET_SCRIPTS 指定。输出[素材记录](assets/asset-manifest.json)、[逐帧检查](assets/asset-qa.json)、[联系表](screenshots/contact.png)和[地块拼接图](screenshots/tile-repeat.png)。
- [浏览器检查](tests/browser-smoke.cjs) 使用独立临时配置，比对原尺寸像素，检查交互及多种窗口尺寸。可用 ALOHA_CHROME_PATH 指定 Chrome。查看[桌面](screenshots/desktop.png)、[招手](screenshots/wave.png)、[网格](screenshots/detail.png)、[模拟竖屏](screenshots/view-390.png)和[模拟横屏](screenshots/view-844.png)。尚未在手机真机试玩。本次受限环境中 Chrome 默认启动超时，仅在测试进程设置 ALOHA_ISOLATED_TEST=1 沿用旧样片的无沙箱模式，访问本项目的本地文件。普通浏览器预览无需该设置。
