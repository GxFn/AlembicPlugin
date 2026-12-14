/** Vitest 测试环境设置 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll } from 'vitest';

process.env.NODE_ENV = 'test';

// Test isolation boundary: the Plugin repo is an excluded project, so Core's
// WorkspaceResolver ghost mode routes runtime data (alembic.db, projects.json,
// vector store) to <user home>/.asd/workspaces/<id>. Without a sandbox every
// vitest worker reads AND writes the developer's real ~/.asd ghost workspace —
// parallel workers corrupted that real DB (P3 plugin-train step 0 evidence;
// same defect class as the Train H MT-harness isolation finding). ALEMBIC_HOME
// takes precedence over HOME in Core's getUserHome(), so a per-worker temp dir
// keeps the whole registry + ghost-workspace chain inside the sandbox and
// gives each worker its own database.
const testHome = fs.mkdtempSync(path.join(os.tmpdir(), 'alembic-plugin-vitest-'));
process.env.ALEMBIC_HOME = testHome;
afterAll(() => {
  // 只清理由当前测试文件分配的目录，避免用例修改环境变量后误删别处。
  fs.rmSync(testHome, { force: true, recursive: true });
});

export default {};
