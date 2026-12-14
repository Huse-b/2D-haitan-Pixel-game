# ALOHA 海岛 · P1 像素风格样板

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
