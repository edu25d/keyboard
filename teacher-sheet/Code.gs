/**
 * @OnlyCurrentDoc
 *
 * 꼬마 타자 (komataja) 교사용 Google Sheets 기록 수집 & 대시보드 스크립트 (Ver 2.0)
 *
 * [탭 구성]
 * 1. 🏆 칭찬_대시보드   : 기간 선택 + 5개 카테고리 체크박스 전환 + 전체 학생 현황 + 스파크라인 + 차트
 * 2. 🌱 학생별_성장현황 : 학생별 누적/최근 7일 연습량, 최근 5판 평균, 성장 추세, 도토리
 * 3. 🎯 단계별_숙련도   : 학생 × 1~20단계 반복 횟수 및 최고 정확도 히트맵
 * 4. 📝 기록_원본       : 앱에서 수신되는 실시간 원본 로그 (내부ID 열 숨김)
 * 5. ⚙️ 안내_및_링크생성 : 웹앱 URL 입력 시 학생 배포용 ?sheet= 링크 자동 생성
 */

const DASHBOARD_SHEET_NAME = '🏆 칭찬_대시보드';
const SUMMARY_SHEET_NAME = '🌱 학생별_성장현황';
const STAGE_SHEET_NAME = '🎯 단계별_숙련도';
const RAW_SHEET_NAME = '📝 기록_원본';
const LEGACY_RAW_SHEET_NAME = '기록_원본';
const GUIDE_SHEET_NAME = '⚙️ 안내_및_링크생성';

const DEFAULT_NAME = '기본 학생';
const TOTAL_STAGES = 20;
const PERIOD_OPTIONS = ['오늘', '이번 주', '이번 달', '전체'];
const DEFAULT_PERIOD = '이번 주';
const DEFAULT_APP_URL_PLACEHOLDER = 'https://꼬마타자_배포_주소';

const CATEGORY_BUTTONS = [
  { key: 'practice', col: 1, labelCol: 2, label: '🏆 연습왕', color: '#fef9c3' },
  { key: 'growth', col: 3, labelCol: 4, label: '📈 폭풍 성장왕', color: '#dcfce7' },
  { key: 'accuracy', col: 5, labelCol: 6, label: '🎯 꼼꼼 명사수', color: '#dbeafe' },
  { key: 'steady', col: 8, labelCol: 9, label: '🔥 자투리 꾸준왕', color: '#ffedd5' },
  { key: 'attention', col: 10, labelCol: 11, label: '👀 관심 필요', color: '#fee2e2' },
];
const MAX_DASHBOARD_ROWS = 40;

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('꼬마 타자')
    .addItem('시트 초기 설정 / 새로고침', 'setupTeacherWorkbook')
    .addItem('대시보드·현황 다시 계산', 'refreshAllAnalytics')
    .addToUi();
}

const SUMMARY_SORT_OPTIONS = ['최근 연습순', '이름순', '성장폭순', '총 연습순', '정확도 낮은순'];
const DEFAULT_SUMMARY_SORT = '최근 연습순';

function onEdit(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  const sheetName = sheet.getName();
  const row = e.range.getRow();
  const col = e.range.getColumn();

  if (sheetName === DASHBOARD_SHEET_NAME) {
    // 조회 기간 드롭다운(A4) 변경
    if (row === 4 && (col === 1 || col === 2)) {
      refreshDashboardOnly_(e.source);
      return;
    }

    // 카테고리 전환 체크박스(6행) 클릭 시 라디오 버튼처럼 동작
    if (row === 6) {
      const clicked = CATEGORY_BUTTONS.find(function (b) {
        return b.col === col;
      });
      if (clicked) {
        CATEGORY_BUTTONS.forEach(function (b) {
          const isSelected = b.col === col;
          sheet.getRange(6, b.col).setValue(isSelected);
          sheet
            .getRange(6, b.col, 1, 2)
            .setBackground(isSelected ? b.color : '#ffffff')
            .setFontWeight(isSelected ? 'bold' : 'normal');
        });
        refreshDashboardOnly_(e.source);
      }
    }
    return;
  }

  if (sheetName === RAW_SHEET_NAME) {
    refreshAllAnalytics_(e.source);
    return;
  }

  if (sheetName === SUMMARY_SHEET_NAME) {
    // 정렬 기준 드롭다운(B6) 변경
    if (row === 6 && (col === 2 || col === 3)) {
      refreshSummaryOnly_(e.source);
      return;
    }
    // 🔍 체크박스(A열, 8행 이상) 클릭 시 다른 체크박스만 해제 (표 전체는 다시 그리지 않음 → 즉시 반응)
    if (col === 1 && row >= 8 && e.range.getValue() === true) {
      const lastRow = sheet.getLastRow();
      if (lastRow >= 8) {
        const range = sheet.getRange(8, 1, lastRow - 7, 1);
        const vals = range.getValues();
        let changed = false;
        for (let i = 0; i < vals.length; i++) {
          if (8 + i !== row && vals[i][0] === true) {
            vals[i][0] = false;
            changed = true;
          }
        }
        if (changed) {
          range.setValues(vals);
        }
      }
    }
  }
}

function setupTeacherWorkbook() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureWorkbookInitialized_(ss, true);
  refreshAllAnalytics_(ss);
  ss.setActiveSheet(ss.getSheetByName(DASHBOARD_SHEET_NAME));
}

