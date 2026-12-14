import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const sourceImportAliases = new Map([
  // The #codex import key is an identifier (kept per the SN5 files/dirs-only
  // scope); its source directory moved to lib/runtime in the SN5 rename.
  ['host-runtime', 'host-runtime'],
  ['infra', 'infrastructure'],
  ['inject', 'injection'],
  ['recipe-pipeline', 'recipe-pipeline'],
  ['service', 'service'],
  ['shared', 'shared'],
  ['types', 'types'],
]);

function resolveSourcePackageImport(source: string): string | null {
  const match = /^#([^/]+)\/(.+)$/.exec(source);
  if (!match) {
    return null;
  }
  const [, alias, subpath] = match;
  const directory = sourceImportAliases.get(alias);
  if (!directory) {
    return null;
  }
  const sourceSubpath = subpath.replace(/\.js$/, '.ts');
  return fileURLToPath(new URL(`./lib/${directory}/${sourceSubpath}`, import.meta.url));
}

export default defineConfig({
  plugins: [
    {
      name: 'alembic-source-package-imports',
      enforce: 'pre',
      resolveId(source) {
        return resolveSourcePackageImport(source);
      },
    },
  ],
  resolve: {
    conditions: ['alembic-dev'],
  },
  test: {
    include: ['test/**/*.test.ts'],
    globals: true,
    // Git、SQLite、图引擎和 stdio 子进程共享主机资源，避免并发启动挤占超时窗口。
    maxWorkers: 2,
    // 缺少外部样例要显式跳过，禁止提前 return 被当作通过。
    expect: { requireAssertions: true },
    testTimeout: 30000,
    hookTimeout: 30000,
    teardownTimeout: 10000,
    setupFiles: ['test/setup.ts'],
    coverage: {
      include: ['lib/**/*.ts'],
      exclude: ['lib/**/index.ts', 'lib/bootstrap.ts'],
      thresholds: {
        branches: 75,
        functions: 75,
        lines: 80,
        statements: 80,
      },
    },
  },
});
