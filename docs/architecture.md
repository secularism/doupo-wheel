# 万世轮回 · 玩法流程与架构

随机推进版基于 4.6.0「大千天域」（`e863d0d`，rev52），新局采用 rev53。网页是主要游玩入口，PWA 和 Android 复用网页，小程序通过 Session 接入单局规则。文末的历史审查以 `bc8b10b` 为对照。

## 单局流程

一世由多轮修炼组成。每轮修炼可以触发多次随机事件，每次提交才在回放记录里增加一条。排查事件触发时，先区分修炼次数、已提交的事件数和游戏内年月。

~~~mermaid
flowchart TD
  A[起点、两枚命格] --> B[出身、道路、志业]
  B --> C[前世因缘、时代事件、突破检查]
  C --> D{寿元已尽？}
  D -->|是| Z[终局报告与轮回簿]
  D -->|否| P[随机险劫]
  P -->|遇险身亡| J
  P -->|存活| E[回信与前事后续]
  E --> F{本轮可安排？}
  F -->|是| G[随机事务与支线]
  F -->|连续修炼中| H[周期事件与修炼]
  G -->|继续修行| H
  H --> I[时代节点、际遇、突破与归宿]
  I -->|继续| D
  G -->|结束| J{符合残魂条件？}
  I -->|结束| J
  J -->|否| Z
  J -->|是| K[残魂抉择]
  K -->|重生| D
  K -->|落幕| Z
  Z -->|选择一枚印记并确认转生| A
~~~

主流程由 [run.ts](../src/engine/run.ts) 的三个生成器串联。图中省略了部分提前结束路径。

- **run** 先执行 [prologue](../src/story/prologue.js)，再进入 journey。非自然死亡、境界索引至少为 7、未进入上界、未称帝且未退隐时，才会进入残魂分支。残魂重生继续本世。
- **journey** 依次处理出身、道路和志业。有传承时触发归山与召集，有前世回响时处理记忆。首次时间线与突破检查后进入 cultivate。
- **cultivate** 先查寿限，从第二轮修行起按种子抽取[险劫](../src/engine/peril.ts)，触发后间隔一轮。再处理回信、沙漠后续和[人生安排](../src/story/planning.js)。事务跨年时先处理时间线。之后按条件插入山门、志业、机缘与突破。[种族和境界](../src/engine/stats.ts)决定完整闭关跨度，下一个历史节点、限龄和自然寿限约束实际时长。魔兽修为已满但血脉尚未成熟时进入分段沉淀。修炼后再判断历史事件、个人剧情、突破和际遇。

## 六区开放条件

下表对应 `planningOptions(s)` 中进入随机池的条件。各区要求对应的区域状态尚未建立，年份采用游戏内纪年，区间含两端，`rank` 是内部境界索引。可从 `dist/demos/` 导入指定场景的测试存档复现。

| 区域 | 触发条件 | 剧情入口 |
| --- | --- | --- |
| 塔戈尔沙漠 | 第 2 年，身处沙漠，尚未拥有青莲地心火 | [desert.js](../src/story/desert.js) |
| 迦南内院 | 身处黑角域，或有外院、内院、磐门援手任一标记，或第 5–10 年且 rank ≥ 2 | [academy.js](../src/story/academy.js) |
| 云岚圣山 | 身处加玛，或第 0–9 年 | [jiama.js](../src/story/jiama.js) |
| 龙凰遗迹 | 身处兽域，或第 5–16 年，或 rank ≥ 3 | [beast-realm.js](../src/story/beast-realm.js) |
| 丹塔星域 | 身处中州，或第 8–18 年，或 rank ≥ 4 | [central.js](../src/story/central.js) |
| 大千天域 | 已进入上界、已称帝、rank ≥ 5 或年份 ≥ 10，满足任一项 | [upper-realm.js](../src/story/upper-realm.js) |

## 下一步如何结算

