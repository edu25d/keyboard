import type { CSSProperties } from 'react';
import { JUN } from './hangul';

const HORIZONTAL_VOWELS = new Set(['ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ']);
const TWO_BAR_VOWELS = new Set(['ㅐ', 'ㅒ', 'ㅔ', 'ㅖ']);
const VOWEL_SET = new Set<string>(JUN);

export type ErrorPatternType =
  | 'vertical_vowel'
  | 'horizontal_vowel'
  | 'final_after_vertical'
  | 'final_after_horizontal'
  | 'complex_final_second';

interface ComponentInfo {
  pixels: number[];
  count: number;
  cx: number;
  cy: number;
  minY: number;
}

const clipCache = new Map<string, string>();
const overlayCache = new Map<string, CSSProperties>();

export function classifyErrorPattern(
  prefixJamos: readonly string[],
  errorJamo: string,
): ErrorPatternType {
  if (VOWEL_SET.has(errorJamo)) {
    return HORIZONTAL_VOWELS.has(errorJamo)
      ? 'horizontal_vowel'
      : 'vertical_vowel';
  }

  const lastPrefix = prefixJamos[prefixJamos.length - 1];
  const hasExistingJong =
    prefixJamos.length >= 3 && Boolean(lastPrefix) && !VOWEL_SET.has(lastPrefix);

  if (hasExistingJong) {
    return 'complex_final_second';
  }

  const hasHorizontalVowel = prefixJamos.some((j) => HORIZONTAL_VOWELS.has(j));
  return hasHorizontalVowel
    ? 'final_after_horizontal'
    : 'final_after_vertical';
}

function getDefaultClipPath(pattern: ErrorPatternType): string {
  switch (pattern) {
    case 'vertical_vowel':
      return 'inset(0 0 0 61.8%)';
    case 'horizontal_vowel':
      return 'inset(54.2% 0 0 0)';
    case 'final_after_vertical':
      return 'inset(58% 0 0 0)';
    case 'final_after_horizontal':
      return 'inset(61% 0 0 0)';
    case 'complex_final_second':
      return 'inset(58% 0 0 50%)';
  }
}

function findGapMidpointRatio(
  inkCounts: number[],
  startIdx: number,
  endIdx: number,
  boxStart: number,
  boxSize: number,
): number | null {
  const from = Math.max(0, Math.floor(startIdx));
  const to = Math.min(inkCounts.length - 1, Math.ceil(endIdx));
  if (from >= to || boxSize <= 0) return null;

  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let minInk = Infinity;
  let minInkIdx = -1;

  for (let i = from; i <= to; i++) {
    if (inkCounts[i] < minInk) {
      minInk = inkCounts[i];
      minInkIdx = i;
    }
    if (inkCounts[i] === 0) {
      if (curStart === -1) curStart = i;
      const len = i - curStart + 1;
      if (len > bestLen) {
        bestLen = len;
        bestStart = curStart;
      }
    } else {
      curStart = -1;
    }
  }

  if (bestStart !== -1 && bestLen >= 1) {
    const mid = bestStart + (bestLen - 1) / 2;
    return Math.min(0.8, Math.max(0.35, (mid - boxStart) / boxSize));
  }

  if (minInkIdx !== -1 && minInk < Infinity) {
    return Math.min(0.8, Math.max(0.35, (minInkIdx - boxStart) / boxSize));
  }

  return null;
}

function extractComponents(
  imageData: Uint8ClampedArray,
  size: number,
): ComponentInfo[] {
  const visited = new Uint8Array(size * size);
  const comps: ComponentInfo[] = [];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      if (visited[idx] || imageData[idx * 4 + 3] <= 24) continue;

      const queue = [idx];
      visited[idx] = 1;
      const pixels: number[] = [];
      let sumX = 0;
      let sumY = 0;
      let minY = y;

      while (queue.length > 0) {
        const cur = queue.pop()!;
        const cx = cur % size;
        const cy = (cur / size) | 0;
        pixels.push(cur);
        sumX += cx;
        sumY += cy;
        if (cy < minY) minY = cy;

        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx >= 0 && nx < size && ny >= 0 && ny < size) {
              const nIdx = ny * size + nx;
              if (!visited[nIdx] && imageData[nIdx * 4 + 3] > 24) {
                visited[nIdx] = 1;
                queue.push(nIdx);
              }
            }
          }
        }
      }

      if (pixels.length >= 10) {
        comps.push({
          pixels,
          count: pixels.length,
          cx: sumX / pixels.length,
          cy: sumY / pixels.length,
          minY,
        });
      }
    }
  }

  return comps;
}

