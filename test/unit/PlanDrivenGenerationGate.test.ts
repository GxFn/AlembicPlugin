import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type AlembicDatabaseRuntime, openAlembicDatabase } from '@alembic/core/database';
import { KnowledgeEntry } from '@alembic/core/knowledge';
import { applyPlanSelection, type PlanSelection } from '@alembic/core/plans';
import {
  type AlembicRepositoryBundle,
  createAlembicRepositories,
} from '@alembic/core/repositories';
import { WorkspaceResolver } from '@alembic/core/workspace';
import { describe, expect, onTestFinished, test } from 'vitest';
import {
  generateForHostAgent,
  getActiveSession,
} from '../../lib/host-runtime/mcp/handlers/host-agent/generate.js';
import { routePlanTool } from '../../lib/host-runtime/mcp/handlers/tool-router.js';
import type { McpContext } from '../../lib/host-runtime/mcp/handlers/types.js';
import { runHostAgentColdStartWorkflow } from '../../lib/recipe-pipeline/generate/cold-start.js';
import { runHostAgentKnowledgeRescanWorkflow } from '../../lib/recipe-pipeline/generate/knowledge-rescan.js';
import {
  acquirePlanGenerationLease,
  type PlanGenerationGateReady,
  type PlanGenerationStage,
  type PlanSelectionInput,
  resolvePlanGenerationGate,
} from '../../lib/recipe-pipeline/plan/plan-generation-gate.js';
import { GenerateInput, RescanInput } from '../../lib/shared/schemas/mcp-tools.js';

interface ToolResponse extends Record<string, unknown> {
  data?: Record<string, unknown>;
  errorCode?: string;
  message?: string;
  success: boolean;
}

let projectRoot: string;
let runtime: AlembicDatabaseRuntime;
let repositories: AlembicRepositoryBundle;

const silentLogger = {
  info() {},
  warn() {},
};

