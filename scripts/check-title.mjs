const title = process.env.PR_TITLE ?? process.argv[2] ?? '';
if (
  !/^(feat|fix|docs|test|refactor|perf|build|ci|chore|revert)(\([a-z][a-z0-9-]*\))?!?: \S.*$/u.test(
    title,
  ) ||
  title.length > 100
) {
  console.error('请使用 type(scope): 摘要，例如 feat(story): 增加迁徙分支，标题不超过 100 字符');
  process.exitCode = 1;
}
