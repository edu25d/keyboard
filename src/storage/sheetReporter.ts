/**
 * 선택적 교사 Google Sheets(Apps Script 웹앱) 기록 전송 모듈 (BYOS)
 * - ?sheet=<웹앱URL> 파라미터로 진입 시 localStorage에 저장하고 주소창을 정리한다.
 * - 전송 실패 시에도 학생의 로컬 진도/보상 흐름을 방해하지 않는다.
 */

export const SHEET_URL_STORAGE_KEY = 'komataja:sheetUrl:v1';

export interface SheetReportPayload {
  action?: 'record' | 'rename';
  studentId: string;
  studentName: string;
  stageId?: string;
  stageTitle?: string;
  accuracy?: number;
  passed?: boolean;
  acornsEarned?: number;
  completedAt: string;
}

function getBrowserStorage(): Storage | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function isValidSheetWebAppUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getConnectedSheetUrl(
  storage = getBrowserStorage(),
): string | null {
  if (!storage) return null;
  try {
    const saved = storage.getItem(SHEET_URL_STORAGE_KEY);
    if (!saved || !isValidSheetWebAppUrl(saved)) return null;
    return saved;
  } catch {
    return null;
  }
}

/**
 * URL 쿼리(?sheet=...)를 파싱해 유효하면 localStorage에 저장하고
 * 주소창에서 sheet 파라미터만 깔끔하게 제거한다.
 */
export function initSheetConnectionFromLocation(
  storage = getBrowserStorage(),
): string | null {
  if (typeof window === 'undefined') return getConnectedSheetUrl(storage);

  try {
    const url = new URL(window.location.href);
    const sheetParam = url.searchParams.get('sheet');

    if (sheetParam !== null) {
      const trimmed = sheetParam.trim();
      if (isValidSheetWebAppUrl(trimmed) && storage) {
        storage.setItem(SHEET_URL_STORAGE_KEY, trimmed);
      }

      url.searchParams.delete('sheet');
      const cleaned =
        url.pathname +
        (url.searchParams.toString() ? `?${url.searchParams.toString()}` : '') +
        url.hash;
      window.history.replaceState(null, '', cleaned);

      if (isValidSheetWebAppUrl(trimmed)) {
        return trimmed;
      }
    }
  } catch {
    // URL 파싱 또는 history API 차단 시 기존 저장값 반환
  }

  return getConnectedSheetUrl(storage);
}

/**
 * 교사 Apps Script 웹앱으로 기록/이름 변경 페이로드를 비동기 전송한다.
 * CORS Simple Request + no-cors 모드를 사용해 리다이렉트 오류를 방지한다.
 */
export async function reportToSheet(
  sheetUrl: string,
  payload: SheetReportPayload,
  fetchFn: typeof fetch | undefined = typeof fetch !== 'undefined'
    ? fetch
    : undefined,
): Promise<boolean> {
  if (!isValidSheetWebAppUrl(sheetUrl) || !fetchFn) return false;

  try {
    await fetchFn(sheetUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: payload.action ?? 'record',
        ...payload,
      }),
    });
    return true;
  } catch {
    // 네트워크 오류 시에도 학습 흐름을 막지 않음
    return false;
  }
}
