/**
 * いえプロ不動産 棟内チラシ 資料請求・お問い合わせフォーム受付スクリプト
 *
 * このコードは「棟内チラシ 資料請求」用スプレッドシートの
 * 拡張機能 > Apps Script に貼り付けて使います。（設定手順は tonai-form/README.md）
 *
 * やること：
 *   1. お問い合わせ内容をスプレッドシートの「問い合わせ一覧」シートに1行追加
 *   2. NOTIFY_TO 宛てに通知メール（どのマンション・部屋のチラシからか、売却査定の希望があるかを件名に表示）
 *   3. メールアドレスの入力があれば、お客様に自動返信メール（受付内容の控え）
 *   4. 迷惑メール（ボット）対策のチェック
 */

// ===== 設定 =====
const NOTIFY_TO = 'info@iepro-fudosan.com';   // 通知メールの送り先（複数ならカンマ区切り）
const SENDER_NAME = 'いえプロ不動産';            // 自動返信メールの差出人名
const SEND_AUTO_REPLY = true;                   // お客様への自動返信を送るなら true
const SHEET_NAME = '問い合わせ一覧';             // 記録するシート名（無ければ自動で作成）
const MIN_FILL_SECONDS = 5;                     // これより速く送信されたらボットとみなす
const MAX_PER_10MIN = 20;                       // 10分あたりの受付上限（大量送信対策）

const COMPANY = '株式会社Gハウスいえプロ不動産';
const TEL = '06-6185-1252';
const HEADERS = ['受付日時', '流入元', 'マンション名', '部屋番号', '対象物件（入力）', 'ご用件', 'お名前', '電話番号', 'メールアドレス',
  '連絡方法', '第1希望', '第2希望', 'ご質問・ご要望', '対応状況', '担当者', 'メモ'];
const PURPOSES = ['資料請求', '内覧希望', '売却査定', 'その他のご相談'];
const CONTACTS = ['電話', 'メール', 'どちらでも'];

