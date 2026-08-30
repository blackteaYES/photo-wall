# 光影照片墙 · uni-app 打包壳

本目录是把相册应用打包成 **App（安卓/iOS）** 的 uni-app 工程，同时兼容 H5 发行。
相册应用的真正源码在仓库根目录（index.html / css / js）——本壳通过 web-view 装载它，**功能 100% 保留**。

## 目录结构

```
uniapp/
├─ pages/index/index.vue   壳页面（web-view 装载相册应用，分平台条件编译）
├─ hybrid/html/wall/       App 离线打包用的相册应用副本（由同步脚本生成）
├─ static/wall/            H5 发行用的相册应用副本（由同步脚本生成）
├─ sync-wall.mjs           同步脚本：根目录代码 → 上述两个副本
├─ manifest.json           应用配置（名称/图标/权限/各端设置）
├─ pages.json              页面注册
└─ main.js / App.vue       uni-app 入口（Vue3）
```

## 使用步骤（HBuilderX，推荐）

1. 打开 HBuilderX → 文件 → 导入 → 从本地目录导入 → 选择本 `uniapp` 目录。
2. 首次使用先同步相册应用副本：在 `uniapp` 目录执行 `node sync-wall.mjs`（没有 Node 就手动把根目录的 `index.html`、`css`、`js` 复制到 `hybrid/html/wall/` 与 `static/wall/`）。
3. **打包 App**：运行 → 运行到手机或模拟器（真机调试）；发行 → 原生 App-云打包。App 内相册应用离线运行，照片通过应用内的「导入」按钮从相册选取。
4. **发行 H5**：发行 → 网站-PC Web或手机H5。发行包内的 `/static/wall/index.html` 即相册应用。

## 相册服务器（推荐配置）

App 默认**离线模式**：演示图 + 导入的照片存本机（IndexedDB，不跨设备）。
在电脑上运行 `node server.js` 后，点 App 右下角 **⚙** 填入电脑的局域网地址（如 `192.168.1.5:8137`），即可：

- 自动加载电脑 `photos/` 目录的全部照片（手机与电脑需同一 Wi-Fi）；
- 手机导入的照片**上传回电脑持久保存**（`server.js` 已内置 CORS 支持，上传经 `POST /upload`）；
- 照片地址以服务器为锚，备注/顺序/位置等标注跨刷新、跨重装 App 保留（按照片 URL 绑定）。

注意：更换服务器地址后，旧服务器照片的标注不会迁移到新地址（标注按照片 URL 绑定）。

## 命令行方式（可选，不用 HBuilderX）

```bash
npm install -g @vue/cli   # 或使用 npx
npx degit dcloudio/uni-preset-vue#vite-ts .   # 亦可直接用 HBuilderX 图形化方式
```

## 注意事项

- **照片不入库**：`photos/*` 已被 .gitignore 忽略（含本目录下的副本）。打包 App 如需内置相册，把照片复制到 `hybrid/html/wall/photos/`（保持不入库），应用会自动加载该目录。
- **文件夹自动加载**：依赖 http 服务的目录列表，因此只在 H5/本地服务器模式生效；打包后的 App 通过「导入」按钮选取照片（web-view 内支持相册多选）或配置 ⚙ 服务器。
- **小程序端**：按产品决定**暂不提供**（现有 DOM 动画引擎无法在小程序内运行，原生重写属于独立大版本）。如将来需要：把相册应用部署到 https 线上地址、公众平台配置业务域名后，将 `pages/index/index.vue` 的 MP-WEIXIN 分支替换为 web-view 加载该地址。
- **根目录代码更新后**：重新执行 `node sync-wall.mjs` 同步到壳内（两个副本均为生成物，请勿手改）。
