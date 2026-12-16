# 海胆喝水 · 桌面版

一个透明、置顶、可拖动的 macOS 桌面小宠物。沿用上传图片中的身体、十根短刺、点状眼睛、嘴巴和配色，绿色背景已去掉。

## 启动与退出

```sh
npm install
npm start
```

也可以双击已构建的 `dist/Haidan-darwin-arm64/Haidan.app`。菜单栏海胆图标 →「退出」，或右键海胆 → 设置 →「退出海胆」。设置里的 × 只收起设置面板。

## 动作

- **待机**：轻轻浮动，每隔几秒眨眼，偶尔向两边小幅张望。
- **点击**：轻晃回应，连续点击可以重新触发。
- **拖起**：开始移动后轻微倾斜，松手后落稳。失去焦点或取消拖拽也会恢复。
- **提醒**：轻轻蹦动，旁边出现水滴；约 8 秒后恢复安静，气泡继续保留。
- **喝水**：点「喝啦！」后做两次小口喝水动作，再轻轻点头，回到待机。
- **暂停**：保持慢速待机。

动作没有增加四肢、装饰或新的五官。眼睛图层取自原素材，睁眼时与原透明 PNG 逐像素一致。遵循系统「减少动态效果」设置。隐藏应用后停止动作调度，恢复显示后继续。

![动作预览](docs/actions.gif)

喝水提醒、设置面板和原先的文案继续沿用：默认每 30 分钟，可选 15 / 30 / 45 / 60 / 90 分钟；「等会儿」延后 5 分钟。「试一下提醒」不会改杯数或正式计时。记录使用原来的 `haidan-desktop/v1`，位置、杯数、间隔和暂停状态会继续保留。

## 专注计时

右键海胆打开设置，或点菜单栏的「专注计时」。在「专注一会儿」选择 15 / 25 / 45 分钟（默认 25 分钟），点击「开始专注」。面板会收起，海胆下方显示剩余时间；点倒计时重新打开控制，可暂停、继续或提前结束。

- 计时中海胆保持更轻微的呼吸，不主动张望；点击和拖动仍可用。
- 暂停后剩余时间冻结；应用重启也能恢复运行或暂停的计时。
- 专注及暂停期间暂缓喝水提醒。到期后显示一次完成提示，可选系统通知；点击「休息一下」收起。
- 如果喝水已经到期，收起完成提示或提前结束后留 1 分钟间隔，再提醒喝水；原本尚未到期的提醒继续沿用原时间。
- 隐藏海胆不会停止计时，也不会因完成而强行显示隐藏的海胆。退出应用后不发通知；下次打开按保存的结束时间判断，已到期的会显示完成提示。

专注规则在 `src/shared/focus.mjs`，面板在 `src/renderer/focus-panel.mjs`。没有增加运行时依赖，沿用原来的本地存储键和海胆素材。

![专注计时](docs/focus.png)

## 目录

```text
desktop/
  src/
    main/                 Electron 窗口、托盘、IPC、截图
      index.cjs
      preload.cjs
      capture.cjs
    renderer/             原有喝水界面与交互
      index.html
      app.mjs
      focus-panel.mjs     专注面板
      styles.css
      pet/
        artwork.mjs       原图分层与透明命中轮廓
        outline.mjs       轮廓数据
        motion.mjs        动作切换、打断、定时器清理
        motion.css        海胆图层样式
        drag.mjs          拖拽与鼠标捕获
    shared/
      focus.mjs           专注计时、暂停、完成与提醒协调
      state.mjs           设置、杯数、日期与存储键
      i18n.mjs            中英文文案
  assets/
    urchin.png            原透明素材，保持不变
    pet/                  身体和左右眼图层
    icon.icns             应用图标
  scripts/                启动、构建、素材处理
  tests/                  Electron 实际交互与动作录制
  docs/                   应用截图和动作预览
  dist/                   本地构建产物，不提交
```

根目录的 `client.js`、`index.js`、`icon.svg` 等是独立的 DSH 插件入口。此次新增动作在桌面版中，插件继续保持现有行为。

## 开发与构建

```sh
npm test
npm run build
```

`npm start` 自动清除 `ELECTRON_RUN_AS_NODE`，避免终端环境把 Electron 当成 Node 启动。构建使用 npm 中的 Electron 和 `@electron/packager`，不依赖 Harness；按当前 Mac 架构输出 `dist/Haidan-darwin-arm64/Haidan.app` 或 `Haidan-darwin-x64/Haidan.app`，并执行本地 ad-hoc 签名验证。产物未做 Apple 公证。

`npm test` 在临时配置目录中启动真实 Electron，检查点击、拖拽、动作打断、喝水、预览、重启保存、透明区域穿透和系统减少动态效果；另有专注边界测试及 Electron 验收，检查暂停、恢复、到期、通知与喝水提醒的协调，不读取真实使用记录。

```sh
npm run capture-idle
npm run capture-remind
npm run capture-settings
npm run capture-focus
npm run capture-actions
```

截图命令直接写入 `docs/`；动作录制会输出临时帧清单的位置。使用 Pillow 合成预览：

```sh
python3 scripts/assemble-gallery.py /tmp/haidan-frames-xxxx/manifest.json docs/actions.gif
```

重新生成眼睛图层需要 Pillow 和 NumPy：`python3 scripts/prepare-pet.py`。正常启动不需要 Python。`scripts/legacy-launcher.m` 仅保留历史启动器源码，当前构建不使用。

当前仍只覆盖主显示器工作区；退出应用后提醒停止。
