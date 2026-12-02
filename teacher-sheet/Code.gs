/**
 * 꼬마 타자 (komataja) 교사용 Google Sheets 기록 수집 스크립트
 *
 * [기능]
 * 1. 학생 완료 기록(record)을 '기록_원본' 시트에 누적
 * 2. 이름이 '기본 학생'인 경우 studentId별로 '기본 학생 A, B, C...' 자동 배정
 * 3. 학생이 나중에 이름/별명을 입력하면(rename 또는 새 이름 record)
 *    같은 studentId의 과거 기록 이름도 새 이름으로 일괄 치환
 */

const RAW_SHEET_NAME = '기록_원본';
const SUMMARY_SHEET_NAME = '학생별_현황';
const DEFAULT_NAME = '기본 학생';

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action || 'record';
    const studentId = String(body.studentId || '').trim();
    const rawName = String(body.studentName || DEFAULT_NAME).trim() || DEFAULT_NAME;

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ensureRawSheet_(ss);
    ensureSummarySheet_(ss);

    if (!studentId) {
      return jsonResponse_({ ok: false, error: 'missing_studentId' });
    }

    if (action === 'rename') {
      if (rawName !== DEFAULT_NAME) {
        replaceStudentNameById_(sheet, studentId, rawName);
      }
      return jsonResponse_({ ok: true, action: 'rename' });
    }

    const resolvedName =
      rawName === DEFAULT_NAME
        ? resolveAnonymousLabel_(sheet, studentId)
        : rawName;

    // 나중에 실제 이름/별명이 들어오면 기존 '기본 학생 X' 행도 함께 갱신
    if (rawName !== DEFAULT_NAME) {
      replaceStudentNameById_(sheet, studentId, rawName);
    }

    const timestamp = body.completedAt ? new Date(body.completedAt) : new Date();
    sheet.appendRow([
      timestamp,
      resolvedName,
      String(body.stageId || ''),
      String(body.stageTitle || ''),
      Number(body.accuracy || 0),
      body.passed ? '통과' : '재도전',
      Number(body.acornsEarned || 0),
      studentId,
    ]);

    return jsonResponse_({ ok: true, action: 'record', name: resolvedName });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function ensureRawSheet_(ss) {
  let sheet = ss.getSheetByName(RAW_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(RAW_SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      '완료 시각',
      '학생 이름',
      '단계 번호',
      '단계명',
      '정확도(%)',
      '통과 여부',
      '획득 도토리',
      '내부ID(자동)',
    ]);
    sheet.getRange(1, 1, 1, 8).setFontWeight('bold').setBackground('#fef3c7');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureSummarySheet_(ss) {
  let sheet = ss.getSheetByName(SUMMARY_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SUMMARY_SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      '학생 이름',
      '연습 횟수',
      '통과 횟수',
      '평균 정확도(%)',
      '누적 도토리',
      '최근 연습 시각',
    ]);
    sheet.getRange(1, 1, 1, 6).setFontWeight('bold').setBackground('#dcfce7');
    sheet.setFrozenRows(1);

    // 학생 이름(B열) 기준 자동 집계 수식
    sheet
      .getRange('A2')
      .setFormula(
        `=QUERY(${RAW_SHEET_NAME}!A2:H, "SELECT B, COUNT(C), COUNTIF(F, '통과'), ROUND(AVG(E), 1), SUM(G), MAX(A) WHERE B IS NOT NULL GROUP BY B LABEL COUNT(C) '', COUNTIF(F, '통과') '', ROUND(AVG(E), 1) '', SUM(G) '', MAX(A) ''", 0)`,
      );
  }
  return sheet;
}

function resolveAnonymousLabel_(sheet, studentId) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return `${DEFAULT_NAME} A`;

  const values = sheet.getRange(2, 2, lastRow - 1, 7).getValues(); // B열(이름) ~ H열(내부ID)
  const usedLabels = new Set();

  for (let i = 0; i < values.length; i++) {
    const rowName = String(values[i][0] || '');
    const rowId = String(values[i][6] || '');
    if (rowId === studentId && rowName) {
      return rowName;
    }
    if (rowName.startsWith(`${DEFAULT_NAME} `)) {
      usedLabels.add(rowName);
    }
  }

  let index = 0;
  while (true) {
    const candidate = `${DEFAULT_NAME} ${indexToLetters_(index)}`;
    if (!usedLabels.has(candidate)) {
      return candidate;
    }
    index++;
  }
}

function replaceStudentNameById_(sheet, studentId, newName) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const nameRange = sheet.getRange(2, 2, lastRow - 1, 1); // B열
  const idValues = sheet.getRange(2, 8, lastRow - 1, 1).getValues(); // H열
  const nameValues = nameRange.getValues();
  let changed = false;

  for (let i = 0; i < idValues.length; i++) {
    if (String(idValues[i][0] || '') === studentId && nameValues[i][0] !== newName) {
      nameValues[i][0] = newName;
      changed = true;
    }
  }

  if (changed) {
    nameRange.setValues(nameValues);
  }
}

function indexToLetters_(index) {
  let n = index;
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