function refreshAllAnalytics() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureWorkbookInitialized_(ss, false);
  refreshAllAnalytics_(ss);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = body.action || 'record';
    const studentId = String(body.studentId || '').trim();
    const rawName = String(body.studentName || DEFAULT_NAME).trim() || DEFAULT_NAME;

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ensureWorkbookInitialized_(ss, false);
    const rawSheet = ss.getSheetByName(RAW_SHEET_NAME);

    if (!studentId) {
      return jsonResponse_({ ok: false, error: 'missing_studentId' });
    }

    if (action === 'rename') {
      if (rawName !== DEFAULT_NAME) {
        replaceStudentNameById_(rawSheet, studentId, rawName);
        refreshAllAnalytics_(ss);
      }
      return jsonResponse_({ ok: true, action: 'rename' });
    }

    const resolvedName =
      rawName === DEFAULT_NAME
        ? resolveAnonymousLabel_(rawSheet, studentId)
        : rawName;

    if (rawName !== DEFAULT_NAME) {
      replaceStudentNameById_(rawSheet, studentId, rawName);
    }

    const timestamp = body.completedAt ? new Date(body.completedAt) : new Date();
    rawSheet.appendRow([
      timestamp,
      resolvedName,
      String(body.stageId || ''),
      String(body.stageTitle || ''),
      Number(body.accuracy || 0),
      body.passed ? '통과' : '재도전',
      Number(body.acornsEarned || 0),
      studentId,
    ]);

    const newRow = rawSheet.getLastRow();
    rawSheet.getRange(newRow, 1).setNumberFormat('yyyy-mm-dd hh:mm');
    rawSheet.getRange(newRow, 5).setNumberFormat('0.0');

    refreshAllAnalytics_(ss);

    return jsonResponse_({ ok: true, action: 'record', name: resolvedName });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/* ==========================================================================
 * 시트 초기화 및 레이아웃 구성
 * ========================================================================== */

function ensureWorkbookInitialized_(ss, forceLayout) {
  const rawSheet = ensureRawSheet_(ss);
  const dashboardSheet = ensureDashboardSheet_(ss, forceLayout);
  const summarySheet = ensureSummarySheet_(ss, forceLayout);
  const stageSheet = ensureStageSheet_(ss, forceLayout);
  const guideSheet = ensureGuideSheet_(ss, forceLayout);

  const ordered = [dashboardSheet, summarySheet, stageSheet, rawSheet, guideSheet];
  if (forceLayout) {
    ordered.forEach(function (sh, idx) {
      ss.setActiveSheet(sh);
      ss.moveActiveSheet(idx + 1);
    });
  }
}

function ensureRawSheet_(ss) {
  let sheet = ss.getSheetByName(RAW_SHEET_NAME);
  if (!sheet) {
    const legacy = ss.getSheetByName(LEGACY_RAW_SHEET_NAME);
    if (legacy) {
      legacy.setName(RAW_SHEET_NAME);
      sheet = legacy;
    } else {
      sheet = ss.insertSheet(RAW_SHEET_NAME);
    }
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
    sheet
      .getRange(1, 1, 1, 8)
      .setFontWeight('bold')
      .setBackground('#fef3c7')
      .setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 145);
    sheet.setColumnWidth(2, 120);
    sheet.setColumnWidth(3, 80);
    sheet.setColumnWidth(4, 240);
    sheet.setColumnWidth(5, 95);
    sheet.setColumnWidth(6, 90);
    sheet.setColumnWidth(7, 95);
    sheet.hideColumns(8);
  }
  return sheet;
}

