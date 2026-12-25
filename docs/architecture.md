# 架构与协作审查

基线为 bc8b10b。以下记录区分基线、当前分支的改动和后续任务。检查范围为 Git 历史、GitHub main 与 PR 状态、源码导入关系、关键入口、构建与现有测试。未做逐行全库审计，也没有测行覆盖率。

## 单包决策与建模路径

当前采用单仓单 npm 包。Web 和 PWA 共用同一页面，小程序由同一构建流程另行打包。三者共用回放、规则和测试，暂时不需要独立发布引擎。保留 npm、esbuild 和 Node Test。等编辑器或独立客户端需要单独安装、发布、隔离依赖时再评估 workspaces。增加 3D 视图本身不要求拆包。

- engine/arena.ts 定义格子与攻击范围。render/arena.ts 将格子映射到屏幕或三维空间。三维以地图中心为原点，Y 向上，沿 XZ 排列。Web 使用屏幕投影。世界投影仅通过测试，尚无实时 3D 战场。
- 从 Session.view() 读取战斗动作 combatAction 和 index，再用 advance(round, index) 提交。模型拾取、键盘或触控都应映射到已有动作。画面帧率不推进战斗。
- render/cauldron.ts 根据药鼎截面生成网格与材质，Web 负责 Canvas 投影和交互。运行 npm run model:export 生成 dist/models/cauldron.obj 与同名 MTL，保存在同一目录，Blender 导入 Wavefront OBJ 时使用 Y 向上。导出为静态网格，不含动画、贴图或碰撞体。
- 当前版本号在 engine/revision.ts。engine/session-rules.ts 登记 rev40 起的单局版本，platform/save.ts 另外加载 rev36–39 的网页版旧规则。更新时保留原版快照及映射，更新章节名和夹具。

## 网页迁移范围

网页入口已从原 1,601 行 `app.js` 拆分为严格 TypeScript / React 模块，主控制器 `src/web/app.ts` 仅负责生命周期编排、回合流转与持久化接线：

- `web/view-model.ts`：派生主界面人物/进度/行动提示、终局报表与存档摘要（纯逻辑，可独立单测 `tests/view-model.test.js`）。
- `web/ending-card.ts`：生成 840×1080 终局人生卡片 Canvas 并封装文件/图片导出。
- `web/ux.ts`：管理 Toast、背景主题、倍速、图鉴存储（试玩态隔离）、弹窗开关与焦点陷阱。
- `web/panels.tsx` & `web/vault-panel.tsx`：用 React 接管 `#panelBody` 全部面板（人物、纪事、机缘、丹谱、天下、图鉴、碧落鼎、轮回、自动推进、六档位存档、试玩、终局与概率）。
- `web/choices.tsx`：统一承载普通选项、山河地图、药鼎炼丹（`vessel-canvas.tsx`）、战斗面板（`combat-panel.tsx`）和沙漠探索面板（`desert-panel.tsx`），关闭弹窗或切回合时同步卸载清理计时器与 PixiJS 渲染器。
- `web/battlefield.ts` & `web/combat-panel.tsx`：PixiJS 8 按需绘制战场地形、单位与 280ms 过渡特效（剑气、斗气冲击波、闪避残影、调息光环、蓄力预警）；SVG 保留预警脉冲与飘字，Canvas 不可用时自动降级。
- `web/desert-map.ts` & `web/desert-panel.tsx`：PixiJS 8 按需绘制塔戈尔沙漠地形、沙丘、绿洲、道路与高亮预览路线，相邻可达节点高亮显示，Canvas 不可用时自动降级 SVG。
- `web/academy-map.ts` & `web/academy-panel.tsx`：4.2 新增迦南学院内院 · 天焚炼气塔 PixiJS 8 探索地图（8 地标、火能与心炎抗性资源、SVG 降级）。
- `web/region-map.ts` & `web/region-panel.tsx`：4.3–4.6 抽离的通用 PixiJS 8 区域探索地图框架，驱动 **加玛·云岚圣山**（`jiama`）、**兽域·龙凰遗迹**（`beast`）、**中州·丹塔星域**（`central`）与 **大千世界·大千天域**（`upper`）四大主题区域（各 8 地标、独立资源/因果标志、键盘选路与 SVG 降级）。
- `engine/skirmish.ts` & `web/battlefield.ts`：覆盖全部 6 大战场的地形与多敌人协同 AI / 精英怪遭遇——`canyon`（赤砂峡谷）、`magma`（天焚塔底 · 炎蜥统领）、`cloud`（云岚之巅 · 云山）、`ruins`（造化圣殿 · 妖凰圣子）、`starfield`（三千星域 · 慕骨老人）、`abyss`（天邪王座 · 天魔帝影），支持 `flame`（异火莲华十字群伤）与 `guard`（斗气护铠减伤反震）动作；`getActiveBattle` 统一解析当前活跃战斗，`b.enemy` 保持同步指向首个存活敌人以兼容单敌旧测试。
- `data/episodes.ts`：11 个原著支线年份已配置化为强类型 `EpisodeSpec`，内置覆盖沙漠、内院、云岚、龙凰遗迹、丹塔星域与大千天域的跨事件 `causality` 钩子。
- 当前规则版本为 `rev52`（`4.6 · 大千天域`），已冻结 `src/compat/v36.js`–`v51.js` 与对应 `tests/fixtures/` 夹具，保证全部历史存档回放不变。
- `web/dashboard.tsx` & `web/valley.ts`：主界面仪表盘与山河图探索保持 React + PixiJS 8，寻路规则仍由 `engine/routes.ts` 提供。

