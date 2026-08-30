# AGENTS.md — 光影照片墙

纯静态前端项目（HTML/CSS/JS + 一个极简 Node 静态服务器），无构建步骤、无依赖、无测试、无 lint。

## 运行
- `node server.js [端口]`（默认 8137），打开 http://localhost:8137 ，页面通过目录列表自动读取 `photos/`。
- 导入的照片在服务器模式下经 `POST /upload` 写入 `photos/`（永久保存）；双击 `index.html`（file://）时存 IndexedDB 跨刷新保留。

## 扩展约定
- 新增布局：复制 `js/layouts/_template.js` → 实现 `build/frame/init` 并调用 `registerLayout` → 在 `index.html` 的 `registry.js` 之后加一行 `<script>`（顺序敏感）。菜单 / CSS / 容器自动生成。
- 新增主题：在 `js/config.js` 的 `THEMES` 数组追加一个数据对象（约 10 行），主题面板 / 背景 / 变量 / 粒子全自动生效。
- 布局标注（位置交换/挪动、备注/时间、顺序、布局文字、撤销/重置）统一在 `js/annotate.js`：**按住卡片拖拽即排版**（网格=拖到另一张上交换位置、运动布局=自由挪动、时间轴=拖到目标槽换序，刷新持久），按在空白处仍是布局自身手势，点按卡片开灯箱。备注经灯箱 ✎ 编辑。数据按布局分桶存 `localStorage('pwAnn_v1')`，卡片位置偏移走 CSS `translate` 属性（勿在布局帧循环里写 `style.translate`，会互相覆盖）；新布局加进 `SWAP_LAYOUTS`/`FREE_LAYOUTS` 常量即可获得拖拽语义，`GESTURE_CLEAN` 负责拖拽时清掉布局自身拖拽状态。
- **3D 布局容器必须 `pointer-events:none`**（`#ring/#sphere/#helix/#tunnel/#wave/#chimes/#floatScene/#cover` 已统一在 annotate.js 注入）：preserve-3d 的全屏容器平面会拦截 z<0 卡片的命中射线，导致"卡片点不到"。

## Git 约定（重要）
- 远程：`https://github.com/blackteaYES/photo-wall.git`
- `photos/` 中的真实照片**严禁入库**。`.gitignore` 已忽略 `photos/*`，仅保留 `*.txt` 占位说明。提交代码时务必确认没有把照片加进暂存区。
- commit 信息请一定使用中文。
