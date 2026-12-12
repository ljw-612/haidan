# 海胆喝水 · 桌面版

一个独立的 macOS 桌面小宠物：透明、置顶、可以拖到桌面任何位置；**关掉 DeepSeek Harness 也不会消失**。

![海胆桌面版提醒](docs/remind.png)

## 为什么会有这个版本

仓库根目录的海胆是一个 **DeepSeek Harness 插件**：它注册在 Harness 的 `shell.overlay` 里，本质上是 Harness 网页渲染进程中的一个 React/DOM 元素。它只能：

- 在 Harness 窗口的视口内拖动（坐标被限制在 `window.innerWidth / innerHeight`）；
- 在 Harness 关闭时随渲染进程一起消失。

桌面版则是一个**独立的 Electron 进程**：它有一个透明、无边框、置顶、覆盖整个工作区的窗口。海胆画在这个窗口里，所以可以拖到桌面任何位置；窗口除海胆、气泡按钮和设置面板外全部鼠标穿透，不会影响你在其他应用里工作。

## 直接使用

1. 双击 `dist/Haidan.app`。
2. 如果 macOS 提示“无法验证开发者”：右键点击 App → **打开**。这是本地构建、adhoc 签名的 App，未做 Apple 公证；只需首次确认。
3. 海胆会出现在屏幕右侧偏下的位置。按住海胆拖动即可；点下方水滴计数、右键海胆或悬停后点右上角小按钮打开设置。
4. 退出：点菜单栏的海胆图标 → **退出**，或在设置里点 **退出海胆**。

首次打开若没有其他状态，会有一段欢迎气泡。位置、间隔、暂停状态、今天的杯数和下次提醒时间都保存在 App 自己的 `localStorage` 里，关掉 DSH 再打开也不受影响。

## 行为

- 默认每 30 分钟提醒一次；可改为 15 / 30 / 45 / 60 / 90 分钟。
- 提醒时先蹦跳、快速挥刺约 8 秒，然后保持气泡；海胆安静下来陪你。
- 气泡正文是鼠标穿透的，只有「喝啦！」和「等会儿（5 分钟）」两个按钮接收点击。
- 一旦点「喝啦！」记录一杯并重置计时；点「等会儿」则 5 分钟后再提醒。
- 设置里可以暂停提醒、开启系统通知、预览提醒、复位位置或退出 App。
- 系统通知是可选开关；macOS 首次可能需要通知权限。
- 支持键盘：聚焦海胆后回车打开设置，方向键微调位置。
- 只有一个实例；重复打开会唤回已有海胆。

## 当前限制

- 目前只覆盖**主显示器**的工作区；多显示器/跨屏拖动还没有做。
- 提醒依赖 App 运行；从菜单栏退出后提醒停止。可以让它常驻，或后续加登录项。
- 构建目标为 macOS arm64；内置的是本机 DeepSeek Harness 安装里的 Electron 44.7.0 运行时，因此 App 体积约 288 MB。
- 不是 DSH 插件，不需要 DSH 运行；和仓库里的 DSH 插件可以同时使用，也可以只留桌面版。

## 截图

这些截图是 App 自己的 `capturePage` 渲染结果，背景是调试用的色块，不是 mock 页面：

| 空闲 | 提醒 | 设置 |
| --- | --- | --- |
| ![idle](docs/idle.png) | ![remind](docs/remind.png) | ![settings](docs/settings.png) |

| 欢迎 | 深色背景 |
| --- | --- |
| ![welcome](docs/welcome.png) | ![dark](docs/dark.png) |

## 源码结构

- `launcher.m`：**外层启动器**。一个很小的 Cocoa `NSTask` shim：双击 `dist/Haidan.app` 时，它直接启动内嵌的 Electron 后端，然后自己退出。因为本机构建复用了 DSH 的 Electron 运行时并做了 adhoc 签名，直接让 LaunchServices 启动这个 Electron bundle 会被拒绝；启动器绕开这一步，后端本身照常运行。
- `Contents/Resources/backend/Haidan.app`：真正的 Electron 后端（透明置顶窗口、托盘、计时和宠物 UI）。
- `main.js`：Electron 主进程。创建透明/置顶/屏幕工作区窗口，处理鼠标穿透 IPC、菜单栏托盘、系统通知和调试截图。
- `preload.js`：最小 `contextBridge`，只暴露 `setIgnore / notify / quit / onDemo`。
- `index.html` + `pet.css` + `pet.js`：海胆的 SVG 绘制、气泡、设置面板、拖拽、计时和 localStorage。
- `assets/trayTemplate*.png`：菜单栏模板图标。
- `assets/icon.icns`：App 图标。
- `dist/Haidan.app`：已经构建好的启动器 App，内部包含完整后端；不依赖本目录的 `node_modules`。

## 构建说明

当前 `dist/Haidan.app` 的外层是一个很小的 Cocoa 启动器（`launcher.m` 编译而来），内嵌的后端是用本机 DeepSeek Harness 中已有的 Electron 44.7.0 运行时复制的（只保留 Electron 框架、helper 和主可执行文件，移除了 Harness 的 `app.asar` 与 runtime），放入应用代码后做 adhoc 签名：

```sh
codesign --force --deep --sign - --preserve-metadata=entitlements dist/Haidan.app/Contents/Resources/backend/Haidan.app
codesign --force --sign - dist/Haidan.app
```

外层启动器只负责 `NSTask` 启动后端，本身不进入 Dock，也不加载 Harness 的任何 UI。日志在 `~/Library/Logs/Haidan/launcher.log` 和 `backend.log`。

如果要换 Electron 版本或在另一台 Mac 上从零构建，用 `desktop/package.json` 的源码入口安装 Electron，再用 `@electron/packager` 或 `electron-builder` 打包即可；业务代码不依赖任何 npm 运行时包。

调试截图入口：

```sh
dist/Haidan.app/Contents/Resources/backend/Haidan.app/Contents/MacOS/Haidan --capture=/tmp/pet.png --demo=remind --bg=sage --exit
```

调试截图和正常使用共用同一个后端单实例，运行前先退出正在运行的海胆。

如果从终端运行且当前 shell 设置了 `ELECTRON_RUN_AS_NODE=1`，先 `env -u ELECTRON_RUN_AS_NODE`，否则 Electron 会以 Node 模式启动。
