import { describe, expect, it } from 'vitest';
import {
  addStudentProfile,
  claimCrownForActiveProfile,
  createDefaultProgress,
  deleteStudentProfile,
  exportProgressBackup,
  getActiveProfile,
  importProgressBackup,
  loadProgress,
  markBackspaceTipSeen,
  recordStageResult,
  renameStudentProfile,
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
    expect(initial.schemaVersion).toBe(2);
    expect(initial.profiles).toHaveLength(1);
    expect(getActiveProfile(initial).unlockedStageIds).toEqual(['1']);

    storage.setItem(STORAGE_KEY, '{broken-json');
    expect(loadProgress(storage).schemaVersion).toBe(2);
  });

  it('migrates v1 stage IDs to v2 20-stage IDs without losing progress', () => {
    const storage = createMemoryStorage();
    const v1Data = {
      schemaVersion: 1,
      activeProfileId: 'student-1',
      lastPlayedAt: '2026-11-30T00:00:00Z',
      profiles: [
        {
          id: 'student-1',
          name: '기본 학생',
          unlockedStageIds: ['1', '2', '3', '4-1', '5'],
          clearedStageIds: ['1', '2', '3', '4-1'],
          bestAccuracyByStage: { '1': 95, '4-1': 88 },
          updatedAt: '2026-11-30T00:00:00Z',
        },
      ],
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(v1Data));

    const migrated = loadProgress(storage);
    expect(migrated.schemaVersion).toBe(2);
    const active = getActiveProfile(migrated);
    expect(active.clearedStageIds).toContain('7');
    expect(active.unlockedStageIds).toContain('17');
    expect(active.bestAccuracyByStage['7']).toBe(88);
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

    const switched = setActiveProfile(reloaded, reloaded.profiles[0].id);
    expect(getActiveProfile(switched).name).toBe('기본 학생');
  });

  it('exports and imports v1 JSON backups and rejects invalid backups', () => {
    let progress = createDefaultProgress('2026-11-30T00:00:00Z');
    progress = recordStageResult(progress, '1', 100, true, '2');

    const json = exportProgressBackup(progress);
    const restored = importProgressBackup(json);
    expect(restored.schemaVersion).toBe(2);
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

  it('renames and deletes student profiles while keeping at least one profile', () => {
    let progress = createDefaultProgress('2026-11-30T00:00:00Z');
    const defaultId = progress.activeProfileId;
    // 마지막 1개 프로필은 삭제되지 않아야 함
    expect(deleteStudentProfile(progress, defaultId)).toBe(progress);

    // 이름 수정 (공백 무시)
    expect(renameStudentProfile(progress, defaultId, '   ')).toBe(progress);
    progress = renameStudentProfile(progress, defaultId, '5번 민준');
    expect(getActiveProfile(progress).name).toBe('5번 민준');

    // 새 프로필 추가 후 활성 프로필 삭제 시 첫 번째 프로필로 자동 전환
    progress = addStudentProfile(progress, '지민');
    expect(progress.profiles).toHaveLength(2);
    const addedId = progress.activeProfileId;

    progress = deleteStudentProfile(progress, addedId);
    expect(progress.profiles).toHaveLength(1);
    expect(progress.activeProfileId).toBe(defaultId);
  });

  it('generates distinct profile IDs across separate default progress creations', () => {
    const first = createDefaultProgress('2026-11-30T00:00:00Z');
    const second = createDefaultProgress('2026-11-30T00:00:00Z');
    expect(first.activeProfileId).not.toBe(second.activeProfileId);
    expect(first.activeProfileId.startsWith('student-')).toBe(true);
  });

  it('claims crown only when all 20 stages have 90%+ and resets round stars', () => {
    let progress = createDefaultProgress('2026-11-30T00:00:00Z');
    for (let i = 1; i <= 19; i++) {
      progress = recordStageResult(
        progress,
        String(i),
        95,
        true,
        String(i + 1),
      );
    }
    expect(claimCrownForActiveProfile(progress)).toBe(progress);

    progress = recordStageResult(progress, '20', 92, true);
    expect(getActiveProfile(progress).crowns).toBe(0);

    const claimed = claimCrownForActiveProfile(progress);
    const active = getActiveProfile(claimed);
    expect(active.crowns).toBe(1);
    expect(active.clearedStageIds).toEqual([]);
    expect(active.bestAccuracyByStage).toEqual({});
    expect(active.unlockedStageIds).toContain('20');
  });
});
