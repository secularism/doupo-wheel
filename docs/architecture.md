# 架构与协作审查

基线为 bc8b10b。以下记录区分基线、当前分支的改动和后续任务。检查范围为 Git 历史、GitHub main 与 PR 状态、源码导入关系、关键入口、构建与现有测试。未做逐行全库审计，也没有测行覆盖率。

## 单包决策与建模路径

当前采用单仓单 npm 包。Web 和 PWA 共用同一页面，小程序由同一构建流程另行打包。三者共用回放、规则和测试，暂时不需要独立发布引擎。保留 npm、esbuild 和 Node Test。等编辑器或独立客户端需要单独安装、发布、隔离依赖时再评估 workspaces。增加 3D 视图本身不要求拆包。

- engine/arena.ts 定义格子与攻击范围。render/arena.ts 将格子映射到屏幕或三维空间。三维以地图中心为原点，Y 向上，沿 XZ 排列。Web 使用屏幕投影。世界投影仅通过测试，尚无实时 3D 战场。
- 从 Session.view() 读取战斗动作 combatAction 和 index，再用 advance(round, index) 提交。模型拾取、键盘或触控都应映射到已有动作。画面帧率不推进战斗。
- render/cauldron.ts 根据药鼎截面生成网格与材质，Web 负责 Canvas 投影和交互。运行 npm run model:export 生成 dist/models/cauldron.obj 与同名 MTL，保存在同一目录，Blender 导入 Wavefront OBJ 时使用 Y 向上。导出为静态网格，不含动画、贴图或碰撞体。
- 当前版本号在 engine/revision.ts。engine/session-rules.js 登记 rev40 起的单局版本，platform/save.js 另外加载 rev36–39 的网页版旧规则。更新时保留原版快照及映射，更新章节名和夹具。

## 网页迁移范围

app.js 将现有选项和状态转换为展示数据，choices.tsx 使用 React 管理普通选项、路途、位置与人物摘要，确认时继续调用原 choose 回调。关闭或切换回合时卸载组件，清除计时器，销毁 PixiJS 场景。valley.ts 通过 CanvasRenderer 按需绘制地图，初始化不可用时使用 terrain.ts 的 SVG。寻路规则仍由 engine/routes.ts 提供。浏览器测试见 tests/planning-browser.mjs。

- dashboard.tsx 接收展示数据，渲染身份、进度、标签、章节、反馈和行动提示。app.js 保留当前回合、快捷键和存档操作。React 不持有游戏规则状态。
- engine/calendar.ts 管理纪年，engine/skirmish.ts 定义战斗快照与操作。web/battlefield.ts 读取投影和前后快照，用 PixiJS 画地形、单位与移动。combat-scene.js 仍管理按钮和 SVG 预警、受击反馈。首帧成功前显示 SVG 后备图。关闭弹窗或切换回合时清理动画帧及渲染器。用 npm run test:combat:web 验证中途恢复、降级与领奖。
- data/exploration.ts 存放游历地标和奇遇选项。修改坐标与奖励后运行 node --test tests/routes.test.js。story/explore.js 负责触发、过滤与结算。选项顺序影响旧存档回放。

沙漠调查、药鼎、存档面板和主页面工具栏仍有独立的原生界面代码。此次不迁移小程序，也未切换 Android 容器。

## 调用路径与边界

网页 app.js 目前直接操作 Life。小程序经 Session.view 和 advance 获取可序列化的视图并提交轮次。Life 按种子和选择记录回放，run.js 负责故事顺序，effects.js 结算选项，platform/save.js 选择规则版本，vault.js 管理网页档位。网页和小程序尚未完全统一客户端接口。

