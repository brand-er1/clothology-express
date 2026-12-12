/**
 * BRAND-ER 랜딩페이지(/landing) 상담 신청 저장용 Google Apps Script
 *
 * 설치: docs/LANDING.md 의 "1. 상담 신청 저장 연결" 순서대로 붙여넣고 웹 앱으로 배포한다.
 *
 * 데이터 원칙
 * - 'Brand-er 잠재고객' 스프레드시트에 '랜딩페이지 상담신청' 탭을 새로 만들어 그 탭에만 행을 추가한다(appendRow).
 *   기존 탭(7~12월 최종, 브랜더 고객 등)은 메타 잠재고객 양식 열 구조라 랜딩 항목과 맞지 않으므로 쓰지 않는다.
 *   기존 탭은 중복 고객 확인을 위해 연락처 열만 '읽는다'. 삭제 · 수정 · 정렬하지 않는다.
 * - ?test=1 로 보낸 신청은 '랜딩페이지 테스트' 탭에 따로 저장한다(광고 전환도 보내지 않음).
 * - 첨부 이미지는 배포 계정 드라이브의 'BRAND-ER 랜딩 상담 첨부' 폴더에 비공개로 저장하고 링크만 시트에 남긴다.
 * - 스크립트는 배포한 계정 권한으로 실행되므로 화면(프론트엔드)에는 키 · 인증 정보가 없다.
 */

const SPREADSHEET_ID = '1eMSj3Y1DcVhDz9Pd4237VSoy6mkmxzj4k4b6YaQZq1g';
const SHEET_NAME = '랜딩페이지 상담신청';
const TEST_SHEET_NAME = '랜딩페이지 테스트';
const LEGACY_SHEETS = ['7~12월 최종', '브랜더 고객', '7~12월'];   // 읽기 전용: 연락처 중복 확인에만 사용
const FOLDER_NAME = 'BRAND-ER 랜딩 상담 첨부';
const TZ = 'Asia/Seoul';

const HEADERS = [
  '접수 일시', '고객명/브랜드명', '연락처', '이메일', '고객 유형', '제작 품목', '제작 수량', '예상 예산',
  '제작 희망 시기', '디자인 시안 보유', '첨부파일', '문의 내용', '광고 유입 경로',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
  '개인정보 동의', '마케팅 수신 동의', '상담 진행 상태', '중복 고객', '담당자 메모',
  '접수 ID', '유입 페이지', '리퍼러', 'fbclid', 'gclid', '동의 문구 버전'
];
const COL = {}; HEADERS.forEach(function (h, i) { COL[h] = i + 1; });
const STATUSES = ['신규', '연락 시도', '상담 중', '견적 발송', '샘플 진행', '계약', '보류', '종료'];

// 화면(index.html)의 선택지와 같아야 한다.
const ITEMS = ['반팔·긴팔 티셔츠', '맨투맨', '후드티·후드집업', '셔츠', '팬츠·조거팬츠', '스커트·원피스', '자켓·점퍼', '코트', '니트', '단체복·의류 굿즈', '기타'];
const QTYS = ['20장 미만', '20~49장', '50~99장', '100~299장', '300장 이상', '아직 미정'];
const BUDGETS = ['100만원 미만', '100~300만원', '300~500만원', '500~1,000만원', '1,000만원 이상', '상담 후 결정'];
const TYPES = ['기존 의류 브랜드', '기존 의류 쇼핑몰', '예비 브랜드 창업자', '패션디자인 전공 대학생', '단체복 및 굿즈 제작', '기타'];
const WHENS = ['1개월 이내', '1~2개월', '2~3개월', '3개월 이후', '아직 미정'];
const DESIGNS = ['디자인 시안 있음', '참고 이미지 · 스케치만 있음', '아직 없음'];

const MAX_IMAGES = 3;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const RESUBMIT_MINUTES = 10;   // 같은 연락처로 이 시간 안에 다시 보내면 이중 제출로 보고 새 행을 만들지 않는다
const MAX_PER_MINUTE = 30;     // 전체 접수 한도(폭주 · 스팸 방지)
const MAX_PER_PHONE_DAY = 5;   // 같은 번호 하루 접수 한도

