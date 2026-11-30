/**
 * 로컬 스토리지 v1 진도 저장 및 JSON 백업/복원 모듈 (TECH_SPEC v1.2)
 */

export const STORAGE_KEY = 'komataja:progress:v1';

export interface StudentProfile {
  id: string;
  name: string;
  unlockedStageIds: string[];
  clearedStageIds: string[];
  bestAccuracyByStage: Record<string, number>;
  hasSeenBackspaceTip?: boolean;
  updatedAt: string;
}

export interface UserProgressV1 {
  schemaVersion: 1;
  profiles: StudentProfile[];
  activeProfileId: string;
  lastPlayedAt: string;
}

export interface ProgressBackupV1 {
  app: 'komataja';
  version: 1;
  exportedAt: string;
  data: UserProgressV1;
}

function getBrowserStorage(): Storage | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function createProfile(id: string, name: string, now: string): StudentProfile {
  return {
    id,
    name: name.trim() || '학생',
    unlockedStageIds: ['1'],
    clearedStageIds: [],
    bestAccuracyByStage: {},
    updatedAt: now,
  };
}

export function createDefaultProgress(
  now = new Date().toISOString(),
): UserProgressV1 {
  const defaultProfile = createProfile('student-1', '기본 학생', now);
  return {
    schemaVersion: 1,
    profiles: [defaultProfile],
    activeProfileId: defaultProfile.id,
    lastPlayedAt: now,
  };
}

function isValidProgressV1(value: unknown): value is UserProgressV1 {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<UserProgressV1>;
  return (
    candidate.schemaVersion === 1 &&
    Array.isArray(candidate.profiles) &&
    candidate.profiles.length > 0 &&
    typeof candidate.activeProfileId === 'string'
  );
}

export function loadProgress(storage = getBrowserStorage()): UserProgressV1 {
  if (!storage) return createDefaultProgress();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed: unknown = JSON.parse(raw);
    if (!isValidProgressV1(parsed)) {
      return createDefaultProgress();
    }
    return {
      ...parsed,
      profiles: parsed.profiles.map((p) =>
        p.unlockedStageIds.includes('1')
          ? p
          : { ...p, unlockedStageIds: ['1', ...p.unlockedStageIds] },
      ),
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(
  progress: UserProgressV1,
  storage = getBrowserStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // 스토리지 용량 초과 또는 프라이빗 브라우징 차단 시 무시
  }
}

export function getActiveProfile(progress: UserProgressV1): StudentProfile {
  return (
    progress.profiles.find((p) => p.id === progress.activeProfileId) ??
    progress.profiles[0]
  );
}

export function addStudentProfile(
  progress: UserProgressV1,
  name: string,
): UserProgressV1 {
  const trimmed = name.trim();
  if (!trimmed) return progress;

  const now = new Date().toISOString();
  const id = `student-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const profile = createProfile(id, trimmed, now);

  return {
    ...progress,
    profiles: [...progress.profiles, profile],
    activeProfileId: profile.id,
    lastPlayedAt: now,
  };
}

export function setActiveProfile(
  progress: UserProgressV1,
  profileId: string,
): UserProgressV1 {
  if (!progress.profiles.some((p) => p.id === profileId)) {
    return progress;
  }
  return {
    ...progress,
    activeProfileId: profileId,
    lastPlayedAt: new Date().toISOString(),
  };
}

export function recordStageResult(
  progress: UserProgressV1,
  stageId: string,
  accuracy: number,
  passed: boolean,
  nextStageId?: string,
): UserProgressV1 {
  const now = new Date().toISOString();
  const profiles = progress.profiles.map((profile) => {
    if (profile.id !== progress.activeProfileId) return profile;

    const unlocked = new Set(profile.unlockedStageIds);
    const cleared = new Set(profile.clearedStageIds);
    const prevBest = profile.bestAccuracyByStage[stageId] ?? 0;

    if (passed) {
      cleared.add(stageId);
      if (nextStageId) unlocked.add(nextStageId);
    }

    return {
      ...profile,
      unlockedStageIds: Array.from(unlocked),
      clearedStageIds: Array.from(cleared),
      bestAccuracyByStage: {
        ...profile.bestAccuracyByStage,
        [stageId]: Math.max(prevBest, accuracy),
      },
      updatedAt: now,
    };
  });

  return {
    ...progress,
    profiles,
    lastPlayedAt: now,
  };
}

export function markBackspaceTipSeen(
  progress: UserProgressV1,
): UserProgressV1 {
  const active = getActiveProfile(progress);
  if (active.hasSeenBackspaceTip) return progress;

  const now = new Date().toISOString();
  return {
    ...progress,
    profiles: progress.profiles.map((profile) =>
      profile.id === progress.activeProfileId
        ? { ...profile, hasSeenBackspaceTip: true, updatedAt: now }
        : profile,
    ),
    lastPlayedAt: now,
  };
}

export function exportProgressBackup(progress: UserProgressV1): string {
  const backup: ProgressBackupV1 = {
    app: 'komataja',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: progress,
  };
  return JSON.stringify(backup, null, 2);
}

export function importProgressBackup(jsonText: string): UserProgressV1 {
  const parsed: unknown = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('올바른 JSON 백업 파일이 아닙니다.');
  }

  const backup = parsed as Partial<ProgressBackupV1>;
  if (
    backup.app !== 'komataja' ||
    backup.version !== 1 ||
    !isValidProgressV1(backup.data)
  ) {
    throw new Error('꼬마 타자 v1 백업 형식과 일치하지 않습니다.');
  }

  return backup.data;
}