1. **生成事件**。例如 [planning.js](../src/story/planning.js) 生成 `plan` 时，会把耗时 20 日的「山河游历」放入候选池。剧情在 `yield` 处等待结果。
2. **按权重抽取**。网页 [app.ts](../src/web/app.ts) 和小程序 [Session.advanceRandom](../src/engine/session.ts) 共同调用 [randomStep](../src/engine/random-step.ts)。[Life.peek()](../src/engine/life.ts) 已按种子抽取并缓存一个结果。即使旧事件设置了 `choose`，也直接采用这一结果。仅有一个合法去向时按该结果结算，例如丹塔星域封闭。
3. **提交事件**。`Life.commit()` 将事件 ID 和索引写入 `trace`，更新纪事和角色状态，再恢复生成器。连续的同场景移动或战斗合并到一次点击中，战斗同时提交战果。每个内部步骤仍保留在回放中。旧存档通过 `choose(index)` 复现原有决定，后续新事件自动推进。
4. **保存与恢复**。网页的 `afterTurn()` 更新图鉴与轮回簿并调用持久化逻辑。[save.ts](../src/platform/save.ts) 保存规则版本、单局包、轮回簿和已见内容。[vault.ts](../src/platform/vault.ts) 管理档位与备份。读档按版本选择规则，用种子、印记、前世信息和 `trace` 逐步重演，校验事件 ID、索引及随机结果。
5. **跨世传承**。终局时网页累计世数与点数、解锁印记，保留最近八份报告。[heritage.ts](../src/engine/heritage.ts) 提取山门、弟子和继承人等信息。开启新局时 `fresh()` 取最近一份报告的回响与传承，连同玩家在终局总结中选定的印记交给当前版本的 Life。

## 按改动定位代码和验证入口

| 改动 | 先看哪些文件 | 验证 |
| --- | --- | --- |
| 安排选项与时间消耗 | story/planning.js、engine/calendar.ts、engine/run.ts | tests/planning.test.js、`npm run test:planning:web` |
| 驿书与祖巢 | data/letters.js、story/letters.js、data/den.js、story/den.js | `npm run test:letters:web`、`npm run test:den:web` |
| 区域探索与战斗 | data/*-atlas.ts、上表剧情入口、engine/skirmish.ts、engine/random-step.ts | 对应区域测试、`npm run test:combat:web` |
| 结局与传承 | engine/ending.ts、engine/heritage.ts、web/view-model.ts、web/app.ts | tests/endings.test.js、tests/house.test.js |
| 存档与回放 | engine/life.ts、platform/save.ts、platform/vault.ts、compat/ | tests/game.test.js、tests/vault.test.js、`npm run test:vault:web` |

从仓库根目录运行 `npm run check` 完成类型检查、Node 测试和构建。浏览器专项测试读取构建产物，需先构建再运行。新增试玩从 [samples.js](../src/data/samples.js) 登记，由 [demos.mjs](../scripts/demos.mjs) 生成可回放存档。

## 网页入口

[app.ts](../src/web/app.ts) 接收点击和键盘输入。[view-model.ts](../src/web/view-model.ts) 派生角色、事件和结局信息，[dashboard.tsx](../src/web/dashboard.tsx) 显示结果与下一步。[panels.tsx](../src/web/panels.tsx) 提供人物、纪事和轮回回顾，[vault-panel.tsx](../src/web/vault-panel.tsx) 管理存档。地图、战斗和药鼎交互组件已退出网页构建入口。

## 调用路径与边界

网页 `app.ts` 目前直接操作 `Life`。小程序经 `Session.view` 和 `advanceRandom` 获取可序列化的视图并提交轮次。`Life` 按种子和选择记录回放，`run.ts` 负责故事顺序，`effects.ts` 结算选项，`platform/save.ts` 选择规则版本，`vault.ts` 管理网页档位。网页和小程序尚未完全统一客户端接口。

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
