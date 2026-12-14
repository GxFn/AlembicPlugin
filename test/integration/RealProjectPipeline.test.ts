import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DimensionCopy } from '@alembic/core/dimensions';
import { initFrameworkEnhancements } from '@alembic/core/enhancement';
import { LanguageService } from '@alembic/core/shared';
import { analyzeFile } from '@alembic/core/test-fixtures';
import { describe, expect, it } from 'vitest';
import { type ProjectExpectation, projects } from '../fixtures/projectExpectations.js';
import { analyzeSample, extensionCounts, inspectProject } from '../support/inspectProject.js';
import { summarizeAstFiles } from '../support/summarizeAstFiles.js';

const checkout = (name: string) => path.resolve(import.meta.dirname, '../../..', name);

function checkProfile(profile: ReturnType<typeof LanguageService.detectProfile>, language: string) {
  expect(profile.primary).toBe(language);
  expect(Array.isArray(profile.secondary)).toBe(true);
  expect(typeof profile.isMultiLang).toBe('boolean');
  const dims = [
    { id: 'code-standard', label: '代码规范', guide: 'default guide' },
    { id: 'architecture', label: '架构模式', guide: 'default guide' },
    { id: 'project-profile', label: '项目特征', guide: 'default guide' },
  ];
  expect(() => DimensionCopy.applyMulti(dims, profile.primary, profile.secondary)).not.toThrow();
}

async function checkProject(root: string, expected: ProjectExpectation) {
  // 同一份快照检查发现、语言、AST、增强和生成条件。不同项目不共享注册表和文件。
  const { language, ast, enhancement, bootstrap } = expected;
  const sample = await inspectProject(root, 5000, ast || bootstrap ? 500 : 0);
  expect(sample.discoverer).toBe(expected.discoverer);
  expect(sample.targets).toBeGreaterThanOrEqual(1);
  expect(sample.names.length).toBeGreaterThanOrEqual(expected.minFiles);
  expect(sample.graph).toBeDefined();
  if (!language) {
    return;
  }

  if (expected.isMultiLang !== undefined) {
    const counts = extensionCounts(sample.names.slice(0, 2000));
    expect(LanguageService.detectPrimary(counts)).toBe(language);
    const profile = LanguageService.detectProfile(counts);
    expect(profile.isMultiLang).toBe(expected.isMultiLang);
    checkProfile(profile, language);
  }

  if (enhancement) {
    const counts = extensionCounts(sample.names.slice(0, 1000));
    expect(LanguageService.detectPrimary(counts)).toBe(language);
    // Python 等发现器不一定给出框架。只有增强包独立校验使用原有提示。
    const registry = await initFrameworkEnhancements();
    const frameworks = sample.frameworks.length ? sample.frameworks : enhancement.hints;
    const packs = registry.resolve(language, frameworks);
    expect(packs.map((p) => p.id)).toEqual(expect.arrayContaining(enhancement.packs));
    for (const pack of packs) {
      const dims = pack.getExtraDimensions();
      expect(Array.isArray(dims)).toBe(true);
      for (const dim of dims) {
        expect(dim.id).toBeDefined();
        expect(dim.label).toBeDefined();
      }
      expect(Array.isArray(pack.getGuardRules())).toBe(true);
    }
  }

  // 同一批可读文件只解析一次。生成用例还需独立核验推断语言与实际增强包。
  const result = bootstrap ? await analyzeSample(sample) : undefined;
  if (result && bootstrap) {
    expect(sample.files.length).toBeGreaterThanOrEqual(expected.minFiles);
    expect(result.language).toBe(language);
    checkProfile(result.profile, language);
    expect(result.packs.map((p) => p.id)).toEqual(expect.arrayContaining(bootstrap.packs));
    if (bootstrap.minClasses === null) {
      expect(result.summary.classes).toHaveLength(0);
    } else {
      expect(result.summary.classes.length).toBeGreaterThanOrEqual(bootstrap.minClasses);
    }
  }
  if (ast) {
    const summary = result?.summary ?? summarizeAstFiles(sample.files, language);
    expect(summary.fileCount).toBeGreaterThanOrEqual(ast.minFiles);
    expect(summary.classes.length).toBeGreaterThanOrEqual(ast.minClasses);
    expect(summary.patternStats).toBeTypeOf('object');
  }
}

