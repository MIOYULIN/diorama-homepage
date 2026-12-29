# diorama-homepage

[English](README.md) | 简体中文

个人主页本身就是一座 Three.js 3D 箱庭世界：一座微缩水城，镜头逐站穿行，
世界里的入口通向五个独立内容页（关于 / 项目 / 经历 / 笔记 / 联系）。

## 特性

- 全屏程序化 3D 世界（无现成模型文件、无远程贴图）：建筑、桥梁、港湾与
  室内场景全部由代码生成。
- 站点间镜头穿行（约 1320 ms 缓动），入口以门的形式通向五个各有特色的
  独立内容页。
- 低饱和写实材质，几何凹凸细节，近似全局光照与环境反射。
- 兜底链：WebGPU 光照计算 → WebGL2 渲染 → 纯网页静态页逐级可用；
  移动端按性能分档。
- 全部文案集中在 `src/config/site.js`；强调色是 `src/styles.css` 里的
  `--accent` 变量，一键换色。

## 快速开始

需要 Node.js 24 / npm。

```sh
sh local.sh npm ci          # 安装依赖
sh local.sh npm run build   # 构建到 dist/
sh local.sh npm run preview # 本地预览 http://127.0.0.1:4173/
sh local.sh npm test        # 构建检查、页面检查、截图验证
```

## 配置

- 文字、链接与页面内容：`src/config/site.js`
  （当前为占位人设与 `example.com` 示例地址，上线前请替换）。
- 强调色：`src/styles.css` 首个 `:root` 里的 `--accent`。
- 不要手改 `dist/`，也不要直接用浏览器打开根目录模板；先构建再预览。

## 部署

把整个 `dist/` 目录上传到任意静态服务器，保留目录结构与随附的许可文件。
服务器需正确返回模块脚本、WebP、WOFF2 的内容类型。

## 浏览器支持

只兼容新浏览器，手机只兼容 2021 年之后的机型。可用时用 WebGPU 做光照
计算，回退 WebGL2 与纯网页静态页。

## 已知限制

- 联系表单只做本地校验，不发信。
- 环境反射为近似（探针 / 静态遮蔽），非实时光追；玻璃无完整物理透射。
- 验证环境为模拟视口 + 软件渲染，真机帧率可能不同；软件渲染环境下
  首次加载场景构建较重。

## 项目文档

- `AGENTS.md`：贡献者 / 代理的约束与工作规则。
- `HANDOFF.md`：项目状态与已知问题。

## 许可证

AGPL-3.0-only，见 [LICENSE](LICENSE)。Copyright (C) 2026 MIOYULIN。

第三方组件保留各自许可证：three.js（MIT）、lucide（ISC）、
Noto Sans SC（SIL OFL 1.1），其许可文件随构建产物附带。
