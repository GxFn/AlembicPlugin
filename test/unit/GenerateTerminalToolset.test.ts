import {
  buildGenerateTerminalPolicyHints,
  buildWorkflowReport,
  getGenerateStageTerminalTools,
  resolveGenerateTerminalToolset,
} from '@alembic/core/host-agent-workflows';
import { afterEach, describe, expect, test, vi } from 'vitest';

// 解析器每次调用时读取环境。只恢复该变量，避免重载整棵工作流依赖。
afterEach(() => {
  vi.unstubAllEnvs();
});

describe('GenerateTerminalToolset', () => {
  test.each([
    undefined,
    'terminal-run',
    'terminal-shell',
    'terminal-pty',
  ])('resolves %s to the supported terminal-run stage policy', (value) => {
    vi.stubEnv('ALEMBIC_TERMINAL_TOOLSET', value);
    const config = resolveGenerateTerminalToolset();
    const hints = JSON.stringify(buildGenerateTerminalPolicyHints(config));
    expect(config).toEqual({ enabled: true, toolset: 'terminal-run', modes: ['run'] });
    expect(getGenerateStageTerminalTools('analyze', config)).toEqual(['terminal']);
    expect(getGenerateStageTerminalTools('evolution', config)).toEqual(['terminal']);
    expect(getGenerateStageTerminalTools('produce', config)).toEqual([]);
    expect(hints).not.toMatch(/terminal_shell|terminal_pty/);
  });

  test('allows explicit baseline to disable terminal tools', () => {
    vi.stubEnv('ALEMBIC_TERMINAL_TOOLSET', 'baseline');
    const config = resolveGenerateTerminalToolset();
    expect(config).toEqual({ enabled: false, toolset: 'baseline', modes: [] });
    expect(getGenerateStageTerminalTools('analyze', config)).toEqual([]);
  });

  test('removes retired terminal ids from workflow report projections', () => {
    vi.stubEnv('ALEMBIC_TERMINAL_TOOLSET', 'terminal-pty');
    const report = buildWorkflowReport({
      sessionId: 'session-terminal-cleanup',
      projectInfo: { name: 'fixture', fileCount: 1, lang: 'ts' },
      dimensionStats: {
        architecture: {
          diagnostics: {
            stageToolsets: [
              {
                stage: 'analyze',
                source: 'bootstrap',
                allowedToolIds: ['terminal', 'terminal_shell', 'terminal_pty', 'code.read'],
              },
            ],
            toolCalls: [
              { tool: 'terminal_shell', status: 'success', ok: true, durationMs: 5 },
              { tool: 'terminal_pty', status: 'success', ok: true, durationMs: 5 },
              { tool: 'terminal', status: 'success', ok: true, durationMs: 5 },
            ],
          },
        },
      },
      candidateResults: { created: 0, failed: 0, errors: [] },
      skillResults: { created: 0, failed: 0, errors: [] },
      consolidationResult: null,
      skippedDims: [],
      incrementalSkippedDims: [],
      isIncremental: false,
      incrementalPlan: null,
      totalTimeMs: 1_000,
      totalTokenUsage: { input: 0, output: 0 },
      totalToolCalls: 3,
    });

    const stageToolsets = report.stageToolsets as Array<{ allowedToolIds: string[] }>;
    const terminal = report.terminal as { commands: Array<{ tool: string }> };

    expect(report.session?.terminalCapability).toBe('terminal-run');
    expect(stageToolsets[0]?.allowedToolIds).toEqual(['terminal', 'code.read']);
    expect(terminal.commands.map((command) => command.tool)).toEqual(['terminal']);
    expect(JSON.stringify(stageToolsets)).not.toContain('terminal_shell');
    expect(JSON.stringify(stageToolsets)).not.toContain('terminal_pty');
    expect(JSON.stringify(terminal)).not.toContain('terminal_shell');
    expect(JSON.stringify(terminal)).not.toContain('terminal_pty');
  });
});
