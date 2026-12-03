import { useEffect, useState } from 'react';
import {
  APP_FONT_LIST,
  type AppFontId,
  KEYBOARD_THEME_LIST,
  type KeyboardThemeId,
} from '../../constants/keyboardThemes';
import {
  STAGE_THEME_LIST,
  type StageThemeId,
} from '../../constants/stageThemes';
import { AcornIcon } from '../common/AcornIcon';

export interface KeyboardThemeModalProps {
  isOpen: boolean;
  selectedThemeId: KeyboardThemeId;
  selectedFontId: AppFontId;
  selectedStageThemeId: StageThemeId;
  unlockedThemeIds: ReadonlySet<string>;
  unlockedFontIds: ReadonlySet<string>;
  unlockedStageThemeIds: ReadonlySet<string>;
  acornCount: number;
  onSelectTheme: (themeId: KeyboardThemeId) => void;
  onSelectFont: (fontId: AppFontId) => void;
  onSelectStageTheme: (stageThemeId: StageThemeId) => void;
  onClose: () => void;
}

interface PendingPurchase {
  kind: 'theme' | 'font' | 'stage';
  id: string;
  name: string;
  cost: number;
}

export function KeyboardThemeModal({
  isOpen,
  selectedThemeId,
  selectedFontId,
  selectedStageThemeId,
  unlockedThemeIds,
  unlockedFontIds,
  unlockedStageThemeIds,
  acornCount,
  onSelectTheme,
  onSelectFont,
  onSelectStageTheme,
  onClose,
}: KeyboardThemeModalProps) {
  const [activeTab, setActiveTab] = useState<'theme' | 'font' | 'stage'>('theme');
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [pendingPurchase, setPendingPurchase] = useState<PendingPurchase | null>(
    null,
  );

  useEffect(() => {
    if (!isOpen) {
      setNoticeMessage(null);
      setPendingPurchase(null);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleItemClick = (
    kind: PendingPurchase['kind'],
    id: string,
    cost: number,
    name: string,
    isUnlocked: boolean,
    onApply: () => void,
  ) => {
    if (isUnlocked) {
      setPendingPurchase(null);
      setNoticeMessage(null);
      onApply();
      return;
    }

    setPendingPurchase({ kind, id, name, cost });
    setNoticeMessage(null);
  };

  const handleConfirmPurchase = () => {
    if (!pendingPurchase || acornCount < pendingPurchase.cost) return;

    if (pendingPurchase.kind === 'theme') {
      onSelectTheme(pendingPurchase.id as KeyboardThemeId);
    } else if (pendingPurchase.kind === 'font') {
      onSelectFont(pendingPurchase.id as AppFontId);
    } else {
      onSelectStageTheme(pendingPurchase.id as StageThemeId);
    }

    setNoticeMessage(
      `도토리 ${pendingPurchase.cost}개로 '${pendingPurchase.name}'을(를) 구입하고 적용했어요!`,
    );
    setPendingPurchase(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="도토리 상점"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white border border-amber-200 shadow-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-800">
                도토리 상점
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                <AcornIcon className="w-3.5 h-3.5" /> 보유 도토리 {acornCount}개
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              모은 도토리로 테마와 글꼴을 구입하면 언제든 자유롭게 바꿔 쓸 수 있어요.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-sm flex items-center justify-center cursor-pointer shrink-0"
            aria-label="닫기"
          >
            ✕
          </button>
        </div>

        {/* 탭 전환 */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 mb-3">
          <button
            type="button"
            onClick={() => {
              setActiveTab('theme');
              setNoticeMessage(null);
              setPendingPurchase(null);
            }}
            className={[
              'flex-1 py-1.5 px-3 rounded-lg text-xs sm:text-sm font-extrabold transition-all cursor-pointer',
              activeTab === 'theme'
                ? 'bg-white text-amber-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-800',
            ].join(' ')}
          >
            ⌨️ 키보드
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('font');
              setNoticeMessage(null);
              setPendingPurchase(null);
            }}
            className={[
              'flex-1 py-1.5 px-3 rounded-lg text-xs sm:text-sm font-extrabold transition-all cursor-pointer',
              activeTab === 'font'
                ? 'bg-white text-amber-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-800',
            ].join(' ')}
          >
            🔤 글꼴
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('stage');
              setNoticeMessage(null);
              setPendingPurchase(null);
            }}
            className={[
              'flex-1 py-1.5 px-3 rounded-lg text-xs sm:text-sm font-extrabold transition-all cursor-pointer',
              activeTab === 'stage'
                ? 'bg-white text-amber-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-800',
            ].join(' ')}
          >
            🎨 배경
          </button>
        </div>

        {noticeMessage && (
          <div
            role="status"
            aria-live="polite"
            className="mb-3 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold text-center"
          >
            {noticeMessage}
          </div>
        )}

        {activeTab === 'theme' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {KEYBOARD_THEME_LIST.map((theme) => {
              const isSelected = theme.id === selectedThemeId;
              const isUnlocked =
                theme.acornCost === 0 || unlockedThemeIds.has(theme.id);
              const canAfford = acornCount >= theme.acornCost;
              const isPending =
                pendingPurchase?.kind === 'theme' &&
                pendingPurchase.id === theme.id;

              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() =>
                    handleItemClick(
                      'theme',
                      theme.id,
                      theme.acornCost,
                      theme.name,
                      isUnlocked,
                      () => onSelectTheme(theme.id),
                    )
                  }
                  className={[
                    'text-left p-3.5 rounded-2xl border-2 transition-all flex flex-col gap-2 cursor-pointer',
                    isSelected
                      ? 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-200 shadow-sm'
                      : isPending
                        ? 'border-sky-400 bg-sky-50/70 ring-2 ring-sky-200 shadow-sm'
                        : isUnlocked || canAfford
                          ? 'border-slate-200 hover:border-amber-300 bg-white hover:bg-slate-50/70'
                          : 'border-slate-200 bg-slate-50/60 opacity-65',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                      <span>
                        {theme.emoji === '🌰' ? (
                          <AcornIcon className="w-4 h-4" />
                        ) : (
                          theme.emoji
                        )}
                      </span>
                      <span>{theme.name}</span>
                    </span>
                    <span
                      className={[
                        'px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 inline-flex items-center gap-1',
                        isSelected
                          ? 'bg-amber-400 text-white'
                          : isUnlocked
                            ? 'bg-emerald-100 text-emerald-700'
                            : canAfford
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-500',
                      ].join(' ')}
                    >
                      {isSelected ? (
                        '적용 중'
                      ) : theme.acornCost === 0 ? (
                        '기본'
                      ) : isUnlocked ? (
                        '보유 중'
                      ) : canAfford ? (
                        <>
                          <AcornIcon className="w-3 h-3" />
                          <span>{theme.acornCost}</span>
                        </>
                      ) : (
                        <>
                          <span>🔒</span>
                          <AcornIcon className="w-3 h-3" />
                          <span>{theme.acornCost}</span>
                        </>
                      )}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 leading-snug">
                    {theme.description}
                  </p>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5">
                      {theme.previewSwatches.map((hex, i) => (
                        <span
                          key={`${theme.id}-${i}`}
                          className="w-6 h-4 rounded-md border border-black/10 shadow-2xs"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    {theme.stickerImage && (
                      <img
                        src={theme.stickerImage}
                        alt=""
                        aria-hidden="true"
                        className="h-7 w-auto object-contain mix-blend-multiply"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : activeTab === 'font' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {APP_FONT_LIST.map((font) => {
              const isSelected = font.id === selectedFontId;
              const isUnlocked =
                font.acornCost === 0 || unlockedFontIds.has(font.id);
              const canAfford = acornCount >= font.acornCost;
              const isPending =
                pendingPurchase?.kind === 'font' &&
                pendingPurchase.id === font.id;

              return (
                <button
                  key={font.id}
                  type="button"
                  onClick={() =>
                    handleItemClick(
                      'font',
                      font.id,
                      font.acornCost,
                      font.name,
                      isUnlocked,
                      () => onSelectFont(font.id),
                    )
                  }
                  style={{ fontFamily: font.fontFamily }}
                  className={[
                    'text-left p-3.5 rounded-2xl border-2 transition-all flex flex-col gap-2 cursor-pointer',
                    isSelected
                      ? 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-200 shadow-sm'
                      : isPending
                        ? 'border-sky-400 bg-sky-50/70 ring-2 ring-sky-200 shadow-sm'
                        : isUnlocked || canAfford
                          ? 'border-slate-200 hover:border-amber-300 bg-white hover:bg-slate-50/70'
                          : 'border-slate-200 bg-slate-50/60 opacity-65',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                      <span>{font.emoji}</span>
                      <span>{font.name}</span>
                    </span>
                    <span
                      className={[
                        'px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 inline-flex items-center gap-1',
                        isSelected
                          ? 'bg-amber-400 text-white'
                          : isUnlocked
                            ? 'bg-emerald-100 text-emerald-700'
                            : canAfford
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-500',
                      ].join(' ')}
                    >
                      {isSelected ? (
                        '적용 중'
                      ) : font.acornCost === 0 ? (
                        '기본'
                      ) : isUnlocked ? (
                        '보유 중'
                      ) : canAfford ? (
                        <>
                          <AcornIcon className="w-3 h-3" />
                          <span>{font.acornCost}</span>
                        </>
                      ) : (
                        <>
                          <span>🔒</span>
                          <AcornIcon className="w-3 h-3" />
                          <span>{font.acornCost}</span>
                        </>
                      )}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 leading-snug">
                    {font.description}
                  </p>

                  <div
                    className="mt-0.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-base font-bold text-slate-800 truncate"
                    style={{ fontFamily: font.fontFamily }}
                  >
                    {font.sampleText}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {STAGE_THEME_LIST.map((stageTheme) => {
              const isSelected = stageTheme.id === selectedStageThemeId;
              const isUnlocked =
                stageTheme.acornCost === 0 ||
                unlockedStageThemeIds.has(stageTheme.id);
              const canAfford = acornCount >= stageTheme.acornCost;
              const isPending =
                pendingPurchase?.kind === 'stage' &&
                pendingPurchase.id === stageTheme.id;

              return (
                <button
                  key={stageTheme.id}
                  type="button"
                  onClick={() =>
                    handleItemClick(
                      'stage',
                      stageTheme.id,
                      stageTheme.acornCost,
                      stageTheme.name,
                      isUnlocked,
                      () => onSelectStageTheme(stageTheme.id),
                    )
                  }
                  className={[
                    'text-left p-3.5 rounded-2xl border-2 transition-all flex flex-col gap-2 cursor-pointer',
                    isSelected
                      ? 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-200 shadow-sm'
                      : isPending
                        ? 'border-sky-400 bg-sky-50/70 ring-2 ring-sky-200 shadow-sm'
                        : isUnlocked || canAfford
                          ? 'border-slate-200 hover:border-amber-300 bg-white hover:bg-slate-50/70'
                          : 'border-slate-200 bg-slate-50/60 opacity-65',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5 min-w-0">
                      <span className="shrink-0">{stageTheme.emoji}</span>
                      <span className="whitespace-nowrap truncate">{stageTheme.name}</span>
                    </span>
                    <span
                      className={[
                        'px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 inline-flex items-center gap-1',
                        isSelected
                          ? 'bg-amber-400 text-white'
                          : isUnlocked
                            ? 'bg-emerald-100 text-emerald-700'
                            : canAfford
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-500',
                      ].join(' ')}
                    >
                      {isSelected ? (
                        '적용 중'
                      ) : stageTheme.acornCost === 0 ? (
                        '기본'
                      ) : isUnlocked ? (
                        '보유 중'
                      ) : canAfford ? (
                        <>
                          <AcornIcon className="w-3 h-3" />
                          <span>{stageTheme.acornCost}</span>
                        </>
                      ) : (
                        <>
                          <span>🔒</span>
                          <AcornIcon className="w-3 h-3" />
                          <span>{stageTheme.acornCost}</span>
                        </>
                      )}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 leading-snug">
                    {stageTheme.description}
                  </p>

                  <div className="flex items-center gap-1.5 pt-1">
                    {stageTheme.previewSwatches.map((hex, i) => (
                      <span
                        key={`${stageTheme.id}-${i}`}
                        className="w-6 h-4 rounded-md border border-black/10 shadow-2xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-4 flex items-center justify-end gap-3">
          {pendingPurchase ? (
            <>
              {acornCount < pendingPurchase.cost && (
                <span className="text-xs font-semibold text-amber-700/80">
                  도토리 {pendingPurchase.cost - acornCount}개 부족
                </span>
              )}
              <button
                type="button"
                onClick={handleConfirmPurchase}
                disabled={acornCount < pendingPurchase.cost}
                className={[
                  'min-w-40 inline-flex items-center justify-center gap-1 whitespace-nowrap tabular-nums px-4 py-2 rounded-xl text-sm font-extrabold shadow-sm transition-colors',
                  acornCount >= pendingPurchase.cost
                    ? 'bg-sky-500 hover:bg-sky-600 text-white cursor-pointer'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed',
                ].join(' ')}
              >
                <span>구입하기 (</span>
                <AcornIcon className="w-3.5 h-3.5" />
                <span>{pendingPurchase.cost})</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-extrabold shadow-sm cursor-pointer transition-colors"
            >
              이 설정으로 연습하기
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
