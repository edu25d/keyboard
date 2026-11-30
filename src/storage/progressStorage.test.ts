import { describe, expect, it } from 'vitest';
import {
  addStudentProfile,
  createDefaultProgress,
  exportProgressBackup,
  getActiveProfile,
  importProgressBackup,
  loadProgress,
  markBackspaceTipSeen,
  recordStageResult,
  saveProgress,
  setActiveProfile,
  STORAGE_KEY,
} from './progressStorage';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('progressStorage', () => {
  it('loads default progress when storage is empty or corrupted', () => {
    const storage = createMemoryStorage();
    const initial = loadProgress(storage);
    expect(initial.schemaVersion).toBe(1);
    expect(initial.profiles).toHaveLength(1);
    expect(getActiveProfile(initial).unlockedStageIds).toEqual(['1']);

    storage.setItem(STORAGE_KEY, '{broken-json');
    expect(loadProgress(storage).schemaVersion).toBe(1);
  });

  it('saves, switches profiles, and records stage mastery results', () => {
    const storage = createMemoryStorage();
    let progress = createDefaultProgress('2026-11-30T00:00:00Z');

    progress = addStudentProfile(progress, '민수');
    expect(progress.profiles).toHaveLength(2);
    expect(getActiveProfile(progress).name).toBe('민수');

    progress = recordStageResult(progress, '1', 98, true, '2');
    const active = getActiveProfile(progress);
    expect(active.clearedStageIds).toContain('1');
    expect(active.unlockedStageIds).toContain('2');
    expect(active.bestAccuracyByStage['1']).toBe(98);

    saveProgress(progress, storage);
    const reloaded = loadProgress(storage);
    expect(getActiveProfile(reloaded).name).toBe('민수');
    expect(getActiveProfile(reloaded).unlockedStageIds).toContain('2');

    const switched = setActiveProfile(reloaded, 'student-1');
    expect(getActiveProfile(switched).name).toBe('기본 학생');
  });

  it('exports and imports v1 JSON backups and rejects invalid backups', () => {
    let progress = createDefaultProgress('2026-11-30T00:00:00Z');
    progress = recordStageResult(progress, '1', 100, true, '2');

    const json = exportProgressBackup(progress);
    const restored = importProgressBackup(json);
    expect(restored.schemaVersion).toBe(1);
    expect(getActiveProfile(restored).bestAccuracyByStage['1']).toBe(100);

    expect(() =>
      importProgressBackup(JSON.stringify({ app: 'other', version: 1 })),
    ).toThrow();
  });

  it('records one-time backspace tip dismissal per active profile', () => {
    let progress = createDefaultProgress('2026-11-30T00:00:00Z');
    expect(getActiveProfile(progress).hasSeenBackspaceTip).toBeUndefined();

    const updated = markBackspaceTipSeen(progress);
    expect(getActiveProfile(updated).hasSeenBackspaceTip).toBe(true);
    expect(markBackspaceTipSeen(updated)).toBe(updated);
  });
});