describe('Project discovery and bootstrap', () => {
  // 无外部 checkout 的 CI 仍执行一次完整扫描，使用真实的 Node 发现器与解析器。
  it('checks a local TypeScript project from discovery through AST and language profile', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'plugin-node-project-'));
    try {
      fs.mkdirSync(path.join(root, 'src'));
      fs.writeFileSync(
        path.join(root, 'package.json'),
        JSON.stringify({ name: 'local-app', main: 'src/index.ts' })
      );
      fs.writeFileSync(
        path.join(root, 'src/index.ts'),
        'export class Client { timeout = 3000; }\n'
      );
      await checkProject(root, {
        discoverer: 'node',
        minFiles: 1,
        language: 'typescript',
        isMultiLang: false,
        ast: { minFiles: 1, minClasses: 1 },
        bootstrap: { minClasses: 1, packs: [] },
      });
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  for (const [name, expected] of Object.entries(projects)) {
    const root = checkout(name);
    it.skipIf(!fs.existsSync(root))(name, () => checkProject(root, expected), 120_000);
  }
});

// 计时和截断需要独立的输入预算，不复用上面的热结果。
describe('Project limits', () => {
  for (const name of ['Alamofire', 'nest']) {
    const root = checkout(name);
    it.skipIf(!fs.existsSync(root))(
      `${name} cold bootstrap within 10 seconds`,
      async () => {
        const start = performance.now();
        await analyzeSample(await inspectProject(root, 500, 500));
        expect(performance.now() - start).toBeLessThan(10_000);
      },
      15_000
    );
  }
  const swift = checkout('SwiftFormat');
  it.skipIf(!fs.existsSync(swift))(
    'SwiftFormat AST within 30 seconds',
    async () => {
      const { files } = await inspectProject(swift, 500, 500);
      expect(files.length).toBeGreaterThanOrEqual(50);
      const start = performance.now();
      const summary = summarizeAstFiles(files, 'swift');
      expect(performance.now() - start).toBeLessThan(30_000);
      expect(summary).toBeDefined();
    },
    60_000
  );
  const discourse = checkout('discourse');
  it.skipIf(!fs.existsSync(discourse))(
    'discourse respects both discovery and content limits',
    async () => {
      const sample = await inspectProject(discourse, 500, 200);
      expect(sample.names).toHaveLength(500);
      expect(sample.files).toHaveLength(200);
      await analyzeSample(sample);
    },
    60_000
  );
});

function firstSource(root: string, extension: string, depth: number): string {
  function visit(dir: string, remaining: number): string | undefined {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || ['vendor', 'node_modules'].includes(entry.name)) {
        continue;
      }
      const file = path.join(dir, entry.name);
      if (entry.isFile() && entry.name.endsWith(extension)) {
        return file;
      }
      if (entry.isDirectory() && remaining > 0) {
        const match = visit(file, remaining - 1);
        if (match) {
          return match;
        }
      }
    }
    return undefined;
  }
  const file = visit(root, depth);
  if (!file) {
    throw new Error(`Missing ${extension} sample in ${path.basename(root)}`);
  }
  return fs.readFileSync(file, 'utf8');
}

describe('Parser and enhancement boundaries', () => {
  const discourse = checkout('discourse');
  it.skipIf(!fs.existsSync(discourse))('discourse has no Ruby AST adapter', () => {
    expect(analyzeFile(firstSource(discourse, '.rb', 5), 'ruby')).toBeNull();
  });
  const vue = checkout('vue-element-admin');
  it.skipIf(!fs.existsSync(vue))('extracts a Vue script', async () => {
    const registry = await initFrameworkEnhancements();
    const [pack] = registry.resolve('javascript', ['vue']);
    expect(pack).toBeDefined();
    const result = pack.preprocessFile(firstSource(vue, '.vue', 6), '.vue');
    expect(result?.content).toBeTypeOf('string');
    expect(result?.lang).toBeDefined();
  });
  it('distinguishes language-only Swift from Rust and Ruby projects without a framework', async () => {
    const registry = await initFrameworkEnhancements();
    expect(registry.resolve('swift', []).map((pack) => pack.id)).toEqual(['swift-ios']);
    expect(registry.resolve('rust', [])).toHaveLength(0);
    expect(registry.resolve('ruby', [])).toHaveLength(0);
  });
});
