# 水城个人网站

> 接手先读 [HANDOFF.md](HANDOFF.md)：项目未完成、处于打磨中途，本 README 的「操作」「场景与验证」两节部分过时（自由漫游已取消、植被已移除、门过渡与 WebGPU 未写），与 HANDOFF 冲突时以 HANDOFF 为准。

主页是一座连续的微缩水城。场景里只有导视和入口，正文保存在五个独立静态页面里。内容页不用 WebGL，也不下载场景模块。没有 WebGL 2 时，主页显示构建出的静态图，顶部导航和底部站号仍可直接进入内容页。

## 构建与运行

使用 Linux x64、Node.js 24、npm。在项目根目录运行；`local.sh` 将缓存、临时文件和测试浏览器保留在 `.local/`。

```sh
sh local.sh npm ci              # 仅首次安装或依赖变化时需要
sh local.sh npm run build       # 生成 HTML、脚本、样式、字体和场景图
sh local.sh npm test            # 检查 dist/，更新 screenshots/world/
sh local.sh npm run preview     # 默认 http://127.0.0.1:4173/
```

也可用 `sh local.sh npm run dev` 构建一次并启动预览，不监听文件。端口被占用时使用 `PORT=4174 sh local.sh npm run preview`。不要直接用浏览器打开根目录模板。部署时上传整个 `dist/`，保留目录、字体和许可，静态服务器应正确返回模块脚本、WebP 和 WOFF2。构建使用无头浏览器生成主图和五张页头，软件渲染耗时较长。

## 修改内容

1. 编辑 `src/config/site.js`。`name`、`thought`、`wordmark`、`intro`、`year`、`status` 控制个人信息和首屏。上线前替换 `url`（完整地址并以 `/` 结尾）、`email`、`social` 中的示例链接。
2. `nav` 改入口短标题，`headings` 改各页标题，`stations` 改场景地名。保持六个键名、顺序、数量不变，编号与空间坐标按同一顺序对应。正文可自由增删条目，不必改坐标、模型、着色器或相机。
3. 项目改 `projects`。`category` 自动生成筛选项，`desc` 为摘要，`detail` 和 `tags` 放在弹窗；`cover` 是不含扩展名的本地封面键，可复用现有图案，自定义图案在 `scripts/prints.js` 维护。每张封面填写 `alt`。关于页改 `about`、`skills` 和 `location`，经历改 `experience`，笔记改 `notes`（`date` 使用 `YYYY.MM`，`body` 每个字符串一段），联系改 `contact`、`form`、`email` 和 `social`。表单只做浏览器本地校验，不存储、不发信；邮件链接会打开本机邮件程序。
4. 要改 HTML 结构，公共外壳在 `index.html`，世界和首屏在 `pages/world.html` 与 `pages/home.html`，内容页公共布局在 `pages/content.html`。各页使用下面的同名模板，项目弹窗另见 `pages/dialog.html`。列表渲染和转义在 `scripts/template.js`，浏览器交互在 `src/app.js`。
5. 更换强调色只需修改 `src/styles.css` 首个 `:root` 内的 `--accent`，使用对比度足够的六位十六进制颜色。UI、图标和场景主题读取同一变量，石材、木材、玻璃和草木保留各自的固有色。修改后重新构建和测试，不直接改 `dist/`。

| 世界定位 | 模板 | 独立页面 |
| --- | --- | --- |
| `/#home` | `pages/home.html` | 主页 |
| `/#work` | `pages/work.html` | `/work.html` |
| `/#about` | `pages/about.html` | `/about.html` |
| `/#journey` | `pages/journey.html` | `/journey.html` |
| `/#notes` | `pages/notes.html` | `/notes.html` |
| `/#contact` | `pages/contact.html` | `/contact.html` |

站号和俯瞰点定位到世界内的站位，站内浅色标记和顶部导航打开正文。“返回世界”回到对应站位，浏览器后退返回原历史记录。漫游跨区时替换当前定位，不为每一步创建历史记录。

## 操作

- 左键拖动或单指拖动平移，右键或 Shift 拖动环视。方向工具可切换单指/左键拖动的模式。双指缩放和环视，滚轮或 `+`、`-` 调整视野。
- `WASD` 或方向键移动，左 Shift 加速。漫游是限高悬浮相机，可跨水面；根据两岸地形调节高度，静态建筑由碰撞树阻挡，不是可攀爬楼梯或进入每间室内的步行模拟。
- `1` 到 `6`、底部站号或 `PageUp` / `PageDown` 切换。地图工具进入俯瞰，拖动旋转，点击编号前往。定位按钮或 `Esc` 回到最近站位；在俯瞰时 `Esc` 先关闭地图。
- 点击水面或波纹工具激起波纹。轻点悬灯施加冲量，点灯工具逐站记录本次世界加载期间的亮灯状态。可暂停环境动画；系统减少动态效果时直接切换站位。

## 场景与验证

`src/scene.js` 负责镜头、镜面水体、渲染和资源释放；`src/controls.js` 与 `src/walk.js` 管理输入及碰撞。`src/architecture.js`、`src/rooms.js`、`src/island.js` 构建同一座岛和分区建筑。`src/landscape.js` 生成草丛、风动与阻尼摆件；`src/materials.js` 实现程序化材质、方向遮蔽、反射探针和阴影。反射和间接光为近似，静态遮蔽和探针不逐帧重烘焙。

桌面档使用最高 2.5 倍像素比、约 560 万像素上限、每区 256 像素立方体探针。小屏粗指针设备降低探针、阴影、草丛密度和反射分辨率，依据持续帧耗时调整缓冲尺寸，保留同一套建筑、动效和操作。模拟视口不代表真实设备的持续帧率。

测试在 `scripts/check.js` 启动。`scripts/detail-check.js` 检查画面、入口命中区域、内容页及拼图；`scripts/play-check.js` 检查漫游、触摸、灯光、水纹、近景和物理；`scripts/travel-check.js` 覆盖动态模式、浏览器导航及无 WebGL 降级。新截图分别位于 `screenshots/world/desktop/`、`screenshots/world/mobile/`。每个目录下 `entries.jpg` 是入口，`architecture.jpg` 是纯场景，`closeups.jpg` 是近景，`world.jpg` 是全景和漫游，`pages.jpg` 是正文与展开状态。不要与旧目录中的历史图片混用。
