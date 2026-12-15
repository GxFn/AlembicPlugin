import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openAlembicDatabase } from '@alembic/core/database';
import { pathGuard } from '@alembic/core/io';
import { expect, it } from 'vitest';
import AuditLogger from '../../lib/infrastructure/audit/AuditLogger.js';
import AuditStore from '../../lib/infrastructure/audit/AuditStore.js';

it('keeps audit writes and reads local across interleaved project opens and reopens', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plugin-audit-'));
  const open = (name: string) => {
    const projectRoot = path.join(dir, name);
    fs.mkdirSync(projectRoot, { recursive: true });
    pathGuard.configure({ projectRoot, knowledgeBaseDir: 'Alembic' });
    return openAlembicDatabase({ path: path.join(projectRoot, '.asd', 'alembic.db') });
  };
  try {
    for (const [first, second] of [
      ['a', 'b'],
      ['b', 'a'],
    ]) {
      const a = await open(first);
      try {
        const b = await open(second);
        try {
          expect(a.sqlite.name).not.toBe(b.sqlite.name);
          // 两个库都打开后才构造第一个项目的审计组件，覆盖 Bootstrap 的单参数入口。
          const left = new AuditStore(a.connection);
          const right = new AuditStore(b.connection);
          await new AuditLogger(left).log({ requestId: first, actor: first, action: 'verify' });
          await new AuditLogger(right).log({
            requestId: `${second}-right`,
            actor: second,
            action: 'verify',
          });
          expect(left.findByRequestId(first)?.actor).toBe(first);
          expect(right.findByRequestId(first)).toBeUndefined();
          expect(left.query({ actor: second })).toEqual([]);
          expect(right.query({ actor: first })).toEqual([]);
        } finally {
          b.close();
        }
        expect(new AuditStore(a.connection).findByRequestId(first)?.actor).toBe(first);
      } finally {
        a.close();
      }
    }
    for (const id of ['a', 'b']) {
      const db = await open(id);
      try {
        const store = new AuditStore(db.connection, db.connection.getDrizzle());
        expect(
          store
            .query()
            .map((row) => row.id)
            .sort()
        ).toEqual([id, `${id}-right`]);
      } finally {
        db.close();
      }
    }
  } finally {
    pathGuard._reset();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
