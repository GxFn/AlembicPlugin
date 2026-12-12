// 一次性只读盘点。绝不 import、启动或改动运行包。只保留散列、版本和公开工具名。

import { homedir } from 'node:os';
import { join } from 'node:path';
import ts from 'typescript';
import { read, save, sha } from './inventory.mjs';

const dir = join(
  homedir(),
  '.codex/plugins/cache/gxfn/alembic/0.3.0/.runtime/runtime-install/node_modules/alembic-runtime',
);
function inspect(root, installed) {
  const pkg = JSON.parse(read(`${root}/package.json`));
  const info = JSON.parse(
    read(root + (installed ? '/.alembic-runtime-boundary.json' : '/dist/.build-manifest.json')),
  );
  const names = new Set(),
    references = [];
  const parts = installed
    ? ['mcp/tools', 'policy/ToolPolicy', 'mcp/host/tool-visibility', 'context/RuntimeContext']
    : ['mcp/tools', 'mcp/host/local-tool-catalog', 'mcp/host/tool-catalog'];
  for (const part of parts) {
    const file = `dist/lib/host-runtime/${part}.js`,
      body = read(`${root}/${file}`);
    const sf = ts.createSourceFile(file, body, ts.ScriptTarget.Latest, true);
    function visit(n) {
      if (
        ts.isVariableDeclaration(n) &&
        ['TOOLS', 'LOCAL_TOOLS'].includes(n.name.getText(sf)) &&
        ts.isArrayLiteralExpression(n.initializer)
      ) {
        for (const item of n.initializer.elements) {
          if (ts.isObjectLiteralExpression(item)) {
            const name = item.properties.find((p) => p.name?.getText(sf) === 'name')?.initializer?.text;
            if (name) {
              names.add(name);
            }
          }
        }
      }
      ts.forEachChild(n, visit);
    }
    visit(sf);
    references.push({
      file,
      hash: sha(body),
      anchors: body
        .split('\n')
        .flatMap((s, i) =>
          /tier: 'admin'|DEFAULT_MCP_TIER =|<= maxTier|alembic_knowledge_lifecycle|new Map\(\[\.\.\.LOCAL_TOOLS/.test(
            s,
          )
            ? [[i + 1, s.trim().slice(0, 100)]]
            : [],
        ),
    });
  }
  return {
    version: pkg.version,
    commit: info.pluginCommit || null,
    core: info.coreCommit,
    declaredDistHash: info.distContentHash,
    entryHash: sha(read(`${root}/dist/bin/host-mcp.js`)),
    names: [...names].sort(),
    references,
  };
}
save('plans/artifacts.json', {
  date: '2026-12-12',
  dist: inspect('..', false),
  cache: inspect(dir, true),
});