function ensureDashboardSheet_(ss, forceLayout) {
  let sheet = ss.getSheetByName(DASHBOARD_SHEET_NAME);
  const isNew = !sheet;
  if (!sheet) {
    sheet = ss.insertSheet(DASHBOARD_SHEET_NAME);
  }
  if (!isNew && !forceLayout && sheet.getRange('A8').getValue() === '순위') {
    return sheet;
  }

  const currentPeriod =
    !isNew && sheet.getRange('A4').getValue()
      ? String(sheet.getRange('A4').getValue())
      : DEFAULT_PERIOD;

  sheet.clear();
  sheet.getCharts().forEach(function (c) {
    sheet.removeChart(c);
  });
  sheet.setHiddenGridlines(true);
  sheet.setFrozenRows(6);

  // 열 너비 설정 (A~L)
  const colWidths = [56, 130, 115, 150, 120, 135, 24, 38, 135, 38, 135, 24];
  colWidths.forEach(function (w, idx) {
    sheet.setColumnWidth(idx + 1, w);
  });

  // 행 높이 설정
  sheet.setRowHeight(1, 44);
  sheet.setRowHeight(2, 10);
  sheet.setRowHeight(3, 22);
  sheet.setRowHeight(4, 34);
  sheet.setRowHeight(5, 10);
  sheet.setRowHeight(6, 34);
  sheet.setRowHeight(7, 10);
  sheet.setRowHeight(8, 30);

  // 캔버스 배경
  sheet.getRange(1, 1, 50, 12).setBackground('#f8fafc');

  // 1행: 타이틀 배너
  sheet
    .getRange('A1:K1')
    .merge()
    .setValue('🐿️ 꼬마 타자 학급 칭찬 대시보드')
    .setFontSize(16)
    .setFontWeight('bold')
    .setFontColor('#ffffff')
    .setBackground('#1e293b')
    .setVerticalAlignment('middle');

  // 3~4행: 조회 기간 + KPI 4카드
  sheet.getRange('A3:B3').merge().setValue('📅 조회 기간').setFontSize(9).setFontColor('#475569').setBackground('#e2e8f0').setHorizontalAlignment('center');
  sheet.getRange('A4:B4').merge().setValue(PERIOD_OPTIONS.indexOf(currentPeriod) >= 0 ? currentPeriod : DEFAULT_PERIOD).setFontSize(12).setFontWeight('bold').setBackground('#dbeafe').setHorizontalAlignment('center');
  const periodRule = SpreadsheetApp.newDataValidation().requireValueInList(PERIOD_OPTIONS, true).setAllowInvalid(false).build();
  sheet.getRange('A4').setDataValidation(periodRule);

  setupKpiCard_(sheet, 'C3:D3', 'C4:D4', '👥 참여 학생', '0명');
  setupKpiCard_(sheet, 'E3:F3', 'E4:F4', '🎮 총 연습 판수', '0판');
  setupKpiCard_(sheet, 'H3:I3', 'H4:I4', '🎯 학급 평균 정확도', '-');
  setupKpiCard_(sheet, 'J3:K3', 'J4:K4', '✨ 95%↑ 고숙련', '0회');

  // 6행: 카테고리 전환 체크박스 세그먼트 바
  CATEGORY_BUTTONS.forEach(function (b, idx) {
    const isDefault = idx === 0;
    const cbCell = sheet.getRange(6, b.col);
    cbCell.insertCheckboxes().setValue(isDefault);
    sheet.getRange(6, b.labelCol).setValue(b.label);
    sheet
      .getRange(6, b.col, 1, 2)
      .setBackground(isDefault ? b.color : '#ffffff')
      .setFontWeight(isDefault ? 'bold' : 'normal')
      .setVerticalAlignment('middle')
      .setBorder(true, true, true, true, false, false, '#cbd5e1', SpreadsheetApp.BorderStyle.SOLID);
  });

  // 8행: 전체 학생 테이블 헤더
  sheet
    .getRange('A8:F8')
    .setValues([['순위', '학생 이름', '연습 판수', '비교 그래프', '평균 정확도', '상태 배지']])
    .setFontWeight('bold')
    .setFontColor('#ffffff')
    .setBackground('#334155')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');

  // 차트용 수치 열(L열) 숨김 효과 (캔버스 색과 동일하게 처리해 차트/스파크라인 참조 유지)
  sheet.getRange('L8').setValue('점수').setFontColor('#f8fafc');
  sheet.getRange('L9:L48').setFontColor('#f8fafc');

  // 우측 네이티브 막대 차트 생성 (H9 위치)
  const chart = sheet
    .newChart()
    .setChartType(Charts.ChartType.BAR)
    .addRange(sheet.getRange('B8:B48'))
    .addRange(sheet.getRange('L8:L48'))
    .setMergeStrategy(Charts.ChartMergeStrategy.MERGE_COLUMNS)
    .setNumHeaders(1)
    .setOption('title', '학급 전체 현황 비교')
    .setOption('legend', { position: 'none' })
    .setOption('colors', ['#3b82f6'])
    .setOption('backgroundColor', '#ffffff')
    .setPosition(8, 8, 0, 0)
    .setOption('width', 440)
    .setOption('height', 420)
    .build();
  sheet.insertChart(chart);

  return sheet;
}

function setupKpiCard_(sheet, labelRange, valueRange, label, initialValue) {
  sheet
    .getRange(labelRange)
    .merge()
    .setValue(label)
    .setFontSize(9)
    .setFontColor('#64748b')
    .setBackground('#ffffff')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('bottom');
  sheet
    .getRange(valueRange)
    .merge()
    .setValue(initialValue)
    .setFontSize(15)
    .setFontWeight('bold')
    .setFontColor('#0f172a')
    .setBackground('#ffffff')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
}