function selectErrorComponents(
  comps: ComponentInfo[],
  pattern: ErrorPatternType,
  errorJamo: string,
  boxLeft: number,
  boxWidth: number,
  boxTop: number,
  boxHeight: number,
): ComponentInfo[] | null {
  if (comps.length < 2) return null;

  let selected: ComponentInfo[] = [];

  if (pattern === 'horizontal_vowel') {
    const bottomMost = comps.reduce((a, b) => (b.cy > a.cy ? b : a));
    if (bottomMost.cy > boxTop + boxHeight * 0.5) {
      selected = [bottomMost];
    }
  } else if (pattern === 'vertical_vowel') {
    if (TWO_BAR_VOWELS.has(errorJamo)) {
      selected = comps.filter((c) => c.cx > boxLeft + boxWidth * 0.55);
    } else {
      const rightMost = comps.reduce((a, b) => (b.cx > a.cx ? b : a));
      if (rightMost.cx > boxLeft + boxWidth * 0.5) {
        selected = [rightMost];
      }
    }
  } else if (
    pattern === 'final_after_vertical' ||
    pattern === 'final_after_horizontal'
  ) {
    const maxCy = Math.max(...comps.map((c) => c.cy));
    selected = comps.filter(
      (c) =>
        c.cy >= maxCy - boxHeight * 0.14 &&
        c.minY >= boxTop + boxHeight * 0.5,
    );
  } else if (pattern === 'complex_final_second') {
    const bottomComps = comps.filter(
      (c) => c.cy >= boxTop + boxHeight * 0.62,
    );
    if (bottomComps.length >= 2) {
      const rightMost = bottomComps.reduce((a, b) => (b.cx > a.cx ? b : a));
      selected = [rightMost];
    }
  }

  if (selected.length === 0 || selected.length >= comps.length) {
    return null;
  }

  return selected;
}

function buildComponentMaskUrl(
  selected: ComponentInfo[],
  size: number,
  boxLeft: number,
  boxTop: number,
  boxWidth: number,
  boxHeight: number,
): string | null {
  const maskW = Math.max(1, Math.round(boxWidth));
  const maskH = Math.max(1, Math.round(boxHeight));
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = maskW;
  maskCanvas.height = maskH;
  const mCtx = maskCanvas.getContext('2d');
  if (!mCtx) return null;

  const out = mCtx.createImageData(maskW, maskH);
  const outData = out.data;
  const originX = Math.round(boxLeft);
  const originY = Math.round(boxTop);

  // Dilate by 1px so anti-aliased edges of the red glyph remain crisp
  for (const comp of selected) {
    for (const idx of comp.pixels) {
      const px = (idx % size) - originX;
      const py = ((idx / size) | 0) - originY;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const tx = px + dx;
          const ty = py + dy;
          if (tx >= 0 && tx < maskW && ty >= 0 && ty < maskH) {
            outData[(ty * maskW + tx) * 4 + 3] = 255;
          }
        }
      }
    }
  }

  mCtx.putImageData(out, 0, 0);
  return maskCanvas.toDataURL();
}