核心引擎 `src/engine/*.ts`、存档适配 `src/platform/*.ts`、`src/data/episodes.ts` 与全部 6 大区域配置（`desert`/`academy`/`jiama`/`beast`/`central`/`upper`）已迁移为严格 TypeScript。此次不迁移小程序，也未切换 Android 容器；精细 2D 骨骼动画和实时 3D 场景留作后续阶段。

## 调用路径与边界

网页 `app.ts` 目前直接操作 `Life`。小程序经 `Session.view` 和 `advance` 获取可序列化的视图并提交轮次。`Life` 按种子和选择记录回放，`run.ts` 负责故事顺序，`effects.ts` 结算选项，`platform/save.ts` 选择规则版本，`vault.ts` 管理网页档位。网页和小程序尚未完全统一客户端接口。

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
- engine/types.ts 定义状态、选项、回放与存档契约。data/desert-atlas.ts 定义调查配置及地点类型，story/desert-survey.js 按配置顺序构造选项。顺序决定存档中的选择索引。
- strict 检查 src 下所有 TS、TSX。引擎会传递导入冻结的旧规则和未迁移的 JS，因此 JS 用文件级 @ts-check 逐个启用检查，现覆盖 data/samples.js 和 story/desert-survey.js。外部存档仍须运行时验证。
- 编辑器与格式化遵循 .prettierrc，修改文件可用 npx prettier --write 文件路径。不要顺便重排旧版兼容文件。业务规则只维护一份，Android 的容器和小程序平台接口各自适配。

## 自检与优先级

| 级别 | 基线证据 | 当前处置与验收标准 |
| --- | --- | --- |
| P1 | GitHub 查询 main 未保护，历史 PR 为 0。30 次提交里 7 次使用完全相同的营地标题 | 添加 PR 模板和检查。仍需管理员启用保护，并由另一人实际批准首次 PR |
| P1 | 规则号及历史引擎选择分散在 life.ts、session.ts、platform/save.ts。两人同时改事件顺序容易破坏回放 | 规则变动串行合并；本分支已统一共享版本映射。旧夹具需从网页和 Session 支持的对应入口复原 |
| P2 | 基线 app.js 共 1643 行，试玩列表分散在 app、build、demos | 入口已归一至 data/samples.js。后续按存档面板、试玩和场景调度拆分，保留键盘和刷新测试 |
| P2 | 按本地 import 图，data、engine、story 共 22 个模块存在回到自身的路径 | 将 world36 查询移到 engine/world-event.ts 后为 18 个，剩余在 story 内。优先抽取 battle 与 war 等模块的共享查询，避免跨模块顶层初始化 |
| P2 | 已有 15 个 Node 测试文件、场景脚本与历史夹具，但没有 CI 或类型检查 | 新增分层和试玩测试、严格检查试点、Windows 工作流。远端执行结果需看首次 PR。Edge 视口不能代替手机真机 |
| P2 | 构建试玩与测试共用 tests/school.js，小程序引用 web/wheel.js | 本分支已迁至 scripts/school.js 与 render/wheel.js |
| P2 | 素材已有模型与场景文件，未见统一权利清单或仓库许可证 | 增加台账。发布前核实来源、改编授权与署名，不擅自声明开源 |

## 变更规则

加剧情时先写一条可复现路径和失败路径。新增试玩在 data/samples.js 登记，再让 scripts/demos.mjs 生成实际可回放的存档。动规则前用旧代码保留夹具和快照，比较事件顺序、随机数消耗、选项索引和最终状态。只有必要时升级规则版本。规则升级同步网页和 Session，构建后用旧存档继续、新局重开和断点刷新验收。