function ensureSummarySheet_(ss, forceLayout) {
  let sheet = ss.getSheetByName(SUMMARY_SHEET_NAME);
  const isNew = !sheet;
  if (!sheet) {
    sheet = ss.insertSheet(SUMMARY_SHEET_NAME);
  }
  if (!isNew && !forceLayout && sheet.getRange('A7').getValue() === '🔍') {
    return sheet;
  }

  const currentSort =
    !isNew && sheet.getRange('B6').getValue()
      ? String(sheet.getRange('B6').getValue())
      : DEFAULT_SUMMARY_SORT;

  sheet.clear();
  sheet.setHiddenGridlines(true);
  sheet.setFrozenRows(7);

  const widths = [42, 130, 88, 82, 95, 98, 105, 145, 82, 88, 95, 165];
  widths.forEach(function (w, idx) {
    sheet.setColumnWidth(idx + 1, w);
  });
  sheet.setColumnWidth(13, 16);
  for (let c = 14; c <= 23; c++) {
    sheet.setColumnWidth(c, 22);
  }

  sheet.setRowHeight(1, 44);
  sheet.setRowHeight(2, 8);
  sheet.setRowHeight(3, 22);
  sheet.setRowHeight(4, 34);
  sheet.setRowHeight(5, 8);
  sheet.setRowHeight(6, 30);
  sheet.setRowHeight(7, 30);

  sheet.getRange(1, 1, 60, 23).setBackground('#f8fafc');

  // 1행: 타이틀
  sheet
    .getRange('A1:L1')
    .merge()
    .setValue('🌱 학생별 성장현황 · 개별 추적 & 상담 보드')
    .setFontSize(16)
    .setFontWeight('bold')
    .setFontColor('#ffffff')
    .setBackground('#064e3b')
    .setVerticalAlignment('middle');

  // 3~4행: 상단 통합 상세 카드 (수식 기반 즉시 연동)
  sheet.getRange('A3:B3').merge().setValue('🔍 선택 학생').setFontSize(9).setFontWeight('bold').setFontColor('#1e40af').setBackground('#dbeafe').setHorizontalAlignment('center').setVerticalAlignment('middle');
  sheet
    .getRange('A4:B4')
    .merge()
    .setFormula('=IFERROR(INDEX(B8:B47, MATCH(TRUE, A8:A47, 0)), "명단에서 🔍 클릭")')
    .setFontSize(11)
    .setFontWeight('bold')
    .setFontColor('#0f172a')
    .setBackground('#eff6ff')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');

  sheet.getRange('C3:L3').merge().setValue('📝 선택 학생 최근 5판 연습 흐름 (명단 왼쪽 [🔍] 체크 시 즉시 전환)').setFontSize(9).setFontWeight('bold').setFontColor('#475569').setBackground('#ffffff').setHorizontalAlignment('left').setVerticalAlignment('middle');
  sheet
    .getRange('C4:L4')
    .merge()
    .setFormula(
      '=IFERROR(IF(A4="명단에서 🔍 클릭", "왼쪽 명단에서 [🔍] 체크박스를 누르면 최근 5판 흐름이 표시됩니다.", JOIN("  →  ", ARRAYFORMULA(INDEX(SORTN(FILTER(\'' +
        RAW_SHEET_NAME +
        '\'!A2:E, \'' +
        RAW_SHEET_NAME +
        '\'!B2:B=A4), 5, 0, 1, FALSE), 0, 3) & "단계(" & ROUND(INDEX(SORTN(FILTER(\'' +
        RAW_SHEET_NAME +
        '\'!A2:E, \'' +
        RAW_SHEET_NAME +
        '\'!B2:B=A4), 5, 0, 1, FALSE), 0, 5), 0) & "%)"))), "기록을 불러오는 중입니다.")',
    )
    .setFontSize(10)
    .setFontWeight('bold')
    .setFontColor('#0f172a')
    .setBackground('#ffffff')
    .setHorizontalAlignment('left')
    .setVerticalAlignment('middle');
  sheet.getRange('A3:L4').setBorder(true, true, true, true, false, false, '#93c5fd', SpreadsheetApp.BorderStyle.SOLID);

  // 6행: 표 전용 툴바 (정렬 기준 + 범례)
  sheet.getRange('A6').setValue('정렬').setFontSize(9).setFontWeight('bold').setFontColor('#475569').setBackground('#e2e8f0').setHorizontalAlignment('center').setVerticalAlignment('middle');
  sheet.getRange('B6:C6').merge().setValue(SUMMARY_SORT_OPTIONS.indexOf(currentSort) >= 0 ? currentSort : DEFAULT_SUMMARY_SORT).setFontSize(10).setFontWeight('bold').setBackground('#dcfce7').setHorizontalAlignment('center').setVerticalAlignment('middle');
  sheet.getRange('B6').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(SUMMARY_SORT_OPTIONS, true).setAllowInvalid(false).build());

  sheet
    .getRange('E6:L6')
    .merge()
    .setValue('💡 표에서 [🔍] 체크 시 위 상세 카드가 즉시 바뀝니다.   |   🟢 95%↑ 고숙련   🔴 75% 미만 도움필요')
    .setFontSize(9)
    .setFontColor('#475569')
    .setBackground('#f8fafc')
    .setHorizontalAlignment('left')
    .setVerticalAlignment('middle');

  // 7행: 테이블 헤더
  sheet
    .getRange(7, 1, 1, 12)
    .setValues([[
      '🔍',
      '학생 이름',
      '총 연습(판)',
      '최근 7일',
      '전체 평균(%)',
      '최근 5판(%)',
      '성장 추세',
      '최근 흐름 (10판)',
      '95%↑(회)',
      '누적 도토리',
      '최근 단계',
      '최근 연습 시각',
    ]])
    .setFontWeight('bold')
    .setFontColor('#ffffff')
    .setBackground('#065f46')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');

  sheet.getRange(8, 14, 50, 10).setFontColor('#f8fafc');
  return sheet;
}

function ensureStageSheet_(ss, forceLayout) {
  let sheet = ss.getSheetByName(STAGE_SHEET_NAME);
  const isNew = !sheet;
  if (!sheet) {
    sheet = ss.insertSheet(STAGE_SHEET_NAME);
  }
  if (isNew || forceLayout || sheet.getLastRow() === 0) {
    sheet.clear();
    const headers = ['학생 이름'];
    for (let s = 1; s <= TOTAL_STAGES; s++) {
      headers.push(s + '단계');
    }
    sheet
      .getRange(1, 1, 1, TOTAL_STAGES + 1)
      .setValues([headers])
      .setFontWeight('bold')
      .setBackground('#dbeafe')
      .setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    sheet.setFrozenColumns(1);
    sheet.setColumnWidth(1, 130);
    for (let c = 2; c <= TOTAL_STAGES + 1; c++) {
      sheet.setColumnWidth(c, 88);
    }
  }
  return sheet;
}

