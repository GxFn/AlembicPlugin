import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, vi } from 'vitest';

// ALEMBIC_HOME 隔离用户注册表，仍需为 Bootstrap 指定项目根。否则仓库保护会让
// 多个套件共用临时目录中的 alembic-dev/alembic.db，规则写入也可能误指向源码目录。
let projectRoot: string;
beforeAll(() => {
  projectRoot = mkdtempSync(join(tmpdir(), 'alembic-bootstrap-fixture-'));
  writeFileSync(join(projectRoot, 'package.json'), JSON.stringify({ name: 'bootstrap-fixture' }));
  vi.stubEnv('ALEMBIC_PROJECT_DIR', projectRoot);
});

afterAll(() => {
  vi.unstubAllEnvs();
  if (projectRoot) {
    rmSync(projectRoot, { recursive: true, force: true });
  }
});

export async function createTestBootstrap() {
  const { Bootstrap } = await import('../../lib/bootstrap.js');
  const bootstrap = new Bootstrap({ env: 'test' });
  const components = await bootstrap.initialize();
  return { bootstrap, components, projectRoot };
}

export default {
  createTestBootstrap,
};
