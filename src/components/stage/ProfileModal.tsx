import { useState } from 'react';
import { type UserProgressV1 } from '../../storage/progressStorage';

export interface ProfileModalProps {
  visible: boolean;
  progress: UserProgressV1;
  onSelectProfile: (profileId: string) => void;
  onAddProfile: (name: string) => void;
  onRenameProfile: (profileId: string, newName: string) => void;
  onDeleteProfile: (profileId: string) => void;
  onClose: () => void;
}

const AVATAR_TONES = [
  'bg-emerald-100 text-emerald-800',
  'bg-sky-100 text-sky-800',
  'bg-violet-100 text-violet-800',
  'bg-rose-100 text-rose-800',
];

function getAvatarInitial(name: string): string {
  const withoutNumber = name.replace(/^\d+번\s*/, '').trim();
  return (withoutNumber || name).slice(0, 1);
}

export function ProfileModal({
  visible,
  progress,
  onSelectProfile,
  onAddProfile,
  onRenameProfile,
  onDeleteProfile,
  onClose,
}: ProfileModalProps) {
  const [newName, setNewName] = useState('');
  const [isManageMode, setIsManageMode] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (!visible) return null;

  const canDelete = progress.profiles.length > 1;
  const activeProfile = progress.profiles.find(
    (p) => p.id === progress.activeProfileId,
  );
  const isDefaultActiveUser = activeProfile?.name === '기본 학생';

  const resetAndClose = () => {
    setIsManageMode(false);
    setIsAddOpen(false);
    setEditingId(null);
    setConfirmDeleteId(null);
    setNewName('');
    onClose();
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddProfile(trimmed);
    resetAndClose();
  };

  const startEdit = (profileId: string, currentName: string) => {
    setConfirmDeleteId(null);
    setEditingId(profileId);
    setEditingName(currentName);
  };

  const handleSaveEdit = (e: React.FormEvent, profileId: string) => {
    e.preventDefault();
    const trimmed = editingName.trim();
    if (!trimmed) return;
    onRenameProfile(profileId, trimmed);
    setEditingId(null);
  };

  const handleConfirmDelete = (profileId: string) => {
    onDeleteProfile(profileId);
    setConfirmDeleteId(null);
    if (editingId === profileId) setEditingId(null);
  };

  const toggleManageMode = () => {
    setIsManageMode((prev) => !prev);
    setIsAddOpen(false);
    setEditingId(null);
    setConfirmDeleteId(null);
  };

  return (
    <div
      role="dialog"
      aria-label="누가 연습하나요?"
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          if (editingId) {
            setEditingId(null);
          } else if (confirmDeleteId) {
            setConfirmDeleteId(null);
          } else if (isAddOpen) {
            setIsAddOpen(false);
            setNewName('');
          } else if (isManageMode) {
            setIsManageMode(false);
          } else {
            resetAndClose();
          }
        }
      }}
      className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs pointer-events-auto p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        {/* 헤더 */}
        <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-3 border-b border-slate-100">
          <h2 className="text-base font-extrabold text-slate-900 truncate">
            {isManageMode ? '이름 고치기 및 정리' : '누가 연습하나요?'}
          </h2>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleManageMode}
              title={isManageMode ? '완료' : '이름 고치기 및 지우기'}
              aria-label={isManageMode ? '관리 완료' : '이름 고치기 및 지우기'}
              className={
                isManageMode
                  ? 'px-2.5 py-1 rounded-lg text-xs font-extrabold bg-slate-900 text-white cursor-pointer transition-colors'
                  : 'w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors'
              }
            >
              {isManageMode ? (
                '완료'
              ) : (
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              )}
            </button>
            <button
              type="button"
              onClick={resetAndClose}
              aria-label="닫기"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 text-base font-bold cursor-pointer transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* 본문 */}
        <div className="p-5 space-y-3">
          {!isManageMode && isDefaultActiveUser && (
            <div className="rounded-xl bg-sky-50 border border-sky-200 px-3.5 py-2.5 text-xs font-semibold text-sky-900 leading-relaxed">
              💡 지금 <strong>&apos;기본 학생&apos;</strong>으로 연습 중이에요!{' '}
              <strong>기록을 그대로 두고 이름만 바꾸거나</strong>, 새로운 사용자를
              추가할 수 있어요.
            </div>
          )}

          {/* 학생 목록 */}
          <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
            {progress.profiles.map((profile, index) => {
              const isActive = profile.id === progress.activeProfileId;
              const isEditing = editingId === profile.id;
              const isConfirmingDelete = confirmDeleteId === profile.id;
              const clearedCount = profile.clearedStageIds.length;
              const avatarTone = isActive
                ? 'bg-amber-400 text-slate-900'
                : AVATAR_TONES[index % AVATAR_TONES.length];

              if (isEditing) {
                return (
                  <form
                    key={profile.id}
                    onSubmit={(e) => handleSaveEdit(e, profile.id)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-400 bg-amber-50/70"
                  >
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      placeholder="이름 또는 별명을 입력하세요."
                      maxLength={20}
                      autoFocus
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-800 focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-extrabold cursor-pointer shrink-0"
                    >
                      저장
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer shrink-0"
                    >
                      취소
                    </button>
                  </form>
                );
              }

              const isDefaultActive =
                isActive && profile.name === '기본 학생';

              const avatarAndName = (
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-full ${avatarTone} flex items-center justify-center text-xs font-extrabold shrink-0`}
                  >
                    {getAvatarInitial(profile.name)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-slate-900 truncate">
                      {profile.name}
                    </div>
                    {!isManageMode && isDefaultActive && (
                      <div className="text-[11px] font-semibold text-amber-700/85">
                        눌러서 내 이름으로 바꾸기
                      </div>
                    )}
                  </div>
                </div>
              );

              if (!isManageMode) {
                const handleCardActivate = () => {
                  if (isDefaultActive) {
                    startEdit(profile.id, '');
                    return;
                  }
                  onSelectProfile(profile.id);
                  resetAndClose();
                };

                return (
                  <div
                    key={profile.id}
                    role="button"
                    tabIndex={0}
                    onClick={handleCardActivate}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleCardActivate();
                      }
                    }}
                    className={[
                      'w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer',
                      isActive
                        ? 'bg-amber-50/90 border-amber-400 shadow-2xs'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70',
                    ].join(' ')}
                  >
                    {avatarAndName}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {clearedCount > 0 ? (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-bold">
                          {clearedCount}단계 완료
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-slate-50 text-slate-400 text-xs font-semibold">
                          시작 전
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startEdit(
                            profile.id,
                            profile.name === '기본 학생' ? '' : profile.name,
                          );
                        }}
                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:border-amber-400 hover:bg-amber-50 text-slate-700 text-[11px] font-bold cursor-pointer transition-colors"
                      >
                        ✎ 이름 바꾸기
                      </button>
                      {isActive ? (
                        <span
                          aria-label="현재 선택됨"
                          className="w-5 h-5 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center text-xs font-black"
                        >
                          ✓
                        </span>
                      ) : (
                        <span className="w-5 h-5 rounded-full border border-slate-300" />
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={profile.id}
                  className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  {avatarAndName}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isConfirmingDelete ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(profile.id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer"
                        >
                          지우기
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
                        >
                          취소
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          aria-label={`${profile.name} 이름 수정`}
                          onClick={() => startEdit(profile.id, profile.name)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                        >
                          수정
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            aria-label={`${profile.name} 삭제`}
                            onClick={() => {
                              setEditingId(null);
                              setConfirmDeleteId(profile.id);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold cursor-pointer"
                          >
                            삭제
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 새 학생 추가 (선택 모드에서만 노출) */}
          {!isManageMode && (
            <div className="pt-2 border-t border-slate-100">
              {!isAddOpen ? (
                <button
                  type="button"
                  onClick={() => setIsAddOpen(true)}
                  className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 hover:border-amber-400 hover:bg-amber-50/50 text-slate-600 hover:text-slate-900 text-xs font-bold cursor-pointer transition-colors"
                >
                  + 새로운 사용자 추가하기
                </button>
              ) : (
                <form onSubmit={handleCreate} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="이름 또는 별명을 입력하세요."
                    maxLength={20}
                    autoFocus
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-extrabold shrink-0 cursor-pointer"
                  >
                    추가하고 시작
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddOpen(false);
                      setNewName('');
                    }}
                    className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold shrink-0 cursor-pointer"
                  >
                    취소
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