function ensureGuideSheet_(ss, forceLayout) {
  let sheet = ss.getSheetByName(GUIDE_SHEET_NAME);
  const isNew = !sheet;
  if (!sheet) {
    sheet = ss.insertSheet(GUIDE_SHEET_NAME);
  }
  if (!isNew && !forceLayout && sheet.getLastRow() >= 6) {
    return sheet;
  }

  const prevAppUrl =
    !isNew && sheet.getRange('B4').getValue()
      ? String(sheet.getRange('B4').getValue())
      : DEFAULT_APP_URL_PLACEHOLDER;
  const prevWebAppUrl =
    !isNew && sheet.getRange('B5').getValue()
      ? String(sheet.getRange('B5').getValue())
      : '';

  sheet.clear();
  sheet.setColumnWidth(1, 180);
  sheet.setColumnWidth(2, 520);

  sheet
    .getRange('A1:B1')
    .merge()
    .setValue('⚙️ 꼬마 타자 교사용 시트 안내 및 학생 배포 링크 생성')
    .setFontSize(14)
    .setFontWeight('bold')
    .setBackground('#fef3c7');
  sheet.setRowHeight(1, 36);

  sheet.getRange('A3').setValue('항목').setFontWeight('bold').setBackground('#f3f4f6');
  sheet.getRange('B3').setValue('입력 / 자동 생성 결과').setFontWeight('bold').setBackground('#f3f4f6');

  sheet.getRange('A4').setValue('1. 꼬마 타자 앱 주소').setFontWeight('bold');
  sheet.getRange('B4').setValue(prevAppUrl).setBackground('#fffbeb');

  sheet.getRange('A5').setValue('2. Apps Script 웹앱 URL').setFontWeight('bold');
  sheet.getRange('B5').setValue(prevWebAppUrl).setBackground('#dbeafe');

  sheet.getRange('A6').setValue('3. 학생 배포용 링크 (복사)').setFontWeight('bold');
  sheet
    .getRange('B6')
    .setFormula(
      '=IF(OR(ISBLANK(B4), ISBLANK(B5)), "위 B5 셀에 Apps Script 웹앱 URL을 붙여넣으면 학생용 링크가 자동 생성됩니다.", REGEXREPLACE(TRIM(B4), "/+$", "") & "/?sheet=" & ENCODEURL(TRIM(B5)))',
    )
    .setBackground('#dcfce7')
    .setFontWeight('bold');

  sheet.getRange('A7').setValue('4. 학생 접속용 QR 코드').setFontWeight('bold').setVerticalAlignment('middle');
  sheet
    .getRange('B7')
    .setFormula(
      '=IF(LEFT(B6, 4)<>"http", "위 B4, B5를 입력하면 QR 코드가 자동 생성됩니다.", IMAGE("https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=10&data=" & ENCODEURL(B6), 1))',
    )
    .setBackground('#ffffff')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(7, 220);

  const guideLines = [
    [''],
    ['[사용 방법 요약]'],
    ['1단계: 상단 [배포] → [새 배포] → 웹앱(실행: 나 / 액세스: 모든 사용자)으로 배포 후 웹앱 URL 복사'],
    ['2단계: 위 B5 셀에 복사한 웹앱 URL 붙여넣기 (B4에 실제 배포된 꼬마 타자 주소 입력)'],
    ['3단계: B6 셀의 링크 또는 B7 셀의 QR 코드를 구글 클래스룸/교실 TV로 학생들에게 공유'],
    ['4단계: 종례 시간마다 [🏆 칭찬_대시보드] 상단 체크박스 버튼을 눌러 전체 학급을 한눈에 확인하세요!'],
  ];
  sheet.getRange(9, 1, guideLines.length, 1).setValues(guideLines);

  return sheet;
}

/* ==========================================================================
 * 데이터 집계 및 대시보드/현황 갱신
 * ========================================================================== */

function refreshAllAnalytics_(ss) {
  const records = loadRawRecords_(ss);
  refreshDashboardWithRecords_(ss, records);
  refreshSummaryWithRecords_(ss, records);
  refreshStageMatrixWithRecords_(ss, records);
}

function refreshDashboardOnly_(ss) {
  const records = loadRawRecords_(ss);
  refreshDashboardWithRecords_(ss, records);
}

function loadRawRecords_(ss) {
  const rawSheet = ss.getSheetByName(RAW_SHEET_NAME);
  if (!rawSheet) return [];
  const lastRow = rawSheet.getLastRow();
  if (lastRow < 2) return [];

  const values = rawSheet.getRange(2, 1, lastRow - 1, 8).getValues();
  const records = [];
  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    const ts = row[0] instanceof Date ? row[0] : new Date(row[0]);
    if (isNaN(ts.getTime())) continue;
    const studentName = String(row[1] || '').trim();
    if (!studentName) continue;

    records.push({
      timestamp: ts,
      studentName: studentName,
      stageId: String(row[2] || '').trim(),
      stageTitle: String(row[3] || '').trim(),
      accuracy: Number(row[4] || 0),
      passed: String(row[5] || '') === '통과',
      acorns: Number(row[6] || 0),
      studentId: String(row[7] || '').trim(),
    });
  }

  records.sort(function (a, b) {
    return a.timestamp.getTime() - b.timestamp.getTime();
  });
  return records;
}

function getActiveCategoryKey_(sheet) {
  for (let i = 0; i < CATEGORY_BUTTONS.length; i++) {
    if (sheet.getRange(6, CATEGORY_BUTTONS[i].col).getValue() === true) {
      return CATEGORY_BUTTONS[i].key;
    }
  }
  return 'practice';
}

