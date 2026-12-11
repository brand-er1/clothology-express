/**
 * BRAND-ER 랜딩페이지(/landing) 상담 신청 저장용 Google Apps Script
 *
 * 설치: docs/LANDING.md 의 "1. 상담 신청 저장 연결" 순서대로 붙여넣고 웹 앱으로 배포한다.
 * - 'Brand-er 잠재고객' 스프레드시트에 '랜딩페이지 상담신청' 탭을 새로 만들어 그 탭에만 행을 추가한다.
 *   기존 탭(7~12월 최종, 브랜더 고객 등)은 읽지도 쓰지도 않는다.
 * - ?test=1 로 보낸 신청은 '랜딩페이지 테스트' 탭에 따로 저장한다.
 * - 첨부 이미지는 배포한 계정의 드라이브 'BRAND-ER 랜딩 상담 첨부' 폴더에 비공개로 저장하고 링크만 시트에 남긴다.
 * - 스크립트는 배포한 계정 권한으로 실행되므로 화면(프론트엔드)에는 어떤 키나 인증 정보도 들어가지 않는다.
 */

const SPREADSHEET_ID = '1eMSj3Y1DcVhDz9Pd4237VSoy6mkmxzj4k4b6YaQZq1g';
const SHEET_NAME = '랜딩페이지 상담신청';
const TEST_SHEET_NAME = '랜딩페이지 테스트';
const FOLDER_NAME = 'BRAND-ER 랜딩 상담 첨부';
const TZ = 'Asia/Seoul';

const HEADERS = [
  '상담 신청 일시', '고객 성함', '연락처', '브랜드명/학교명', '제작 목적', '제작 품목', '예상 수량', '예상 예산',
  '디자인 시안 여부', '희망 일정', '문의 내용', '첨부 이미지', '유입 경로', 'utm_source', 'utm_medium', 'utm_campaign',
  'utm_content', '개인정보 동의', '마케팅 수신동의', '상담 진행 상태', '접수 ID', '유입 페이지', '리퍼러', '동의 문구 버전'
];
const STATUSES = ['신규', '연락 시도', '상담 중', '견적 발송', '계약', '보류', '종료'];

const PURPOSES = ['신규 의류 브랜드 런칭', '기존 의류 브랜드 생산', '쇼핑몰 자체제작 전환', '대학교 졸업작품 제작',
  '과잠 및 단체복 제작', '인플루언서 굿즈 제작', '개인 의류 디자인 제작', '기타'];
const BUDGETS = ['50만원 미만', '50~100만원', '100~300만원', '300~500만원', '500~1,000만원', '1,000만원 이상', '아직 미정'];

const MAX_IMAGES = 3;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const DUPLICATE_HOURS = 24;     // 같은 번호로 이 시간 안에 다시 신청하면 새 행을 만들지 않는다
const MAX_PER_MINUTE = 30;      // 전체 접수 한도(폭주 · 스팸 방지)

function doGet() {
  return json_({ ok: true, service: 'brander-landing-leads' });
}

