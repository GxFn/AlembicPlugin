import {
  CANDIDATE_STATES,
  CONSUMABLE_STATES,
  DEGRADED_STATES,
  isCandidate,
  isConsumable,
  isDegraded,
  isValidLifecycle,
  isValidTransition,
  Lifecycle,
} from '@alembic/core/knowledge';
import { describe, expect, it } from 'vitest';

// 固定插件消费的公开契约。期望值不从 Core 的实现表生成，新增状态必须明确审阅。
const transitions = {
  pending: ['staging', 'active', 'deprecated'],
  staging: ['pending', 'active'],
  active: ['evolving', 'decaying', 'deprecated'],
  evolving: ['staging', 'active', 'decaying'],
  decaying: ['active', 'deprecated'],
  deprecated: ['pending'],
};
const states = Object.keys(transitions) as Array<keyof typeof transitions>;

describe('Lifecycle — 知识状态与消费资格', () => {
  it('仅接受六个公开状态', () => {
    expect(Lifecycle).toEqual(Object.fromEntries(states.map((s) => [s.toUpperCase(), s])));
    for (const state of [...states, 'unknown', 'draft', 'archived']) {
      expect(isValidLifecycle(state), state).toBe(Object.hasOwn(transitions, state));
    }
  });

  it.each(states)('%s 的全部目标状态，包括原地转换', (from) => {
    // 同一行同时覆盖允许和拒绝的目标。失败时直接显示多出或缺少的边。
    const targets = states.filter((to) => isValidTransition(from, to));
    expect(targets).toEqual(transitions[from]);
  });

  it('候选、可消费和退化集合与公开谓词一致', () => {
    const groups = [
      [CANDIDATE_STATES, isCandidate, ['pending', 'staging']],
      [CONSUMABLE_STATES, isConsumable, ['staging', 'active', 'evolving']],
      [DEGRADED_STATES, isDegraded, ['decaying']],
    ] as const;
    for (const [declared, predicate, expected] of groups) {
      expect([...declared].sort()).toEqual([...expected].sort());
      expect(states.filter((state) => predicate(state))).toEqual(expected);
    }
  });
});
