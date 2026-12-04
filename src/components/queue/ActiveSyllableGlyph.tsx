import { assembleHangul, decomposeText } from '../../utils/hangul';
import { getErrorOverlayStyle } from '../../utils/hangulErrorClip';

export function displayChar(ch: string): string {
  return ch === ' ' ? '␣' : ch;
}

/**
 * 단일 음절의 워터마크 + 실시간 모핑 + 부분 오타 클리핑을 렌더링하는 공용 뷰.
 * 1음절 카드와 시안 B 단어 카드 내 활성 글자 슬롯이 동일 로직을 공유합니다.
 */
export function ActiveSyllableGlyph({
  targetChar,
  morphingDisplayChar,
  errorJamo,
  isErrorState,
  textSizeClass,
  errorTextSizeClass,
  fontSizePx,
  errorFontSizePx,
  fontFamily,
  watermarkTextClass = 'text-slate-300',
  typedTextClass = 'text-slate-800',
}: {
  targetChar: string;
  morphingDisplayChar: string;
  errorJamo: string;
  isErrorState: boolean;
  textSizeClass: string;
  errorTextSizeClass: string;
  fontSizePx?: number;
  errorFontSizePx?: number;
  fontFamily?: string;
  watermarkTextClass?: string;
  typedTextClass?: string;
}) {
  const isSpace = targetChar === ' ';
  const mainFontStyle = fontSizePx ? { fontSize: `${fontSizePx}px` } : undefined;
  const errFontStyle = errorFontSizePx
    ? { fontSize: `${errorFontSizePx}px` }
    : undefined;
  const activeErrorChar = isErrorState ? errorJamo || '✕' : '';
  const prefixJamos = morphingDisplayChar
    ? decomposeText(morphingDisplayChar)
    : [];
  const composedError =
    isErrorState && morphingDisplayChar && activeErrorChar !== '✕'
      ? assembleHangul([...prefixJamos, activeErrorChar])
      : '';
  const isSingleComposedError = composedError.length === 1;

  return (
    <div className="relative flex-1 w-full flex items-center justify-center">
      <span
        aria-hidden="true"
        style={mainFontStyle}
        className={[
          'absolute inset-0 flex items-center justify-center font-extrabold pointer-events-none',
          fontSizePx ? '' : textSizeClass,
          isSpace ? 'text-slate-300 scale-x-[0.7]' : watermarkTextClass,
        ].join(' ')}
      >
        {displayChar(targetChar)}
      </span>

      {isSingleComposedError ? (
        <span
          style={mainFontStyle}
          className={[
            'relative z-10 inline-block font-extrabold leading-none',
            fontSizePx ? '' : textSizeClass,
          ].join(' ')}
        >
          <span className={typedTextClass}>{composedError}</span>
          <span
            aria-hidden="true"
            className="absolute inset-0 text-rose-500"
            style={getErrorOverlayStyle(
              composedError,
              prefixJamos,
              activeErrorChar,
              fontFamily,
            )}
          >
            {composedError}
          </span>
        </span>
      ) : (
        <span className="relative z-10 flex items-center justify-center gap-0.5 font-extrabold leading-none transition-transform duration-150">
          {morphingDisplayChar && (
            <span
              style={activeErrorChar ? errFontStyle : mainFontStyle}
              className={[
                fontSizePx
                  ? ''
                  : activeErrorChar
                    ? errorTextSizeClass
                    : textSizeClass,
                typedTextClass,
              ].join(' ')}
            >
              {morphingDisplayChar}
            </span>
          )}
          {activeErrorChar && (
            <span
              style={morphingDisplayChar ? errFontStyle : mainFontStyle}
              className={[
                fontSizePx
                  ? ''
                  : morphingDisplayChar
                    ? errorTextSizeClass
                    : textSizeClass,
                'text-rose-500',
              ].join(' ')}
            >
              {activeErrorChar}
            </span>
          )}
        </span>
      )}
    </div>
  );
}
