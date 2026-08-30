#!/usr/bin/env node
/* 把仓库根目录的相册应用（index.html/css/js）同步到 uni 壳的两个位置：
   - hybrid/html/wall  → App 离线打包用
   - static/wall       → H5 发行用
   photos/ 不复制（照片严禁入库，打包 App 时如需内置相册请自行复制并遵守 .gitignore）
   用法：在 uniapp 目录执行  node sync-wall.mjs */
import { cpSync, mkdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const dests = ['hybrid/html/wall', 'static/wall']

if (!existsSync(join(root, 'index.html'))) {
  console.error('未找到根目录 index.html，请在仓库内运行本脚本')
  process.exit(1)
}

for (const d of dests) {
  const to = join(root, 'uniapp', d)
  mkdirSync(to, { recursive: true })
  for (const item of ['index.html', 'css', 'js']) {
    cpSync(join(root, item), join(to, item), { recursive: true })
  }
  console.log('已同步 →', d)
}
console.log('完成。App 与 H5 壳内的相册应用均为最新。')
