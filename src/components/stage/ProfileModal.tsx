import { useState } from 'react';
import { type UserProgressV1 } from '../../storage/progressStorage';

export interface ProfileModalProps {
  visible: boolean;
  progress: UserProgressV1;
  isSheetConnected?: boolean;
  onSelectProfile: (profileId: string) => void;
  onAddProfile: (name: string) => void;
  onRenameProfile: (profileId: string, newName: string) => void;
  onDeleteProfile: (profileId: string) => void;
  onClose: () => void;
}

export function ProfileModal({
  visible,
  progress,
  isSheetConnected = false,
  onSelectProfile,
  onAddProfile,
  onRenameProfile,
  onDeleteProfile,
  onClose,
}: ProfileModalProps) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!visible) return null;

  const canDelete = progress.profiles.length > 1;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddProfile(trimmed);
    setNewName('');
    setEditingId(null);
    setConfirmDeleteId(null);
    setStatusMsg(`'${trimmed}' 학생이 추가되었어요.`);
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
    setStatusMsg(`이름이 '${trimmed}'(으)로 바뀌었어요.`);
  };

  const handleConfirmDelete = (profileId: string, name: string) => {
    onDeleteProfile(profileId);
    setConfirmDeleteId(null);
    if (editingId === profileId) setEditingId(null);
    setStatusMsg(`'${name}' 프로필을 지웠어요.`);
  };

  return (
    <div
      role="dialog"
      aria-label="학생 선택 및 이름 관리"
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          if (editingId) {
            setEditingId(null);
          } else if (confirmDeleteId) {
            setConfirmDeleteId(null);
          } else {
            onClose();
          }
        }
      }}
      className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs pointer-events-auto"
    >
      <div className="w-full max-w-md mx-4 p-6 rounded-3xl bg-white border-2 border-slate-200 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-800">
            학생 선택 및 이름 관리
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
          >
            닫기
          </button>
        </div>

        {/* 학생 목록 */}
        <div className="space-y-1.5 max-h-52 overflow-y-auto">
          {progress.profiles.map((profile) => {
            const isActive = profile.id === progress.activeProfileId;
            const isEditing = editingId === profile.id;
            const isConfirmingDelete = confirmDeleteId === profile.id;

            if (isEditing) {
              return (
                <form
                  key={profile.id}
                  onSubmit={(e) => handleSaveEdit(e, profile.id)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-amber-400 bg-amber-50/70"
                >
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    placeholder="이름 또는 별명 (예: 5번 민준)"
                    maxLength={20}
                    autoFocus
                    className="flex-1 min-w-0 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-800 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-bold cursor-pointer shrink-0"
                  >
                    저장
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer shrink-0"
                  >
                    취소
                  </button>
                </form>
              );
            }

            return (
              <div
                key={profile.id}
                className={[
                  'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-colors',
                  isActive
                    ? 'bg-amber-50 border-amber-400 text-slate-900'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700',
                ].join(' ')}
              >
                <button
                  type="button"
                  onClick={() => onSelectProfile(profile.id)}
                  className="flex-1 min-w-0 flex items-center justify-between text-left text-sm font-bold cursor-pointer"
                >
                  <span className="truncate">
                    {isActive ? '⭐ ' : ''}
                    {profile.name}
                  </span>
                  <span className="text-xs text-slate-500 shrink-0 ml-2">
                    완료 {profile.clearedStageIds.length}단계
                  </span>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  {isConfirmingDelete ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          handleConfirmDelete(profile.id, profile.name)
                        }
                        className="px-2 py-1 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer"
                      >
                        삭제 확인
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
                        className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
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
                          className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold cursor-pointer"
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

        {/* 새 학생 추가 */}
        <form onSubmit={handleCreate} className="flex gap-2 pt-2 border-t border-slate-200">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="새 이름 또는 별명 (예: 5번 민준)"
            maxLength={20}
            className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 text-sm font-bold cursor-pointer"
          >
            추가
          </button>
        </form>

        {statusMsg && (
          <p className="text-xs font-semibold text-center text-emerald-700">
            {statusMsg}
          </p>
        )}

        {isSheetConnected && (
          <p className="text-xs font-semibold text-center text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl py-1.5 px-3">
            🟢 선생님 시트와 연결되어 있어요
          </p>
        )}
      </div>
    </div>
  );
}
