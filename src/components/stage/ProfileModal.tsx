import { useRef, useState } from 'react';
import {
  exportProgressBackup,
  importProgressBackup,
  type UserProgressV1,
} from '../../storage/progressStorage';

export interface ProfileModalProps {
  visible: boolean;
  progress: UserProgressV1;
  onSelectProfile: (profileId: string) => void;
  onAddProfile: (name: string) => void;
  onImportProgress: (restored: UserProgressV1) => void;
  onClose: () => void;
}

export function ProfileModal({
  visible,
  progress,
  onSelectProfile,
  onAddProfile,
  onImportProgress,
  onClose,
}: ProfileModalProps) {
  const [newName, setNewName] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!visible) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddProfile(trimmed);
    setNewName('');
    setStatusMsg(`'${trimmed}' 학생이 추가되었어요.`);
  };

  const handleExport = () => {
    const json = exportProgressBackup(progress);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `komataja-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('진도 백업 파일을 저장했어요.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = importProgressBackup(text);
      onImportProgress(restored);
      setStatusMsg('백업 파일에서 진도를 복원했어요.');
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : '백업 파일을 읽지 못했어요.',
      );
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      role="dialog"
      aria-label="학생 선택 및 진도 백업"
      onKeyDown={(e) => e.stopPropagation()}
      className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs pointer-events-auto"
    >
      <div className="w-full max-w-md mx-4 p-6 rounded-3xl bg-white border-2 border-slate-200 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-800">
            학생 선택 및 진도 관리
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
        <div className="space-y-1.5 max-h-40 overflow-y-auto">
          {progress.profiles.map((profile) => {
            const isActive = profile.id === progress.activeProfileId;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => onSelectProfile(profile.id)}
                className={[
                  'w-full flex items-center justify-between px-3.5 py-2 rounded-xl border text-sm font-bold transition-colors cursor-pointer',
                  isActive
                    ? 'bg-amber-50 border-amber-400 text-slate-900'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700',
                ].join(' ')}
              >
                <span>
                  {isActive ? '⭐ ' : ''}
                  {profile.name}
                </span>
                <span className="text-xs text-slate-500">
                  완료 {profile.clearedStageIds.length}단계
                </span>
              </button>
            );
          })}
        </div>

        {/* 새 학생 추가 */}
        <form onSubmit={handleCreate} className="flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="새 학생 이름 (예: 지민)"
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

        {/* JSON 백업 / 복원 */}
        <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex-1 px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold cursor-pointer"
          >
            JSON 내보내기
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer"
          >
            JSON 가져오기
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {statusMsg && (
          <p className="text-xs font-semibold text-center text-emerald-700">
            {statusMsg}
          </p>
        )}
      </div>
    </div>
  );
}
