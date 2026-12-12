# 海胆喝水提醒

一只海胆小宠物，现在有两种形态：

| 形态 | 在哪里 | 关掉 DeepSeek Harness 后 |
| --- | --- | --- |
| **桌面独立版** | `desktop/dist/Haidan.app` | 还在，独立进程，浮在桌面最上层 |
| **DSH 窗口插件** | Harness 窗口右侧偏下 | 消失（它运行在 Harness 的网页渲染进程里） |

如果你要的是“像 Codex 小宠物那样在桌面上到处跑”，用**桌面独立版**。

![桌面版提醒](desktop/docs/remind.png)

## 桌面独立版

双击 `desktop/dist/Haidan.app` 即可。它是独立的 Electron App：

- 透明、无边框、置顶，覆盖主显示器工作区；
- 海胆可以拖到桌面任意位置，位置持久化；
- 透明区域鼠标穿透，只有海胆、气泡按钮和设置面板接收点击；
- 默认每 30 分钟提醒；提醒时挥刺、蹦跳、弹出「该喝水啦～」气泡；
- 菜单栏有海胆图标，可以“现在提醒我 / 显示隐藏 / 退出”；
- 关掉 DSH 后海胆和计时都不受影响。

首次打开如果 macOS 提示无法验证开发者，右键 App → **打开** 即可（本地构建、adhoc 签名、未公证）。退出方式：菜单栏海胆图标 → 退出，或设置面板里的「退出海胆」。

详细说明、源码结构和构建方式见 [desktop/README.md](desktop/README.md)。

### 为什么它能离开 Harness 窗口？

因为它是**独立进程**：Electron 主进程创建一个透明置顶窗口，海胆只是这个窗口里的一小块画面。窗口覆盖整个屏幕，但通过 `setIgnoreMouseEvents` 把海胆/按钮/设置之外的区域变成鼠标穿透，所以既不会挡住其他 App，又能把海胆拖到任何地方。

## 为什么 DSH 插件只能在 Harness 窗口内？

仓库根目录的海胆是一个 **DSH Web UI 插件**：`client.js` 通过 `shell.overlay` 注册到 Harness 的网页 DOM 里，本质上是 Harness 渲染进程中的一个 `position: fixed` 元素。它的拖动坐标被限制在该网页的 `window.innerWidth / innerHeight` 里；Harness 关闭时渲染进程结束，DOM、计时器和海胆自然一起消失。

这不是参数没调对，而是插件形态本身的边界。想要跨应用、关掉 DSH 还在，就必须有独立的桌面进程——也就是上面的 `Haidan.app`。

## DSH 窗口插件

如果只想让海胆待在 Harness 窗口里，可以继续使用根目录的插件：

1. 打开 **Plugins** 页面，添加本地插件目录，选择本仓库根目录；
2. 插件行名：`@local/haidan-pet`；
3. 如果页面已经打开但没有立刻出现海胆，刷新一次页面。

它同样支持 30 分钟提醒、挥刺动画、气泡、拖动、喝水记录、设置和系统通知；位置与杯数保存在浏览器 `localStorage`（键名 `haidan-pet/v1`）。

## 共同功能

- **定时提醒**：默认 30 分钟，可选 15 / 30 / 45 / 60 / 90 分钟。
- **会动的海胆**：平时轻轻呼吸、偶尔眨眼，刺会慢慢摆动；提醒时蹦起来、快速挥刺、脸颊变亮，并冒出气泡。
- **喝水记录**：点「喝啦！」记一杯；点「等会儿」5 分钟后再提醒。
- **不打扰**：气泡正文鼠标穿透，只有「喝啦！」「等会儿」两个按钮接收点击。
- **设置**：点水滴计数、右键海胆或悬停后点右上角小按钮；可暂停提醒、开启系统通知、预览提醒、复位位置。
- **首次提示**：第一次打开会打招呼，并提示可以拖动和去哪里找设置。

## 目录

- `client.js`、`index.js`、`package.json`、`cordis.patch.yml`、`locale/`、`docs/`：DSH 窗口插件。
- `desktop/`：独立桌面版源码、图标、截图和构建产物 `desktop/dist/Haidan.app`。
- `resources/haidan.jpg`：最初参考图（实际是 PNG 格式，只是扩展名写成了 `.jpg`）。

## 开发

DSH 插件不需要构建；`client.js` 直接向 `shell.overlay` 注册。桌面版使用 Electron 源码入口 `desktop/main.js`，业务代码在 `desktop/pet.js` / `pet.css` / `index.html`，不依赖任何 npm 运行时包；桌面版已构建在 `desktop/dist/Haidan.app`，构建与调试说明见 [desktop/README.md](desktop/README.md)。

海胆形象以 `resources/haidan.jpg` 为参考，用 SVG 重绘，方便逐根刺做动画。

## 许可

Apache-2.0。
