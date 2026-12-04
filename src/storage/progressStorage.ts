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
  acorns?: number;
  crowns?: number;
  unlockedThemes?: string[];
  unlockedFonts?: string[];
  unlockedStageThemes?: string[];
  selectedThemeId?: string;
  selectedFontId?: string;
  selectedStageThemeId?: string;
  hasSeenBackspaceTip?: boolean;
  updatedAt: string;
}

export interface UserProgressV1 {
  schemaVersion: 1 | 2;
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

const V1_TO_V2_STAGE_MAP: Record<string, string> = {
  '1': '1',
  '2': '2',
  '3': '3',
  '4-1': '7',
  '4-2': '7',
  '4-3': '8',
  '4-4': '8',
  '4-5': '9',
  '4-6': '9',
  '4-7': '10',
  '4-8': '10',
  '4-9': '10',
  '4-10': '11',
  '4-11': '11',
  '4-12': '11',
  '5': '17',
  '6': '20',
};

function migrateProfileV1ToV2(profile: StudentProfile): StudentProfile {
  const mappedCleared = new Set<string>();
  for (const id of profile.clearedStageIds) {
    mappedCleared.add(V1_TO_V2_STAGE_MAP[id] ?? id);
  }

  let maxUnlockedNum = 1;
  const mappedUnlocked = new Set<string>(['1']);
  for (const id of profile.unlockedStageIds) {
    const mapped = V1_TO_V2_STAGE_MAP[id] ?? id;
    mappedUnlocked.add(mapped);
    const n = Number(mapped);
    if (Number.isInteger(n) && n > maxUnlockedNum && n <= 20) {
      maxUnlockedNum = n;
    }
  }
  for (let i = 1; i <= maxUnlockedNum; i++) {
    mappedUnlocked.add(String(i));
  }

  const mappedBest: Record<string, number> = {};
  for (const [id, acc] of Object.entries(profile.bestAccuracyByStage)) {
    const mapped = V1_TO_V2_STAGE_MAP[id] ?? id;
    mappedBest[mapped] = Math.max(mappedBest[mapped] ?? 0, acc);
  }

  return {
    ...profile,
    unlockedStageIds: Array.from(mappedUnlocked),
    clearedStageIds: Array.from(mappedCleared),
    bestAccuracyByStage: mappedBest,
  };
}

function migrateProgressToV2(progress: UserProgressV1): UserProgressV1 {
  if (progress.schemaVersion === 2) {
    return {
      ...progress,
      profiles: progress.profiles.map((p) =>
        p.unlockedStageIds.includes('1')
          ? p
          : { ...p, unlockedStageIds: ['1', ...p.unlockedStageIds] },
      ),
    };
  }
  return {
    ...progress,
    schemaVersion: 2,
    profiles: progress.profiles.map(migrateProfileV1ToV2),
  };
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
    acorns: 0,
    crowns: 0,
    updatedAt: now,
  };
}

function generateStudentId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `student-${crypto.randomUUID()}`;
  }
  return `student-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultProgress(
  now = new Date().toISOString(),
): UserProgressV1 {
  const defaultProfile = createProfile(generateStudentId(), '기본 학생', now);
  return {
    schemaVersion: 2,
    profiles: [defaultProfile],
    activeProfileId: defaultProfile.id,
    lastPlayedAt: now,
  };
}

function isValidProgressV1(value: unknown): value is UserProgressV1 {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<UserProgressV1>;
  return (
    (candidate.schemaVersion === 1 || candidate.schemaVersion === 2) &&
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
    return migrateProgressToV2(parsed);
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
  const id = generateStudentId();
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

export function renameStudentProfile(
  progress: UserProgressV1,
  profileId: string,
  newName: string,
): UserProgressV1 {
  const trimmed = newName.trim();
  if (!trimmed) return progress;

  const target = progress.profiles.find((p) => p.id === profileId);
  if (!target || target.name === trimmed) return progress;

  const now = new Date().toISOString();
  return {
    ...progress,
    profiles: progress.profiles.map((p) =>
      p.id === profileId ? { ...p, name: trimmed, updatedAt: now } : p,
    ),
    lastPlayedAt: now,
  };
}

export function deleteStudentProfile(
  progress: UserProgressV1,
  profileId: string,
): UserProgressV1 {
  if (progress.profiles.length <= 1) return progress;
  if (!progress.profiles.some((p) => p.id === profileId)) return progress;

  const remaining = progress.profiles.filter((p) => p.id !== profileId);
  const nextActiveId =
    progress.activeProfileId === profileId
      ? remaining[0].id
      : progress.activeProfileId;

  return {
    ...progress,
    profiles: remaining,
    activeProfileId: nextActiveId,
    lastPlayedAt: new Date().toISOString(),
  };
}

export function recordStageResult(
  progress: UserProgressV1,
  stageId: string,
  accuracy: number,
  passed: boolean,
  nextStageId?: string,
  acornsEarned: number = 0,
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

    const updatedBest: Record<string, number> = {
      ...profile.bestAccuracyByStage,
      [stageId]: Math.max(prevBest, accuracy),
    };

    return {
      ...profile,
      unlockedStageIds: Array.from(unlocked),
      clearedStageIds: Array.from(cleared),
      bestAccuracyByStage: updatedBest,
      acorns: (profile.acorns ?? 0) + Math.max(0, acornsEarned),
      updatedAt: now,
    };
  });

  return {
    ...progress,
    profiles,
    lastPlayedAt: now,
  };
}

export function claimCrownForActiveProfile(
  progress: UserProgressV1,
): UserProgressV1 {
  const active = getActiveProfile(progress);
  const isAll20ThreeStars = Array.from({ length: 20 }, (_, i) =>
    String(i + 1),
  ).every((id) => (active.bestAccuracyByStage[id] ?? 0) >= 90);
  if (!isAll20ThreeStars) return progress;

  const now = new Date().toISOString();
  return {
    ...progress,
    profiles: progress.profiles.map((profile) =>
      profile.id === progress.activeProfileId
        ? {
            ...profile,
            crowns: (profile.crowns ?? 0) + 1,
            clearedStageIds: [],
            bestAccuracyByStage: {},
            updatedAt: now,
          }
        : profile,
    ),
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

  return migrateProgressToV2(backup.data);
}
