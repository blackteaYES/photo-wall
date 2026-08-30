# AGENTS.md — 光影照片墙

纯静态前端项目（HTML/CSS/JS + 一个极简 Node 静态服务器），无构建步骤、无依赖、无测试、无 lint。

## 运行
- `node server.js [端口]`（默认 8137），打开 http://localhost:8137 ，页面通过目录列表自动读取 `photos/`。
- 导入的照片在服务器模式下经 `POST /upload` 写入 `photos/`（永久保存）；双击 `index.html`（file://）时存 IndexedDB 跨刷新保留。

## 扩展约定
- 新增布局：复制 `js/layouts/_template.js` → 实现 `build/frame/init` 并调用 `registerLayout` → 在 `index.html` 的 `registry.js` 之后加一行 `<script>`（顺序敏感）。菜单 / CSS / 容器自动生成。
- 新增主题：在 `js/config.js` 的 `THEMES` 数组追加一个数据对象（约 10 行），主题面板 / 背景 / 变量 / 粒子全自动生效。
- uni-app 打包壳在 `uniapp/`（web-view 装载本应用，App 离线 + H5 发行；小程序暂缓）。**改动根目录引擎后必须执行 `node uniapp/sync-wall.mjs`** 同步壳内两份副本（副本是生成物，勿手改）。跨源访问由 `js/pw-env.js`（`?server=` 参数）与 `server.js` 的 CORS 支持。
- 布局标注（图片换位、备注/时间、布局文字、撤销/重置）统一在 `js/annotate.js`：**按住任意卡片拖到另一张上=两者交换位置**（附滑动动效，交换即持久化），时间轴=拖到目标槽换序，按在空白处仍是布局自身手势，点按卡片开灯箱。**分端手势**：桌面与全屏布局=按住即拖；**移动端可滚动布局（画廊/瀑布流/蜂巢）=长按 350ms 拾起**（直接滑动=滚动页面，拾起后由 touchmove preventDefault 锁滚动），由 `TOUCH_PRIMARY` 判定。数据按布局分桶存 `localStorage('pwAnn_v1')`；新布局的 build 需用 `Ann.orderedView(lid, state.photos)` 产出 `state.view` 才能持久化顺序；紧凑排布布局（画廊/瀑布流/蜂巢）交换后必须重建排布（槽位大小随照片比例变化）并按 FLIP 滑入新位，其余布局用「临时 translate 过渡 + SWAP_POKE 脏标记」。
- **3D 布局容器必须 `pointer-events:none`**（`#ring/#sphere/#helix/#tunnel/#wave/#chimes/#floatScene/#cover` 已统一在 annotate.js 注入）：preserve-3d 的全屏容器平面会拦截 z<0 卡片的命中射线，导致"卡片点不到"。

## Git 约定（重要）
- 远程：`https://github.com/blackteaYES/photo-wall.git`
- `photos/` 中的真实照片**严禁入库**。`.gitignore` 已忽略 `photos/*`，仅保留 `*.txt` 占位说明。提交代码时务必确认没有把照片加进暂存区。
- commit 信息请一定使用中文。
