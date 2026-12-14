import { readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { useStdioHost } from '../support/stdioHost.js';

describe('MCP stdio on an uninitialized project', () => {
  const { createFixture, connectFromCache } = useStdioHost();

  test('reports missing knowledge, rejects rescan and keeps job reads available', async () => {
    const fixture = createFixture('readonly-mcp');
    const { projectRoot } = fixture;
    const { client } = await connectFromCache(fixture);
    try {
      // listTools 让 SDK 按服务端的真实 outputSchema 验证后续三次回包。
      const { tools } = await client.listTools();
      expect(tools.map((tool) => tool.name)).toEqual(
        expect.arrayContaining(['alembic_search', 'alembic_job'])
      );
      const search = await client.callTool({
        name: 'alembic_search',
        arguments: { projectRoot, query: 'network timeout', mode: 'keyword' },
      });
      expect(search.isError).not.toBe(true);
      expect(search.structuredContent).toMatchObject({
        ok: true,
        status: 'degraded',
        items: [],
        diagnostics: expect.arrayContaining([
          expect.objectContaining({ code: 'knowledge-database-unavailable' }),
        ]),
      });

      const rescan = await client.callTool({
        name: 'alembic_job',
        arguments: { projectRoot, op: 'rescan' },
      });
      expect(rescan.isError).toBe(true);
      expect(rescan.structuredContent).toMatchObject({
        ok: false,
        status: 'blocked',
        error: { code: 'PROJECT_NOT_INITIALIZED' },
      });

      // 工具级拒绝不能关闭连接、创建任务或触发初始化。
      const status = await client.callTool({
        name: 'alembic_job',
        arguments: { projectRoot, op: 'status' },
      });
      expect(status.isError).not.toBe(true);
      expect(status.structuredContent).toMatchObject({ ok: true, jobs: [] });
    } finally {
      await client.close();
    }
    expect(readdirSync(projectRoot)).toEqual(['package.json']);
    expect(readdirSync(fixture.cacheRoot)).toEqual([]);
  });
});
