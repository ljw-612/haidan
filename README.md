# 海胆喝水提醒

一只透明、置顶、可拖动的海胆桌面宠物，默认每 30 分钟提醒喝水。

桌面版保持上传海胆的身体比例、短刺、五官与配色。新增了眨眼、轻晃、拖起与落稳、喝水与点头动作，沿用原来的喝水界面和设置。

![海胆动作](desktop/docs/actions.gif)

## 桌面版

从源码启动：

```sh
cd desktop
npm install
npm start
```

已构建的 Mac 应用在 `desktop/dist/Haidan-darwin-arm64/Haidan.app`，可以直接双击。按住海胆拖动；右键海胆、点下方水滴计数或悬停后点右上角按钮打开设置。退出使用菜单栏海胆图标 →「退出」，或设置 →「退出海胆」。

- **专注计时**：右键打开设置，选择 15 / 25 / 45 分钟开始；支持暂停、继续和提前结束，收起面板后显示倒计时。专注期间暂缓喝水提醒。
- 喝水间隔可选 15 / 30 / 45 / 60 / 90 分钟，支持延后 5 分钟、暂停、可选系统通知。
- 提醒时轻跳；点「喝啦！」记一杯并做喝水动作；预览提醒不影响正式记录。
- 透明区域鼠标穿透；位置、杯数和设置保存在本机。
- 动作遵循系统「减少动态效果」。关闭 Harness 不影响桌面版。

```sh
cd desktop
npm test
npm run build
```

源码按主进程、渲染界面、宠物动作和共享状态组织在 `desktop/src/`；启动、构建和素材脚本在 `desktop/scripts/`。详见 [桌面版说明](desktop/README.md)。

## DSH 窗口插件

根目录仍是 DeepSeek Harness 插件。在 Harness 的 Plugins 页面添加仓库根目录，插件名 `@local/haidan-pet`。插件运行在 Harness 窗口内，Harness 关闭时消失，数据存储键为 `haidan-pet/v1`。

插件入口 `client.js` / `index.js`、`package.json`、`cordis.patch.yml`、`locale/` 与 `icon.svg` 保持在根目录，以兼容 Harness 的本地插件加载方式。本次新动作针对独立桌面版，插件行为保持不变。

## 素材与许可

桌面海胆的透明原图是 `desktop/assets/urchin.png`，分层图在 `desktop/assets/pet/`。`resources/haidan.jpg` 保留最初参考文件。

Apache-2.0。
