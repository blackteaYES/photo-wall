# AGENTS.md — 光影照片墙

纯静态前端项目（HTML/CSS/JS + 一个极简 Node 静态服务器），无构建步骤、无依赖、无测试、无 lint。

## 运行
- `node server.js [端口]`（默认 8137），打开 http://localhost:8137 ，页面通过目录列表自动读取 `photos/`。
- 或直接双击 `index.html`（需手动导入照片）。

## 扩展约定
- 新增布局：复制 `js/layouts/_template.js` → 实现 `build/frame/init` 并调用 `registerLayout` → 在 `index.html` 的 `registry.js` 之后加一行 `<script>`（顺序敏感）。菜单 / CSS / 容器自动生成。
- 新增主题：在 `js/config.js` 的 `THEMES` 数组追加一个数据对象（约 10 行），主题面板 / 背景 / 变量 / 粒子全自动生效。

## Git 约定（重要）
- 远程：`https://github.com/blackteaYES/photo-wall.git`
- `photos/` 中的真实照片**严禁入库**。`.gitignore` 已忽略 `photos/*`，仅保留 `*.txt` 占位说明。提交代码时务必确认没有把照片加进暂存区。
- commit 信息请一定使用中文。
