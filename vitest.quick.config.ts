import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import base from './vitest.config.js';

// 日常修改先验证跨层交接。完整 npm test、覆盖率和 CI 始终使用原配置。
const include = [
  // 双宿主、工具入参和 19 份公开回包。
  'test/unit/ClaudeCodeHostRuntime.test.ts',
  'test/unit/CodexSkillGuidance.test.ts',
  'test/unit/McpToolSchemaHonesty.test.ts',
  'test/unit/FixErrorProjectionCrossTool.test.ts',
  // 真实 stdio、知识库只读路径和未初始化项目上的写入门禁。
  'test/e2e/ReadOnlyMcp.test.ts',
  'test/unit/StrictPublicFiveToolCompatibility.test.ts',
  'test/unit/ReadOnlyCodeGuardFingerprint.test.ts',
  // 确认计划、作业、提交、质量拒绝后重试与维护。
  'test/unit/PlanDrivenGenerationGate.test.ts',
  'test/unit/HostMcpServerPlanSelectionJobForwarding.test.ts',
  'test/integration/SubmitKnowledgeProduction.test.ts',
  'test/unit/FixFollowupPipelineAutoSyncQualityRetry.test.ts',
  'test/unit/EvolveFreshness.test.ts',
  'test/unit/RuntimePackFreshness.test.ts',
];

for (const file of include) {
  if (!existsSync(new URL(file, import.meta.url))) {
    throw new Error(`Missing plugin smoke test: ${file}`);
  }
}

// mergeConfig 会拼接 include 数组，导致快检再次匹配所有文件。
export default defineConfig({ ...base, test: { ...base.test, include } });
