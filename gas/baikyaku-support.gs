/**
 * いえプロ不動産 売却相談フォーム 受付スクリプト
 *
 * LPのフォームから届いた申し込みを「受付一覧」シートに1行ずつ記録し、
 * 担当者へGmailでお知らせします。
 * このスクリプトは「Gハウス 売却相談フォーム 受付一覧」スプレッドシートの
 * 拡張機能 → Apps Script に貼り付けて使います（設定手順は 設定手順.md を参照）。
 */

// ===== 設定 =====
const SHEET_NAME = '受付一覧';

// 記録先のスプレッドシート（「Gハウス 売却相談フォーム 受付一覧」）のID。
// ウェブアプリから確実に書き込めるよう、IDで開きます。
const SPREADSHEET_ID = '1FWXxJRgbmpv_GIH_NWnlKtvSinftEOx9XTHZO2x_nTQ';

// お知らせメールの送り先。空のままなら、このスクリプトを公開したGoogleアカウント宛てに届きます。
// 複数人に送る場合はカンマ区切りで書きます（例：'a@example.com,b@example.com'）。
const NOTIFY_TO = 'info@iepro-fudosan.com';

// true にすると、メールアドレスを入力したお客様へ受付完了メールを自動で送ります。
const SEND_AUTO_REPLY = false;

const MAX_LEN = 2000; // 1項目あたりの最大文字数（いたずら対策）

// 受付一覧の「LP名」列に入る値（この受付一覧には複数のLPから申し込みが入るため）
const LP_NAME = '売却サポートLP';

// ===== 受付処理 =====
function doPost(e) {
  const p = (e && e.parameter) || {};

  // 迷惑メール対策：人には見えない欄に入力があれば、記録せずに終了
  if (p.website) return json_({ ok: true });

  // 必須項目の確認（LP側でもチェックしていますが念のため）
  const required = ['type', 'date1', 'time1', 'name', 'tel'];
  if (required.some(k => !String(p[k] || '').trim())) {
    return json_({ ok: false, error: 'missing_required' });
  }

  const receivedAt = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm');
  const data = {
    receivedAt: receivedAt,
    type: clean_(p.type),
    store: p.type === '店舗でご相談' ? clean_(p.store) : '',
    date1: formatDate_(p.date1),
    time1: clean_(p.time1),
    date2: formatDate_(p.date2),
    time2: clean_(p.time2),
    name: clean_(p.name),
    tel: clean_(p.tel),
    email: clean_(p.email),
    kind: clean_(p.kind),
    address: clean_(p.address),
    message: clean_(p.message),
  };

  // 同時に申し込みがあっても行が混ざらないようにロックする
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_NAME);
    // 見出しの名前を見て、その列に書き込む（列の並びが変わっても、ずれないように）
    const values = {
      '受付日時': data.receivedAt, 'ご相談の種類': data.type, 'ご希望の店舗': data.store,
      '第1希望日': data.date1, '第1希望時間帯': data.time1, '第2希望日': data.date2, '第2希望時間帯': data.time2,
      'お名前': data.name, '電話番号': data.tel, 'メールアドレス': data.email,
      '物件の種類': data.kind, '物件の所在地': data.address, 'ご相談内容': data.message,
      '対応状況': '未対応', 'LP名': LP_NAME,
    };
    const headers = headers_(sheet, Object.keys(values));
    sheet.appendRow(headers.map(h => asText_(values[h] || '')));
  } finally {
    lock.releaseLock();
  }

  notifyStaff_(data);
  if (SEND_AUTO_REPLY && data.email) autoReply_(data);

  return json_({ ok: true });
}

// 初回設定用：エディタでこの関数を選んで実行し、表示される承認画面で「すべて選択」にチェックして許可する。
// （スプレッドシートの編集とメール送信の権限がそろっているかを確かめます）
function authorize() {
  const name = SpreadsheetApp.openById(SPREADSHEET_ID).getName();
  const quota = MailApp.getRemainingDailyQuota();
  Logger.log('OK：「' + name + '」に記録できます。今日あと ' + quota + ' 通メールを送れます。');
}

// ブラウザでURLを開いたときの動作確認用
function doGet() {
  return ContentService.createTextOutput('いえプロ不動産 売却相談フォーム 受付中');
}

// ===== お知らせメール =====
function notifyStaff_(d) {
  const to = NOTIFY_TO || Session.getEffectiveUser().getEmail();
  const sheetUrl = SpreadsheetApp.openById(SPREADSHEET_ID).getUrl();
  const body = [
    'LPの売却相談フォームから、新しいお申し込みがありました。',
    '',
    '受付日時　　：' + d.receivedAt,
    'ご相談の種類：' + d.type + (d.store ? '（' + d.store + '）' : ''),
    '第1希望　　　：' + d.date1 + ' ' + d.time1,
    '第2希望　　　：' + (d.date2 ? d.date2 + ' ' + d.time2 : '—'),
    'お名前　　　：' + d.name,
    '電話番号　　：' + d.tel,
    'メール　　　：' + (d.email || '—'),
    '物件の種類　：' + (d.kind || '—'),
    '物件の所在地：' + (d.address || '—'),
    'ご相談内容　：',
    d.message || '—',
    '',
    '受付一覧：' + sheetUrl,
  ].join('\n');

  MailApp.sendEmail({
    to: to,
    subject: '【売却相談】' + d.type + (d.store ? '・' + d.store : '') + 'のお申し込み（' + d.name + ' 様）',
    body: body,
    replyTo: d.email || undefined,
  });
}

function autoReply_(d) {
  const online = d.type === 'オンラインでご相談';
  const body = [
    d.name + ' 様',
    '',
    'このたびはいえプロ不動産の売却相談にお申し込みいただき、ありがとうございます。',
    '以下の内容で受け付けました。担当者より日時の確定についてご連絡いたします。',
    '',
    'ご相談の種類：' + d.type + (d.store ? '（' + d.store + '）' : ''),
    '第1希望　　　：' + d.date1 + ' ' + d.time1,
    '第2希望　　　：' + (d.date2 ? d.date2 + ' ' + d.time2 : '—'),
    online ? '\nオンラインでのご相談は Google Meet を使います。日時が決まりましたら、参加用のURLをメールでお送りします。' : '',
    '',
    '受付時間 9:00〜18:00（火曜日・水曜日定休）',
    '株式会社Gハウス いえプロ不動産',
  ].join('\n');

  MailApp.sendEmail({
    to: d.email,
    subject: '【いえプロ不動産】売却相談のお申し込みを受け付けました',
    body: body,
  });
}

// ===== 補助 =====
// 1行目の見出しを読み、足りない見出し（例：LP名）があれば右端に追加して返す
function headers_(sheet, labels) {
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  labels.forEach(label => {
    if (!headers.includes(label)) {
      headers.push(label);
      sheet.getRange(1, headers.length).setValue(label).setFontWeight('bold');
    }
  });
  return headers;
}

function clean_(v) {
  return String(v == null ? '' : v).trim().slice(0, MAX_LEN);
}

// 「2026-11-26」→「2026/11/26（木）」
function formatDate_(v) {
  const s = clean_(v);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return s;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return m[1] + '/' + m[2] + '/' + m[3] + '（' + '日月火水木金土'[d.getDay()] + '）';
}

// 先頭に ' を付けて文字として記録する（電話番号の先頭の0が消えたり、
// 「=」で始まる入力が数式として動いたりするのを防ぐ）
function asText_(v) {
  return v ? "'" + v : '';
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