function refreshDashboardWithRecords_(ss, records) {
  const sheet = ensureDashboardSheet_(ss, false);
  const period = String(sheet.getRange('A4').getValue() || DEFAULT_PERIOD);
  const activeCategory = getActiveCategoryKey_(sheet);
  const now = new Date();
  const startDate = getPeriodStartDate_(period, now);

  const filtered = startDate
    ? records.filter(function (r) {
        return r.timestamp.getTime() >= startDate.getTime();
      })
    : records;

  const byStudent = groupRecordsByStudent_(filtered);
  const studentNames = Object.keys(byStudent);

  // KPI 갱신
  const avgAcc =
    filtered.length > 0
      ? round1_(avgAccuracy_(filtered)) + '%'
      : '-';
  const highMasteryTotal = filtered.filter(function (r) {
    return r.accuracy >= 95;
  }).length;

  sheet.getRange('C4').setValue(studentNames.length + '명');
  sheet.getRange('E4').setValue(filtered.length + '판');
  sheet.getRange('H4').setValue(avgAcc);
  sheet.getRange('J4').setValue(highMasteryTotal + '회');

  // 전체 학생 통계 계산
  const rowsData = studentNames.map(function (name) {
    const list = byStudent[name];
    const count = list.length;
    const avg = round1_(avgAccuracy_(list));
    const highCount = list.filter(function (r) {
      return r.accuracy >= 95;
    }).length;
    const days = {};
    list.forEach(function (r) {
      days[formatDateKey_(r.timestamp)] = true;
    });
    const dayCount = Object.keys(days).length;

    let delta = null;
    let firstAvg = avg;
    let secondAvg = avg;
    if (count >= 4) {
      const mid = Math.floor(count / 2);
      firstAvg = round1_(avgAccuracy_(list.slice(0, mid)));
      secondAvg = round1_(avgAccuracy_(list.slice(mid)));
      delta = round1_(secondAvg - firstAvg);
    }

    const isUnnamed = name.indexOf(DEFAULT_NAME + ' ') === 0;
    const needsHelp = count >= 3 && avg < 75;
    let badge = '✅ 양호';
    if (isUnnamed) badge = '🏷️ 이름미입력';
    else if (needsHelp) badge = '⚠️ 도움필요';
    else if (delta !== null && delta >= 10) badge = '📈 폭풍성장';
    else if (highCount >= 3 || avg >= 95) badge = '🌟 고숙련';

    let score = count;
    let metricText = count + '판';
    let detailText = '평균 ' + avg + '%';

    if (activeCategory === 'growth') {
      score = delta !== null ? delta : -999;
      metricText =
        delta === null
          ? '4판 미만'
          : (delta > 0 ? '▲ +' : delta < 0 ? '▼ ' : '') + delta + '%p';
      detailText = count >= 4 ? firstAvg + '% → ' + secondAvg + '%' : count + '판 진행중';
    } else if (activeCategory === 'accuracy') {
      score = count >= 3 ? highCount : -1;
      metricText = count >= 3 ? highCount + '회' : '3판 미만';
      detailText = '평균 ' + avg + '%';
    } else if (activeCategory === 'steady') {
      score = dayCount;
      metricText = dayCount + '일';
      detailText = '총 ' + count + '판';
    } else if (activeCategory === 'attention') {
      // 도움이 필요하거나 이름 미입력인 학생이 최상단으로 오도록 점수 부여
      score = needsHelp ? 100 - avg : isUnnamed ? 50 : 0;
      metricText = avg + '%';
      detailText = count + '판 · ' + (isUnnamed ? '이름미입력' : needsHelp ? '정확도 주의' : '정상');
    }

    return {
      name: name,
      score: score,
      chartValue: Math.max(0, score === -999 || score === -1 ? 0 : score),
      metricText: metricText,
      detailText: detailText,
      badge: badge,
      avg: avg,
      count: count,
      needsAttention: needsHelp || isUnnamed,
    };
  });

  rowsData.sort(function (a, b) {
    return b.score - a.score || b.avg - a.avg || b.count - a.count;
  });

  // 테이블 헤더 동적 갱신
  let headerC = '연습 판수';
  let headerE = '평균 정확도';
  let barColor = '#3b82f6';
  if (activeCategory === 'growth') {
    headerC = '향상폭';
    headerE = '전반 → 후반';
    barColor = '#10b981';
  } else if (activeCategory === 'accuracy') {
    headerC = '95%↑ 횟수';
    headerE = '평균 정확도';
    barColor = '#6366f1';
  } else if (activeCategory === 'steady') {
    headerC = '참여 일수';
    headerE = '총 연습량';
    barColor = '#f59e0b';
  } else if (activeCategory === 'attention') {
    headerC = '평균 정확도';
    headerE = '관찰 사유';
    barColor = '#ef4444';
  }
  sheet.getRange('C8:E8').setValues([[headerC, '비교 그래프', headerE]]);

  // 기존 데이터 영역 초기화
  sheet.getRange(9, 1, MAX_DASHBOARD_ROWS, 6).clearContent().setBackground('#ffffff');
  sheet.getRange(9, 12, MAX_DASHBOARD_ROWS, 1).clearContent();

  if (rowsData.length === 0) {
    sheet.getRange('B9').setValue('수신된 기록이 없습니다.');
    return;
  }

  const limit = Math.min(rowsData.length, MAX_DASHBOARD_ROWS);
  const tableValues = [];
  const chartValues = [];
  const rowBgs = [];

  for (let i = 0; i < limit; i++) {
    const item = rowsData[i];
    const rowNum = 9 + i;
    const rankLabel =
      activeCategory === 'attention'
        ? item.needsAttention
          ? '👀'
          : '-'
        : i < 3
          ? medalLabel_(i)
          : String(i + 1);
    const sparkFormula =
      '=IF(L' +
      rowNum +
      '<=0, "", SPARKLINE(L' +
      rowNum +
      ', {"charttype","bar";"max",MAX($L$9:$L$' +
      (8 + limit) +
      ');"color1","' +
      barColor +
      '"}))';

    tableValues.push([
      rankLabel,
      item.name,
      item.metricText,
      sparkFormula,
      item.detailText,
      item.badge,
    ]);
    chartValues.push([item.chartValue]);

    let bg = i % 2 === 0 ? '#ffffff' : '#f8fafc';
    if (activeCategory !== 'attention' && i === 0) bg = '#fefce8';
    if (item.needsAttention) bg = '#fef2f2';
    rowBgs.push([bg, bg, bg, bg, bg, bg]);
  }

  const tableRange = sheet.getRange(9, 1, limit, 6);
  tableRange.setValues(tableValues).setBackgrounds(rowBgs).setVerticalAlignment('middle');
  sheet.getRange(9, 1, limit, 1).setHorizontalAlignment('center');
  sheet.getRange(9, 3, limit, 1).setHorizontalAlignment('center').setFontWeight('bold');
  sheet.getRange(9, 5, limit, 2).setHorizontalAlignment('center');
  sheet.getRange(9, 12, limit, 1).setValues(chartValues);
}

