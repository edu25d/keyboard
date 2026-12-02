import { useLayoutEffect, useRef, useState } from 'react';
import {
  KEYBOARD_ROWS,
  KEYBOARD_SSOT,
  type KeyConfig,
} from '../../constants/keyboardLayout';
import {
  KEYBOARD_THEMES,
  type KeyboardThemeId,
} from '../../constants/keyboardThemes';
import { type ShiftSide } from '../../engine/TypingEngine';

export interface WaveFingerLabel {
  text: string;
  color: string;
  keyCodes: readonly string[];
}

export interface VirtualKeyboardProps {
  targetKeyCode?: string;
  /** F/J 홈 체크인 등 복수 키를 동시에 강조할 때 사용 */
  highlightKeyCodes?: readonly string[];
  /** 현재 글자에 쓰이는 키들 (살짝 밝게 준비 강조) */
  preparedKeyCodes?: readonly string[];
  targetNeedsShift?: boolean;
  /** 웨이브/안내 중 Shift 조합 기호(!, ? 등)를 키캡 중앙에 크게 표시할 키 목록 */
  shiftPromotedKeyCodes?: readonly string[];
  /** 대측 Shift 격리: 지정 시 해당 손(left/right)의 Shift 키만 강조 */
  targetShiftSide?: ShiftSide;
  /** 홈 포지션 체크인 대기 중 F/J 물리 돌기('_')만 반짝임 강조 */
  highlightHomeBumps?: boolean;
  /** 현재 스테이지에서 허용된 키 집합 (미지정 시 전체 활성) */
  allowedKeyCodes?: ReadonlySet<string>;
  isErrorState?: boolean;
  /** 3단계 이후 첫 오타 시 지우개 키 위 말풍선 안내 표시 */
  showBackspaceCoachmark?: boolean;
  /** 웨이브 중 활성화된 키 그룹 바로 위에 띄울 손가락 라벨 (단일) */
  waveFingerLabel?: WaveFingerLabel;
  /** 웨이브 중 복수의 키 그룹 위에 동시에 띄울 손가락 라벨 배열 */
  waveFingerLabels?: readonly WaveFingerLabel[];
  /** 가상 키보드 시각 테마 ID (기본값: 'macaron') */
  themeId?: KeyboardThemeId;
}

const ROW_OFFSETS: Record<'row1' | 'row2' | 'row3' | 'row4', string> = {
  row1: 'pl-0',
  row2: 'pl-[31px]',
  row3: 'pl-[46px]',
  row4: 'pl-0',
};

const SPECIAL_KEY_WIDTHS: Record<string, string> = {
  Backspace: 'w-[89px] h-[54px]',
  Enter: 'w-[105px] h-[54px]',
  ShiftLeft: 'w-[73px] h-[54px]',
  ShiftRight: 'w-[73px] h-[54px]',
  Space: 'w-[340px] h-11',
};

