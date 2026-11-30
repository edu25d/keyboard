/**
 * 한글 유니코드 분해 및 실시간 모핑 합성 유틸리티
 * sc_taja 유니코드 분해 알고리즘(decomposeHangulChar)을 TypeScript로 이식하고
 * 2벌식 실시간 모핑 조립(assembleHangul, getMorphingDisplayChar)을 제공합니다.
 */

const HANGUL_SYLLABLE_START = 0xac00;
const HANGUL_SYLLABLE_END = 0xd7a3;

export const CHO = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
  'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
] as const;

export const JUN = [
  'ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ',
  'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ',
] as const;

export const JON = [
  '', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ',
  'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ',
  'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
] as const;

export const COMPLEX_JUN: Readonly<Record<string, readonly [string, string]>> = {
  'ㅘ': ['ㅗ', 'ㅏ'],
  'ㅙ': ['ㅗ', 'ㅐ'],
  'ㅚ': ['ㅗ', 'ㅣ'],
  'ㅝ': ['ㅜ', 'ㅓ'],
  'ㅞ': ['ㅜ', 'ㅔ'],
  'ㅟ': ['ㅜ', 'ㅣ'],
  'ㅢ': ['ㅡ', 'ㅣ'],
};

export const COMPLEX_JON: Readonly<Record<string, readonly [string, string]>> = {
  'ㄳ': ['ㄱ', 'ㅅ'],
  'ㄵ': ['ㄴ', 'ㅈ'],
  'ㄶ': ['ㄴ', 'ㅎ'],
  'ㄺ': ['ㄹ', 'ㄱ'],
  'ㄻ': ['ㄹ', 'ㅁ'],
  'ㄼ': ['ㄹ', 'ㅂ'],
  'ㄽ': ['ㄹ', 'ㅅ'],
  'ㄾ': ['ㄹ', 'ㅌ'],
  'ㄿ': ['ㄹ', 'ㅍ'],
  'ㅀ': ['ㄹ', 'ㅎ'],
  'ㅄ': ['ㅂ', 'ㅅ'],
};

const CHO_INDEX = new Map<string, number>(CHO.map((c, i) => [c, i]));
const JUN_INDEX = new Map<string, number>(JUN.map((v, i) => [v, i]));
const JON_INDEX = new Map<string, number>(
  JON.map((c, i) => [c, i] as const).filter(([c]) => c !== ''),
);

const COMBINE_JUN = new Map<string, string>(
  Object.entries(COMPLEX_JUN).map(([combined, [a, b]]) => [`${a}${b}`, combined]),
);

const COMBINE_JON = new Map<string, string>(
  Object.entries(COMPLEX_JON).map(([combined, [a, b]]) => [`${a}${b}`, combined]),
);

function composeSyllable(choIdx: number, junIdx: number, jonIdx = 0): string {
  const code = HANGUL_SYLLABLE_START + choIdx * 588 + junIdx * 28 + jonIdx;
  return String.fromCharCode(code);
}

/**
 * 단일 한글 음절 또는 자모를 두벌식 입력 순서의 기본 자모 배열로 분해합니다.
 * 예: '헐' -> ['ㅎ', 'ㅓ', 'ㄹ'], '광' -> ['ㄱ', 'ㅗ', 'ㅏ', 'ㅇ']
 */
export function decomposeHangulChar(ch: string): string[] {
  if (!ch) return [];

  const code = ch.charCodeAt(0);
  if (code >= HANGUL_SYLLABLE_START && code <= HANGUL_SYLLABLE_END) {
    const offset = code - HANGUL_SYLLABLE_START;
    const choIdx = Math.floor(offset / 588);
    const junIdx = Math.floor((offset % 588) / 28);
    const jonIdx = offset % 28;

    const result: string[] = [CHO[choIdx]];
    const junChar = JUN[junIdx];
    const complexJun = COMPLEX_JUN[junChar];
    if (complexJun) {
      result.push(...complexJun);
    } else {
      result.push(junChar);
    }

    if (jonIdx > 0) {
      const jonChar = JON[jonIdx];
      const complexJon = COMPLEX_JON[jonChar];
      if (complexJon) {
        result.push(...complexJon);
      } else {
        result.push(jonChar);
      }
    }

    return result;
  }

  if (COMPLEX_JUN[ch]) return [...COMPLEX_JUN[ch]];
  if (COMPLEX_JON[ch]) return [...COMPLEX_JON[ch]];
  return [ch];
}

/**
 * 문자열 전체를 두벌식 입력 순서의 기본 자모 배열로 분해합니다.
 */
export function decomposeText(str: string): string[] {
  const jamoList: string[] = [];
  for (let i = 0; i < str.length; i++) {
    jamoList.push(...decomposeHangulChar(str[i]));
  }
  return jamoList;
}