function refreshSummaryOnly_(ss) {
  const records = loadRawRecords_(ss);
  refreshSummaryWithRecords_(ss, records);
}

function refreshSummaryWithRecords_(ss, records) {
  const sheet = ensureSummarySheet_(ss, false);
  const byStudent = groupRecordsByStudent_(records);
  const studentNames = Object.keys(byStudent).sort(function (a, b) {
    return a.localeCompare(b, 'ko');
  });

  const sortMode = String(sheet.getRange('B6').getValue() || DEFAULT_SUMMARY_SORT);
  const currentSelected = String(sheet.getRange('A4').getValue() || '').trim();
  const nowMs = Date.now();
  const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;

  const items = studentNames.map(function (name) {
    const list = byStudent[name];
    const totalCount = list.length;
    const recent7d = list.filter(function (r) {
      return r.timestamp.getTime() >= sevenDaysAgoMs;
    }).length;
    const overallAvg = round1_(avgAccuracy_(list));
    const recent5 = list.slice(Math.max(0, totalCount - 5));
    const recent5Avg = round1_(avgAccuracy_(recent5));

    let delta = 0;
    let trendText = '-';
    if (totalCount >= 2) {
      const earlyCount = Math.min(5, Math.floor(totalCount / 2));
      const earlyAvg = avgAccuracy_(list.slice(0, earlyCount));
      delta = round1_(recent5Avg - earlyAvg);
      if (delta > 0) trendText = '▲ +' + delta + '%p';
      else if (delta < 0) trendText = '▼ ' + delta + '%p';
      else trendText = '0.0%p';
    }

    const highCount = list.filter(function (r) {
      return r.accuracy >= 95;
    }).length;
    const totalAcorns = list.reduce(function (sum, r) {
      return sum + r.acorns;
    }, 0);
    const lastRec = list[list.length - 1];
    const recent10 = list.slice(Math.max(0, totalCount - 10)).map(function (r) {
      return r.accuracy;
    });
    while (recent10.length < 10) recent10.push('');

    return {
      name: name,
      totalCount: totalCount,
      recent5Avg: recent5Avg,
      delta: delta,
      lastMs: lastRec.timestamp.getTime(),
      recent10: recent10,
      values: [
        name,
        totalCount,
        recent7d,
        overallAvg,
        recent5Avg,
        trendText,
        '',
        highCount,
        totalAcorns,
        lastRec.stageId ? lastRec.stageId + '단계' : '-',
        lastRec.timestamp,
      ],
    };
  });

  items.sort(function (a, b) {
    if (sortMode === '이름순') return a.name.localeCompare(b.name, 'ko');
    if (sortMode === '성장폭순') return b.delta - a.delta || b.totalCount - a.totalCount;
    if (sortMode === '총 연습순') return b.totalCount - a.totalCount || b.recent5Avg - a.recent5Avg;
    if (sortMode === '정확도 낮은순') return a.recent5Avg - b.recent5Avg || b.totalCount - a.totalCount;
    return b.lastMs - a.lastMs;
  });

  sheet.getRange(8, 1, MAX_DASHBOARD_ROWS, 12).clearContent().clearDataValidations().setBackground('#f8fafc').setFontWeight('normal').setFontColor('#0f172a');
  sheet.getRange(8, 14, MAX_DASHBOARD_ROWS, 10).clearContent();

  if (items.length === 0) return;

  const limit = Math.min(items.length, MAX_DASHBOARD_ROWS);
  const checkValues = [];
  const rows = [];
  const sparkDataRows = [];
  const rowBgs = [];
  const trendFontColors = [];
  let hasSelected = false;

  for (let i = 0; i < limit; i++) {
    const it = items[i];
    const rowNum = 8 + i;
    const isChecked = it.name === currentSelected;
    if (isChecked) hasSelected = true;

    checkValues.push([isChecked]);
    const rowVals = it.values.slice();
    rowVals[6] = '=SPARKLINE(N' + rowNum + ':W' + rowNum + ', {"charttype","line";"ymin",40;"ymax",100;"color","#059669";"linewidth",2})';
    rows.push(rowVals);
    sparkDataRows.push(it.recent10);

    const baseBg = i % 2 === 0 ? '#ffffff' : '#f8fafc';
    const fBg = it.recent5Avg >= 95 ? '#dcfce7' : it.recent5Avg < 75 ? '#fee2e2' : baseBg;
    rowBgs.push([baseBg, baseBg, baseBg, baseBg, baseBg, fBg, baseBg, baseBg, baseBg, baseBg, baseBg, baseBg]);

    const tColor = it.delta > 0 ? '#15803d' : it.delta < 0 ? '#b91c1c' : '#475569';
    trendFontColors.push([tColor]);
  }
  if (!hasSelected && checkValues.length > 0) {
    checkValues[0][0] = true;
  }

  sheet.getRange(8, 1, limit, 1).insertCheckboxes().setValues(checkValues).setHorizontalAlignment('center');
  sheet.getRange(8, 2, limit, 11).setValues(rows).setVerticalAlignment('middle');
  sheet.getRange(8, 1, limit, 12).setBackgrounds(rowBgs);
  sheet.getRange(8, 14, limit, 10).setValues(sparkDataRows);
  sheet.getRange(8, 3, limit, 2).setHorizontalAlignment('center');
  sheet.getRange(8, 5, limit, 2).setNumberFormat('0.0').setHorizontalAlignment('right');
  sheet.getRange(8, 7, limit, 1).setHorizontalAlignment('center').setFontWeight('bold').setFontColors(trendFontColors);
  sheet.getRange(8, 9, limit, 3).setHorizontalAlignment('center');
  sheet.getRange(8, 12, limit, 1).setNumberFormat('yyyy-mm-dd hh:mm').setHorizontalAlignment('center');
}

