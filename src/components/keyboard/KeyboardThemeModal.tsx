import { useEffect, useState } from 'react';
import {
  APP_FONT_LIST,
  type AppFontId,
  KEYBOARD_THEME_LIST,
  type KeyboardThemeId,
} from '../../constants/keyboardThemes';

export interface KeyboardThemeModalProps {
  isOpen: boolean;
  selectedThemeId: KeyboardThemeId;
  selectedFontId: AppFontId;
  acornCount: number;
  onSelectTheme: (themeId: KeyboardThemeId) => void;
  onSelectFont: (fontId: AppFontId) => void;
  onClose: () => void;
}

export function KeyboardThemeModal({
  isOpen,
  selectedThemeId,
  selectedFontId,
  acornCount,
  onSelectTheme,
  onSelectFont,
  onClose,
}: KeyboardThemeModalProps) {
  const [activeTab, setActiveTab] = useState<'theme' | 'font'>('theme');

  useEffect(() => {
    if (!isOpen) return;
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="키보드 테마 및 글꼴 선택"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white border border-amber-200 shadow-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold mb-1.5">
              <span>🎨 키보드 꾸미기</span>
              <span>·</span>
              <span>🌰 보유 {acornCount}개</span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-800">
              키보드 테마 & 글꼴 바꾸기
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              원하는 테마와 글꼴을 선택하면 가상 키보드와 문제 카드에 바로 적용돼요.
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
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 mb-4">
          <button
            type="button"
            onClick={() => setActiveTab('theme')}
            className={[
              'flex-1 py-1.5 px-3 rounded-lg text-xs sm:text-sm font-extrabold transition-all cursor-pointer',
              activeTab === 'theme'
                ? 'bg-white text-amber-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-800',
            ].join(' ')}
          >
            ⌨️ 키보드 테마
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('font')}
            className={[
              'flex-1 py-1.5 px-3 rounded-lg text-xs sm:text-sm font-extrabold transition-all cursor-pointer',
              activeTab === 'font'
                ? 'bg-white text-amber-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-800',
            ].join(' ')}
          >
            🔤 글꼴 (키보드 · 문제)
          </button>
        </div>

        {activeTab === 'theme' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {KEYBOARD_THEME_LIST.map((theme) => {
              const isSelected = theme.id === selectedThemeId;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onSelectTheme(theme.id)}
                  className={[
                    'text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col gap-2',
                    isSelected
                      ? 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-200 shadow-sm'
                      : 'border-slate-200 hover:border-amber-300 bg-white hover:bg-slate-50/70',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                      <span>{theme.emoji}</span>
                      <span>{theme.name}</span>
                    </span>
                    <span
                      className={[
                        'px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0',
                        isSelected
                          ? 'bg-amber-400 text-white'
                          : 'bg-slate-100 text-slate-600',
                      ].join(' ')}
                    >
                      {isSelected
                        ? '적용 중'
                        : theme.acornCost === 0
                          ? '기본'
                          : `🌰 ${theme.acornCost}`}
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
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {APP_FONT_LIST.map((font) => {
              const isSelected = font.id === selectedFontId;
              return (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => onSelectFont(font.id)}
                  style={{ fontFamily: font.fontFamily }}
                  className={[
                    'text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col gap-2',
                    isSelected
                      ? 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-200 shadow-sm'
                      : 'border-slate-200 hover:border-amber-300 bg-white hover:bg-slate-50/70',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                      <span>{font.emoji}</span>
                      <span>{font.name}</span>
                    </span>
                    <span
                      className={[
                        'px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0',
                        isSelected
                          ? 'bg-amber-400 text-white'
                          : 'bg-slate-100 text-slate-600',
                      ].join(' ')}
                    >
                      {isSelected
                        ? '적용 중'
                        : font.acornCost === 0
                          ? '기본'
                          : `🌰 ${font.acornCost}`}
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
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-extrabold shadow-sm cursor-pointer transition-colors"
          >
            이 설정으로 연습하기
          </button>
        </div>
      </div>
    </div>
  );
}
