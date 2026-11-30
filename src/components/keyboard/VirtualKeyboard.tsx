import {
  KEYBOARD_ROWS,
  KEYBOARD_SSOT,
  type KeyConfig,
  THEME_PALETTE,
} from '../../constants/keyboardLayout';

export interface VirtualKeyboardProps {
  targetKeyCode?: string;
  /** F/J 홈 체크인 등 복수 키를 동시에 강조할 때 사용 */
  highlightKeyCodes?: readonly string[];
  targetNeedsShift?: boolean;
  /** 현재 스테이지에서 허용된 키 집합 (미지정 시 전체 활성) */
  allowedKeyCodes?: ReadonlySet<string>;
  isErrorState?: boolean;
}

const ROW_OFFSETS: Record<'row1' | 'row2' | 'row3' | 'row4', string> = {
  row1: 'pl-0',
  row2: 'pl-5',
  row3: 'pl-8',
  row4: 'pl-12',
};

export function VirtualKeyboard({
  targetKeyCode,
  highlightKeyCodes,
  targetNeedsShift = false,
  allowedKeyCodes,
  isErrorState = false,
}: VirtualKeyboardProps) {
  const isKeyHighlighted = (code: string): boolean => {
    if (highlightKeyCodes && highlightKeyCodes.length > 0) {
      return highlightKeyCodes.includes(code);
    }
    return targetKeyCode === code;
  };

  const renderKeyCap = (config: KeyConfig) => {
    const highlighted = isKeyHighlighted(config.code);
    const isBackspaceGuide =
      isErrorState && config.code === 'Backspace' && highlighted;
    const isAllowed =
      !allowedKeyCodes ||
      allowedKeyCodes.has(config.code) ||
      highlighted;

    const baseColor = THEME_PALETTE[config.colorGroup];
    const isBackspace = config.code === 'Backspace';
    const isSpace = config.code === 'Space';

    return (
      <div
        key={config.code}
        data-key-code={config.code}
        style={{
          backgroundColor: isBackspaceGuide
            ? '#FECDD3'
            : `${baseColor}CC`,
        }}
        className={[
          'relative flex flex-col items-center justify-center rounded-xl border-2 select-none transition-all duration-150 shadow-sm',
          isSpace
            ? 'w-56 h-10'
            : isBackspace
              ? 'w-16 h-10'
              : 'w-11 h-11',
          !isAllowed ? 'opacity-50' : 'opacity-100',
          isBackspaceGuide
            ? 'border-rose-500 ring-4 ring-rose-300/70 scale-105 z-10'
            : highlighted
              ? 'border-slate-800 scale-105 z-10 animate-target-ring'
              : 'border-white/80',
        ].join(' ')}
      >
        {/* 한글 자모 (상단/중앙) */}
        <span
          className={[
            'font-bold leading-none text-slate-800',
            isBackspace ? 'text-[11px]' : 'text-base',
          ].join(' ')}
        >
          {isSpace
            ? '스페이스'
            : targetNeedsShift && highlighted && config.charKoShift
              ? config.charKoShift
              : config.charKo}
        </span>

        {/* 영문 각인 (우측 하단 보조) */}
        {!isSpace && !isBackspace && (
          <span className="text-[9px] font-semibold text-slate-500 leading-none mt-0.5">
            {config.charEn}
          </span>
        )}

        {/* F / J 홈 포지션 물리적 돌기 마커 */}
        {config.isHomePosition && (
          <span
            aria-label="홈 포지션 돌기"
            className="absolute bottom-1 w-4 h-1 rounded-full bg-slate-700/80"
          />
        )}
      </div>
    );
  };

  const renderRow = (rowKey: 'row1' | 'row2' | 'row3' | 'row4') => (
    <div className={`flex items-center gap-1.5 ${ROW_OFFSETS[rowKey]}`}>
      {KEYBOARD_ROWS[rowKey].map((code) => {
        const config = KEYBOARD_SSOT[code];
        return config ? renderKeyCap(config) : null;
      })}
    </div>
  );

  return (
    <div
      className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-white/85 backdrop-blur-sm border border-slate-200/90 shadow-md select-none"
      aria-label="두벌식 가상 키보드"
    >
      {renderRow('row1')}
      {renderRow('row2')}
      {renderRow('row3')}
      {renderRow('row4')}
      <div className="flex items-center justify-center gap-2 pt-0.5">
        {targetNeedsShift && (
          <span className="px-2.5 py-1 rounded-lg bg-amber-100 border border-amber-400 text-amber-800 text-xs font-bold">
            Shift +
          </span>
        )}
        {renderKeyCap(KEYBOARD_SSOT.Space)}
      </div>
    </div>
  );
}
