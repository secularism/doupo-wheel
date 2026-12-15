# 3.9 扩展说明

## 分层

- `src/engine` 负责确定性 Life、Session、世界快照、传承校验和存档。
- `src/story` 负责年份事件、地图探索、营地、天府急令、家书与古祠遗物。
- `src/web` 负责网页 UI、Canvas 转盘、地图、丹炉和导入导出。
- `src/mini` 是微信小程序页面，`scripts/mini.mjs` 打包 `Session` 与轮盘绘制。
- `android` 是最小 Java WebView 封装，构建前自动复制当前 `dist/index.html`。

## 接入新事件

在 `src/story` 编写生成器，用稳定事件 ID、至少两个有效选项和可显示结果。预览必须使用纯效果计算，不能改变状态。修改事件顺序或随机调用次数会影响回放，因此需在 `src/compat` 中保留版本规则，并补充种子回放测试。

## 跨端约定

每个客户端保存 `Life.pack()`。提交时调用 `Session.advance(round, index)`，随机轮省略 index，选择轮传入选项序号。返回值的 `selected` 用来对准动画。网页还负责轮回簿和历史兼容，移动端使用系统文件选择器，小程序使用 `wx.getStorageSync`。

## 素材

场景 SVG 位于 `assets/scenes`，碧落鼎截面模型位于 `assets/models/cauldron.json`。丹炉渲染为无外部依赖的 Canvas 软件网格，旋转操作时重新绘制。

## 已知限制

没有真机 Android 或微信环境验收。微信开发者工具只做 WXML、WXSS 编译和 Node 模拟接口验证。世界线目前重点覆盖四位配角，后续可继续扩展更多人物、可行走地图和真正的 3D 场景。

旧门字段 oldSect 与出身家族 house 分离。src/story/school.js 负责会盟与年份推演，src/engine/heritage.js 负责跨世数据和校验。构建先由 scripts/demos.mjs 生成样例，再将七份 JSON 嵌入 HTML。