function measureGlyphOverlay(
  composedChar: string,
  pattern: ErrorPatternType,
  errorJamo: string,
  fontFamily: string,
): { clipPath: string; maskUrl: string | null } | null {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  const size = 144;
  const fontSize = 72;
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  ctx.font = `800 ${fontSize}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#000000';
  ctx.fillText(composedChar, size / 2, size / 2);

  const metrics = ctx.measureText(composedChar);
  const boxWidth = metrics.width || fontSize;
  const boxHeight = fontSize;
  const boxLeft = size / 2 - boxWidth / 2;
  const boxTop = size / 2 - boxHeight / 2;

  const imageData = ctx.getImageData(0, 0, size, size).data;

  // 1) Try 2D connected component mask first (handles '소', '조', '초', '러', '허', '닭' cleanly)
  const comps = extractComponents(imageData, size);
  const selected = selectErrorComponents(
    comps,
    pattern,
    errorJamo,
    boxLeft,
    boxWidth,
    boxTop,
    boxHeight,
  );
  if (selected) {
    const maskUrl = buildComponentMaskUrl(
      selected,
      size,
      boxLeft,
      boxTop,
      boxWidth,
      boxHeight,
    );
    if (maskUrl) {
      return { clipPath: getDefaultClipPath(pattern), maskUrl };
    }
  }

  // 2) Fallback to 1D projection gap/valley clipPath for touching glyphs ('로', '모', '노', '머')
  const alphaAt = (x: number, y: number) => imageData[(y * size + x) * 4 + 3];
  const colInk = new Array<number>(size).fill(0);
  const rowInk = new Array<number>(size).fill(0);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (alphaAt(x, y) > 24) {
        colInk[x] += 1;
        rowInk[y] += 1;
      }
    }
  }

  if (pattern === 'vertical_vowel') {
    const ratio = findGapMidpointRatio(
      colInk,
      boxLeft + boxWidth * 0.4,
      boxLeft + boxWidth * 0.72,
      boxLeft,
      boxWidth,
    );
    return ratio !== null
      ? { clipPath: `inset(0 0 0 ${(ratio * 100).toFixed(1)}%)`, maskUrl: null }
      : null;
  }

  if (
    pattern === 'horizontal_vowel' ||
    pattern === 'final_after_vertical' ||
    pattern === 'final_after_horizontal'
  ) {
    const minR = pattern === 'final_after_horizontal' ? 0.48 : 0.42;
    const maxR = pattern === 'horizontal_vowel' ? 0.68 : 0.75;
    const ratio = findGapMidpointRatio(
      rowInk,
      boxTop + boxHeight * minR,
      boxTop + boxHeight * maxR,
      boxTop,
      boxHeight,
    );
    return ratio !== null
      ? { clipPath: `inset(${(ratio * 100).toFixed(1)}% 0 0 0)`, maskUrl: null }
      : null;
  }

  const yRatio =
    findGapMidpointRatio(
      rowInk,
      boxTop + boxHeight * 0.44,
      boxTop + boxHeight * 0.74,
      boxTop,
      boxHeight,
    ) ?? 0.58;

  const bottomStartY = Math.floor(boxTop + boxHeight * yRatio);
  const bottomColInk = new Array<number>(size).fill(0);
  for (let y = bottomStartY; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (alphaAt(x, y) > 24) {
        bottomColInk[x] += 1;
      }
    }
  }

  const xRatio =
    findGapMidpointRatio(
      bottomColInk,
      boxLeft + boxWidth * 0.35,
      boxLeft + boxWidth * 0.68,
      boxLeft,
      boxWidth,
    ) ?? 0.5;

  return {
    clipPath: `inset(${(yRatio * 100).toFixed(1)}% 0 0 ${(xRatio * 100).toFixed(1)}%)`,
    maskUrl: null,
  };
}

function resolveFontFamily(fontFamily?: string): string {
  return (
    fontFamily ??
    (typeof document !== 'undefined'
      ? getComputedStyle(document.body).fontFamily || 'sans-serif'
      : 'sans-serif')
  );
}

function areFontsLoaded(): boolean {
  return (
    typeof document === 'undefined' ||
    !('fonts' in document) ||
    document.fonts.status === 'loaded'
  );
}

export function getErrorClipPath(
  composedChar: string,
  prefixJamos: readonly string[],
  errorJamo: string,
  fontFamily?: string,
): string {
  const pattern = classifyErrorPattern(prefixJamos, errorJamo);
  const resolvedFont = resolveFontFamily(fontFamily);

  const cacheKey = `${composedChar}|${pattern}|${resolvedFont}`;
  const cached = clipCache.get(cacheKey);
  if (cached) return cached;

  const measured = measureGlyphOverlay(
    composedChar,
    pattern,
    errorJamo,
    resolvedFont,
  );
  const result = measured?.clipPath ?? getDefaultClipPath(pattern);
  if (areFontsLoaded()) {
    clipCache.set(cacheKey, result);
  }
  return result;
}

/**
 * 잘못 입력한 자모만 빨갛게 표시하기 위한 CSS 스타일을 반환합니다.
 * 2D 연결 요소로 분리 가능한 글자('소', '조', '초', '러', '허', '닭' 등)는
 * 픽셀 마스크(maskImage)를 사용하고, 맞닿은 글자는 clipPath로 폴백합니다.
 */
export function getErrorOverlayStyle(
  composedChar: string,
  prefixJamos: readonly string[],
  errorJamo: string,
  fontFamily?: string,
): CSSProperties {
  const pattern = classifyErrorPattern(prefixJamos, errorJamo);
  const resolvedFont = resolveFontFamily(fontFamily);

  const cacheKey = `${composedChar}|${pattern}|${errorJamo}|${resolvedFont}`;
  const cached = overlayCache.get(cacheKey);
  if (cached) return cached;

  const measured = measureGlyphOverlay(
    composedChar,
    pattern,
    errorJamo,
    resolvedFont,
  );

  const style: CSSProperties = measured?.maskUrl
    ? {
        WebkitMaskImage: `url(${measured.maskUrl})`,
        maskImage: `url(${measured.maskUrl})`,
        WebkitMaskSize: '100% 100%',
        maskSize: '100% 100%',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
      }
    : {
        clipPath: measured?.clipPath ?? getDefaultClipPath(pattern),
      };

  if (areFontsLoaded()) {
    overlayCache.set(cacheKey, style);
  }
  return style;
}
