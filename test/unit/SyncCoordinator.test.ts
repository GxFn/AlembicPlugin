/** SyncCoordinator — CRUD→向量同步 单元测试 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// ── Mock 工厂 ──

function createMockVectorStore() {
  const items = new Map<string, Record<string, unknown>>();
  return {
    upsert: vi.fn(async (item: { id: string }) => {
      items.set(item.id, item);
    }),
    batchUpsert: vi.fn(async (batch: Array<{ id: string }>) => {
      for (const item of batch) {
        items.set(item.id, item);
      }
    }),
    remove: vi.fn(async (id: string) => {
      items.delete(id);
    }),
    clear: vi.fn(async () => {
      items.clear();
    }),
    getById: vi.fn(async (id: string) => items.get(id) ?? null),
    listIds: vi.fn(async () => [...items.keys()]),
  };
}

function createMockEmbedProvider() {
  return {
    embed: vi.fn().mockImplementation((texts: string | string[]) => {
      if (Array.isArray(texts)) {
        return Promise.resolve(texts.map(() => [0.1, 0.2, 0.3]));
      }
      return Promise.resolve([0.1, 0.2, 0.3]);
    }),
  };
}

function createMockEventBus() {
  const listeners = new Map<string, Array<(data: unknown) => void>>();
  return {
    on: vi.fn((event: string, handler: (data: unknown) => void) => {
      if (!listeners.has(event)) {
        listeners.set(event, []);
      }
      listeners.get(event)!.push(handler);
    }),
    off: vi.fn((event: string, handler: (data: unknown) => void) => {
      const arr = listeners.get(event);
      if (arr) {
        const idx = arr.indexOf(handler);
        if (idx !== -1) {
          arr.splice(idx, 1);
        }
      }
    }),
    emit(event: string, data: unknown) {
      const handlers = listeners.get(event) || [];
      for (const h of handlers) {
        h(data);
      }
      return true;
    },
  };
}

// ── 动态导入 ──

let SyncCoordinator: typeof import('@alembic/core/vector').SyncCoordinator;

beforeAll(async () => {
  const mod = await import('@alembic/core/vector');
  SyncCoordinator = mod.SyncCoordinator;
});

// ── Tests ──

describe('SyncCoordinator', () => {
  let vectorStore: ReturnType<typeof createMockVectorStore>;
  let embedProvider: ReturnType<typeof createMockEmbedProvider>;
  let eventBus: ReturnType<typeof createMockEventBus>;

  beforeEach(() => {
    vectorStore = createMockVectorStore();
    embedProvider = createMockEmbedProvider();
    eventBus = createMockEventBus();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function createCoordinator(overrides: Record<string, unknown> = {}) {
    return new SyncCoordinator({
      vectorStore: vectorStore as never,
      embedProvider: embedProvider as never,
      contextualEnricher: null,
      debounceMs: (overrides.debounceMs as number) ?? 100,
      maxBatchSize: (overrides.maxBatchSize as number) ?? 20,
    });
  }

  // ── Event Binding ──

  describe('bindEventBus()', () => {
    it('should register listeners for knowledge:changed and knowledge:deleted', () => {
      const coord = createCoordinator();
      coord.bindEventBus(eventBus as never);

      expect(eventBus.on).toHaveBeenCalledWith('knowledge:changed', expect.any(Function));
      expect(eventBus.on).toHaveBeenCalledWith('knowledge:deleted', expect.any(Function));
      expect(eventBus.on).toHaveBeenCalledWith('lifecycle:transition', expect.any(Function));
    });
  });

  // ── Debounce Batching ──

  describe('debounce batching', () => {
    it('should batch changes within debounce window', async () => {
      const coord = createCoordinator({ debounceMs: 200 });
      coord.bindEventBus(eventBus as never);

      // Emit 3 changes in quick succession
      eventBus.emit('knowledge:changed', {
        action: 'create',
        entryId: '1',
        entry: { id: '1', title: 'Entry 1', content: 'content1', kind: 'recipe' },
      });
      eventBus.emit('knowledge:changed', {
        action: 'update',
        entryId: '2',
        entry: { id: '2', title: 'Entry 2', content: 'content2', kind: 'concept' },
      });
      eventBus.emit('knowledge:changed', {
        action: 'create',
        entryId: '3',
        entry: { id: '3', title: 'Entry 3', content: 'content3', kind: 'recipe' },
      });

      // Before debounce fires
      expect(vectorStore.batchUpsert).not.toHaveBeenCalled();

      // Advance past debounce window
      await vi.advanceTimersByTimeAsync(250);

      // Should have batched all 3 upserts together
      expect(embedProvider.embed).toHaveBeenCalledTimes(1);
      expect(vectorStore.batchUpsert).toHaveBeenCalledTimes(1);
      const batchArgs = vectorStore.batchUpsert.mock.calls[0]?.[0] as Array<{ id: string }>;
      expect(batchArgs).toHaveLength(3);
    });

    it('should deduplicate same entryId within window (last write wins)', async () => {
      const coord = createCoordinator({ debounceMs: 200 });
      coord.bindEventBus(eventBus as never);

      eventBus.emit('knowledge:changed', {
        action: 'create',
        entryId: '1',
        entry: { id: '1', title: 'First', content: 'old', kind: 'recipe' },
      });
      eventBus.emit('knowledge:changed', {
        action: 'update',
        entryId: '1',
        entry: { id: '1', title: 'Updated', content: 'new', kind: 'recipe' },
      });

      await vi.advanceTimersByTimeAsync(250);

      expect(vectorStore.batchUpsert).toHaveBeenCalledTimes(1);
      const batch = vectorStore.batchUpsert.mock.calls[0]?.[0] as Array<{
        id: string;
        content: string;
      }>;
      expect(batch).toHaveLength(1);
      // Should be the updated version
      expect(batch[0].content).toContain('Updated');
    });
  });

  // ── Delete Events ──

  describe('knowledge:deleted event', () => {
    it('should remove entry from vectorStore', async () => {
      const coord = createCoordinator({ debounceMs: 50 });
      coord.bindEventBus(eventBus as never);

      eventBus.emit('knowledge:deleted', { entryId: '42' });

      await vi.advanceTimersByTimeAsync(100);

      expect(vectorStore.remove).toHaveBeenCalledWith('entry_42');
    });

    it('should handle entryId in id field', async () => {
      const coord = createCoordinator({ debounceMs: 50 });
      coord.bindEventBus(eventBus as never);

      eventBus.emit('knowledge:deleted', { id: '99' });

      await vi.advanceTimersByTimeAsync(100);

      expect(vectorStore.remove).toHaveBeenCalledWith('entry_99');
    });
  });

  describe('lifecycle:transition event', () => {
    it('uses the full entry payload to refresh entry and Recipe-region vectors', async () => {
      const coord = createCoordinator({ debounceMs: 50 });
      coord.bindEventBus(eventBus as never);

      eventBus.emit('lifecycle:transition', {
        entryId: 'recipe-1',
        to: 'active',
        entry: {
          content: { markdown: 'Full lifecycle body' },
          id: 'recipe-1',
          kind: 'pattern',
          lifecycle: 'active',
          title: 'Lifecycle Recipe',
        },
      });
      await vi.advanceTimersByTimeAsync(100);

      expect(vectorStore.batchUpsert).toHaveBeenCalledTimes(1);
      expect(vectorStore.batchUpsert.mock.calls[0]?.[0]).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ metadata: expect.objectContaining({ recipeId: 'recipe-1' }) }),
        ])
      );
      expect(vectorStore.batchUpsert.mock.calls[0]?.[0]).not.toEqual(
        expect.arrayContaining([expect.objectContaining({ id: 'entry_recipe-1' })])
      );
    });

    it('removes both entry and Recipe-region vectors on deprecation', async () => {
      const coord = createCoordinator({ debounceMs: 50 });
      vectorStore.listIds.mockResolvedValue([
        'entry_recipe-1',
        'recipe_region_recipe-1_identity_old',
        'recipe_region_other_identity_keep',
      ]);
      coord.bindEventBus(eventBus as never);

      eventBus.emit('lifecycle:transition', { entryId: 'recipe-1', to: 'deprecated' });
      await vi.advanceTimersByTimeAsync(100);

      expect(vectorStore.remove).toHaveBeenCalledWith('entry_recipe-1');
      expect(vectorStore.remove).toHaveBeenCalledWith('recipe_region_recipe-1_identity_old');
      expect(vectorStore.remove).not.toHaveBeenCalledWith('recipe_region_other_identity_keep');
    });
  });

  // ── Max Batch Size ──

  describe('maxBatchSize', () => {
    it('should trigger immediately when batch size reached', async () => {
      const coord = createCoordinator({ debounceMs: 5000, maxBatchSize: 3 });
      coord.bindEventBus(eventBus as never);

      // Emit exactly maxBatchSize changes
      for (let i = 1; i <= 3; i++) {
        eventBus.emit('knowledge:changed', {
          action: 'create',
          entryId: String(i),
          entry: { id: String(i), title: `E${i}`, content: `c${i}`, kind: 'recipe' },
        });
      }

      // Should trigger immediately without waiting for debounce
      // Give microtasks a chance to run
      await vi.advanceTimersByTimeAsync(10);

      expect(embedProvider.embed).toHaveBeenCalled();
      expect(vectorStore.batchUpsert).toHaveBeenCalled();
    });
  });

  // ── flush ──

  describe('flush()', () => {
    it('should process pending changes immediately', async () => {
      const coord = createCoordinator({ debounceMs: 60000 }); // very long debounce
      coord.bindEventBus(eventBus as never);

      eventBus.emit('knowledge:changed', {
        action: 'create',
        entryId: '1',
        entry: { id: '1', title: 'Test', content: 'data', kind: 'recipe' },
      });

      expect(vectorStore.batchUpsert).not.toHaveBeenCalled();

      await coord.flush();

      expect(vectorStore.batchUpsert).toHaveBeenCalledTimes(1);
    });

    it('should be safe to call with no pending changes', async () => {
      const coord = createCoordinator();
      await expect(coord.flush()).resolves.toBeUndefined();
      expect(vectorStore.batchUpsert).not.toHaveBeenCalled();
      expect(embedProvider.embed).not.toHaveBeenCalled();
    });
  });

  // ── destroy ──

  describe('destroy()', () => {
    it('should clear pending changes and remove event listener', async () => {
      const coord = createCoordinator();
      coord.bindEventBus(eventBus as never);

      eventBus.emit('knowledge:changed', {
        action: 'create',
        entryId: '1',
        entry: { id: '1', title: 'T', content: 'c' },
      });

      await coord.destroy();

      expect(eventBus.off).toHaveBeenCalledWith('knowledge:changed', expect.any(Function));
      expect(eventBus.off).toHaveBeenCalledWith('knowledge:deleted', expect.any(Function));
      expect(eventBus.off).toHaveBeenCalledWith('lifecycle:transition', expect.any(Function));
    });

    it('should be safe to call multiple times', async () => {
      const coord = createCoordinator();
      coord.bindEventBus(eventBus as never);
      await coord.destroy();
      await expect(coord.destroy()).resolves.toBeUndefined();
      expect(eventBus.off).toHaveBeenCalledTimes(3);
    });
  });

  // ── Edge Cases ──

  describe('edge cases', () => {
    it('should handle event with missing entry data gracefully', async () => {
      const coord = createCoordinator({ debounceMs: 50 });
      coord.bindEventBus(eventBus as never);

      // Event with no entryId — should be ignored
      eventBus.emit('knowledge:changed', { action: 'create' });

      await vi.advanceTimersByTimeAsync(100);

      expect(vectorStore.batchUpsert).not.toHaveBeenCalled();
    });

    it('should handle embed failure without crashing', async () => {
      embedProvider.embed.mockRejectedValue(new Error('API timeout'));
      const coord = createCoordinator({ debounceMs: 50 });
      coord.bindEventBus(eventBus as never);

      eventBus.emit('knowledge:changed', {
        action: 'create',
        entryId: '1',
        entry: { id: '1', title: 'Test', content: 'data' },
      });

      await vi.advanceTimersByTimeAsync(100);

      // Should not throw, just log warning
      expect(vectorStore.batchUpsert).not.toHaveBeenCalled();
    });

    it('should handle mixed upserts and deletes in same batch', async () => {
      const coord = createCoordinator({ debounceMs: 100 });
      coord.bindEventBus(eventBus as never);

      eventBus.emit('knowledge:changed', {
        action: 'create',
        entryId: '1',
        entry: { id: '1', title: 'New', content: 'data' },
      });
      eventBus.emit('knowledge:deleted', { entryId: '2' });

      await vi.advanceTimersByTimeAsync(150);

      expect(vectorStore.remove).toHaveBeenCalledWith('entry_2');
      expect(vectorStore.batchUpsert).toHaveBeenCalled();
    });
  });

  // ── reconcile ──

  describe('reconcile()', () => {
    function createMockDb(
      entries: Array<{ id: string; title?: string; content?: string; kind?: string }> = []
    ) {
      return {
        prepare: vi.fn().mockReturnValue({
          all: vi.fn().mockReturnValue(entries),
        }),
      };
    }

    it('should remove orphan vectors not in DB', async () => {
      // vector index has entry_abc (orphan), entry_def (in DB)
      vectorStore.listIds = vi.fn().mockResolvedValue(['entry_abc', 'entry_def', 'chunk_0']);
      const db = createMockDb([{ id: 'def', title: 'Keep', content: 'data' }]);

      const coord = createCoordinator({ debounceMs: 50 });
      const result = await coord.reconcile(db as never);

      expect(result.orphansRemoved).toBe(2);
      expect(result.legacyEntryVectorsRemoved).toBe(2);
      expect(vectorStore.remove).toHaveBeenCalledWith('entry_abc');
      expect(vectorStore.remove).toHaveBeenCalledWith('entry_def');
      // chunk_ prefix should not be touched
      expect(vectorStore.remove).not.toHaveBeenCalledWith('chunk_0');
    });

    it('should queue missing entries for sync', async () => {
      // vector index has entry_abc, but DB has abc and new_one
      vectorStore.listIds = vi
        .fn()
        .mockResolvedValueOnce(['entry_abc'])
        .mockResolvedValue(['entry_abc', 'entry_new_one']);
      const db = createMockDb([
        { id: 'abc', title: 'Existing', content: 'data1' },
        { id: 'new_one', title: 'New Entry', content: 'data2', kind: 'recipe' },
      ]);

      const coord = createCoordinator({ debounceMs: 50 });
      const result = await coord.reconcile(db as never);

      expect(result.initialInspection?.missingIds.length).toBeGreaterThan(0);
      expect(vectorStore.batchUpsert).toHaveBeenCalled();
      expect(result.finalInspection?.healthy).toBe(false);
    });

    it('should handle empty DB gracefully', async () => {
      vectorStore.listIds = vi.fn().mockResolvedValue(['entry_abc']);
      const db = createMockDb([]);

      const coord = createCoordinator({ debounceMs: 50 });
      const result = await coord.reconcile(db as never);

      expect(result.orphansRemoved).toBe(1);
      expect(result.missingSynced).toBe(0);
    });

    it('should handle DB table not existing', async () => {
      vectorStore.listIds = vi.fn().mockResolvedValue([]);
      const db = {
        prepare: vi.fn().mockReturnValue({
          all: vi.fn().mockImplementation(() => {
            throw new Error('no such table');
          }),
        }),
      };

      const coord = createCoordinator({ debounceMs: 50 });
      const result = await coord.reconcile(db as never);

      expect(result.orphansRemoved).toBe(0);
      expect(result.missingSynced).toBe(0);
    });
  });
});
