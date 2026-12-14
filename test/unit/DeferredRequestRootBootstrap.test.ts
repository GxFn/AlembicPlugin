import { readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { useStdioHost } from '../support/stdioHost.js';

describe('deferred request-root MCP bootstrap', () => {
  const { createFixture, connectFromCache } = useStdioHost();

  test('rejects a missing root in cache cwd, then accepts the explicit project in the same session', async () => {
    const fixture = createFixture('explicit');
    const session = await connectFromCache(fixture);
    try {
      const listed = await session.client.listTools();
      expect(listed.tools.map((tool) => tool.name)).toContain('alembic_status');

      // 同一个无可信默认根的进程必须先拒绝省略根，再接受显式根。
      const omitted = await session.client.callTool({
        name: 'alembic_status',
        arguments: {},
      });
      expect(omitted.structuredContent).toMatchObject({
        ok: false,
        status: 'project-root-required',
        error: { code: 'PROJECT_ROOT_REQUIRED' },
      });

      const result = await session.client.callTool({
        name: 'alembic_status',
        arguments: { aspect: 'runtime', projectRoot: fixture.projectRoot },
      });
      const structured = result.structuredContent as Record<string, unknown>;
      expect(structured.ok).toBe(true);
      expect(structured.project).toMatchObject({
        projectRoot: fixture.projectRoot,
        dataRoot: expect.any(String),
        databasePath: expect.any(String),
      });
      expect(structured.project).toHaveProperty('projectId');
      expect(JSON.stringify(structured.project)).not.toContain(fixture.cacheRoot);
      expect(readdirSync(fixture.cacheRoot)).toEqual([]);
    } finally {
      await session.client.close();
    }
  }, 20_000);

  test('uses a trusted host workspace root when the request omits projectRoot', async () => {
    const fixture = createFixture('host-workspace');
    const session = await connectFromCache(fixture, {
      CODEX_WORKSPACE_ROOT: fixture.projectRoot,
    });
    try {
      const result = await session.client.callTool({
        name: 'alembic_status',
        arguments: {},
      });
      expect(result.structuredContent).toMatchObject({
        ok: true,
        project: { projectRoot: fixture.projectRoot },
      });
    } finally {
      await session.client.close();
    }
  }, 20_000);
});