function doGet() {
  return json_({ ok: true, service: 'brander-landing-leads', version: '2026-12-12' });
}

function doPost(e) {
  return json_(handle_(e));
}

function handle_(e) {
  let p;
  try {
    p = JSON.parse(e.postData.contents);
  } catch (err) {
    return { ok: false, error: '신청서를 읽지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.' };
  }

  // 스팸 방지: 숨긴 입력칸(website)에 값이 있거나, 페이지를 연 지 3초 안에 제출하면 거절한다.
  if (p.website) return { ok: false, error: '접수할 수 없는 요청입니다.' };
  if (Number(p.elapsedMs || 0) < 3000) return { ok: false, error: '잠시 후 다시 신청해 주세요.' };

  const cache = CacheService.getScriptCache();
  const minuteKey = 'rate:' + Utilities.formatDate(new Date(), TZ, 'yyyyMMddHHmm');
  const count = Number(cache.get(minuteKey) || 0);
  if (count >= MAX_PER_MINUTE) return { ok: false, error: '신청이 몰리고 있습니다. 1분 뒤 다시 시도해 주세요.' };
  cache.put(minuteKey, String(count + 1), 120);

  // ---- 서버 측 검증 ----
  const name = str_(p.name, 60);
  const phone = String(p.phone || '').replace(/\D/g, '');
  const email = str_(p.email, 100).toLowerCase();
  const items = (Array.isArray(p.items) ? p.items : []).map(function (x) { return str_(x, 30); });
  const qty = str_(p.qty, 20);
  const key = str_(p.submissionKey, 60);
  if (name.length < 2) return { ok: false, error: '고객명 또는 브랜드명을 확인해 주세요.' };
  if (!/^01[016789]\d{7,8}$/.test(phone)) return { ok: false, error: '휴대폰 번호를 확인해 주세요.' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: '이메일 형식을 확인해 주세요.' };
  if (!items.length || items.some(function (x) { return ITEMS.indexOf(x) < 0; })) return { ok: false, error: '제작 희망 품목을 다시 선택해 주세요.' };
  if (QTYS.indexOf(qty) < 0) return { ok: false, error: '예상 제작 수량을 다시 선택해 주세요.' };
  const type = oneOf_(p.type, TYPES), budget = oneOf_(p.budget, BUDGETS), when = oneOf_(p.when, WHENS), design = oneOf_(p.design, DESIGNS);
  if (type === null || budget === null || when === null || design === null) return { ok: false, error: '선택 항목을 다시 확인해 주세요.' };
  if (p.privacy !== true) return { ok: false, error: '개인정보 수집 및 이용 동의가 필요합니다.' };
  if (!/^[\w-]{8,60}$/.test(key)) return { ok: false, error: '페이지를 새로고침한 뒤 다시 신청해 주세요.' };

  // 같은 신청서를 두 번 보낸 경우(더블 클릭, 응답 유실 후 재시도)
  if (cache.get('key:' + key)) return { ok: true, duplicate: true, id: key };

  const dayKey = 'phone:' + phone + ':' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd');
  const perPhone = Number(cache.get(dayKey) || 0);
  if (perPhone >= MAX_PER_PHONE_DAY) return { ok: false, error: '오늘 이 번호로 접수된 신청이 많습니다. 카카오톡이나 전화로 문의해 주세요.' };

  const test = p.test === true;
  const phoneFmt = fmtPhone_(phone);

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
  } catch (err) {
    return { ok: false, error: '신청이 몰리고 있습니다. 잠시 후 다시 시도해 주세요.' };
  }
  try {
    const sheet = sheet_(test);
    const dup = findDuplicate_(sheet, phone, email, test);
    if (dup.resubmit) {
      cache.put('key:' + key, '1', 21600);
      return { ok: true, duplicate: true, id: key };
    }
    const imageLinks = saveImages_(p.images, phoneFmt, test);
    const utm = p.utm || {};
    const row = [];
    row[COL['접수 일시'] - 1] = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
    row[COL['고객명/브랜드명'] - 1] = name;
    row[COL['연락처'] - 1] = phoneFmt;
    row[COL['이메일'] - 1] = email;
    row[COL['고객 유형'] - 1] = type;
    row[COL['제작 품목'] - 1] = items.join(', ');
    row[COL['제작 수량'] - 1] = qty;
    row[COL['예상 예산'] - 1] = budget;
    row[COL['제작 희망 시기'] - 1] = when;
    row[COL['디자인 시안 보유'] - 1] = design;
    row[COL['첨부파일'] - 1] = imageLinks.join('\n');
    row[COL['문의 내용'] - 1] = str_(p.message, 1500);
    row[COL['광고 유입 경로'] - 1] = str_(p.channel, 60);
    row[COL['utm_source'] - 1] = str_(utm.source, 150);
    row[COL['utm_medium'] - 1] = str_(utm.medium, 150);
    row[COL['utm_campaign'] - 1] = str_(utm.campaign, 150);
    row[COL['utm_content'] - 1] = str_(utm.content, 150);
    row[COL['utm_term'] - 1] = str_(utm.term, 150);
    row[COL['개인정보 동의'] - 1] = '동의';
    row[COL['마케팅 수신 동의'] - 1] = p.marketing === true ? '동의' : '미동의';
    row[COL['상담 진행 상태'] - 1] = '신규';
    row[COL['중복 고객'] - 1] = dup.label;
    row[COL['담당자 메모'] - 1] = '';
    row[COL['접수 ID'] - 1] = key;
    row[COL['유입 페이지'] - 1] = str_(p.landingUrl, 500);
    row[COL['리퍼러'] - 1] = str_(p.referrer, 300);
    row[COL['fbclid'] - 1] = str_(p.fbclid, 300);
    row[COL['gclid'] - 1] = str_(p.gclid, 300);
    row[COL['동의 문구 버전'] - 1] = str_(p.consentVersion, 20);
    // 마지막 행 다음 칸에만 쓴다(기존 행은 읽기만 함). 스크립트 잠금 안이라 동시 접수로 행이 겹치지 않는다.
    const r = sheet.getLastRow() + 1;
    if (r > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 500);
    const target = sheet.getRange(r, 1, 1, HEADERS.length);
    target.setNumberFormat('@');   // 텍스트로 저장: 010 앞자리 유지, 수식 실행 방지
    target.setValues([row.map(safe_)]);
    SpreadsheetApp.flush();
    cache.put('key:' + key, '1', 21600);
    cache.put(dayKey, String(perPhone + 1), 86400);
    return { ok: true, id: key, returning: !!dup.label };
  } catch (err) {
    console.error('landing lead save failed: ' + (err && err.stack || err));
    return { ok: false, error: '신청을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.' };
  } finally {
    lock.releaseLock();
  }
}

