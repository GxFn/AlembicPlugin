import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
export const sha = (data) => createHash('sha256').update(data).digest('hex');
export const read = (f) => readFileSync(f, 'utf8');
export const source = (f) => read(`../${f}`);
export const save = (f, data) =>
  writeFileSync(f, typeof data === 'string' ? data : `${JSON.stringify(data, null, 2)}\n`);
export const git = (...args) => execFileSync('git', ['-C', '..', ...args], { encoding: 'utf8' }).trim();
export const topics = read('plans/topics.txt')
  .trim()
  .split('\n')
  .map((s) => {
    const [id, group, title, question] = s.split('|');
    return { id, group, title, question };
  });
export function inventory() {
  // 主仓只枚举版本控制内的产品材料。两个插件仓各自枚举，Core 保留 gitlink 身份。
  const paths = git('ls-files', '-z', '--recurse-submodules')
    .split('\0')
    .filter(
      (p) => p && !p.startsWith('alembic-plugin-architecture-atlas/') && !p.startsWith('vendor/'),
    );
  return paths.sort().map((path) => {
    const data = readFileSync(`../${path}`);
    return {
      path,
      sha: sha(data),
      size: data.length,
      kind: path.startsWith('test/')
        ? '测试'
        : path.startsWith('lib/')
          ? '实现'
          : path.split('/')[0].includes('.')
            ? '仓库'
            : path.split('/')[0],
    };
  });
}
if (import.meta.main) {
  // 只能在完成行为复核后显式迁移，日常检查不得自动更新。
  const date = process.argv[3];
  if (process.argv[2] !== '--reviewed' || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    throw new Error('完成复核后传入 --reviewed YYYY-MM-DD');
  }
  const state = git('status', '--porcelain', '--', '.', ':(exclude)alembic-plugin-architecture-atlas');
  if (state) {
    throw new Error('来源含未提交变更，暂不改写已审阅基线');
  }
  const files = inventory();
  const v = JSON.parse(source('package.json')).version;
  const stats = Object.groupBy(files, (f) => f.kind);
  save('plans/baseline.json', {
    version: v,
    commit: git('rev-parse', 'HEAD'),
    date,
    initialStatus: state,
    submodules: git(
      'ls-tree',
      'HEAD',
      'plugins/alembic-codex',
      'plugins/alembic-claude-code',
      'vendor/AlembicCore',
    ).split('\n'),
    counts: Object.fromEntries(Object.entries(stats).map(([k, arr]) => [k, arr.length])),
  });
  save('plans/inventory.json', files);
  save(
    'plans/PLAN.md',
    `# 规划与首次盘点\n\n${date} · ${v} · ${git('rev-parse', 'HEAD')} · 起始工作树干净。共 ${files.length} 个受控文件，含 ${files.filter((f) => f.path.endsWith('.ts')).length} 个 TypeScript 文件。见 [逐文件基线](inventory.json) 与 [子模块记录](baseline.json)。按两套宿主资产枚举。Core 只检验包边界，排除 vendor 内部、安装目录、生成制品及图谱自身。\n\n优先做 02、11，浏览器对照后展开。每个专题分别审阅交接关系、文件引用、失败条件和测试。L0 场景 → L1 架构 → L2 流程和对象 → L3 导入 → L4 符号与恢复 → L5 证据。\n\n|编号|分类|专题|核对问题|\n|---|---|---|---|\n${topics.map((t) => `|${Object.values(t).join('|')}|`).join('\n')}\n`,
  );
  save(
    'plans/progress.md',
    `# 逐文档进度\n\n${topics.map((t) => `- [ ] ${t.id} ${t.title} · 待核对`).join('\n')}\n`,
  );
  console.log(read('plans/baseline.json'));
}
