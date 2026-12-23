# 两人协作指南

## 从任务到合并

1. 一件事开一个 Issue，写玩家问题、验收步骤、受影响模块、负责人和审查人。朋友可以负责剧情和素材，你负责引擎和界面，下一项任务可以轮换。谁写代码，另一位就负责复核。
2. 从最新 main 拉短分支，一项任务一个分支。两人并行默认不用长期 develop 分支。功能用 feat/，修复用 fix/，文档、重构和维护用 docs/、refactor/、chore/。一个分支只由一个人负责推送。
3. 若两项任务都要改存档规则、app.js 或公共数据结构，先约定输入输出和合并顺序。先合公共接口与用例，再分别接入。避免把功能、格式化和素材替换塞在同一 PR。
4. 开 Draft PR 提前暴露接口变化。准备好后补测试证据并请求另一位开发者审查。处理阻断意见、重新运行检查，再由另一人批准。合并建议用 Squash and merge，用 PR 标题作为主线提交标题。合并后删除已合并的任务分支。

~~~sh
git status -sb
git fetch origin
git switch -c feat/desert-well origin/main
npm ci
npm run dev
~~~

提交前检查 git diff 和 git diff --cached。只暂存本次工作文件。以下示例由分支作者在完成修改后执行。

~~~sh
npm run check
git add src/story/desert-survey.js tests/desert-survey.test.js CHANGELOG.md
git diff --cached --check
git commit -m "feat(desert): 允许在古井补水并记录行程"
git push -u origin feat/desert-well
~~~

分支落后时先保存本地工作，再执行 git fetch origin 和 git merge origin/main。冲突按文件核对双方意图，解决后暂存并 git merge --continue，重跑相关用例。无法判断就 git merge --abort，找原作者确认。禁止强推共享历史。锁文件冲突先合依赖声明再由 npm 生成，旧存档样本不可直接用新输出覆盖。两条剧情分支同时升规则号时，后合者必须基于已合并规则重新冻结并重测。

## 提交与审查

采用 Conventional Commits，标题写 type(scope): 动作与结果。scope 可省略，破坏性变更在冒号前加 ! 并在正文说明迁移与回退。标题最多 100 字符。类型支持 feat、fix、docs、test、refactor、perf、build、ci、chore、revert。正文说明原因和验证。PR 正文可用 Closes #编号 关联真实 Issue。不要使用无意义的 update 或连续重复同一标题。

本地可执行 node scripts/check-title.mjs "fix(save): 保留旧局规则版本"。CI 校验 PR 标题，分支内每个 commit 由作者和审查人检查。建议一次提交只表达一个可回退的意图。

| 优先级 | 示例 | 处理 |
| --- | --- | --- |
| P0 | 吞档、无法启动、泄露凭据 | 停止合并，已上线则先恢复可用版本 |
| P1 | 回合卡死、奖励重复、旧档回放偏移 | 修复并加回归用例后复审 |
| P2 | 模块耦合、复用和自动化缺口 | 当前修复或登记后续任务和负责人 |
| P3 | 命名、措辞、非阻断建议 | 作者酌情处理 |

审查人先按 PR 的复现步骤试玩，再读差异与测试。检查边界、资源扣减、保存恢复、移动端、素材许可。意见标注级别、文件、触发条件与预期。CI 绿灯不代替人工审查。

## GitHub 管理员一次性配置

以下是建议设置，提交本文件不会自动修改仓库权限。邀请朋友使用独立账号并授予 Write。在 Settings → Rules → Rulesets 建立针对 main 的 Active 规则，要求 PR、至少 1 人批准、后续修改使旧批准失效、解决全部讨论、禁止强推和删除。等 Quality 工作流首次成功后，从 GitHub 列出的检查中选 verify 设为必需。不要把尚未上报的检查设为必需。仓库计划不支持时，由两人约定手动执行并保留审查记录。

## 测试、文档与发布

- Node 推荐 24，最低 22.18。npm run check 执行类型检查、Node 用例和构建。Windows 安装 Edge 后运行 npm run test:scenes。只修改局部时可运行 node --test tests/den.test.js 等专项。
- 改剧情至少覆盖成功、代价或失败、前置条件和同一存档恢复。修 bug 必须能说明旧版怎么失败。UI 提供桌面或手机截图和键盘操作结果。文档更新核对链接和命令。
- 玩家变化写 CHANGELOG.md；入口和启动变更同步 README.md；架构决策更新 docs/architecture.md；授权记录在 assets/README.md。每个 PR 由作者维护对应文件。
- 发布由两人指定一人操作。核对版本、锁文件、规则号、旧档及目标平台测试，将未发布条目归档，在 main 的已验证提交上打版本标签。出现回归用 revert PR 撤销问题提交；若已写出新存档，先保留读档能力和备份，避免回退后无法读取。