describe('Plan-driven generation gate', () => {
  test('blocks bootstrap before cleanup when no confirmed Plan exists', async () => {
    await openFixture();
    // 直接穿过插件导出的真实适配器，一并验证入口可加载和未确认计划的短路。
    expect(getActiveSession).toBeTypeOf('function');
    // @ts-expect-error 故意从适配器送入缺少 planSelection 的请求，验证清理前的拒绝。
    const result = (await generateForHostAgent(createContext(), {
      rebuild: true,
    })) as ToolResponse;

    expect(result).toMatchObject({
      success: false,
      errorCode: 'PLAN_REQUIRED',
    });
    expect(result.data).toMatchObject({
      needsUserInput: true,
      planGate: expect.objectContaining({ status: 'blocked', generationStage: 'coldStart' }),
    });
    expect(fs.existsSync(path.join(projectRoot, '.asd', '.trash'))).toBe(false);
  });

  test('confirmed Plan drives bootstrap testMode without fullReset', async () => {
    await openFixture();
    const { dimensionId, planSelection } = await confirmPlan({
      dimensionStage: 'coldStart',
      modulePath: 'src/api',
    });

    const result = (await runHostAgentColdStartWorkflow(createContext(), {
      dimensions: [dimensionId],
      planSelection: GenerateInput.shape.planSelection.parse(planSelection),
      scaleOverride: { maxFiles: 6, contentMaxLines: 12, totalRecipeBudget: 1 },
      testMode: true,
    })) as ToolResponse;

    expect(result.success).toBe(true);
    expect(result.data?.planGate).toMatchObject({
      cleanupPolicy: 'none',
      generationStage: 'coldStart',
      moduleScope: ['src/api'],
      selectedDimensions: [dimensionId],
      testMode: true,
    });
    expect(asRecord(result.data?.planGate)).not.toHaveProperty('coverageGaps');
    expect(result.data).not.toHaveProperty('planState');
    expect(result.data?.testMode).toMatchObject({
      enabled: true,
      dimensions: [dimensionId],
    });
    const bootstrapBriefing = readFullBriefingFromResponse(result);
    expect(bootstrapBriefing.hostAgentAnalysis).toStrictEqual(bootstrapBriefing.ideAgentAnalysis);
    expect(asRecord(bootstrapBriefing.meta).hostAgentAnalysis).toStrictEqual(
      asRecord(bootstrapBriefing.meta).ideAgentAnalysis
    );
    expect(bootstrapBriefing.projectContextCreationGuide).toMatchObject({
      source: 'RG-5-project-context-anchored-creation',
      stage: 'bootstrap',
      confirmedPlanBoundary: {
        generationStage: 'coldStart',
        moduleScope: ['src/api'],
        testMode: true,
      },
    });
    expect(actionTools(asArray(bootstrapBriefing.recipeCreationNextActions))).toEqual(
      expect.arrayContaining([
        'alembic_recipe_map',
        'alembic_graph',
        'alembic_search',
        'alembic_prime',
        'alembic_submit_knowledge',
      ])
    );
    expect(asRecord(result.data?.cleanup)).toMatchObject({
      clearedTables: 0,
      deletedRecipes: 0,
      trash: null,
    });
    expect(fs.existsSync(path.join(projectRoot, '.asd', '.trash'))).toBe(false);
  });

  test('non-test Plan gate ignores caller dimensions, moduleScope, and scaleOverride', async () => {
    await openFixture();
    const { dimensionId, planSelection } = await confirmPlan({
      dimensionStage: 'moduleMining',
      moduleBindings: ['src/api', 'src/data'],
      modulePath: 'src/api',
      plannedModulePaths: ['src/api', 'src/data'],
    });

    const gate = await resolvePlanGenerationGate(
      createContext(),
      {
        dimensions: ['caller-dimension'],
        generationStage: 'moduleMining',
        moduleScope: ['src/rogue'],
        planSelection,
        scaleOverride: { maxFiles: 1, contentMaxLines: 1, totalRecipeBudget: 1 },
        testMode: false,
      },
      { defaultStage: 'moduleMining', toolName: 'alembic_rescan' }
    );

    expect(gate.ok).toBe(true);
    if (!gate.ok) {
      throw new Error(`expected Plan gate ready: ${JSON.stringify(gate.response)}`);
    }
    expect(gate.value.dimensionIds).toEqual([dimensionId]);
    expect(gate.value.moduleScope).toEqual(['src/api', 'src/data']);
    expect(gate.value.moduleScope).not.toContain('src/rogue');
    expect(gate.value.scale).toMatchObject({
      contentMaxLines: 80,
      maxFiles: 32,
      // Core P-4 raised the per-dimension floor ×1→×3; 1 dimension → floor 3.
      totalRecipeBudget: 3,
    });
    expect(gate.value.testMode).toBe(false);
    expect(gate.value.planGate).toMatchObject({
      selectedDimensions: [dimensionId],
      moduleScope: ['src/api', 'src/data'],
      testMode: false,
    });
  });

  test('Plan gate projection matches Core applyPlanSelection for budget and module scope', async () => {
    await openFixture();
    const planSelection = {
      generationStage: 'moduleMining',
      dimensions: ['architecture', 'swift-objc-idiom', 'architecture'],
      scale: {
        totalRecipeBudget: 1,
        maxFiles: 32,
        contentMaxLines: 80,
        depthLevels: ['module'],
      },
      moduleBindings: [
        {
          modulePath: 'src/api',
          dimensions: ['architecture'],
          priority: 1,
          targetRecipes: 1,
        },
        {
          modulePath: 'src/data',
          dimensions: ['swift-objc-idiom'],
          priority: 2,
          targetRecipes: 1,
        },
        {
          modulePath: 'src/api',
          dimensions: ['architecture'],
          priority: 3,
          targetRecipes: 1,
        },
      ],
    } satisfies PlanSelection;
    const projectionOptions = {
      moduleScope: ['src/data', 'src/rogue'],
      scaleOverride: {
        contentMaxLines: 5000,
        maxFiles: 999_999,
        totalRecipeBudget: 99,
      },
      testMode: true,
    };
    const expectedProjection = applyPlanSelection(planSelection, projectionOptions);

    const gate = await resolvePlanGenerationGate(
      createContext(),
      {
        generationStage: 'moduleMining',
        moduleScope: projectionOptions.moduleScope,
        planSelection,
        scaleOverride: projectionOptions.scaleOverride,
        testMode: true,
      },
      { defaultStage: 'moduleMining', toolName: 'alembic_rescan' }
    );

    expect(gate.ok).toBe(true);
    if (!gate.ok) {
      throw new Error(`expected Plan gate ready: ${JSON.stringify(gate.response)}`);
    }
    expect(gate.value.dimensionIds).toEqual(expectedProjection.executionDimensions);
    expect(gate.value.moduleScope).toEqual(expectedProjection.moduleScope);
    expect(gate.value.scale).toEqual(expectedProjection.budget);
    expect(gate.value.dimensionIds).toEqual(['architecture', 'swift-objc-idiom']);
    expect(gate.value.moduleScope).toEqual(['src/data']);
    expect(gate.value.scale).toEqual({
      contentMaxLines: 2000,
      maxFiles: 20000,
      totalRecipeBudget: 4,
    });
    expect(gate.value.planGate).toMatchObject({
      moduleScope: ['src/data'],
      selectedDimensions: ['architecture', 'swift-objc-idiom'],
      testMode: true,
    });
  });

  test('testMode moduleScope is an upper bound over the confirmed Plan scope', async () => {
    await openFixture();
    const { dimensionId, planSelection } = await confirmPlan({
      dimensionStage: 'moduleMining',
      moduleBindings: ['src/api', 'src/data', 'src/components'],
      modulePath: 'src/api',
      plannedModulePaths: ['src/api', 'src/data', 'src/components'],
    });

    const gate = await resolvePlanGenerationGate(
      createContext(),
      {
        dimensions: [dimensionId],
        generationStage: 'moduleMining',
        moduleScope: ['src/api', 'src/rogue'],
        planSelection,
        scaleOverride: { maxFiles: 8, contentMaxLines: 9, totalRecipeBudget: 1 },
        testMode: true,
      },
      { defaultStage: 'moduleMining', toolName: 'alembic_rescan' }
    );

    expect(gate.ok).toBe(true);
    if (!gate.ok) {
      throw new Error(`expected Plan gate ready: ${JSON.stringify(gate.response)}`);
    }
    expect(gate.value.moduleScope).toEqual(['src/api']);
    expect(gate.value.moduleScope).not.toContain('src/rogue');
    expect(gate.value.scale).toMatchObject({
      contentMaxLines: 9,
      maxFiles: 8,
      // Core P-4 floor ×3 (=3) capped by testMode upper bound (1 dim ×2 = 2) → 2.
      totalRecipeBudget: 2,
    });
    expect(gate.value.planGate).toMatchObject({
      moduleScope: ['src/api'],
      selectedDimensions: [dimensionId],
      testMode: true,
    });
    expect(gate.value.planGate).not.toHaveProperty('coverageGaps');
  });

  test('focused Swift confirmed Plan drives bootstrap with stateless planSelection', async () => {
    await openFixture(createSwiftFixtureProject);
    const focusModules = [
      'Sources/Features/VideoFeed',
      'Sources/Infrastructure',
      'BiliDili/Modules',
    ];
    const selectedDimensionIds = ['swift-objc-idiom', 'react-patterns', 'swiftui-patterns'];
    const { dimensionIds, planSelection } = await confirmPlan({
      dimensionIds: selectedDimensionIds,
      dimensionStage: 'coldStart',
      draftHints: {
        focusModules,
        goal: 'RG-10 focused BiliDili generation gate regression',
        maxBudget: 6,
      },
      modulePath: 'Sources/Features/VideoFeed',
    });
    expect(planSelection.dimensions).toEqual(selectedDimensionIds);

    const result = (await runHostAgentColdStartWorkflow(createContext(), {
      dimensions: dimensionIds,
      planSelection: GenerateInput.shape.planSelection.parse(planSelection),
      scaleOverride: { maxFiles: 8, contentMaxLines: 16, totalRecipeBudget: 1 },
      testMode: true,
    })) as ToolResponse;

    expect(result.success).toBe(true);
    expect(asRecord(result.data?.planGate)).toMatchObject({
      cleanupPolicy: 'none',
      generationStage: 'coldStart',
      selectedDimensions: selectedDimensionIds,
      testMode: true,
    });
    expect(asRecord(result.data?.planGate)).not.toHaveProperty('signature');
    expect(result.data?.testMode).toMatchObject({
      enabled: true,
      dimensions: selectedDimensionIds,
    });
    expect(readFullBriefingFromResponse(result).projectContextCreationGuide).toMatchObject({
      source: 'RG-5-project-context-anchored-creation',
      stage: 'bootstrap',
      confirmedPlanBoundary: {
        dimensionIds: selectedDimensionIds,
        generationStage: 'coldStart',
        testMode: true,
      },
    });
  });

  test('focused Swift generation gate uses stateless planSelection after scoped source changes', async () => {
    await openFixture(createSwiftFixtureProject);
    const { dimensionId, planSelection } = await confirmPlan({
      dimensionStage: 'coldStart',
      draftHints: {
        focusModules: ['Sources/Features/VideoFeed', 'Sources/Infrastructure', 'BiliDili/Modules'],
        goal: 'RG-10 focused BiliDili stale gate regression',
        maxBudget: 6,
      },
      modulePath: 'Sources/Features/VideoFeed',
    });
    writeFile(
      projectRoot,
      'Sources/Features/VideoFeed/VideoFeedCoordinator.swift',
      [
        'import SwiftUI',
        'import Infrastructure',
        '',
        'struct VideoFeedCoordinator: View {',
        '  var body: some View { Text("Fresh Feed") }',
        '}',
        '',
      ].join('\n')
    );

    const result = (await runHostAgentColdStartWorkflow(createContext(), {
      dimensions: [dimensionId],
      planSelection: GenerateInput.shape.planSelection.parse(planSelection),
      scaleOverride: { maxFiles: 8, contentMaxLines: 16, totalRecipeBudget: 1 },
      testMode: true,
    })) as ToolResponse;

    expect(result).toMatchObject({
      success: true,
      data: {
        planGate: {
          selectedDimensions: [dimensionId],
          testMode: true,
        },
      },
    });
    expect(asRecord(result.data?.planGate)).not.toHaveProperty('signature');
  });

  test('confirmed Plan drives moduleMining rescan with scoped ProjectContext and no cleanup', async () => {
    await openFixture();
    const { dimensionId, planSelection } = await confirmPlan({
      dimensionStage: 'moduleMining',
      modulePath: 'src/api',
    });

    const result = (await runHostAgentKnowledgeRescanWorkflow(createContext(), {
      dimensions: [dimensionId],
      generationStage: 'moduleMining',
      moduleScope: ['src/api'],
      planSelection: RescanInput.shape.planSelection.parse(planSelection),
      reason: 'rg4 moduleMining test mode',
      scaleOverride: { maxFiles: 6, contentMaxLines: 12, totalRecipeBudget: 1 },
      testMode: true,
    })) as ToolResponse;

    expect(result.success).toBe(true);
    expect(result.data?.planGate).toMatchObject({
      cleanupPolicy: 'none',
      generationStage: 'moduleMining',
      moduleScope: ['src/api'],
      selectedDimensions: [dimensionId],
      testMode: true,
    });
    expect(result.data?.moduleScope).toEqual(['src/api']);
    expect(result.data?.projectContextCreationGuide).toMatchObject({
      source: 'RG-5-project-context-anchored-creation',
      stage: 'rescan',
      confirmedPlanBoundary: {
        generationStage: 'moduleMining',
        moduleScope: ['src/api'],
        testMode: true,
      },
    });
    expect(result.data?.hostAgentAnalysis).toBe(result.data?.ideAgentAnalysis);
    expect(asRecord(result.data?.meta).hostAgentAnalysis).toBe(
      asRecord(result.data?.meta).ideAgentAnalysis
    );
    expect(actionTools(asArray(result.data?.recipeCreationNextActions))).toEqual(
      expect.arrayContaining([
        'alembic_recipe_map',
        'alembic_graph',
        'alembic_search',
        'alembic_prime',
        'alembic_submit_knowledge',
      ])
    );
    expect(asRecord(result.data?.rescan)).toMatchObject({
      cleanedFiles: 0,
      cleanedTables: 0,
      archive: null,
    });
    expect(fs.existsSync(path.join(projectRoot, '.asd', '.trash'))).toBe(false);
  });

  test('moduleMining rescan preserves Plan scope and surfaces commit-driven evolution', async () => {
    await openFixture();
    writeFile(
      projectRoot,
      'src/data/repository.ts',
      [
        'export function normalizedPage(raw: number) {',
        '  return { cursor: String(raw), items: [] as string[] };',
        '}',
        '',
      ].join('\n')
    );
    initializeGitRepository(projectRoot);
    const initialHead = gitOutput(projectRoot, ['rev-parse', 'HEAD']);
    moveFile(projectRoot, 'src/api/client.ts', 'src/api/RG10Client.ts');
    writeFile(
      projectRoot,
      'src/data/repository.ts',
      [
        'export function normalizedPage(raw: number) {',
        '  const pageCursor = "cursor-" + String(raw);',
        '  return { cursor: pageCursor, items: ["rg10"] };',
        '}',
        '',
      ].join('\n')
    );
    writeFile(
      projectRoot,
      'src/RG10AcceptanceProbe/index.ts',
      ['export const rg10Probe = true;', ''].join('\n')
    );
    git(projectRoot, ['add', '.']);
    git(projectRoot, ['commit', '-m', 'rg10 rescan evolution fixture']);
    const changedHead = gitOutput(projectRoot, ['rev-parse', 'HEAD']);

    const { dimensionId, planSelection } = await confirmPlan({
      dimensionStage: 'moduleMining',
      moduleBindings: ['src/api', 'src/data', 'src/RG10AcceptanceProbe'],
      modulePath: 'src/api',
      plannedModulePaths: ['src/api', 'src/data', 'src/RG10AcceptanceProbe'],
    });
    const renameRecipe = new KnowledgeEntry({
      id: 'recipe-rg10-client',
      title: 'RG10 API client recipe',
      description: 'Recipe anchored to the pre-rename API client.',
      lifecycle: 'active',
      language: 'typescript',
      dimensionId,
      category: 'architecture',
      knowledgeType: 'code-pattern',
      sourceFile: 'src/api/client.ts',
      content: {
        pattern: 'fetchUser returns typed user data for the app.',
        rationale: 'Used by moduleMining rescan evolution regression.',
      },
      reasoning: {
        confidence: 0.9,
        sources: ['src/api/client.ts'],
        whyStandard: 'The API client source is the recipe anchor.',
      },
    });
    const modifiedRecipe = new KnowledgeEntry({
      id: 'recipe-rg10-repository',
      title: 'RG10 repository recipe',
      description: 'Recipe anchored to repository page normalization.',
      lifecycle: 'active',
      language: 'typescript',
      dimensionId,
      category: 'architecture',
      knowledgeType: 'code-pattern',
      sourceFile: 'src/data/repository.ts',
      content: {
        pattern: 'normalizedPage creates a stable page cursor for repository calls.',
        rationale: 'Used by moduleMining rescan modified-path regression.',
      },
      reasoning: {
        confidence: 0.9,
        sources: ['src/data/repository.ts:1-3'],
        whyStandard: 'The repository source is the recipe anchor.',
      },
    });
    await repositories.knowledgeRepository.create(renameRecipe);
    await repositories.knowledgeRepository.create(modifiedRecipe);
    repositories.recipeSourceRefRepository.upsert({
      recipeId: renameRecipe.id,
      sourcePath: 'src/api/client.ts:1-3',
      status: 'active',
      verifiedAt: 100,
    });
    repositories.recipeSourceRefRepository.upsert({
      recipeId: modifiedRecipe.id,
      sourcePath: 'src/data/repository.ts:1-3',
      status: 'active',
      verifiedAt: 100,
    });
    repositories.gitDiffCheckpointRepository.upsert({
      projectRoot,
      scopeId: 'single-folder',
      folderId: 'root',
      checkpointCommit: initialHead,
      initialFromPlanCommit: initialHead,
      lastRouteStatus: 'initialized',
      createdAt: 100,
      updatedAt: 100,
    });

    const result = (await runHostAgentKnowledgeRescanWorkflow(createContext(), {
      dimensions: [dimensionId],
      generationStage: 'moduleMining',
      moduleScope: ['src/api', 'src/data', 'src/RG10AcceptanceProbe'],
      planSelection: RescanInput.shape.planSelection.parse(planSelection),
      reason: 'rg10 commit-driven evolution fixture',
      scaleOverride: { maxFiles: 10, contentMaxLines: 20, totalRecipeBudget: 2 },
      testMode: true,
    })) as ToolResponse;

    expect(result.success).toBe(true);
    expect(result.data?.moduleScope).toEqual(['src/api', 'src/data', 'src/RG10AcceptanceProbe']);
    expect(asRecord(result.data?.planGate).moduleScope).toEqual([
      'src/api',
      'src/data',
      'src/RG10AcceptanceProbe',
    ]);
    const unifiedEvolutionSurface = asRecord(result.data?.unifiedEvolution);
    const nestedGitDiffEvidence = asRecord(unifiedEvolutionSurface.gitDiffEvidence);
    expect(unifiedEvolutionSurface.evidenceGate).toMatchObject({
      verdict: 'routed',
    });
    expect(asRecord(unifiedEvolutionSurface.checkpoint)).toMatchObject({
      advanced: true,
      checkpointCommit: changedHead,
      routeStatus: 'routed',
    });
    expect(result.data).not.toHaveProperty('gitDiffEvidence');
    expect(nestedGitDiffEvidence).toMatchObject({
      dirtyPathCount: 3,
      eventCount: 3,
      headRangeStatus: 'ancestor',
      headChanged: true,
    });
    expect(asRecord(result.data?.evolution)).toMatchObject({
      classificationCounts: expect.objectContaining({
        modified: 1,
        moduleMiningRoutes: 0,
        renamed: 1,
        repaired: 1,
      }),
    });
    expect(asArray(result.data?.generationChangeLog)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: 'source-ref-repaired',
          oldPath: 'src/api/client.ts:1-3',
          newPath: 'src/api/RG10Client.ts:1-3',
          recipeId: renameRecipe.id,
        }),
        expect.objectContaining({
          action: 'source-modified-reference',
          filePath: 'src/data/repository.ts',
          recipeId: modifiedRecipe.id,
        }),
      ])
    );
    expect(
      repositories.recipeSourceRefRepository.findBySourcePath('src/api/RG10Client.ts:1-3')
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ recipeId: renameRecipe.id, status: 'active' }),
      ])
    );
    expect(
      repositories.recipeSourceRefRepository.findBySourcePath('src/api/client.ts:1-3')
    ).toEqual([]);
    expect(
      repositories.gitDiffCheckpointRepository.get({
        folderId: 'root',
        projectRoot,
        scopeId: 'single-folder',
      })
    ).toMatchObject({
      checkpointCommit: changedHead,
      lastRouteReason:
        'Plugin commit-driven unified evolution routed the git diff range successfully.',
      lastRouteStatus: 'routed',
    });
  });

  test('moduleMining lease blocks duplicate rescanId until release', () => {
    projectRoot = createFixtureProject();
    onTestFinished(() => fs.rmSync(projectRoot, { recursive: true, force: true }));
    const gate = buildReadyGate({
      cleanupPolicy: 'none',
      generationStage: 'moduleMining',
      moduleScope: ['src/api'],
      testMode: true,
    });
    const first = acquirePlanGenerationLease({
      gate,
      idempotencyKey: 'rg4-module-mining-rescan',
      toolName: 'alembic_rescan',
    });
    expect(first.ok).toBe(true);
    if (!first.ok) {
      throw new Error('expected first lease acquisition to succeed');
    }

    try {
      const duplicate = acquirePlanGenerationLease({
        gate,
        idempotencyKey: 'rg4-module-mining-rescan',
        toolName: 'alembic_rescan',
      });

      expect(duplicate.ok).toBe(false);
      if (duplicate.ok) {
        duplicate.lease.release();
        throw new Error('expected duplicate lease acquisition to be blocked');
      }
      expect(duplicate.response).toMatchObject({
        success: false,
        errorCode: 'PLAN_GENERATION_IN_PROGRESS',
        data: {
          needsUserInput: false,
          planGate: {
            status: 'in-progress',
            generationStage: 'moduleMining',
            cleanupPolicy: 'none',
          },
        },
      });
      expect(fs.existsSync(path.join(projectRoot, '.asd', '.trash'))).toBe(false);
    } finally {
      first.lease.release();
    }

    const afterRelease = acquirePlanGenerationLease({
      gate,
      idempotencyKey: 'rg4-module-mining-rescan',
      toolName: 'alembic_rescan',
    });
    expect(afterRelease.ok).toBe(true);
    if (afterRelease.ok) {
      afterRelease.lease.release();
    }
  });
});

