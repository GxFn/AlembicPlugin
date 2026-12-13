import { readdirSync, readFileSync } from 'node:fs';
import { sha } from './inventory.mjs';
export const sizes = [
  [1280, 720],
  [1440, 900],
  [865, 900],
  [390, 844],
];
export const pageKey = (w, h) => `${w}x${h}`;
// 内容、演示和测试条件同属回执的身份。排除时间戳与回执自身。
export function readerHash() {
  const input = ['src', 'maps']
    .flatMap((dir) => readdirSync(dir).map((f) => `${dir}/${f}`))
    .concat([
      'plans/topics.txt',
      'plans/baseline.json',
      'plans/inventory.json',
      'plans/static.json',
      'plans/observed.json',
      'plans/artifacts.json',
      'package-lock.json',
      ...[
        'build',
        'compile',
        'content',
        'privacy',
        'browser',
        'identity',
        'operations',
        'routes',
        'walks',
        'test-walks',
        'test-ledger',
        'test-reading',
        'portable',
      ].map((s) => `scripts/${s}.mjs`),
    ]);
  return sha(
    input
      .sort()
      .map((p) => `${p} ${sha(readFileSync(p))}`)
      .join('\n'),
  );
}
