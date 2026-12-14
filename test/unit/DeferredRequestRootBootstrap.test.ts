import { readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { useStdioHost } from '../support/stdioHost.js';

describe('deferred request-root MCP bootstrap', () => {
  const { createFixture, connectFromCache } = useStdioHost();

  test('starts from a cache-shaped cwd and resolves an explicit request root', async () => {
    const fixture = createFixture('explicit');
    const session = await connectFromCache(fixture);
    try {
      const listed = await session.client.listTools();
      expect(listed.tools.map((tool) => tool.name)).toContain('alembic_status');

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

  test('keeps transport alive when an omitted root requires a tool-level error', async () => {
    const fixture = createFixture('omitted');
    const session = await connectFromCache(fixture);
    try {
      const omitted = await session.client.callTool({
        name: 'alembic_status',
        arguments: {},
      });
      expect(omitted.structuredContent).toMatchObject({
        ok: false,
        status: 'project-root-required',
        error: { code: 'PROJECT_ROOT_REQUIRED' },
      });

      const explicit = await session.client.callTool({
        name: 'alembic_status',
        arguments: { projectRoot: fixture.projectRoot },
      });
      expect(explicit.structuredContent).toMatchObject({ ok: true });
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