async function confirmPlan(input: {
  dimensionIds?: string[];
  dimensionStage: PlanGenerationStage;
  draftHints?: Record<string, unknown>;
  moduleBindings?: string[];
  modulePath: string;
  plannedModulePaths?: string[];
}): Promise<{ dimensionId: string; dimensionIds: string[]; planSelection: PlanSelectionInput }> {
  const draft = (await routePlanTool(createContext(), {
    operation: 'draft',
    projectRoot,
    hints: {
      maxBudget: 3,
      ...(input.draftHints ?? {}),
    },
  })) as ToolResponse;
  if (!draft.success) {
    throw new Error(`draft failed: ${JSON.stringify(draft, null, 2)}`);
  }
  const dimensionIds = requireDimensionIdsFromDraftCatalog(
    draft,
    input.dimensionIds ?? dimensionIdsFromDraftFacts(draft, 1)
  );
  const dimensionId = dimensionIds[0];
  if (!dimensionId) {
    throw new Error('Expected draft Plan fact package to contain at least one dimension.');
  }
  const confirmed = (await routePlanTool(createContext(), {
    operation: 'confirm',
    generationStage: input.dimensionStage,
    projectProfile: projectProfileFromDraft(draft),
    selectedDimensions: confirmedDimensions(dimensionIds),
    scale: {
      totalRecipeBudget: 2,
      maxFiles: 32,
      contentMaxLines: 80,
      depthLevels: ['project', 'module'],
    },
    moduleBindings: (input.moduleBindings ?? [input.modulePath]).map((modulePath) => ({
      modulePath,
      dimensions: dimensionIds,
      targetRecipes: 1,
    })),
    plannedNextActions: [
      {
        tool: input.dimensionStage === 'coldStart' ? 'alembic_bootstrap' : 'alembic_rescan',
        reason: 'RG4 Plan-driven generation fixture',
        ...(input.plannedModulePaths ? { modulePaths: input.plannedModulePaths } : {}),
      },
    ],
    evidenceRefs: projectContextEvidenceRefs(draft),
    rationale: 'RG4 fixture confirms a complete Agent-authored Plan payload.',
  })) as ToolResponse;
  expect(confirmed.success).toBe(true);
  const planSelection = asRecord(confirmed.data?.planSelection) as unknown as PlanSelectionInput;
  expect(planSelection).toMatchObject({
    generationStage: input.dimensionStage,
    dimensions: dimensionIds,
  });
  return {
    dimensionId,
    dimensionIds,
    planSelection,
  };
}

