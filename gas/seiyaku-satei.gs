/**
 * 訪問査定予約フォーム 受付スクリプト（Google Apps Script）
 * - LPから送られた予約を、既存の「Gハウス 売却相談フォーム 受付一覧」の
 *   「受付一覧」シートに1行ずつ記録（既存の13列はそのまま。足りない列は右側に自動追加）
 * - 社内に通知メール、お客様に受付完了の自動返信メールを送信
 *
 * ※ スプレッドシートに付いているスクリプトとは別の、新しいプロジェクトとして作成してください
 *   （script.google.com →「新しいプロジェクト」）。既存のフォームの仕組みには影響しません。
 *
 * 設定するのは下の NOTIFY_TO（通知を受け取るアドレス）だけです。
 */
const NOTIFY_TO = 'info@iepro-fudosan.com'; // 複数ならカンマ区切り
const SPREADSHEET_ID = '1FWXxJRgbmpv_GIH_NWnlKtvSinftEOx9XTHZO2x_nTQ'; // Gハウス 売却相談フォーム 受付一覧
const SHEET_NAME = '受付一覧';
const CONSULT_TYPE = '訪問査定（成約事例メール・LP）'; // 「ご相談の種類」列に入る値

const COMPANY_SIGNATURE = [
  '────────────────────',
  'いえプロ不動産（株式会社Gハウス）',
  '〒535-0022 大阪府大阪市旭区新森6-3-25 エクセレント新森1階',
  'TEL 06-6185-1252 ／ FAX 06-6185-1253',
  '受付 10:00〜17:00（火曜・水曜定休）',
  'https://iepro-fudosan.com/',
  '宅地建物取引業者免許 国土交通大臣（1）第11002号',
  '────────────────────',
].join('\n');

// 既存シートの列順（A〜M）＋ 右側に追加する列（N〜）
const COLUMNS = [
  ['受付日時', null], ['ご相談の種類', null],
  ['第1希望日', 'date1'], ['第1希望時間帯', 'time1'], ['第2希望日', 'date2'], ['第2希望時間帯', 'time2'],
  ['お名前', 'name'], ['電話番号', 'tel'], ['メールアドレス', 'email'],
  ['物件の種類', 'type'], ['物件の所在地', 'address'], ['ご相談内容', 'message'],
  ['対応状況', null],
  // ↓ ここから追加列
  ['フリガナ', 'kana'], ['築年数', 'age'], ['現在の状況', 'status'], ['売却時期', 'timing'],
  ['utm_source', 'utm_source'], ['utm_campaign', 'utm_campaign'], ['utm_content', 'utm_content'],
];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return text_('ok');                       // 迷惑メール対策
  if (!p.name || !p.tel || !p.email) return text_('ng');   // 必須項目チェック

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = getSheet_();
    const row = COLUMNS.map(([label, key]) => {
      if (label === '受付日時') return Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm:ss'); // 日本時間で記録
      if (label === 'ご相談の種類') return CONSULT_TYPE;
      if (label === '対応状況') return '未対応';
      return clean_(p[key]);
    });
    sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }

  sendNotify_(p);
  sendAutoReply_(p);
  return text_('ok');
}

function sendNotify_(p) {
  const fromMail = p.utm_campaign ? `${p.utm_source} / ${p.utm_campaign} / ${p.utm_content}` : '（直接アクセス）';
  const body = [
    '訪問査定の予約が入りました。',
    '担当者は、お客様に日程確認のお電話をしてください。',
    '',
    '■ お客様情報',
    `お名前　　：${p.name}（${p.kana || ''}）`,
    `電話番号　：${p.tel}`,
    `メール　　：${p.email}`,
    '',
    '■ 物件',
    `種類　　　：${p.type || ''}`,
    `所在地　　：${p.address || ''}`,
    `築年数　　：${p.age || ''}`,
    `現在の状況：${p.status || ''}`,
    `売却時期　：${p.timing || ''}`,
    '',
    '■ 訪問のご希望日時',
    `第1希望　：${p.date1 || ''} ${p.time1 || ''}`,
    `第2希望　：${p.date2 || ''} ${p.time2 || ''}`,
    '',
    '■ ご質問・ご要望',
    p.message || '（なし）',
    '',
    '■ 流入元',
    fromMail,
    '',
    '受付一覧：' + SpreadsheetApp.openById(SPREADSHEET_ID).getUrl(),
  ].join('\n');

  MailApp.sendEmail({
    to: NOTIFY_TO,
    subject: `【訪問査定のご予約】${p.name} 様／${p.address || ''}`,
    body: body,
    replyTo: p.email,
    name: 'いえプロ不動産 予約フォーム',
  });
}

function sendAutoReply_(p) {
  const body = [
    `${p.name} 様`,
    '',
    'このたびは、いえプロ不動産の無料訪問査定にお申し込みいただき、',
    'ありがとうございます。',
    '',
    '以下の内容で受け付けました。',
    '担当者より、日程確認のお電話を差し上げます。',
    '（火曜・水曜は定休日のため、翌営業日のご連絡となります）',
    '',
    '■ ご希望日時',
    `第1希望：${p.date1 || ''} ${p.time1 || ''}`,
    `第2希望：${p.date2 ? p.date2 + ' ' + (p.time2 || '') : '（なし）'}`,
    '',
    '■ 査定する物件',
    `種類　：${p.type || ''}`,
    `所在地：${p.address || ''}`,
    '',
    '※この時点では、まだ日程は確定していません。',
    '※査定は無料です。査定後に売却しなくても費用はかかりません。',
    '',
    'ご不明な点は、このメールへの返信またはお電話でお気軽にお問い合わせください。',
    '',
    COMPANY_SIGNATURE,
  ].join('\n');

  MailApp.sendEmail({
    to: p.email,
    subject: '【いえプロ不動産】訪問査定のご予約を受け付けました',
    body: body,
    replyTo: NOTIFY_TO.split(',')[0].trim(),
    name: 'いえプロ不動産',
  });
}

function getSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error(`シート「${SHEET_NAME}」が見つかりません`);

  // 既存の見出し（A〜M）は変えず、足りない見出しだけ右側に追加する
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  COLUMNS.forEach(([label], i) => {
    if (!headers[i]) sheet.getRange(1, i + 1).setValue(label).setFontWeight('bold');
  });
  return sheet;
}

// スプレッドシートの数式として解釈されないようにする
function clean_(v) {
  const s = String(v || '').slice(0, 2000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function text_(s) {
  return ContentService.createTextOutput(s);
}

/** 設定確認用：エディタで実行すると、自分宛てにテストの通知と自動返信が届きます */
function testSend() {
  const me = Session.getActiveUser().getEmail();
  doPost({ parameter: {
    name: 'テスト 太郎', kana: 'テスト タロウ', tel: '090-0000-0000', email: me,
    type: '戸建て', address: '大阪市旭区新森6丁目', date1: '2026-12-05', time1: '10:00〜12:00',
    utm_source: 'mail', utm_campaign: '202611_seiyaku', utm_content: 'test',
  } });
}

/** ブラウザでウェブアプリのURLを開いたときの表示（動作確認用） */
function doGet() {
  return ContentService.createTextOutput('訪問査定LPの予約受付スクリプトは動作しています。');
}