export function VirtualKeyboard({
  targetKeyCode,
  highlightKeyCodes,
  preparedKeyCodes = [],
  targetNeedsShift = false,
  shiftPromotedKeyCodes = [],
  targetShiftSide,
  highlightHomeBumps = false,
  allowedKeyCodes,
  isErrorState = false,
  showBackspaceCoachmark = false,
  waveFingerLabel,
  waveFingerLabels,
  themeId = 'macaron',
}: VirtualKeyboardProps) {
  const theme = KEYBOARD_THEMES[themeId] ?? KEYBOARD_THEMES.macaron;
  const keyboardRef = useRef<HTMLDivElement>(null);
  const [labelPositions, setLabelPositions] = useState<
    Array<{ text: string; color: string; left: number; top: number }>
  >([]);

  const activeLabels = waveFingerLabels?.length
    ? waveFingerLabels
    : waveFingerLabel
      ? [waveFingerLabel]
      : [];

  useLayoutEffect(() => {
    const kb = keyboardRef.current;
    if (!kb || activeLabels.length === 0) {
      setLabelPositions([]);
      return;
    }

    const nextPositions: Array<{
      text: string;
      color: string;
      left: number;
      top: number;
    }> = [];

    for (const label of activeLabels) {
      if (label.keyCodes.length === 0) continue;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let found = false;

      for (const code of label.keyCodes) {
        const el = kb.querySelector<HTMLElement>(`[data-key-code="${code}"]`);
        if (!el) continue;
        found = true;
        minX = Math.min(minX, el.offsetLeft);
        maxX = Math.max(maxX, el.offsetLeft + el.offsetWidth);
        minY = Math.min(minY, el.offsetTop);
      }

      if (found) {
        nextPositions.push({
          text: label.text,
          color: label.color,
          left: (minX + maxX) / 2,
          top: minY - 36,
        });
      }
    }

    setLabelPositions(nextPositions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waveFingerLabel, waveFingerLabels]);
  const isKeyHighlighted = (code: string): boolean => {
    if (highlightKeyCodes && highlightKeyCodes.length > 0) {
      return highlightKeyCodes.includes(code);
    }
    return targetKeyCode === code;
  };

  const renderKeyCap = (config: KeyConfig) => {
    const isShiftKey =
      config.code === 'ShiftLeft' || config.code === 'ShiftRight';
    const isTargetShiftKey =
      isShiftKey &&
      targetNeedsShift &&
      (!targetShiftSide ||
        (config.code === 'ShiftLeft' && targetShiftSide === 'left') ||
        (config.code === 'ShiftRight' && targetShiftSide === 'right'));
    const highlighted = isKeyHighlighted(config.code) || isTargetShiftKey;
    const isPrepared = !highlighted && preparedKeyCodes.includes(config.code);
    const isBackspaceGuide =
      isErrorState && config.code === 'Backspace' && highlighted;
    const isAllowed =
      !allowedKeyCodes ||
      allowedKeyCodes.has(config.code) ||
      highlighted ||
      isPrepared;

    const baseColor = theme.palette[config.colorGroup];
    const borderColors = theme.borderPalette[config.colorGroup];
    const isBackspace = config.code === 'Backspace';
    const isEnter = config.code === 'Enter';
    const isSpace = config.code === 'Space';
    const isWordKey = isBackspace || isEnter || isShiftKey || isSpace;
    const sizeClass = SPECIAL_KEY_WIDTHS[config.code] ?? 'w-[58px] h-[54px]';
    const shiftLabel = config.charKoShift ?? config.charShift;
    const isShiftPromoted =
      Boolean(shiftLabel) &&
      (shiftPromotedKeyCodes.includes(config.code) ||
        (highlighted && targetNeedsShift));

    const useContentDimOnly =
      (Boolean(config.isHomePosition) || Boolean(theme.opaqueKeyCaps)) &&
      !highlighted &&
      !isPrepared;
    const opacityClass = useContentDimOnly
      ? 'opacity-100'
      : highlighted || isPrepared
        ? 'opacity-100'
        : theme.isNeon
          ? isAllowed
            ? 'opacity-95'
            : 'opacity-55'
          : isAllowed
            ? 'opacity-72'
            : 'opacity-42';
    const homeKeyContentOpacity = useContentDimOnly
      ? isAllowed
        ? 'opacity-85'
        : 'opacity-40'
      : '';

    const keyBgColor = isBackspaceGuide
      ? '#FECDD3'
      : theme.opaqueKeyCaps
        ? baseColor
        : theme.isNeon
          ? highlighted
            ? `${baseColor}CC`
            : isPrepared
              ? `${baseColor}8C`
              : isAllowed
                ? `${baseColor}30`
                : `${baseColor}18`
          : highlighted
            ? `${baseColor}D9`
            : isPrepared
              ? `${baseColor}B8`
              : useContentDimOnly && !isAllowed
                ? `${baseColor}38`
                : useContentDimOnly
                  ? `${baseColor}59`
                  : `${baseColor}80`;

    // 불투명 키캡(원목 등)에서도 4단계 위계(비허용 < 허용 < 준비 < 현재입력)를
    // 투명도 없이 채도·명도 차이만으로 일관되게 구분
    const keyFilter =
      !isBackspaceGuide && theme.opaqueKeyCaps
        ? highlighted
          ? 'saturate(1.12) brightness(1.03)'
          : isPrepared
            ? 'saturate(1.0) brightness(1.0)'
            : isAllowed
              ? 'saturate(0.76) brightness(0.98)'
              : 'saturate(0.38) brightness(0.95)'
        : undefined;

    const keyBorderColor = isBackspaceGuide
      ? '#F43F5E'
      : highlighted
        ? borderColors.target
        : isPrepared
          ? borderColors.prepared
          : theme.isNeon
            ? isAllowed
              ? `${baseColor}B8`
              : `${baseColor}52`
            : undefined;

    const keyBoxShadow = isBackspaceGuide
      ? '0 0 0 3px rgba(244, 63, 94, 0.25)'
      : theme.isNeon
        ? highlighted
          ? `0 0 18px ${baseColor}E0, 0 0 0 3px ${borderColors.ring}`
          : isPrepared
            ? `0 0 10px ${baseColor}66`
            : isAllowed
              ? `0 0 8px ${baseColor}3D, inset 0 0 6px ${baseColor}1F`
              : undefined
        : highlighted
          ? `0 0 0 3px ${borderColors.ring}`
          : undefined;

    return (
      <div
        key={config.code}
        data-key-code={config.code}
        style={{
          backgroundColor: keyBgColor,
          borderColor: keyBorderColor,
          boxShadow: keyBoxShadow,
          filter: keyFilter,
        }}
        className={[
          'relative flex flex-col items-center justify-center select-none transition-all duration-150',
          theme.keyCapExtraClass,
          sizeClass,
          opacityClass,
          isBackspaceGuide
            ? 'scale-[1.03] z-10'
            : highlighted
              ? 'scale-[1.02] z-10'
              : theme.defaultBorderClass,
        ].join(' ')}
      >
        {/* Shift 조합 자모/기호 (우측 상단 위치 유지 + Shift 시 크기/굵기/아우라 강조) */}
        {shiftLabel && !isWordKey && (
          <span
            className={[
              'absolute leading-none transition-all duration-150',
              isShiftPromoted
                ? '-top-1 -right-1 z-20 px-1.5 py-0.5 rounded-md bg-rose-100/95 text-rose-700 text-sm font-extrabold ring-2 ring-rose-400/80 shadow-[0_0_10px_rgba(244,63,94,0.45)]'
                : targetNeedsShift && highlighted
                  ? 'top-1 right-1.5 text-[11px] font-extrabold text-rose-600 scale-110'
                  : `top-1 right-1.5 text-[10px] font-bold ${theme.shiftTextClass}`,
            ].join(' ')}
          >
            {shiftLabel}
          </span>
        )}

        {/* 기본 한글 자모 또는 기능 키 라벨 (물리 키캡 원래 배치 유지) */}
        <span
          className={[
            'font-bold leading-none',
            isShiftPromoted ? theme.primaryMutedTextClass : theme.primaryTextClass,
            isWordKey ? 'text-xs' : 'text-lg',
            homeKeyContentOpacity,
          ].join(' ')}
        >
          {isSpace ? '스페이스' : config.charKo}
        </span>

        {/* 영문 각인 (한글 자모가 배정된 키에만 하단 보조 표기) */}
        {!isWordKey && config.charKo !== config.charEn && (
          <span
            className={[
              `text-[10px] font-semibold leading-none mt-0.5 ${theme.secondaryTextClass}`,
              homeKeyContentOpacity,
            ].join(' ')}
          >
            {config.charEn}
          </span>
        )}

        {/* F / J 홈 포지션 물리적 돌기 마커 */}
        {config.isHomePosition && (
          <>
            {highlightHomeBumps && (
              <span
                aria-hidden="true"
                className="absolute bottom-0.5 w-6 h-2.5 rounded-full bg-rose-500/55 blur-[4px] animate-pulse pointer-events-none"
              />
            )}
            <span
              aria-label="홈 포지션 돌기"
              className={`absolute bottom-1 z-10 w-4 h-1 rounded-full ${theme.homeBumpClass}`}
            />
          </>
        )}

        {/* 첫 오타 지우개(←) 키 말풍선 코치마크 */}
        {showBackspaceCoachmark && isBackspaceGuide && (
          <div
            role="status"
            aria-live="polite"
            className="absolute bottom-full right-0 mb-2.5 w-60 px-3.5 py-2.5 rounded-2xl bg-rose-600 text-white text-xs font-bold leading-snug shadow-xl z-40 pointer-events-none animate-bounce"
          >
            <span>
              틀렸을 땐 오른손 새끼손가락으로{' '}
              <span className="underline decoration-amber-300 decoration-2 underline-offset-2">
                지우개(←)
              </span>
              를 눌러 고쳐보세요!
            </span>
            <span
              aria-hidden="true"
              className="absolute -bottom-1.5 right-8 w-3 h-3 bg-rose-600 rotate-45"
            />
          </div>
        )}
      </div>
    );
  };

  const renderRow = (rowKey: 'row1' | 'row2' | 'row3' | 'row4') => (
    <div className={`flex items-center gap-1 ${ROW_OFFSETS[rowKey]}`}>
      {KEYBOARD_ROWS[rowKey].map((code) => {
        const config = KEYBOARD_SSOT[code];
        return config ? renderKeyCap(config) : null;
      })}
    </div>
  );

  return (
    <div
      ref={keyboardRef}
      style={theme.frameStyle}
      className={`relative flex flex-col items-start gap-1.5 p-3 select-none transition-all duration-200 ${theme.frameClass}`}
      aria-label="두벌식 가상 키보드"
    >
      {renderRow('row1')}
      {renderRow('row2')}
      {renderRow('row3')}
      {renderRow('row4')}
      <div className="w-full flex items-center justify-center pt-0.5">
        {renderKeyCap(KEYBOARD_SSOT.Space)}
      </div>

      {theme.stickerImage && (
        <img
          src={theme.stickerImage}
          alt=""
          aria-hidden="true"
          className="absolute bottom-1.5 right-6 h-12 w-auto object-contain pointer-events-none select-none mix-blend-multiply drop-shadow-xs"
        />
      )}

      {labelPositions.map((pos, idx) => (
        <div
          key={`${pos.text}-${idx}`}
          aria-hidden="true"
          style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
          className="absolute z-30 -translate-x-1/2 pointer-events-none"
        >
          <div
            className="relative px-3 py-1 rounded-full text-xs font-extrabold text-white shadow-lg whitespace-nowrap"
            style={{ backgroundColor: pos.color }}
          >
            {pos.text}
            <span
              className="absolute left-1/2 -bottom-1 -translate-x-1/2 w-2.5 h-2.5 rotate-45"
              style={{ backgroundColor: pos.color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