function dimensionIdsFromDraftFacts(draft: ToolResponse, count: number): string[] {
  const candidateDimensionIds = asArray(draft.data?.candidateDimensions)
    .map((dimension) => String(asRecord(dimension).id))
    .filter((id) => id.length > 0)
    .slice(0, count);
  if (candidateDimensionIds.length === 0) {
    throw new Error('Expected draft candidateDimensions to include dimension ids.');
  }
  return candidateDimensionIds;
}

function requireDimensionIdsFromDraftCatalog(
  draft: ToolResponse,
  dimensionIds: readonly string[]
): string[] {
  const catalogIds = new Set(
    asArray(draft.data?.candidateDimensions)
      .map((dimension) => String(asRecord(dimension).id))
      .filter((id) => id.length > 0)
  );
  for (const dimensionId of dimensionIds) {
    if (!catalogIds.has(dimensionId)) {
      throw new Error(`Expected draft dimension catalog to include ${dimensionId}.`);
    }
  }
  return [...dimensionIds];
}

function confirmedDimensions(dimensionIds: readonly string[]): Array<{
  dimensionId: string;
  priority: number;
  rationale: string;
  targetRecipes: number;
}> {
  return dimensionIds.map((id, index) => ({
    dimensionId: id,
    priority: index + 1,
    rationale: `Plan gate fixture dimension ${id}`,
    targetRecipes: 1,
  }));
}