| 层 | 负责什么 | 允许依赖 |
| --- | --- | --- |
| src/data | 事件表、文案、数值、试玩入口 | 同层数据 |
| src/engine | 时间、数值、世界状态、结算、单局接口 | 数据和引擎。run、life、effects、index 暂可导入剧情，session-rules 可选历史引擎 |
| src/story | 条件、选项、分支和事件编排 | 数据、引擎与其他剧情，不操作 DOM 或存储 |
| src/platform | 存档、恢复、历史版本选择 | 引擎和只读兼容版本 |
| src/web、src/mini、src/mobile | 输入、渲染、端能力、离线缓存 | 通过业务接口取值，概率与奖励由规则层决定 |
| src/compat | 已发布规则快照 | 冻结，不跟随常规重构 |

[分层测试](../tests/architecture.test.js) 用 TypeScript 语法树检查 data、engine、story、render、mini 中的静态 import、再导出与字符串字面量动态导入。它不检查所有运行时调用，也不禁止所有剧情层内部循环。

## 语言决策

- 新业务模块优先采用严格 TypeScript，ESM，文件 kebab-case，类型 PascalCase，函数和变量 camelCase，常量 UPPER_SNAKE_CASE。使用清楚的英文标识符和中文玩家文案。沿用现有稳定存档字段及事件 ID。
- Node 直接运行源码与测试，使用能擦除的类型语法、显式 .ts 扩展名和 import type。避免 enum、参数属性和运行时命名空间。浏览器、小程序仍由 esbuild 打包，tsc 只检查类型。
- 旧 JS 按模块加入 JSDoc 和 checkJs，迁移前后用相同种子对比。当前 strict 包含 src 下的 TS、TSX 文件以及 samples.js。自动暂停策略已迁移，旧 JS 调用点没有全部类型检查。下一步按事件选项、结算效果、Session 视图和存档格式的顺序增加契约。外部存档仍须运行时验证。
- 编辑器与格式化遵循 .prettierrc，修改文件可用 npx prettier --write 文件路径。不要顺便重排旧版兼容文件。业务规则只维护一份，Android 的容器和小程序平台接口各自适配。

## 自检与优先级

| 级别 | 基线证据 | 当前处置与验收标准 |
| --- | --- | --- |
| P1 | GitHub 查询 main 未保护，历史 PR 为 0。30 次提交里 7 次使用完全相同的营地标题 | 添加 PR 模板和检查。仍需管理员启用保护，并由另一人实际批准首次 PR |
| P1 | 规则号及历史引擎选择分散在 life.js、session.js、platform/save.js。两人同时改事件顺序容易破坏回放 | 规则变动串行合并；本分支已统一共享版本映射。旧夹具需从网页和 Session 支持的对应入口复原 |
| P2 | 基线 app.js 共 1643 行，试玩列表分散在 app、build、demos | 入口已归一至 data/samples.js。后续按存档面板、试玩和场景调度拆分，保留键盘和刷新测试 |
| P2 | 按本地 import 图，data、engine、story 共 22 个模块存在回到自身的路径 | 将 world36 查询移到 engine/world-event.js 后为 18 个，剩余在 story 内。优先抽取 battle 与 war 等模块的共享查询，避免跨模块顶层初始化 |
| P2 | 已有 15 个 Node 测试文件、场景脚本与历史夹具，但没有 CI 或类型检查 | 新增分层和试玩测试、严格检查试点、Windows 工作流。远端执行结果需看首次 PR。Edge 视口不能代替手机真机 |
| P2 | 构建试玩与测试共用 tests/school.js，小程序引用 web/wheel.js | 本分支已迁至 scripts/school.js 与 render/wheel.js |
| P2 | 素材已有模型与场景文件，未见统一权利清单或仓库许可证 | 增加台账。发布前核实来源、改编授权与署名，不擅自声明开源 |

## 变更规则

加剧情时先写一条可复现路径和失败路径。新增试玩在 data/samples.js 登记，再让 scripts/demos.mjs 生成实际可回放的存档。动规则前用旧代码保留夹具和快照，比较事件顺序、随机数消耗、选项索引和最终状态。只有必要时升级规则版本。规则升级同步网页和 Session，构建后用旧存档继续、新局重开和断点刷新验收。
