import fs from 'node:fs';
import path from 'node:path';
import { initFrameworkEnhancements } from '@alembic/core/enhancement';
import { LanguageService } from '@alembic/core/shared';
import { getDiscovererRegistry, resetDiscovererRegistry } from '@alembic/core/test-fixtures';
import { type AstFixtureFile, summarizeAstFiles } from './summarizeAstFiles.js';

export function extensionCounts(names: string[]) {
  const counts: Record<string, number> = {};
  for (const name of names) {
    const ext = path.extname(name).slice(1) || 'unknown';
    counts[ext] = (counts[ext] ?? 0) + 1;
  }
  return counts;
}

// 每次调用都重新获取真实发现器，数据仅在当前项目的测试内共享。名称统计不要求文件可读，
// 语法分析只采集可读内容，两个上限分别计算，避免一个视图改变另一个视图的样本。
export async function inspectProject(root: string, nameLimit: number, contentLimit: number) {
  resetDiscovererRegistry();
  const discoverer = await getDiscovererRegistry().detect(root);
  await discoverer.load(root);
  const targets = await discoverer.listTargets();
  const names: string[] = [];
  const files: (AstFixtureFile & { name: string })[] = [];
  const seen = new Set<string>();
  for (const target of targets) {
    for (const file of await discoverer.getTargetFiles(target)) {
      const filename = typeof file === 'string' ? file : file.path;
      if (seen.has(filename)) {
        continue;
      }
      seen.add(filename);
      const name =
        typeof file === 'string' ? path.basename(filename) : file.name || path.basename(filename);
      if (names.length < nameLimit) {
        names.push(name);
      }
      if (files.length < contentLimit) {
        try {
          files.push({
            name,
            relativePath:
              typeof file === 'object' && file.relativePath
                ? file.relativePath
                : path.basename(filename),
            content: fs.readFileSync(filename, 'utf8'),
          });
        } catch (err: unknown) {
          // 外部 checkout 可能包含已删除或不可读的目标。保留诊断，文件数门槛照常执行。
          console.warn('[project sample] unreadable file', filename, err);
        }
      }
      if (names.length >= nameLimit && files.length >= contentLimit) {
        break;
      }
    }
    if (names.length >= nameLimit && files.length >= contentLimit) {
      break;
    }
  }
  const graph = await discoverer.getDependencyGraph();
  const frameworks = targets.flatMap((t) =>
    typeof t === 'object' && t.framework ? [t.framework] : []
  );
  return { discoverer: discoverer.id, targets: targets.length, names, files, graph, frameworks };
}

export type ProjectSample = Awaited<ReturnType<typeof inspectProject>>;

// 冷启动实际命中哪些增强包，只看发现器给出的框架，不注入测试的框架提示。
export async function analyzeSample(sample: ProjectSample) {
  const counts = extensionCounts(sample.files.map((f) => f.name));
  const language = LanguageService.detectPrimary(counts);
  const summary = summarizeAstFiles(sample.files, language);
  const registry = await initFrameworkEnhancements();
  const packs = registry.resolve(language, sample.frameworks);
  return { language, profile: LanguageService.detectProfile(counts), summary, packs };
}
