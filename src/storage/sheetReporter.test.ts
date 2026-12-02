import { describe, expect, it, vi } from 'vitest';
import {
  getConnectedSheetUrl,
  isValidSheetWebAppUrl,
  reportToSheet,
  SHEET_URL_STORAGE_KEY,
} from './sheetReporter';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('sheetReporter', () => {
  it('validates only https URLs for sheet web app endpoints', () => {
    expect(
      isValidSheetWebAppUrl('https://script.google.com/macros/s/abc/exec'),
    ).toBe(true);
    expect(isValidSheetWebAppUrl('http://script.google.com/macros/s/abc')).toBe(
      false,
    );
    expect(isValidSheetWebAppUrl('javascript:alert(1)')).toBe(false);
    expect(isValidSheetWebAppUrl('')).toBe(false);
  });

  it('reads stored sheet URL safely from storage', () => {
    const storage = createMemoryStorage();
    expect(getConnectedSheetUrl(storage)).toBeNull();

    storage.setItem(
      SHEET_URL_STORAGE_KEY,
      'https://script.google.com/macros/s/test/exec',
    );
    expect(getConnectedSheetUrl(storage)).toBe(
      'https://script.google.com/macros/s/test/exec',
    );

    storage.setItem(SHEET_URL_STORAGE_KEY, 'http://insecure.example.com');
    expect(getConnectedSheetUrl(storage)).toBeNull();
  });

  it('sends POST payload with text/plain and no-cors, and swallows network errors', async () => {
    const okFetch = vi.fn().mockResolvedValue(new Response());
    const sent = await reportToSheet(
      'https://script.google.com/macros/s/test/exec',
      {
        studentId: 'student-1',
        studentName: '5번 민준',
        stageId: '1',
        stageTitle: '1단계',
        accuracy: 95,
        passed: true,
        acornsEarned: 2,
        completedAt: '2026-12-02T00:00:00Z',
      },
      okFetch as unknown as typeof fetch,
    );
    expect(sent).toBe(true);
    expect(okFetch).toHaveBeenCalledTimes(1);
    const [, init] = okFetch.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.mode).toBe('no-cors');
    expect(init.headers['Content-Type']).toBe('text/plain;charset=utf-8');

    const failFetch = vi.fn().mockRejectedValue(new Error('offline'));
    const failed = await reportToSheet(
      'https://script.google.com/macros/s/test/exec',
      {
        action: 'rename',
        studentId: 'student-1',
        studentName: '5번 민준',
        completedAt: '2026-12-02T00:00:00Z',
      },
      failFetch as unknown as typeof fetch,
    );
    expect(failed).toBe(false);
  });
});
