import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { build } from 'esbuild';
import { afterAll, beforeAll } from 'vitest';

const packageRoot = resolve(import.meta.dirname, '../..');
// 每个测试套件独立构建真实 stdio 入口。缓存形状、请求项目和用户数据只存在于临时目录。
export function useStdioHost() {
  const temporaryRoots: string[] = [];
  let subprocessEntry = '';

  beforeAll(async () => {
    const buildRoot = temporaryDirectory(join(packageRoot, 'scratch'), 'request-root-bootstrap-');
    subprocessEntry = join(buildRoot, 'host-mcp.mjs');
    await build({
      bundle: true,
      entryPoints: [join(packageRoot, 'bin', 'host-mcp.ts')],
      format: 'esm',
      outfile: subprocessEntry,
      packages: 'external',
      platform: 'node',
      sourcemap: false,
      target: 'node26',
    });
  });

  afterAll(() => {
    for (const root of temporaryRoots.splice(0)) {
      rmSync(root, { force: true, recursive: true });
    }
  });

  function createFixture(name: string) {
    const root = temporaryDirectory(tmpdir(), `alembic-deferred-root-${name}-`);
    const cacheRoot = join(root, '.codex', 'plugins', 'cache', 'gxfn', 'alembic', '0.3.0');
    const projectRoot = join(root, 'request-project');
    const alembicHome = join(root, 'alembic-home');
    mkdirSync(cacheRoot, { recursive: true });
    mkdirSync(projectRoot, { recursive: true });
    mkdirSync(alembicHome, { recursive: true });
    writeFileSync(join(projectRoot, 'package.json'), JSON.stringify({ name }));
    return { alembicHome, cacheRoot, projectRoot };
  }

  async function connectFromCache(
    fixture: ReturnType<typeof createFixture>,
    envOverrides: Record<string, string> = {}
  ) {
    const stderr: string[] = [];
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [subprocessEntry],
      cwd: fixture.cacheRoot,
      env: { ...buildChildEnv(fixture), ...envOverrides },
      stderr: 'pipe',
    });
    transport.stderr?.on('data', (chunk) => stderr.push(String(chunk)));
    const client = new Client({ name: 'deferred-request-root-test', version: '0.0.0' });
    try {
      await client.connect(transport);
      return { client, stderr };
    } catch (err: unknown) {
      await client.close().catch(() => undefined);
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`${message}\nchild stderr:\n${stderr.join('')}`);
    }
  }

  function buildChildEnv(fixture: ReturnType<typeof createFixture>): Record<string, string> {
    const excluded = new Set([
      'ALEMBIC_PROJECT_DIR',
      'CLAUDE_PROJECT_DIR',
      'CODEX_WORKSPACE_DIR',
      'CODEX_WORKSPACE_ROOT',
      'INIT_CWD',
      'PWD',
    ]);
    const inherited = Object.fromEntries(
      Object.entries(process.env).filter(
        (entry): entry is [string, string] => entry[1] !== undefined && !excluded.has(entry[0])
      )
    );
    return {
      ...inherited,
      ALEMBIC_CODEX_MCP_MODE: '1',
      ALEMBIC_CODEX_PLUGIN_ROOT: fixture.cacheRoot,
      ALEMBIC_HOME: fixture.alembicHome,
      ALEMBIC_MCP_MODE: '1',
      ALEMBIC_PLUGIN_HOST: 'codex',
      ALEMBIC_RUNTIME_MODE: 'plugin',
      INIT_CWD: fixture.cacheRoot,
      PWD: fixture.cacheRoot,
    };
  }

  function temporaryDirectory(parent: string, prefix: string): string {
    mkdirSync(parent, { recursive: true });
    const root = mkdtempSync(join(parent, prefix));
    temporaryRoots.push(root);
    return root;
  }

  return { createFixture, connectFromCache };
}