function doPost(e) {
  let p;
  try {
    p = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: '신청서를 읽지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.' });
  }

  // 스팸 방지: 숨긴 입력칸(website)에 값이 있거나, 페이지를 연 지 3초 안에 제출하면 거절한다.
  if (p.website) return json_({ ok: false, error: '접수할 수 없는 요청입니다.' });
  if (Number(p.elapsedMs || 0) < 3000) return json_({ ok: false, error: '잠시 후 다시 신청해 주세요.' });

  const cache = CacheService.getScriptCache();
  const minuteKey = 'rate:' + Utilities.formatDate(new Date(), TZ, 'yyyyMMddHHmm');
  const count = Number(cache.get(minuteKey) || 0);
  if (count >= MAX_PER_MINUTE) return json_({ ok: false, error: '신청이 몰리고 있습니다. 1분 뒤 다시 시도해 주세요.' });
  cache.put(minuteKey, String(count + 1), 120);

  // 서버에서 다시 검증한다.
  const name = str_(p.name, 40);
  const phone = String(p.phone || '').replace(/\D/g, '');
  const purpose = str_(p.purpose, 40);
  const budget = str_(p.budget, 20);
  const key = str_(p.submissionKey, 60);
  if (name.length < 2) return json_({ ok: false, error: '성함을 확인해 주세요.' });
  if (!/^01[016789]\d{7,8}$/.test(phone)) return json_({ ok: false, error: '휴대폰 번호를 확인해 주세요.' });
  if (PURPOSES.indexOf(purpose) < 0) return json_({ ok: false, error: '제작 목적을 다시 선택해 주세요.' });
  if (BUDGETS.indexOf(budget) < 0) return json_({ ok: false, error: '예상 예산을 다시 선택해 주세요.' });
  if (p.privacy !== true) return json_({ ok: false, error: '개인정보 수집 및 이용 동의가 필요합니다.' });
  if (!key) return json_({ ok: false, error: '페이지를 새로고침한 뒤 다시 신청해 주세요.' });

  // 같은 신청서를 두 번 보낸 경우(더블 클릭, 응답 유실 후 재시도)
  if (cache.get('key:' + key)) return json_({ ok: true, duplicate: true });

  const test = p.test === true;
  const sheet = sheet_(test);
  const phoneFmt = phone.length === 11 ? phone.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3') : phone.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
  } catch (err) {
    return json_({ ok: false, error: '신청이 몰리고 있습니다. 잠시 후 다시 시도해 주세요.' });
  }
  let imageLinks = [];
  try {
    if (recentDuplicate_(sheet, phoneFmt)) {
      cache.put('key:' + key, '1', 21600);
      return json_({ ok: true, duplicate: true });
    }
    imageLinks = saveImages_(p.images, phoneFmt);
    const utm = p.utm || {};
    const row = [
      Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'),
      name,
      phoneFmt,
      str_(p.org, 60),
      purpose,
      (Array.isArray(p.items) ? p.items : []).map(function (x) { return str_(x, 30); }).join(', '),
      str_(p.qty, 20),
      budget,
      str_(p.design, 30),
      str_(p.schedule, 20),
      str_(p.message, 1500),
      imageLinks.join('\n'),
      str_(p.channel, 60),
      str_(utm.source, 100),
      str_(utm.medium, 100),
      str_(utm.campaign, 150),
      str_(utm.content, 150),
      '동의',
      p.marketing === true ? '동의' : '미동의',
      '신규',
      key,
      str_(p.landingUrl, 500),
      str_(p.referrer, 300),
      str_(p.consentVersion, 20)
    ].map(safe_);
    sheet.appendRow(row);
    SpreadsheetApp.flush();
    cache.put('key:' + key, '1', 21600);
    return json_({ ok: true });
  } catch (err) {
    console.error('landing lead save failed: ' + err);
    return json_({ ok: false, error: '신청을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
  } finally {
    lock.releaseLock();
  }
}

/** 처음 한 번 실행해서 권한을 승인하고 탭 · 폴더를 만든다. */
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
    sh = ss.insertSheet(title);
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#6e1628').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.getRange('C:C').setNumberFormat('@');
    const status = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(true).build();
    sh.getRange(2, 20, sh.getMaxRows() - 1, 1).setDataValidation(status);
    if (test) sh.setTabColor('#1f5f99');
  }
  return sh;
}

function folder_() {
  const it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

function recentDuplicate_(sheet, phoneFmt) {
  const last = sheet.getLastRow();
  if (last < 2) return false;
  const n = Math.min(400, last - 1);
  const rows = sheet.getRange(last - n + 1, 1, n, 3).getValues();
  const limit = Date.now() - DUPLICATE_HOURS * 3600 * 1000;
  for (let i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][2]).replace(/^'/, '') !== phoneFmt) continue;
    const at = rows[i][0];
    const t = at instanceof Date ? at.getTime() : new Date(String(at).replace(' ', 'T') + '+09:00').getTime();
    if (t >= limit) return true;
  }
  return false;
}

function saveImages_(images, phoneFmt) {
  if (!Array.isArray(images) || !images.length) return [];
  const folder = folder_();
  const stamp = Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmmss');
  const links = [];
  images.slice(0, MAX_IMAGES).forEach(function (img, i) {
    const type = String(img && img.type || '');
    if (['image/jpeg', 'image/png', 'image/webp'].indexOf(type) < 0) return;
    const bytes = Utilities.base64Decode(String(img.data || ''));
    if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) return;
    const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
    const file = folder.createFile(Utilities.newBlob(bytes, type, stamp + '_' + phoneFmt.slice(-4) + '_' + (i + 1) + '.' + ext));
    links.push(file.getUrl());
  });
  return links;
}

function str_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

// 시트에서 수식으로 해석되지 않도록 =, +, -, @ 로 시작하는 값과 연락처는 텍스트로 저장한다.
function safe_(v) {
  const s = String(v);
  return /^[=+\-@]/.test(s) || /^\d{2,3}-\d{3,4}-\d{4}$/.test(s) ? "'" + s : s;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