// ===== 受付処理 =====
function doPost(e) {
  const p = (e && e.parameter) || {};

  // --- 迷惑メール対策 1：隠し項目（人には見えない欄）に入力があればボット ---
  if (p.website) return json_({ ok: true });
  // --- 迷惑メール対策 2：ページを開いてから送信までが速すぎる ---
  if (!(Number(p.elapsed || 0) / 1000 >= MIN_FILL_SECONDS)) return json_({ ok: true });

  // --- 入力チェック（ブラウザ側でもチェックしていますが、念のためこちらでも） ---
  const purposes = clean_(p.purpose, 200).split('、').filter(function (x) { return PURPOSES.indexOf(x) >= 0; });
  const d = {
    purpose: purposes.join('、'),
    building: clean_(p.building, 80),
    room: clean_(p.room, 20),
    prop: clean_(p.prop, 120),
    src: clean_(p.src, 40),
    name: clean_(p.name, 50),
    tel: clean_(p.tel, 30),
    email: clean_(p.email, 254),
    contact: CONTACTS.indexOf(p.contact) >= 0 ? p.contact : '',
    slot1: clean_(p.slot1, 40),
    slot2: clean_(p.slot2, 40),
    memo: clean_(p.memo, 2000),
  };
  if (!d.purpose || !d.name || !d.tel || !d.contact) return json_({ ok: false, error: 'required' });
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return json_({ ok: false, error: 'email' });
  if (d.contact === 'メール' && !d.email) return json_({ ok: false, error: 'required' });
  if (!/^[0-9０-９\-－‐ー()（）+＋\s]+$/.test(d.tel)) return json_({ ok: false, error: 'tel' });
  if ((d.memo.match(/https?:\/\//gi) || []).length > 2) return json_({ ok: true });

  // --- 迷惑メール対策 3：短時間の大量送信を止める ＋ スプレッドシートに記録 ---
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cache = CacheService.getScriptCache();
    const n = Number(cache.get('count') || 0);
    if (n >= MAX_PER_10MIN) return json_({ ok: false, error: 'busy' });
    cache.put('count', String(n + 1), 600);
    sheet_(ss).appendRow([
      new Date(), safe_(d.src), safe_(d.building), safe_(d.room), safe_(d.prop), d.purpose, safe_(d.name), safe_(d.tel), safe_(d.email),
      d.contact, d.slot1, d.slot2, safe_(d.memo), '未対応', '', '',
    ]);
  } finally {
    lock.releaseLock();
  }

  // --- 通知メール（社内） ---
  const target = d.prop || [d.building, d.room ? d.room + '号室' : ''].filter(String).join(' ') || '（指定なし）';
  const detail = [
    'ご用件　　　　：' + d.purpose,
    '対象物件　　　：' + target,
    'お名前　　　　：' + d.name + ' 様',
    '電話番号　　　：' + d.tel,
    'メールアドレス：' + (d.email || '（未入力）'),
    '連絡方法　　　：' + d.contact,
    d.slot1 ? '第1希望　　　 ：' + d.slot1 : '',
    d.slot2 ? '第2希望　　　 ：' + d.slot2 : '',
    'ご質問・ご要望：' + (d.memo || '（なし）'),
  ].filter(String).join('\n');

  const sell = purposes.indexOf('売却査定') >= 0;
  MailApp.sendEmail({
    to: NOTIFY_TO,
    replyTo: d.email || undefined,
    subject: '【棟内チラシ' + (sell ? '・売却査定あり' : '') + '】' + d.purpose + '　' + target + '　' + d.name + ' 様',
    body: [
      '棟内チラシの資料請求フォームからお問い合わせがありました（流入元：' + (d.src || '直接') + '）。',
      sell ? '\n★同じマンションにお住まいの方から売却査定のご希望があります。\n' : '',
      detail,
      '',
      '---',
      '■対応のお願い',
      '・ご希望の連絡方法（' + d.contact + '）で、できるだけ当日中にご連絡してください。',
      '・資料請求の場合は、販売図面・物件資料をお送りしてください。',
      '・スプレッドシートの「対応状況」「担当者」を更新してください。',
      '',
      '記録先：' + ss.getUrl(),
      d.email ? 'このメールに返信すると、お客様に返信できます。' : '※メールアドレスの入力はありません。お電話でご連絡ください。',
    ].join('\n'),
  });

  // --- 自動返信メール（お客様：メールアドレスの入力がある場合のみ） ---
  if (SEND_AUTO_REPLY && d.email) {
    MailApp.sendEmail({
      to: d.email,
      name: SENDER_NAME,
      replyTo: NOTIFY_TO.split(',')[0].trim(),
      subject: '【いえプロ不動産】お問い合わせを受け付けました',
      body: [
        d.name + ' 様',
        '',
        'このたびは、いえプロ不動産にお問い合わせいただき、ありがとうございます。',
        '以下の内容で受け付けました。担当者より、ご希望の方法でご連絡いたします。',
        '',
        '━━━━━━━━━━━━━━━━',
        detail,
        '━━━━━━━━━━━━━━━━',
        '',
        'ご希望の日時をお選びいただいた場合も、まだ確定ではありません。担当者からのご連絡で確定します。',
        '内容の変更・取り消しは、このメールへの返信またはお電話でご連絡ください。',
        '',
        '――――――――――――――――',
        COMPANY,
        '〒535-0022 大阪府大阪市旭区新森6-3-25 エクセレント新森1階',
        'TEL：' + TEL + '　FAX：06-6185-1253　営業時間 9:00～18:00（火・水曜日定休）',
        '宅地建物取引業者免許番号 国土交通大臣（1）第11002号',
        '※このメールはお問い合わせ時に自動でお送りしています。',
      ].join('\n'),
    });
  }

  return json_({ ok: true });
}

// ブラウザで URL を直接開いたときの表示（動作確認用）
function doGet() {
  return ContentService.createTextOutput('棟内チラシ資料請求フォームの受付スクリプトは動作しています。');
}

// ===== 補助関数 =====
function sheet_(ss) {
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#2C5468').setFontColor('#FFFFFF');
  }
  return sheet;
}

function clean_(v, max) {
  return String(v == null ? '' : v)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);
}

// = + - @ で始まる値は数式として実行されないよう先頭に ' を付ける
function safe_(v) {
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Apps Script エディタから実行して、権限の許可・シート作成・メール送信をテストする用
function testSetup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  sheet_(ss);
  MailApp.sendEmail(NOTIFY_TO, '【テスト】棟内チラシ資料請求フォーム設定', 'Apps Script からのテスト送信です。このメールが届けば設定OKです。\n記録先：' + ss.getUrl());
}