function projectProfileFromDraft(draft: ToolResponse): Record<string, unknown> {
  const tree = asRecord(draft.data?.projectInfoTree);
  return {
    projectType: String(tree.projectType ?? 'unknown'),
    primaryLanguage: String(tree.primaryLanguage ?? 'unknown'),
    secondaryLanguages: asArray(tree.secondaryLanguages).map(String),
    frameworks: asArray(tree.frameworks).map(String),
    moduleCount: Number(tree.moduleCount ?? 0),
    fileCount: Number(tree.fileCount ?? 0),
    architectureHints: asArray(tree.children)
      .map((child) => String(asRecord(child).path ?? ''))
      .filter((path) => path.length > 0)
      .slice(0, 8),
  };
}

function projectContextEvidenceRefs(
  draft: ToolResponse
): Array<{ kind: 'project-context'; ref: string; detail: string }> {
  const tree = asRecord(draft.data?.projectInfoTree);
  return [
    {
      kind: 'project-context',
      ref: `projectInfoTree:${String(tree.primaryLanguage ?? 'unknown')}:${String(
        tree.fileCount ?? 0
      )}`,
      detail: 'draft projectInfoTree and candidateDimensions',
    },
  ];
}

// 先确定目标语言，再创建唯一的临时库。纯 lease 用例不启动数据库。
async function openFixture(create = createFixtureProject): Promise<void> {
  const root = create();
  projectRoot = root;
  let opened: AlembicDatabaseRuntime | undefined;
  onTestFinished(() => {
    try {
      opened?.close();
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
  fs.mkdirSync(path.join(projectRoot, '.asd'), { recursive: true });
  runtime = await openAlembicDatabase(
    { path: path.join(projectRoot, '.asd', 'alembic.db') },
    { workspaceResolver: WorkspaceResolver.fromProject(projectRoot) }
  );
  opened = runtime;
  repositories = createAlembicRepositories(runtime.connection);
}

type WorkflowContext = McpContext &
  Parameters<typeof generateForHostAgent>[0] &
  Parameters<typeof runHostAgentKnowledgeRescanWorkflow>[0];

function createContext(): WorkflowContext {
  const services: Record<string, unknown> = {
    database: runtime.connection,
    proposalGateway: {
      submit: async () => ({ id: 'proposal-rg10-route-complete' }),
    },
    gitDiffCheckpointRepository: repositories.gitDiffCheckpointRepository,
    knowledgeRepository: repositories.knowledgeRepository,
    lifecycleEventRepository: repositories.lifecycleEventRepository,
    proposalRepository: repositories.proposalRepository,
    recipeSourceRefRepository: repositories.recipeSourceRefRepository,
  };
  return {
    actor: { role: 'unit-test', user: 'unit-test' },
    container: {
      get: (name: string) => {
        if (!(name in services)) {
          throw new Error(`missing service ${name}`);
        }
        return services[name];
      },
      singletons: {
        _projectRoot: projectRoot,
      },
    },
    logger: silentLogger,
    projectRuntime: { identity: { dataRoot: projectRoot } },
  } as unknown as WorkflowContext;
}

function createFixtureProject(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-tool-fixture-'));
  writeFile(
    root,
    'package.json',
    JSON.stringify(
      {
        name: 'plan-tool-fixture',
        main: 'src/App.tsx',
        scripts: { test: 'vitest run' },
        dependencies: { react: '^19.0.0', '@tanstack/react-query': '^5.0.0' },
        devDependencies: { vitest: '^4.0.0', typescript: '^5.0.0' },
      },
      null,
      2
    )
  );
  writeFile(
    root,
    'src/App.tsx',
    [
      'import React from "react";',
      'import { fetchUser } from "./api/client";',
      'export function App() {',
      '  return <main>{fetchUser("42").name}</main>;',
      '}',
      '',
    ].join('\n')
  );
  writeFile(
    root,
    'src/api/client.ts',
    ['export function fetchUser(id: string) {', '  return { id, name: "Ada" };', '}', ''].join('\n')
  );
  writeFile(
    root,
    'src/App.test.ts',
    [
      'import { describe, expect, test } from "vitest";',
      'import { fetchUser } from "./api/client";',
      'describe("fetchUser", () => {',
      '  test("returns a user", () => expect(fetchUser("1").name).toBe("Ada"));',
      '});',
      '',
    ].join('\n')
  );
  return root;
}

function createSwiftFixtureProject(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-gate-swift-fixture-'));
  writeFile(
    root,
    'Package.swift',
    [
      '// swift-tools-version: 6.0',
      'import PackageDescription',
      'let package = Package(',
      '  name: "BiliDiliFixture",',
      '  platforms: [.iOS(.v17)],',
      '  products: [.library(name: "BiliDiliFixture", targets: ["VideoFeed", "Infrastructure"])],',
      '  targets: [',
      '    .target(name: "VideoFeed", dependencies: ["Infrastructure"], path: "Sources/Features/VideoFeed"),',
      '    .target(name: "Infrastructure", path: "Sources/Infrastructure"),',
      '  ]',
      ')',
      '',
    ].join('\n')
  );
  writeFile(
    root,
    'Sources/Features/VideoFeed/VideoFeedViewModel.swift',
    [
      'import Foundation',
      'import Infrastructure',
      '',
      '@MainActor',
      'final class VideoFeedViewModel: ObservableObject {',
      '  @Published private(set) var pages: [FeedPage] = []',
      '  private let repository = FeedRepository(client: VideoAPIClient())',
      '  func refresh() async {',
      '    pages = (try? await repository.fetchPages(cursor: nil)) ?? []',
      '  }',
      '}',
      '',
    ].join('\n')
  );
  writeFile(
    root,
    'Sources/Infrastructure/Networking/Repository/FeedRepository.swift',
    [
      'import Foundation',
      '',
      'public struct FeedPage { public let cursor: String? }',
      'public final class FeedRepository {',
      '  private let client: VideoAPIClient',
      '  public init(client: VideoAPIClient) { self.client = client }',
      '  public func fetchPages(cursor: String?) async throws -> [FeedPage] {',
      '    try await client.fetchFeed(cursor: cursor).map { _ in [FeedPage(cursor: nil)] }',
      '  }',
      '}',
      '',
    ].join('\n')
  );
  writeFile(
    root,
    'Sources/Infrastructure/Networking/VideoAPIClient.swift',
    [
      'import Foundation',
      '',
      'public final class VideoAPIClient {',
      '  public init() {}',
      '  public func fetchFeed(cursor: String?) async throws -> Data {',
      '    Data(cursor?.utf8 ?? [])',
      '  }',
      '}',
      '',
    ].join('\n')
  );
  writeFile(
    root,
    'BiliDili/Modules/NetworkModule.swift',
    [
      'import UIKit',
      'import Foundation',
      '',
      'final class NetworkModule {',
      '  func register() {',
      '    DispatchQueue.main.async { _ = UIView() }',
      '  }',
      '}',
      '',
    ].join('\n')
  );
  return root;
}

function writeFile(root: string, relativePath: string, content: string): void {
  const filePath = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
}

function moveFile(root: string, from: string, to: string): void {
  const fromPath = path.join(root, from);
  const toPath = path.join(root, to);
  fs.mkdirSync(path.dirname(toPath), { recursive: true });
  fs.renameSync(fromPath, toPath);
}

function initializeGitRepository(root: string): void {
  git(root, ['init']);
  git(root, ['config', 'user.email', 'test@example.com']);
  git(root, ['config', 'user.name', 'Alembic Test']);
  git(root, ['add', '.']);
  git(root, ['commit', '-m', 'initial fixture']);
}

function git(cwd: string, args: string[]): void {
  execFileSync('git', args, { cwd, stdio: 'ignore' });
}

function gitOutput(cwd: string, args: string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function readFullBriefingFromResponse(response: ToolResponse): Record<string, unknown> {
  const data = asRecord(response.data);
  const meta = asRecord(data.meta);
  const fullBriefingRef = asRecord(meta.fullBriefingRef);
  const fullBriefingPath =
    typeof fullBriefingRef.path === 'string' ? fullBriefingRef.path : undefined;
  return fullBriefingPath ? JSON.parse(fs.readFileSync(fullBriefingPath, 'utf8')) : data;
}

function actionTools(actions: unknown[]): string[] {
  return actions.map((action) => String(asRecord(action).tool));
}

function buildReadyGate(overrides: Partial<PlanGenerationGateReady> = {}): PlanGenerationGateReady {
  const generationStage = overrides.generationStage ?? 'moduleMining';
  const cleanupPolicy = overrides.cleanupPolicy ?? 'none';
  const moduleScope = overrides.moduleScope ?? ['src/api'];
  const testMode = overrides.testMode ?? true;
  const moduleBindings = overrides.moduleBindings ?? [
    { modulePath: 'src/api', dimensions: ['architecture'], targetRecipes: 1 },
  ];
  return {
    cleanupPolicy,
    moduleBindings,
    currentProjectContextSignature: 'fixture-signature',
    dimensionIds: ['architecture'],
    generationStage,
    moduleScope,
    planGate: {
      status: 'ready',
      toolName: 'alembic_rescan',
      generationStage,
      cleanupPolicy,
      testMode,
      moduleScope,
    },
    planSelection: {
      generationStage,
      dimensions: ['architecture'],
      scale: {
        totalRecipeBudget: 1,
        maxFiles: 6,
        contentMaxLines: 12,
      },
      moduleBindings,
    },
    projectRoot,
    scale: {
      contentMaxLines: 12,
      maxFiles: 6,
      totalRecipeBudget: 1,
    },
    testMode,
    ...overrides,
  };
}
