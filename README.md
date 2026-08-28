# ✨ 光影照片墙

可换主题、可换布局的炫酷照片墙，后续计划迁移 uniapp 打包成 App。

## 怎么看效果

- 方式一（推荐，可自动读取 photos 目录）：在本目录运行 `node server.js`，浏览器打开 http://localhost:8137
- 方式二：直接双击 `index.html`，点右上角 📁 导入 photos 文件夹，或把照片直接拖进页面

## 文件结构

```
photo-wall/
├─ index.html            # 唯一 HTML（骨架 + 资源引用）
├─ css/
│  ├─ base.css           # 基础/背景分层/顶部导航/dock/面板/灯箱
│  ├─ layouts.css        # 卡片通用骨架（悬停呼吸放大/细线/标题）
│  └─ themes.css         # 6 种卡片皮肤（polaroid/frame/hairline/clip/matte/lumin/plain）
├─ js/
│  ├─ util.js            # 工具 + makeLoop 自愈动画循环 + 错误收集
│  ├─ config.js          # ★ 25 套 THEMES / TEMPOS / 占位图（加主题只改这里）
│  ├─ fx.js              # 粒子引擎（8 种粒子：星/花瓣/霓虹雨/浮尘/气泡/萤火/落雪/极光绸带）
│  ├─ core.js            # 全局 state / applyTheme / 照片装载 / 画幕背景 / 视差
│  ├─ cards.js           # 卡片工厂 / tapHit·tapNear 点按判定 / setLayout 调度
│  ├─ lightbox.js        # 灯箱（飞入/胶片条/键盘/滑动）
│  ├─ ui.js              # 工具栏 / 布局菜单(读 LAYOUT_SPECS) / 主题面板 / 节奏 / 背景选择器
│  ├─ main.js            # 启动时序
│  └─ layouts/           # ★ 布局目录：每布局一个自包含文件
│     ├─ registry.js     #    注册中心 registerLayout（注入容器/CSS、汇总菜单）
│     ├─ _template.js    #    新布局模板（复制即可开发）
│     └─ gallery.js masonry.js ring.js cover.js ferris.js sphere.js helix.js
│        hex.js fan.js desk.js float.js timeline.js tunnel.js chime.js wave.js cinema.js
├─ photos/               # ← 你的照片放这里
└─ server.js             # 极简静态服务器（node server.js）
```

## 如何新增布局（1 个文件搞定）

1. 复制 `js/layouts/_template.js` 为 `js/layouts/mylayout.js`，实现 build/frame/init 并调用 `registerLayout({...})`
2. 在 `index.html` 加一行 `<script src="js/layouts/mylayout.js"></script>`（放在 registry 之后；位置决定菜单顺序）

完毕——菜单按钮、专属 CSS、容器 DOM 全部自动生成，无需改动任何其他文件。
关键约定见 `_template.js` 内注释：`ownTap`（自处理点按需声明）、`noHover/noCap`（关闭通用悬停）、`ly-layer` 自动受控层级。

## 如何新增主题

在 `js/config.js` 的 `THEMES` 数组加一个对象（约 10 行纯数据）：
`id/name/emoji/skin(6 选1)/pName/solid/gradient(多层布光)/accent/accent2/text/dock/dockBorder/lb/vig/blobOp/grain/particle`
主题面板、背景交叉淡入、变量注入、粒子切换全自动生效。

## 功能一览

- **16 种布局**：画廊 · 瀑布流 · 3D旋转画廊 · 封面流 · 摩天轮 · 3D星球 · 螺旋塔 · 蜂巢 · 折扇 · 拍立得桌面 · 漂浮星群 · 时光轴 · 时光隧道 · 风铃 · 波浪海 · 放映厅
- **25 套主题**：🌸樱花日记 🌙星语紫夜 ⚡赛博霓虹 🖤暗夜碳纤 🌊深海之息 🌇落日余晖 ❄️初雪 🌾莫兰迪暖灰 🖼时光画幕 🌿苔原秘境 🌫晨雾蓝调 🥃黑金典藏 🍧薄荷苏打 🔥熔岩之心 🧊冰川纪元 💜紫罗兰暮 🎞复古胶片 👾赛博矩阵 🌸樱雪初晴 🎷午夜爵士 🌠极光之夜 🍾香槟鎏金 🥀哥特玫瑰 💚翡翠宫殿 🎎侘寂墨绘
- 🖼 时光画幕：两步式背景设置（选照片 → 四档模糊/滑杆实时预览 → 应用）
- 轮播节奏：⏸暂停开关 + 三档 + 自定义停留时长（滑杆），持久化
- PC/平板/手机三端适配实测；性能保护齐备（微缩图铺底/降采样/帧率无关/rAF 自愈/灯箱冻结背后动画）
