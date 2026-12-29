# AGENTS.md

给接手本项目的 AI 代理。先读 [HANDOFF.md](HANDOFF.md)（现状、未完成项、已知问题），再读 README.md（部分过时，冲突时以 HANDOFF 为准）。

## 项目一句话

个人网站：主页是完整的 Three.js 3D 箱庭世界（微缩水城），内容只做入口、跳五个独立静态页。标准是浏览器顶级一档，对标游戏级建模/材质/光影。项目未完成，处于打磨中途。

## 硬性约束（用户原话级，勿违反）

- 整个网站本身是 3D 世界，不是页面里摆装饰模型。
- 禁钴蓝/红色系/蓝紫渐变等 AI 模板配色；不要国风；颜色低饱和写实。强调色只改 `src/styles.css` 首个 `:root` 的 `--accent`。
- 不设定职业、不暗示设计师。
- 动效多且平滑，板块切换约 1320 ms，不能太快；粒子极少或不用。
- 各站结构不同、风格与首屏统一（现代科技重工业风）；载体/入口融入环境，不用突兀黑牌子，不用廉价全息特效。
- 建模不糊弄：实体构件、近中远密度、退台悬挑开洞错落。不要树和草。
- 真实纹理非贴图：几何凹凸 + 材质光影，近看清晰；金属/玻璃/混凝土/石材/木材材质区分；伪光追光影。
- 不为手机妥协：桌面做满，手机分档兜底。只兼容新浏览器与 2021 年后手机。
- 兜底链 WebGPU → WebGL2 → 纯网页，逐级可用。
- 文案全走 `src/config/site.js`，不硬编码。
- 自由移动已取消，不要加回；站点穿行 + 门式过渡（按钮在门上→拉近→开门→穿门进五特色独立世界→反向返回）。
- 代码/注释/README 不挂 AI 工具署名，不提模型名/供应商。
- 不拿「比很多个人网站强」交差；达不到游戏级如实说明差距。

## 工作方式

- 先审计现状再动手；视觉成果尽早给用户真机看，用户反馈照单改、不为现有版本辩护、不加戏过度发挥。
- 反复打磨多轮：做完同机位截图逐站自查挑毛病再改，汇报轮次与每轮修正。
- 数字和状态先查证再报；没验到的如实说（真机帧率、真实 GPU 启动耗时）。
- 当前首要问题：场景同步构建阻塞主线程（软件渲染约 75 秒），先改分片异步构建 + 加载进度。

## 命令

```sh
sh local.sh npm ci          # 首次/依赖变化
sh local.sh npm run build   # 构建到 dist/
sh local.sh npm test        # 完整测试 + 截图
sh local.sh npm run preview # http://127.0.0.1:4173/
```

不要手改 `dist/`；不要直接用浏览器打开根目录模板；部署上传整个 `dist/`。

## 文件地图

- `src/config/site.js` 全部文案；`src/scene.js` 镜头/渲染；`src/architecture.js`、`src/harbour.js`、`src/island.js`、`src/rooms.js` 建模；`src/chambers.js`、`src/interior.js` 门后世界（未完成）；`src/irradiance.js` WebGPU 光照；`src/materials.js` 材质；`src/controls.js`、`src/travel.js` 输入与穿行；`pages/*.html` 模板；`scripts/` 构建与测试。
- 场景全程序化建模，无现成模型文件、无远程贴图。依赖：three 0.180、lucide、esbuild、sharp、playwright-core、subset-font、Noto Sans SC。
