import {
  ConfidenceRouter,
  isCandidate,
  isConsumable,
  isValidTransition,
} from '@alembic/core/knowledge';
import { expect, it } from 'vitest';

// 单个状态的合法性由 Lifecycle.test.ts 统一核对，这里检查置信度路由能否交给候选审核流程。
it('高置信度建议进入 staging，能从 pending 转入且仍有复核宽限期', async () => {
  const router = new ConfidenceRouter();
  // Create a minimal mock that satisfies ConfidenceRouter's usage
  const entry = {
    title: 'Use BD prefix for all custom classes',
    doClause: 'Always use BD prefix',
    source: 'author-metadata',
    reasoning: { confidence: 0.92, isValid: () => true },
    content: {
      hasContent: () => true,
      markdown:
        'Use BD prefix for all custom classes in Objective-C projects to maintain consistency',
      pattern: null,
      rationale: null,
      steps: [],
    },
    isValid: () => true,
    description: 'Test description',
    coreCode: 'code',
  };

  const result = await router.route(entry as never);
  expect(result.action).toBe('auto_approve');
  const { targetState } = result;
  expect(targetState).toBe('staging');
  if (targetState === undefined) {
    throw new Error('缺少置信度路由的目标状态');
  }
  expect(result.gracePeriod).toBeDefined();
  expect(result.gracePeriod).toBeGreaterThan(0);
  expect(isValidTransition('pending', targetState)).toBe(true);
  expect(isCandidate(targetState)).toBe(true);
  expect(isConsumable(targetState)).toBe(true);
});
