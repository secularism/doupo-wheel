# 素材台账

| 路径 | 用途 | 已知出处 | 权利状态 |
| --- | --- | --- | --- |
| scenes/central.svg、dark.svg、desert.svg、realm.svg、upper.svg、wild.svg | 网页六地背景，见 src/web/landscapes.js | 46e9fdb 入库 | 作者与原始授权待核实 |
| models/cauldron.json | src/render/cauldron.ts 生成药鼎，网页绘制与 OBJ 导出共用 | 46e9fdb 入库 | 作者与原始授权待核实 |
| src/mobile/icon-192.png、icon-512.png | PWA 图标 | 仓库历史文件 | 作者与原始授权待核实 |
| docs/screenshots/*.png | README 游戏画面 | 项目运行截图，react-map 两张为 Edge 桌面及手机视口 | 沿用画面中素材的权利限制 |

路径以 assets 为起点，src 和 docs 从仓库根目录起算。Git 首次提交只能证明入库历史。对外发布前另行确认原作、文字、人物、素材的改编与分发许可。未经确认不自行添加授权声明。

## 新增或替换

1. 在对应目录使用小写英文短横线命名。场景使用 SVG 或压缩图片，运行时模型沿用现有 JSON。新增格式先核对 scripts/build.mjs 的加载方式和离线打包。
2. 在 PR 增加台账记录，写清路径、作者、原始链接或创作工具、许可与署名要求、修改内容、资源大小、引用位置。生成素材记录工具和使用条件。提供授权凭据位置，不上传隐私材料。
3. 二进制源文件由一位成员负责编辑，先在 Issue 声明。大文件先商议 LFS 或外部版本管理，仓库保留可重建的导出说明。不要把未压缩工程目录、个人下载目录或整个 dist 提交。
4. 构建后检查离线加载、手机裁切、桌面清晰度和单文件体积变化。替换资源时核对旧引用，附前后截图。

- docs/screenshots/dashboard-phone.png 为 Edge 手机视口主界面截图。
- docs/screenshots/pixi-combat-phone.png 为 Edge 390 × 844 视口下试玩「峡口守卫」首拍。地形和单位使用项目内的程序绘图。