function refreshStageMatrixWithRecords_(ss, records) {
  const sheet = ensureStageSheet_(ss, false);
  const byStudent = groupRecordsByStudent_(records);
  const studentNames = Object.keys(byStudent).sort(function (a, b) {
    return a.localeCompare(b, 'ko');
  });

  const existingLastRow = sheet.getLastRow();
  if (existingLastRow >= 2) {
    sheet.getRange(2, 1, existingLastRow - 1, TOTAL_STAGES + 1).clearContent().setBackground(null);
  }
  if (studentNames.length === 0) return;

  const valueRows = [];
  const bgRows = [];

  studentNames.forEach(function (name) {
    const list = byStudent[name];
    const stageStats = {};
    list.forEach(function (r) {
      if (!r.stageId) return;
      if (!stageStats[r.stageId]) {
        stageStats[r.stageId] = { count: 0, best: 0 };
      }
      stageStats[r.stageId].count += 1;
      if (r.accuracy > stageStats[r.stageId].best) {
        stageStats[r.stageId].best = r.accuracy;
      }
    });

    const rowValues = [name];
    const rowBgs = ['#ffffff'];
    for (let s = 1; s <= TOTAL_STAGES; s++) {
      const st = stageStats[String(s)];
      if (st) {
        const bestRounded = Math.round(st.best);
        rowValues.push(st.count + '회 (' + bestRounded + '%)');
        if (bestRounded >= 95) rowBgs.push('#dcfce7');
        else if (bestRounded >= 80) rowBgs.push('#fef9c3');
        else rowBgs.push('#ffedd5');
      } else {
        rowValues.push('');
        rowBgs.push('#ffffff');
      }
    }
    valueRows.push(rowValues);
    bgRows.push(rowBgs);
  });

  const targetRange = sheet.getRange(2, 1, valueRows.length, TOTAL_STAGES + 1);
  targetRange.setValues(valueRows);
  targetRange.setBackgrounds(bgRows);
  sheet.getRange(2, 2, valueRows.length, TOTAL_STAGES).setHorizontalAlignment('center');
}

/* ==========================================================================
 * 헬퍼 함수
 * ========================================================================== */

function getPeriodStartDate_(period, now) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  if (period === '오늘') {
    return start;
  }
  if (period === '이번 주') {
    const day = start.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    start.setDate(start.getDate() + diffToMonday);
    return start;
  }
  if (period === '이번 달') {
    start.setDate(1);
    return start;
  }
  return null;
}

function groupRecordsByStudent_(records) {
  const map = {};
  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    if (!map[r.studentName]) {
      map[r.studentName] = [];
    }
    map[r.studentName].push(r);
  }
  return map;
}

function avgAccuracy_(list) {
  if (!list || list.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < list.length; i++) {
    sum += list[i].accuracy;
  }
  return sum / list.length;
}

function round1_(num) {
  return Math.round(num * 10) / 10;
}

function formatDateKey_(date) {
  const y = date.getFullYear();
  const m = ('0' + (date.getMonth() + 1)).slice(-2);
  const d = ('0' + date.getDate()).slice(-2);
  return y + '-' + m + '-' + d;
}

function medalLabel_(idx) {
  if (idx === 0) return '🥇 1';
  if (idx === 1) return '🥈 2';
  if (idx === 2) return '🥉 3';
  return String(idx + 1);
}

function resolveAnonymousLabel_(sheet, studentId) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return DEFAULT_NAME + ' A';

  const values = sheet.getRange(2, 2, lastRow - 1, 7).getValues();
  const usedLabels = {};

  for (let i = 0; i < values.length; i++) {
    const rowName = String(values[i][0] || '');
    const rowId = String(values[i][6] || '');
    if (rowId === studentId && rowName) {
      return rowName;
    }
    if (rowName.indexOf(DEFAULT_NAME + ' ') === 0) {
      usedLabels[rowName] = true;
    }
  }

  let index = 0;
  while (true) {
    const candidate = DEFAULT_NAME + ' ' + indexToLetters_(index);
    if (!usedLabels[candidate]) {
      return candidate;
    }
    index++;
  }
}

function replaceStudentNameById_(sheet, studentId, newName) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const nameRange = sheet.getRange(2, 2, lastRow - 1, 1);
  const idValues = sheet.getRange(2, 8, lastRow - 1, 1).getValues();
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
