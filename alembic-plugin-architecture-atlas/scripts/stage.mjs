import { existsSync } from 'node:fs';
import { documentFor } from './compile.mjs';
import { save, topics } from './inventory.mjs';

const lines = topics.map((t) => {
  if (!existsSync(`maps/${t.id}.md`)) {
    return `- [ ] ${t.id} ${t.title}`;
  }
  try {
    const d = documentFor(t);
    const label = `- [x] ${d.id} ${d.title} · ${d.flow.length} 条关系 · ${d.edgeIds.length} 项直接引用 · ${d.checks.length} 个断言`;
    return label;
  } catch (e) {
    console.error(t.id, e.message);
    process.exitCode = 1;
    return `- [ ] ${t.id} 待复核`;
  }
});
save(
  'plans/topic-checks.md',
  `# 专题进度\n\n勾选表示文件、交接行与测试断言已绑定。浏览器回执单独验收。\n\n${lines.join('\n')}\n`,
);
console.log(`${lines.filter((s) => s.startsWith('- [x]')).length} / ${topics.length}`);