/** 처음 한 번 실행해서 권한을 승인하고 탭 · 폴더를 만든다. 기존 탭은 건드리지 않는다. */
function setup() {
  sheet_(false);
  sheet_(true);
  folder_();
}

function sheet_(test) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const title = test ? TEST_SHEET_NAME : SHEET_NAME;
  let sh = ss.getSheetByName(title);
  if (!sh) {
    sh = ss.insertSheet(title, ss.getSheets().length);   // 맨 뒤에 추가
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#6e1628').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.getRange(1, COL['연락처'], sh.getMaxRows(), 1).setNumberFormat('@');
    const status = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(true).build();
    sh.getRange(2, COL['상담 진행 상태'], sh.getMaxRows() - 1, 1).setDataValidation(status);
    if (test) sh.setTabColor('#1f5f99'); else sh.setTabColor('#6e1628');
  } else {
    // 이미 있는 탭이면 머리글이 같은지만 확인한다(다르면 덮어쓰지 않고 오류로 알린다).
    const head = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0];
    if (head.join('|') !== HEADERS.join('|')) throw new Error('"' + title + '" 탭의 머리글이 스크립트와 다릅니다. 탭 이름을 바꾸거나 머리글을 맞춰 주세요.');
  }
  return sh;
}

function folder_() {
  const it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

/**
 * 연락처 · 이메일로 중복 고객을 찾는다.
 * - 랜딩 탭에서 같은 연락처가 RESUBMIT_MINUTES 안에 있으면 이중 제출(resubmit) → 새 행을 만들지 않음
 * - 그 외 랜딩 탭 / 기존 잠재고객 탭에 같은 연락처 또는 이메일이 있으면 label 에 표시하고 새 행은 추가
 */
function findDuplicate_(sheet, phone, email, test) {
  const found = [];
  const last = sheet.getLastRow();
  if (last >= 2) {
    const n = Math.min(3000, last - 1);
    const rows = sheet.getRange(last - n + 1, 1, n, COL['이메일']).getValues();
    const limit = Date.now() - RESUBMIT_MINUTES * 60 * 1000;
    let count = 0, first = '';
    for (let i = rows.length - 1; i >= 0; i--) {
      const samePhone = normPhone_(rows[i][COL['연락처'] - 1]) === phone;
      const sameEmail = email && String(rows[i][COL['이메일'] - 1]).trim().toLowerCase() === email;
      if (!samePhone && !sameEmail) continue;
      const at = rows[i][0];
      const t = at instanceof Date ? at.getTime() : new Date(String(at).replace(' ', 'T') + '+09:00').getTime();
      if (samePhone && t >= limit) return { resubmit: true, label: '' };
      count++; first = at instanceof Date ? Utilities.formatDate(at, TZ, 'yyyy-MM-dd') : String(at).slice(0, 10);
    }
    if (count) found.push('랜딩 재신청 ' + count + '회(최초 ' + first + ')');
  }
  if (!test) {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    LEGACY_SHEETS.forEach(function (title) {
      const sh = ss.getSheetByName(title);
      if (!sh || sh.getLastRow() < 2) return;
      const head = sh.getRange(1, 1, Math.min(2, sh.getLastRow()), sh.getLastColumn()).getValues();
      const cols = {};
      head.forEach(function (r) { r.forEach(function (h, c) { if (/phone_number|연락처|전화/.test(String(h))) cols[c + 1] = true; }); });
      const hit = Object.keys(cols).some(function (c) {
        return sh.getRange(1, Number(c), sh.getLastRow(), 1).getValues().some(function (r) { return normPhone_(r[0]) === phone; });
      });
      if (hit) found.push('기존 잠재고객(' + title + ')');
    });
  }
  return { resubmit: false, label: found.join(' / ') };
}

function saveImages_(images, phoneFmt, test) {
  if (!Array.isArray(images) || !images.length) return [];
  const folder = folder_();
  const stamp = Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmmss');
  const links = [];
  images.slice(0, MAX_IMAGES).forEach(function (img, i) {
    const type = String(img && img.type || '');
    if (['image/jpeg', 'image/png', 'image/webp'].indexOf(type) < 0) return;
    let bytes;
    try { bytes = Utilities.base64Decode(String(img.data || '')); } catch (err) { return; }
    if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) return;
    const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
    const file = folder.createFile(Utilities.newBlob(bytes, type, (test ? 'TEST_' : '') + stamp + '_' + phoneFmt.slice(-4) + '_' + (i + 1) + '.' + ext));
    links.push(file.getUrl());
  });
  return links;
}

function oneOf_(v, list) {
  const s = str_(v, 40);
  if (!s) return '';
  return list.indexOf(s) >= 0 ? s : null;
}

// '010-1234-5678', 'p:+821012345678', '01012345678' → '01012345678'
function normPhone_(v) {
  let d = String(v == null ? '' : v).replace(/\D/g, '');
  if (d.indexOf('82') === 0 && d.length >= 11) d = '0' + d.slice(2);
  return d;
}

function fmtPhone_(d) {
  return d.length === 11 ? d.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3') : d.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
}

function str_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

// 셀은 텍스트 서식이라 시트에서 수식이 실행되지 않지만, CSV 로 내려받아 엑셀에서 열 때를 대비해
// =, +, -, @ 로 시작하는 값 앞에 ' 를 붙인다.
function safe_(v) {
  const s = v == null ? '' : String(v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