/**
 * 자모 배열을 두벌식 결합 규칙에 따라 실시간으로 조합하여 문자열로 반환합니다.
 * 예: ['ㅎ'] -> 'ㅎ', ['ㅎ', 'ㅓ'] -> '허', ['ㅎ', 'ㅓ', 'ㄹ'] -> '헐'
 */
export function assembleHangul(jamos: readonly string[]): string {
  if (jamos.length === 0) return '';

  let output = '';
  let choIdx: number | null = null;
  let junIdx: number | null = null;
  let jonIdx: number | null = null;

  const flush = () => {
    if (choIdx !== null && junIdx !== null) {
      output += composeSyllable(choIdx, junIdx, jonIdx ?? 0);
    } else if (choIdx !== null) {
      output += CHO[choIdx];
    } else if (junIdx !== null) {
      output += JUN[junIdx];
    }
    choIdx = null;
    junIdx = null;
    jonIdx = null;
  };

  for (const jamo of jamos) {
    const isCho = CHO_INDEX.has(jamo);
    const isJun = JUN_INDEX.has(jamo);

    if (!isCho && !isJun) {
      flush();
      output += jamo;
      continue;
    }

    if (isCho) {
      if (choIdx === null && junIdx === null) {
        choIdx = CHO_INDEX.get(jamo)!;
      } else if (choIdx !== null && junIdx === null) {
        flush();
        choIdx = CHO_INDEX.get(jamo)!;
      } else if (choIdx === null && junIdx !== null) {
        flush();
        choIdx = CHO_INDEX.get(jamo)!;
      } else if (choIdx !== null && junIdx !== null && jonIdx === null) {
        const candidateJon = JON_INDEX.get(jamo);
        if (candidateJon !== undefined) {
          jonIdx = candidateJon;
        } else {
          flush();
          choIdx = CHO_INDEX.get(jamo)!;
        }
      } else if (choIdx !== null && junIdx !== null && jonIdx !== null) {
        const combinedJon = COMBINE_JON.get(`${JON[jonIdx]}${jamo}`);
        if (combinedJon && JON_INDEX.has(combinedJon)) {
          jonIdx = JON_INDEX.get(combinedJon)!;
        } else {
          flush();
          choIdx = CHO_INDEX.get(jamo)!;
        }
      }
      continue;
    }

    // isJun === true
    if (choIdx === null && junIdx === null) {
      junIdx = JUN_INDEX.get(jamo)!;
    } else if (choIdx === null && junIdx !== null) {
      const combinedJun = COMBINE_JUN.get(`${JUN[junIdx]}${jamo}`);
      if (combinedJun && JUN_INDEX.has(combinedJun)) {
        junIdx = JUN_INDEX.get(combinedJun)!;
      } else {
        flush();
        junIdx = JUN_INDEX.get(jamo)!;
      }
    } else if (choIdx !== null && junIdx === null) {
      junIdx = JUN_INDEX.get(jamo)!;
    } else if (choIdx !== null && junIdx !== null && jonIdx === null) {
      const combinedJun = COMBINE_JUN.get(`${JUN[junIdx]}${jamo}`);
      if (combinedJun && JUN_INDEX.has(combinedJun)) {
        junIdx = JUN_INDEX.get(combinedJun)!;
      } else {
        flush();
        junIdx = JUN_INDEX.get(jamo)!;
      }
    } else if (choIdx !== null && junIdx !== null && jonIdx !== null) {
      const currentJon = JON[jonIdx];
      const splitJon = COMPLEX_JON[currentJon];
      if (splitJon) {
        const [keepJon, nextCho] = splitJon;
        output += composeSyllable(choIdx, junIdx, JON_INDEX.get(keepJon)!);
        choIdx = CHO_INDEX.get(nextCho)!;
        junIdx = JUN_INDEX.get(jamo)!;
        jonIdx = null;
      } else {
        output += composeSyllable(choIdx, junIdx, 0);
        choIdx = CHO_INDEX.get(currentJon)!;
        junIdx = JUN_INDEX.get(jamo)!;
        jonIdx = null;
      }
    }
  }

  flush();
  return output;
}

/**
 * 목표 글자(targetChar)와 현재까지 맞힌 타수(completedStrokes)를 받아
 * 모핑 카드에 표시할 중간/완성 글자를 반환합니다.
 * 예: getMorphingDisplayChar('헐', 0) -> ''
 *     getMorphingDisplayChar('헐', 1) -> 'ㅎ'
 *     getMorphingDisplayChar('헐', 2) -> '허'
 *     getMorphingDisplayChar('헐', 3) -> '헐'
 */
export function getMorphingDisplayChar(
  targetChar: string,
  completedStrokes: number,
): string {
  if (!targetChar || completedStrokes <= 0) return '';
  const jamos = decomposeHangulChar(targetChar);
  return assembleHangul(jamos.slice(0, completedStrokes));
}
