// ポスティングチラシ候補（A4両面）の HTML を組み立てる
// 使い方（このフォルダで）: node build-posting.js  → src/posting.html を書き出す
// その後 node render-posting.js で PDF と画像を作る。
//
// 方針：載せる内容（営業さんのラフ＋追加項目）は5案とも同じ。文言は下の CONTENT だけで管理する。
// 案ごとに変えるのはレイアウト・配色・見せ方（表裏とも全体）と、表面のキャッチ。
const fs = require('fs');
const path = require('path');

// ================= 内容（5案共通） =================
const TEL = '06-6185-1252';
const HOURS = '営業時間 9:00〜18:00（定休日：火・水）';
const AREA = '城東区・鶴見区・旭区';
const GH = '注文住宅のGハウスが手がける不動産売却サービス';
const SEAL = '地域密着 旭区新森の不動産会社';
const TYPES = [['house', '戸建て'], ['mansion', 'マンション'], ['land', '土地'], ['akiya', '空き家']];
const CONS = [
  '住み替えで、今の家を売りたい',
  '実家の管理・固定資産税の負担をなくしたい（施設入居・ご逝去）',
  '空き家の処分に困っている（遠方にお住まいの方も）',
  '住宅ローンの返済が気になる',
  '老後資金の確保・事業資金の調達・保有資産の組み替え',
  '財産分与・連帯保証・ペアローンを解消したい',
  '売るかどうか、まず金額を知りたい',
];
// 売り方の小見出し（キャッチではなくラベルとして小さく出す）
const WL = '<p class="wl"><b>売り方は、2つ</b>売るか決めていなくても、価格を知りたいだけでも大丈夫です。</p>';
const WAYS = [['できるだけ高く売りたい方', '仲介売却'], ['早く・確実に売却したい方', '直接買取']];
const BADGES = [['査定', '無料'], ['秘密', '厳守'], ['相談', '無料']];
const CHAIN = [
  ['金利が上昇', '住宅ローンの支払額がアップし、買い手の予算が下がる'],
  ['建築費が高騰', 'マンションの管理費・修繕積立金も値上げ'],
  ['売却物件が増加', '売りに出る物件が増え、供給過多に'],
  ['売値がダウン', '売却できる金額が下がる可能性があります'],
];
const PAT = [
  ['戸建て → 駅前のマンション', '階段のない、ワンフロアの暮らしへ', '年齢とともに2階への上り下りが負担に。駅やお店、病院に近いマンションなら、車がなくても暮らせます。'],
  ['マンション → 戸建て', '管理費・修繕積立金の負担を見直す', '建築費の高騰で管理費・修繕積立金の値上げが続いています。毎月の管理費・積立金がかからない戸建てへ。'],
];
const RNOTE = '※月々10万円・35年・元利均等返済・ボーナス払いなしで試算。金利の推移は目安で、将来の金利や価格を保証するものではありません。';
const CO = ['株式会社Gハウス いえプロ不動産　https://iepro-fudosan.com', '〒535-0022 大阪府大阪市旭区新森6-3-25 エクセレント新森1階', '宅地建物取引業免許 国土交通大臣（1）第11002号'];

// ================= 部品 =================
const ICON = {
  house: '<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7v9H3z"/><path d="M10 20v-5h4v5"/></svg>',
  mansion: '<svg viewBox="0 0 24 24"><path d="M5 21V3h9v18M14 9h5v12M3 21h18"/><path d="M8 7h3M8 11h3M8 15h3M16 13h1M16 17h1"/></svg>',
  land: '<svg viewBox="0 0 24 24"><path d="M2 20 6 14h12l4 6z"/><path d="M12 13s-4-3.6-4-6.4a4 4 0 0 1 8 0C16 9.4 12 13 12 13z"/><circle cx="12" cy="6.6" r="1.3"/></svg>',
  akiya: '<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7v9H3z"/><path d="M9.5 12.5l5 5M14.5 12.5l-5 5"/></svg>',
};
const types = () => TYPES.map(([k, t]) => `<div>${ICON[k]}<span>${t}</span></div>`).join('');
const cons = () => CONS.map(t => `<li>${t}</li>`).join('');
const ways = () => WAYS.map(([w, h], i) => `<div class="w${i}"><p class="who">${w}</p><h3>${h}</h3></div>`).join('');
const badges = () => BADGES.map(([a, b]) => `<span>${a}<br>${b}</span>`).join('');
const chain = () => CHAIN.map(([b, t]) => `<li><b>${b}</b><span>${t}</span></li>`).join('');
const pats = () => PAT.map(([w, h, t], i) => `<div class="p${i}"><p class="who">${w}</p><h3>${h}</h3><p class="t">${t}</p></div>`).join('');
const qr = (cap = 'WEBで予約・査定<br>24時間受付') => `<div class="qr"><div class="qrph">QRコード<br>（査定フォーム）</div><p>${cap}</p></div>`;
const tel = () => `<div class="tel"><span class="t">TEL</span><span class="no">${TEL}</span></div>`;
const company = (logo) => `<img class="logo" src="../img/logo-${logo}.png" alt="いえプロ不動産"><p class="info"><b>${CO[0].split('　')[0]}</b>　${CO[0].split('　')[1]}<br>${CO[1]}<br>${CO[2]}</p>`;
const strip = (logo) => `<img src="../img/logo-${logo}.png" alt="いえプロ不動産"><p>${GH.replace('手がける', '手がける<br>')}</p>`;
const loan = () => `<div class="loan">
        <div class="lr"><div><p class="r">金利 0.5%</p><p class="a">約<span class="num">3,850</span>万円</p></div><span class="arr">→</span><div><p class="r">金利 1.5%</p><p class="a">約<span class="num">3,270</span>万円</p></div></div>
        <p class="diff">金利が上がると、約<span class="num">580</span>万円も予算が減少</p>
      </div>`;
// 金利グラフ（2022〜2025年は営業ラフの曲線に合わせた目安）
function chart(c) {
  const pts = [[8, .5], [23, .6], [38, .8], [53, 1.0], [68, 1.25], [83, 1.5]].map(([x, r]) => [x, +(32 - (r - .5) * 24).toFixed(1)]);
  const line = pts.map(p => p.join(',')).join(' ');
  const years = ['2021', '2022', '2023', '2024', '2025', '2026（予測）'];
  return `<svg class="chart" viewBox="0 0 92 46" font-family="Zen Kaku Gothic New, sans-serif">
        <g stroke="${c.grid}" stroke-width=".25"><path d="M2 8 H90 M2 20 H90 M2 32 H90"/></g>
        <polygon points="${pts[0][0]},38 ${line} ${pts[5][0]},38" fill="${c.fill}" opacity="${c.op ?? .22}"/>
        <polyline points="${line}" fill="none" stroke="${c.line}" stroke-width=".7"/>
        ${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1" fill="${c.dot ?? '#fff'}" stroke="${c.line}" stroke-width=".5"/>`).join('')}
        <text x="8" y="27.5" font-size="3.8" font-weight="700" fill="${c.lo}" text-anchor="middle">約0.5%</text>
        <text x="83" y="4.6" font-size="3.8" font-weight="700" fill="${c.hi}" text-anchor="middle">約1.5%</text>
        ${years.map((t, i) => `<text x="${pts[i][0]}" y="44" font-size="2.9" fill="${c.txt}" text-anchor="middle">${t}</text>`).join('')}
      </svg>`;
}
const LIGHT = { grid: '#E4DED3', fill: '#E8A57C', line: '#1F3346', lo: '#1F3346', hi: '#B04A12', txt: '#4E5862' };

// ================= 05 雑誌風（写真＋2段組・生成り） =================
const d05 = {
  front: `
  <!-- 写真：flyer/img/consult.jpg（既存チラシ素材） -->
  <div class="photo" style="left:100mm;top:0;width:116mm;height:150mm"><img src="../img/consult.jpg" alt="" style="object-position:44% 30%"></div>
  <div class="plane" style="left:100mm;top:150mm;width:116mm;height:4mm;background:var(--accent)"></div>
  <div class="pad strip" style="right:120mm">${strip('blue')}</div>
  <div class="pad hero" style="top:38mm;right:122mm">
    <p class="label">Life Change</p>
    <h1 class="mincho">お子さまが<br>巣立ったら、<br>その家、<br>広すぎませんか。</h1>
    <div class="rooms"><span class="on">リビング<b>毎日使う</b></span><span>子ども部屋<b>物置に</b></span><span>子ども部屋<b>使っていない</b></span><span>2階<b>上がらない</b></span></div>
  </div>
  <div class="boshu"><p class="ar">${AREA} 限定</p><p class="bt">住み替え・売却の<br>ご相談を承ります</p></div>
  <div class="seal">${SEAL.replace(' ', '<br>').replace('の', 'の<br>')}</div>
  <div class="pad mid" style="top:162mm">
    <div><p class="ttl">取り扱い物件</p><div class="types">${types()}</div></div>
    <div><p class="ttl">このようなご相談が増えています</p><ul class="cons">${cons()}</ul></div>
  </div>
  <div class="pad ask" style="top:209mm">
    ${WL}
    <div class="ways">${ways()}<div class="badges">${badges()}</div></div>
  </div>
  <div class="fc">
    <div class="pad main"><div>${tel()}<p class="hours">${HOURS}</p></div>${qr()}</div>
    <div class="pad company">${company('blue')}</div>
  </div>`,
  back: `
  <div class="pad head" style="top:14mm"><p class="label">Why Now</p><h2 class="mincho">住み替えの前に知っておきたい、<em>相場</em>の話</h2></div>
  <ol class="pad tl" style="top:38mm;right:112mm">${chain()}</ol>
  <div class="pad rcol" style="top:38mm;left:110mm">
    <div class="box"><p class="ct">住宅ローン金利の推移（目安）</p>${chart(LIGHT)}</div>
    <div class="box"><p class="ct">同じ月々の返済額（10万円・35年）で借りられる金額の目安</p>${loan()}</div>
  </div>
  <p class="pad kari" style="top:124mm">${RNOTE}</p>
  <div class="pad pat" style="top:134mm"><p class="ttl">よくある住み替えのかたち</p><div class="g2">${pats()}</div></div>
  <div class="pad ctah" style="top:186mm"><h2 class="mincho">住み替えのご相談は、<em>いえプロ</em>へ。</h2></div>
  <div class="fc" style="top:212mm">
    <div class="pad main"><div>${tel()}<p class="hours">${HOURS}</p><p class="gh">${GH}｜${AREA} 限定｜仲介売却・直接買取</p></div><div class="badges">${badges()}</div>${qr()}</div>
    <div class="pad company" style="top:44mm">${company('blue')}</div>
  </div>`,
};

// ================= 06 紺の高級感（全面紺×金） =================
const DARK = { grid: 'rgba(255,255,255,.14)', fill: '#E8A57C', op: .25, line: '#E8C98F', dot: '#182A3A', lo: '#fff', hi: '#E8C98F', txt: '#C9D2DB' };
const d06 = {
  front: `
  <!-- 写真：images/hero-street.jpg（LP素材） -->
  <div class="photo" style="left:0;top:0;width:216mm;height:130mm"><img src="../../images/hero-street.jpg" alt="" style="object-position:72% 40%"></div>
  <div class="shade"></div>
  <div class="pad strip">${strip('white')}</div>
  <div class="pad hero" style="top:60mm">
    <p class="label">Inheritance &amp; Vacant House</p>
    <h1 class="mincho">ご実家、<br>このままで大丈夫ですか。</h1>
    <p class="lead">相続した家、誰も住んでいない実家、遠方の空き家。<br>売るかどうか決まっていなくても大丈夫です。</p>
  </div>
  <div class="pad boshu" style="top:134mm"><p class="ar">${AREA} 限定</p><p class="bt">相続・空き家のご相談窓口</p></div>
  <div class="seal">${SEAL.replace(' ', '<br>').replace('の', 'の<br>')}</div>
  <div class="pad types" style="top:154mm">${types()}</div>
  <div class="pad consw" style="top:170mm"><p class="ttl">このようなご相談が増えています</p><ul class="cons">${cons()}</ul></div>
  <div class="pad ask" style="top:205mm">
    ${WL}
    <div class="ways">${ways()}<div class="badges">${badges()}</div></div>
  </div>
  <div class="fc">
    <div class="pad main"><div>${tel()}<p class="hours">${HOURS}</p></div>${qr()}</div>
    <div class="pad company">${company('white')}</div>
  </div>`,
  back: `
  <div class="bkh"></div>
  <div class="pad head" style="top:14mm"><p class="label">Why Now</p><h2 class="mincho">持ち続けるほど、<em>売りにくく</em>なることも</h2></div>
  <ol class="pad chain" style="top:37mm">${chain()}</ol>
  <div class="pad rg" style="top:76mm">
    <div class="box"><p class="ct">住宅ローン金利の推移（目安）</p>${chart(LIGHT)}</div>
    <div class="box"><p class="ct">同じ月々の返済額（10万円・35年）で借りられる金額の目安</p>${loan()}</div>
  </div>
  <p class="pad kari" style="top:121mm">${RNOTE}</p>
  <div class="pad pat" style="top:130mm"><p class="ttl">よくある住み替えのかたち</p><div class="g2">${pats()}</div></div>
  <div class="cta">
    <div class="pad ctah"><h2 class="mincho">ご実家のこと、<em>まずはご相談</em>ください。</h2></div>
    <div class="pad main"><div>${tel()}<p class="hours">${HOURS}</p><p class="gh">${GH}｜${AREA} 限定｜仲介売却・直接買取</p></div><div class="badges">${badges()}</div>${qr()}</div>
    <div class="pad company">${company('white')}</div>
  </div>`,
};

// ================= 29 ミニマル（縦書き＋罫線） =================
const MIN = { grid: '#E6E3DD', fill: '#B04A12', op: .08, line: '#1F2A33', lo: '#1F2A33', hi: '#B04A12', txt: '#6B737B' };
const d29 = {
  front: `
  <div class="pad strip">${strip('blue')}</div>
  <p class="vq">その家に、あと何年住みますか。</p>
  <div class="vrule"></div>
  <div class="pad lead29" style="top:62mm;right:72mm">
    <p class="ar">${AREA} 限定</p>
    <div class="poem"><p>5年なら、今のうちに準備を。</p><p>20年なら、価値を知っておくと安心です。</p><p>まだ決めていないなら、</p><p>一度だけ、話を聞いてみてください。</p></div>
    <p class="sealt">${SEAL}</p>
  </div>
  <div class="pad rows" style="top:156mm">
    <div class="row"><p class="k">取り扱い物件</p><p class="v tp">${TYPES.map(t => t[1]).join('<i>／</i>')}</p></div>
    <div class="row"><p class="k">このような<br>ご相談が<br>増えています</p><ul class="v cons">${cons()}</ul></div>
    <div class="row"><p class="k">売り方</p><div class="v ways">${ways()}</div></div>
    <div class="row"><p class="k">ご相談</p><div class="v"><p class="sub">売るか決めていなくても、価格を知りたいだけでも大丈夫です。</p><div class="badges" style="margin-top:2mm">${badges()}</div></div></div>
  </div>
  <div class="pad contact" style="top:238mm">
    <div>${tel()}<p class="hours">${HOURS}</p></div>${qr()}
  </div>
  <div class="pad co" style="top:272mm">${company('blue')}</div>`,
  back: `
  <div class="pad head" style="top:18mm"><p class="label">Why Now</p><h2 class="mincho">これから、<em>相場</em>はどう動くのか</h2></div>
  <ol class="pad chain" style="top:42mm">${chain()}</ol>
  <div class="pad rg" style="top:95mm">
    <div><p class="ct">住宅ローン金利の推移（目安）</p>${chart(MIN)}</div>
    <div><p class="ct">同じ月々の返済額（10万円・35年）で借りられる金額の目安</p>${loan()}</div>
  </div>
  <p class="pad kari" style="top:138mm">${RNOTE}</p>
  <div class="pad pat" style="top:148mm"><p class="ct">よくある住み替えのかたち</p><div class="g2">${pats()}</div></div>
  <div class="pad contact" style="top:198mm">
    ${qr()}<div>${tel()}<p class="hours">${HOURS}</p><p class="gh">${GH}｜${AREA} 限定｜仲介売却・直接買取</p><div class="badges">${badges()}</div></div>
  </div>
  <div class="pad co" style="top:256mm">${company('blue')}</div>`,
};

// ================= 30 数字を大きく（紺×オレンジの面） =================
const NAVYC = { grid: 'rgba(255,255,255,.14)', fill: '#6F8FA8', op: .55, line: '#fff', dot: '#1F3346', lo: '#fff', hi: '#E8A57C', txt: '#C9D2DB' };
const d30 = {
  front: `
  <div class="top30"></div>
  <div class="pad strip">${strip('white')}</div>
  <div class="pad hero" style="top:32mm"><p class="label">Numbers</p><h1 class="mincho">数字で見る、いえプロの売却サポート</h1></div>
  <div class="pad nums" style="top:52mm">
    <div><p class="big"><span class="num">127</span><span class="unit">件</span></p><p class="cap">売却をお手伝いした件数</p></div>
    <div><p class="big"><span class="num">2.8</span><span class="unit">か月</span></p><p class="cap">売り出しから成約までの平均期間</p></div>
    <div><p class="big"><span class="num">96</span><span class="unit">%</span></p><p class="cap">売り出し価格に対する成約価格</p></div>
  </div>
  <p class="pad kari" style="top:99mm;color:#9FB0C0">※数字は検討用の仮の値です（2021〜2026年）。</p>
  <div class="band"><div class="pad"><span class="ar">${AREA} 限定</span><span class="bt">不動産売却のご相談受付中</span></div></div>
  <div class="seal">${SEAL.replace(' ', '<br>').replace('の', 'の<br>')}</div>
  <div class="pad mid" style="top:138mm">
    <div class="cnt"><p class="n">4</p><p class="nl">種類の不動産に対応</p><div class="types">${types()}</div></div>
    <div><p class="ttl">このようなご相談が増えています</p><ul class="cons">${cons()}</ul></div>
  </div>
  <div class="pad ask" style="top:200mm">
    ${WL}
    <div class="ways">${ways()}<div class="badges">${badges()}</div></div>
  </div>
  <div class="fc">
    <div class="pad main"><div>${tel()}<p class="hours">${HOURS}</p></div>${qr()}</div>
    <div class="pad company">${company('blue')}</div>
  </div>`,
  back: `
  <div class="pad head" style="top:14mm"><p class="label">Why Now</p><h2 class="mincho">数字で見る、<em>今の住宅市場</em></h2></div>
  <div class="pad b580" style="top:34mm">
    <p class="big"><small>約</small>580<small>万円</small></p>
    <div><p class="cap">金利が0.5%から1.5%に上がると、同じ月々の返済額（10万円・35年）で借りられる金額が、これだけ減ります。</p>
      <p class="lr2"><span>金利0.5%　約<b>3,850</b>万円</span><span class="arr">→</span><span>金利1.5%　約<b>3,270</b>万円</span></p></div>
  </div>
  <ol class="pad chain" style="top:76mm">${chain()}</ol>
  <div class="pad cbox" style="top:118mm"><p class="ct">住宅ローン金利の推移（目安）</p>${chart(NAVYC)}</div>
  <p class="pad kari" style="top:162mm">${RNOTE}</p>
  <div class="pad pat" style="top:170mm"><div class="g2">${pats()}</div></div>
  <div class="cta">
    <div class="pad main"><div><h2 class="mincho">次は、<em>あなたのお家</em>で。</h2>${tel()}<p class="hours">${HOURS}</p><p class="gh">${GH}｜${AREA} 限定｜仲介売却・直接買取</p></div><div class="badges">${badges()}</div>${qr()}</div>
    <div class="pad company">${company('white')}</div>
  </div>`,
};

// ================= 00 営業ラフ清書版（紺×金・写真で安心感） =================
// 営業さんのラフの構成と文言をそのまま清書し、反響の出やすい要素（エリアを大きく・実際の店舗と人の写真・
// 電話とQRを目立たせる・無料特典・理由の図解）で整えた版。
const GOLDC = { grid: '#E4DED3', fill: '#D4B072', op: .3, line: '#1F3346', lo: '#1F3346', hi: '#9A7432', txt: '#4E5862' };
const ICON3 = {
  up: '<svg viewBox="0 0 48 40"><path d="M6 34h8V24H6zM18 34h8V18h-8zM30 34h8V11h-8z" fill="#C9A35C" opacity=".55"/><path d="M4 26 18 15l8 5 16-14" fill="none" stroke="#1F3346" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 6h6v6" fill="none" stroke="#1F3346" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  people: '<svg viewBox="0 0 48 40"><circle cx="17" cy="11" r="6" fill="#1F3346"/><path d="M5 36c0-8 5-13 12-13s12 5 12 13z" fill="#1F3346"/><circle cx="33" cy="14" r="5" fill="#C9A35C"/><path d="M24 36c0-7 4-11 9-11s9 4 9 11z" fill="#C9A35C"/><path d="M36 3c3 0 5 2 5 4s-2 3-3 4" fill="none" stroke="#1F3346" stroke-width="1.6" stroke-linecap="round"/><circle cx="38" cy="14" r=".1"/></svg>',
  down: '<svg viewBox="0 0 48 40"><path d="M5 19 20 7l15 12v17H5z" fill="none" stroke="#1F3346" stroke-width="2.4" stroke-linejoin="round"/><path d="M15 26h4v4h-4zM21 26h4v4h-4z" fill="#1F3346"/><path d="M33 8l10 14M43 22h-6M43 22v-6" fill="none" stroke="#C0563A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const PHONE = '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" fill="currentColor"/></svg>';
const d00 = {
  front: `
  <!-- 写真：モデルハウス写真/本社/240809_shop_004.jpg → img/shop-interior-004.jpg -->
  <div class="photo" style="left:0;top:0;width:216mm;height:128mm"><img src="../img/shop-interior-004.jpg" alt="" style="object-position:50% 50%"></div>
  <div class="shade"></div>
  <div class="pad strip">${strip('white')}</div>
  <div class="seal"><span>地域密着</span>旭区新森の<br>不動産会社</div>
  <div class="pad h00" style="top:34mm">
    <p class="en">Joto / Tsurumi / Asahi</p>
    <p class="area">${AREA} 限定</p>
    <div class="mainrow"><p class="lead">ご自宅の<br>売却を<br>お考えの方へ</p><h1>不動産売却</h1></div>
    <p class="boshu">大募集！</p>
  </div>
  <!-- 写真：スタッフ・事務所写真/office/250227_office_001.jpg → img/office-front-01.jpg -->
  <figure class="store"><img src="../img/office-front-01.jpg" alt=""><figcaption>ご来店でのご相談も承ります</figcaption></figure>
  <div class="pad row00" style="top:134mm">
    <div class="types">${types()}</div>
    <div class="consb"><p class="ttl">このようなご相談が増えています</p><ul class="cons">${cons()}</ul></div>
  </div>
  <div class="pad ask" style="top:180mm">
    <h2 class="mincho">あなたの不動産、<em>今いくら</em>で売れるかご存じですか？</h2>
    <p class="sub">売るか決めていなくても大丈夫です。<br>「価格を知りたい」「相談だけしたい」でも、お気軽にご連絡ください。</p>
  </div>
  <div class="pad ways" style="top:206mm">
    <!-- 写真：スタッフ・事務所写真/image/250227_image_046.jpg・250227_image_085.jpg -->
    <div class="w0"><img src="../img/staff-document-046.jpg" alt=""><p class="who">できるだけ<br>高く売りたい方</p><h3>仲介売却</h3></div>
    <div class="w1"><img src="../img/staff-consult-085.jpg" alt=""><p class="who">早く・確実に<br>売却したい方</p><h3>直接買取</h3></div>
    <div class="badges">${badges()}</div>
  </div>
  <div class="fc">
    <div class="pad main">
      <img class="lg" src="../img/logo-white.png" alt="いえプロ不動産">
      <div class="mid"><p class="msg">地域の不動産は、私たちにお任せください！</p><div class="tel"><span class="ic">${PHONE}</span><span class="no">${TEL}</span></div><p class="hours"><span>営業時間</span>9:00〜18:00　｜　定休日　火・水</p></div>
      <div class="qrbox"><p>WEBからも<br>ご予約・無料査定<br>（24時間受付）</p><div class="qrph">QRコード</div></div>
    </div>
    <p class="pad co">${CO[0].replace('　', '　')}　${CO[1]}<br>${CO[2]}</p>
  </div>`,
  back: `
  <!-- 写真：スタッフ・事務所写真/office/250227_office_004.jpg → img/office-interior-04.jpg -->
  <div class="photo" style="left:0;top:0;width:216mm;height:60mm"><img src="../img/office-interior-04.jpg" alt="" style="object-position:50% 60%"></div>
  <div class="bshade"></div>
  <div class="pad strip">${strip('white')}</div>
  <div class="pad bh" style="top:26mm"><p class="pre">不動産のご売却をお考えの方へ</p><h2>今、不動産を<em>早めに売る</em>ことを<br>おすすめする理由</h2></div>
  <div class="pad c3" style="top:66mm">
    <div>${ICON3.up}<p>住宅ローンの<br><mark>金利が上昇中</mark><small>支払額がアップ</small></p></div>
    <span class="ar"></span>
    <div>${ICON3.people}<p>買い手の<br><mark class="y">予算が下がる</mark></p></div>
    <span class="ar"></span>
    <div>${ICON3.down}<p>売却できる<br><mark>金額が下がる</mark><small>可能性があります</small></p></div>
  </div>
  <div class="pad more" style="top:106mm"><b>さらに</b><span>建築費の高騰で、マンションの管理費・修繕積立金も値上げ</span><span>売却物件が増え、物件が供給過多に</span></div>
  <div class="pad data" style="top:117mm">
    <div class="box"><p class="pill">住宅ローン金利の推移（目安）</p>${chart(GOLDC)}</div>
    <div class="box"><p class="pill g">同じ月々の返済額（10万円・35年）の場合<br>借入できる金額の目安</p>${loan()}</div>
  </div>
  <p class="pad kari" style="top:158mm">${RNOTE}</p>
  <div class="pad pat" style="top:165mm"><p class="pt">よくある住み替えのかたち</p><div class="g2">${pats()}</div></div>
  <div class="cta">
    <!-- 写真：スタッフ・事務所写真/image/250227_image_194.jpg → img/staff-guide-194.jpg -->
    <div class="photo" style="left:0;top:0;width:74mm;height:100%"><img src="../img/staff-guide-194.jpg" alt="" style="object-position:38% 30%"></div>
    <div class="right">
      <p class="dk">だからこそ、</p>
      <h2><em>今のうちに</em>売却のご相談を！</h2>
      <div class="row"><div><div class="tel"><span class="ic">${PHONE}</span><span class="no">${TEL}</span></div><p class="hours">${HOURS}</p><div class="badges">${badges()}</div></div>${qr()}</div>
      <p class="co">${GH}｜${AREA} 限定｜仲介売却・直接買取<br>${CO[0]}<br>${CO[1]}　${CO[2]}</p>
    </div>
  </div>`,
};

// ================= 00B 営業ラフ別案：親しみ型（白×オレンジ・太字ゴシック） =================
// 文言・内容は00案と同じ。地域密着の不動産チラシで多い、明るく手に取りやすい見せ方。
const ORC = { grid: '#F1E4D8', fill: '#F08A3C', op: .25, line: '#E2601C', lo: '#333', hi: '#E2601C', txt: '#666' };
const d00b = {
  front: `
  <div class="topband"><div class="pad">
    <div class="strip">${strip('white')}</div>
    <p class="local">地域密着｜旭区新森の不動産会社</p>
  </div></div>
  <div class="pad areaB" style="top:42mm"><span class="ar">${AREA}</span><span class="lim">限定</span></div>
  <div class="pad headB" style="top:58mm;right:88mm">
    <p class="pre">ご自宅の売却をお考えの方へ</p>
    <h1>不動産売却</h1>
    <p class="boshu"><span>大募集！</span></p>
  </div>
  <!-- 写真：スタッフ・事務所写真/image/250227_image_194.jpg → img/staff-guide-194.jpg -->
  <div class="staffB"><img src="../img/staff-guide-194.jpg" alt=""></div>
  <p class="bubbleB">売るか決めていなくても<br>お気軽にご相談ください！</p>
  <div class="pad typesB" style="top:121mm">${TYPES.map(([k, t]) => `<div><span class="ic">${ICON[k]}</span><span>${t}</span></div>`).join('')}</div>
  <div class="pad consB" style="top:150mm"><p class="tab">このようなご相談が増えています</p><ul class="cons">${cons()}</ul></div>
  <div class="pad askB" style="top:189mm">
    <h2>あなたの不動産、<em>今いくら</em>で売れるかご存じですか？</h2>
    <p class="sub">売るか決めていなくても大丈夫です。「価格を知りたい」「相談だけしたい」でも、お気軽にご連絡ください。</p>
  </div>
  <div class="pad waysB" style="top:208mm">
    <!-- 写真：image/250227_image_046.jpg・250227_image_085.jpg -->
    <div><img src="../img/staff-document-046.jpg" alt=""><p class="who">できるだけ高く売りたい方</p><h3>仲介売却</h3></div>
    <div><img src="../img/staff-consult-085.jpg" alt=""><p class="who">早く・確実に売却したい方</p><h3>直接買取</h3></div>
    <div class="badges">${badges()}</div>
  </div>
  <div class="fc">
    <div class="pad main">
      <div class="mid"><p class="msg">地域の不動産は、私たちにお任せください！</p><div class="telB"><span class="ic">${PHONE}</span><span class="no">${TEL}</span></div><p class="hours">営業時間 9:00〜18:00　定休日 火・水</p></div>
      <div class="qrbox"><p>WEBからも<br>ご予約・無料査定<br>（24時間受付）</p><div class="qrph">QRコード</div></div>
    </div>
    <div class="pad company">${company('blue')}</div>
  </div>`,
  back: `
  <div class="pad bhB" style="top:14mm"><p class="pill">不動産のご売却をお考えの方へ</p><h2>今、不動産を<em>早めに売る</em>ことを<br>おすすめする理由</h2></div>
  <div class="pad stepsB" style="top:46mm">
    <div><span class="n">1</span>${ICON3.up}<p>住宅ローンの<br><b>金利が上昇中</b><small>支払額がアップ</small></p></div>
    <span class="ar">▶</span>
    <div><span class="n">2</span>${ICON3.people}<p>買い手の<br><b>予算が下がる</b></p></div>
    <span class="ar">▶</span>
    <div><span class="n">3</span>${ICON3.down}<p>売却できる<br><b>金額が下がる</b><small>可能性があります</small></p></div>
  </div>
  <div class="pad moreB" style="top:90mm"><b>さらに！</b><span>建築費の高騰で、マンションの管理費・修繕積立金も値上げ</span><span>売却物件が増え、物件が供給過多に</span></div>
  <div class="pad dataB" style="top:102mm">
    <div class="box"><p class="bar">住宅ローン金利の推移（目安）</p>${chart(ORC)}</div>
    <div class="box"><p class="bar">同じ月々の返済額（10万円・35年）で借入できる金額の目安</p>${loan()}</div>
  </div>
  <p class="pad kari" style="top:149mm">${RNOTE}</p>
  <div class="pad patB" style="top:156mm"><p class="pt">よくある住み替えのかたち</p><div class="g2">${pats()}</div></div>
  <div class="cta">
    <!-- 写真：image/250227_image_046.jpg → img/staff-document-046.jpg -->
    <div class="photo" style="right:0;left:auto;top:0;width:70mm;height:100%"><img src="../img/staff-document-046.jpg" alt="" style="object-position:30% 30%"></div>
    <div class="left">
      <p class="dk">だからこそ、</p>
      <h2><em>今のうちに</em>売却のご相談を！</h2>
      <div class="row"><div><div class="telW"><span class="ic">${PHONE}</span><span class="no">${TEL}</span></div><p class="hours">${HOURS}</p></div>${qr()}</div>
      <div class="badges">${badges()}</div>
      <p class="co">${GH}｜${AREA} 限定｜仲介売却・直接買取<br>${CO[0]}<br>${CO[1]}　${CO[2]}</p>
    </div>
  </div>`,
};

// ================= 00C 営業ラフ別案：信頼型（スタッフ集合写真×ネイビー） =================
// 文言・内容は00案と同じ。表面の上半分をスタッフ全員の写真にして「この人たちに相談する」安心感を出す。
const SKYC = { grid: '#D9E3EC', fill: '#3E6582', op: .18, line: '#1F3346', lo: '#1F3346', hi: '#D2691E', txt: '#55606B' };
const d00c = {
  front: `
  <!-- 写真：スタッフ・事務所写真/portrait2/250227_group_078.jpg → img/team-group-078.jpg -->
  <div class="photo" style="left:0;top:0;width:216mm;height:152mm"><img src="../img/team-group-078.jpg" alt="" style="object-position:50% 30%"></div>
  <div class="fadeC"></div>
  <div class="pad strip">${strip('blue')}</div>
  <p class="areaC">${AREA} 限定</p>
  <div class="cardC">
    <p class="pre">ご自宅の売却をお考えの方へ</p>
    <h1>不動産売却<br><em>大募集！</em></h1>
  </div>
  <div class="seal">地域密着<br>旭区新森の<br>不動産会社</div>
  <p class="capC">いえプロ不動産のスタッフが、ご相談を承ります</p>
  <div class="pad midC" style="top:164mm">
    <div class="types">${types()}</div>
    <div><p class="ttl">このようなご相談が増えています</p><ul class="cons">${cons()}</ul></div>
  </div>
  <div class="pad askC" style="top:207mm">
    <h2>あなたの不動産、<em>今いくら</em>で売れるかご存じですか？</h2>
    <p class="sub">売るか決めていなくても大丈夫です。「価格を知りたい」「相談だけしたい」でも、お気軽にご連絡ください。</p>
  </div>
  <div class="pad ways" style="top:226mm">${ways()}<div class="badges">${badges()}</div></div>
  <div class="fc">
    <div class="pad main"><div><p class="msg">地域の不動産は、私たちにお任せください！</p><div class="tel"><span class="ic">${PHONE}</span><span class="no">${TEL}</span></div><p class="hours">${HOURS}</p></div>${qr('WEB予約<br>無料査定')}</div>
    <div class="pad company">${company('white')}</div>
  </div>`,
  back: `
  <!-- 写真：スタッフ・事務所写真/office/250227_office_004.jpg → img/office-interior-04.jpg -->
  <div class="photo" style="left:0;top:0;width:216mm;height:50mm"><img src="../img/office-interior-04.jpg" alt="" style="object-position:50% 55%"></div>
  <div class="bshadeC"></div>
  <div class="pad bhC" style="top:16mm"><p class="pre">不動産のご売却をお考えの方へ</p><h2>今、不動産を<em>早めに売る</em>ことをおすすめする理由</h2></div>
  <ol class="pad stepsC" style="top:58mm;right:110mm">
    <li>${ICON3.up}<div><b>住宅ローンの金利が上昇中</b><span>支払額がアップ</span></div></li>
    <li>${ICON3.people}<div><b>買い手の予算が下がる</b><span>借りられる金額が減る</span></div></li>
    <li>${ICON3.down}<div><b>売却できる金額が下がる</b><span>可能性があります</span></div></li>
  </ol>
  <div class="pad moreC" style="top:118mm;right:110mm"><p class="lb">さらに</p><p>建築費の高騰で、マンションの管理費・修繕積立金も値上げ</p><p>売却物件が増え、物件が供給過多に</p></div>
  <div class="pad rcolC" style="top:58mm;left:112mm">
    <div class="box"><p class="ct">住宅ローン金利の推移（目安）</p>${chart(SKYC)}</div>
    <div class="box dk"><p class="ct">同じ月々の返済額（10万円・35年）で借入できる金額の目安</p>${loan()}</div>
  </div>
  <p class="pad kari" style="top:142mm">${RNOTE}</p>
  <div class="pad patC" style="top:150mm"><p class="pt">よくある住み替えのかたち</p><div class="g2">${pats()}</div></div>
  <div class="cta">
    <!-- 写真：image/250227_image_085.jpg → img/staff-consult-085.jpg -->
    <div class="photo" style="left:0;top:0;width:72mm;height:100%"><img src="../img/staff-consult-085.jpg" alt="" style="object-position:35% 30%"></div>
    <div class="right">
      <p class="dk">だからこそ、</p>
      <h2><em>今のうちに</em>売却のご相談を！</h2>
      <div class="row"><div><div class="tel"><span class="ic">${PHONE}</span><span class="no">${TEL}</span></div><p class="hours">${HOURS}</p><div class="badges">${badges()}</div></div>${qr()}</div>
      <p class="co">${GH}｜${AREA} 限定｜仲介売却・直接買取<br>${CO[0]}<br>${CO[1]}　${CO[2]}</p>
    </div>
  </div>`,
};

// ================= 00D 営業ラフ別案：インパクト型（パチンコ店・家電量販店チラシの勢い） =================
// 文言・内容は00案と同じ。営業さんから共有の「中古住宅フェス」チラシより、さらに派手に：
// 赤×黄の強い集中線、白フチ＋黒影の極太文字、金色の星形バッジ、きらめき、斜めのテープ。
const burst = (n = 16, inner = 80) => {
  const p = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2, r = (i % 2 ? inner : 100) / 2;
    p.push(`${(50 + r * Math.cos(a)).toFixed(1)}% ${(50 + r * Math.sin(a)).toFixed(1)}%`);
  }
  return `clip-path:polygon(${p.join(',')})`;
};
const band00d = () => {
  let h = '';
  for (let i = 0; i < 8; i++) h += i % 2 ? `<span class="w">不動産売却 大募集!!</span>` : `<span>${AREA} 限定</span>`;
  return h;
};
// きらめき（4方向の光）
const spark = (x, y, s, c = '#FFF6B0') => `<svg class="spk" style="left:${x}mm;top:${y}mm;width:${s}mm;height:${s}mm" viewBox="0 0 20 20"><path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8Z" fill="${c}"/></svg>`;
const RDC = { grid: '#F3D6D6', fill: '#D7191F', op: .2, line: '#D7191F', lo: '#111', hi: '#D7191F', txt: '#444' };
const d00d = {
  front: `
  <div class="band00d top">${band00d()}</div>
  <div class="band00d bot">${band00d()}</div>
  <div class="hero00d"></div>
  <div class="boom00d" style="${burst(26, 84)}"></div>
  ${spark(18, 24, 7)}${spark(124, 30, 5)}${spark(60, 112, 6)}${spark(196, 56, 6)}${spark(118, 90, 4)}${spark(30, 120, 4)}
  <div class="pad strip" style="top:16mm">${strip('white')}</div>
  <div class="seal00d" style="${burst(20, 84)}"><span>地域密着</span>旭区新森の<br>不動産会社</div>
  <div class="pad h00d" style="top:28mm;right:78mm">
    <p class="rib">ご自宅の売却をお考えの方へ</p>
    <p class="area"><span class="a">${AREA}</span><span class="lim">限定</span></p>
    <h1 class="pk">不動産売却</h1>
    <p class="big pk">大募集!!</p>
  </div>
  <p class="now00d pk">売るなら今!!</p>
  <div class="zero00d" style="${burst(16, 80)}"><span class="s">査定</span><span class="n">0</span><span class="u">円</span></div>
  <!-- 写真：office/250227_office_001.jpg → img/office-front-01.jpg ／ image/250227_image_194.jpg → img/staff-guide-194.jpg -->
  <figure class="pf00d a"><img src="../img/office-front-01.jpg" alt=""><figcaption>ご来店でのご相談もOK!</figcaption></figure>
  <figure class="pf00d b"><img src="../img/staff-guide-194.jpg" alt=""><figcaption>地域密着の担当がご案内!</figcaption></figure>
  <div class="tape00d"><span>戸建て・マンション・土地・空き家　なんでもご相談ください!!</span></div>
  <div class="pad sec00d" style="top:142mm">
    <div class="types">${TYPES.map(([k, t]) => `<div><span class="ic">${ICON[k]}</span><span>${t}</span></div>`).join('')}</div>
    <div class="consY"><p class="tab">このようなご相談が増えています!!</p><ul class="cons">${cons()}</ul></div>
  </div>
  <div class="ask00d" style="top:187mm"><p>あなたの不動産、<em class="pk">今いくら</em>で売れるかご存じですか？</p></div>
  <p class="pad asks" style="top:205.5mm">売るか決めていなくても大丈夫です。「価格を知りたい」「相談だけしたい」でも、お気軽にご連絡ください。</p>
  <div class="pad ways00d" style="top:211mm">
    <!-- 写真：image/250227_image_046.jpg・250227_image_085.jpg -->
    <div><img src="../img/staff-document-046.jpg" alt=""><p class="tag">できるだけ<br>高く売りたい方</p><h3>仲介売却</h3></div>
    <div><img src="../img/staff-consult-085.jpg" alt=""><p class="tag">早く・確実に<br>売却したい方</p><h3>直接買取</h3></div>
    <div class="st">${BADGES.map(([a, b], i) => `<span style="${burst(14, 82)};transform:rotate(${[-8, 6, -4][i]}deg)">${a}<br>${b}</span>`).join('')}</div>
  </div>
  <div class="ft00d">
    <div class="pad row">
      <div><p class="lead pk">まずはお電話!!</p><p class="msg">地域の不動産は、私たちにお任せください！</p>
        <div class="tel"><span class="t">TEL</span><span class="no pk">${TEL}</span></div><p class="hours">営業時間 9:00〜18:00　定休日 火・水</p></div>
      <div class="qrc"><p class="q">QRで予約<br>無料査定!!</p><div class="qrph">QRコード</div><p class="s">24時間受付</p></div>
    </div>
    <p class="pad co">${CO[0]}　${CO[1]}<br>${CO[2]}　${GH}</p>
  </div>`,
  back: `
  <div class="band00d top">${band00d()}</div>
  <div class="band00d bot">${band00d()}</div>
  <div class="bh00d"></div>
  ${spark(22, 22, 6)}${spark(186, 26, 7)}${spark(34, 48, 4)}${spark(176, 50, 4)}
  <div class="pad bhd" style="top:16mm">
    <p class="rib">不動産のご売却をお考えの方へ</p>
    <h2 class="pk">今、不動産を<em>早めに売る</em>ことを<br>おすすめする理由</h2>
  </div>
  <div class="pad st00d" style="top:66mm">
    <div><span class="n" style="${burst(12, 80)}">1</span>${ICON3.up}<p>住宅ローンの<br><b>金利が上昇中</b><small>支払額がアップ</small></p></div>
    <span class="ar"></span>
    <div><span class="n" style="${burst(12, 80)}">2</span>${ICON3.people}<p>買い手の<br><b>予算が下がる</b></p></div>
    <span class="ar"></span>
    <div><span class="n" style="${burst(12, 80)}">3</span>${ICON3.down}<p>売却できる<br><b class="r">金額が下がる</b><small>可能性があります</small></p></div>
  </div>
  <div class="pad more00d" style="top:108mm"><b style="${burst(12, 76)}">さらに!</b><span>建築費の高騰で、マンションの管理費・修繕積立金も値上げ</span><span>売却物件が増え、物件が供給過多に</span></div>
  <div class="pad data00d" style="top:120mm">
    <div class="box"><p class="hd">住宅ローン金利の推移（目安）</p>${chart(RDC)}</div>
    <div class="box k">
      <p class="hd">同じ月々の返済額（10万円・35年）で借入できる金額</p>
      <div class="lr"><div><p class="r">金利0.5%</p><p class="a">約<b>3,850</b>万円</p></div><span class="arr">▶</span><div><p class="r">金利1.5%</p><p class="a">約<b>3,270</b>万円</p></div></div>
      <p class="s">金利が上がると</p>
      <p class="big pk">約580万円</p>
      <p class="s">も予算が減少!!</p>
    </div>
  </div>
  <p class="pad kari" style="top:173mm">${RNOTE}</p>
  <div class="pad pat00d" style="top:178mm"><p class="pt">よくある住み替えのかたち</p><div class="g2">${pats()}</div></div>
  <div class="ct00d">
    <!-- 写真：image/250227_image_194.jpg → img/staff-guide-194.jpg -->
    <figure class="pf"><img src="../img/staff-guide-194.jpg" alt=""></figure>
    <div class="body">
      <p class="dk">だからこそ、</p>
      <h2 class="pk"><em>今のうちに</em>売却のご相談を!!</h2>
      <div class="row">
        <div><div class="tel"><span class="t">TEL</span><span class="no pk">${TEL}</span></div><p class="hours">${HOURS}</p>
          <div class="st">${BADGES.map(([a, b], i) => `<span style="${burst(14, 82)};transform:rotate(${[-8, 6, -4][i]}deg)">${a}<br>${b}</span>`).join('')}</div></div>
        <div class="qrc"><p class="q">QRで予約<br>無料査定!!</p><div class="qrph">QRコード</div></div>
      </div>
      <p class="co">${GH}｜${AREA} 限定｜仲介売却・直接買取<br>${CO[0]}　${CO[2]}</p>
    </div>
  </div>`,
};

// ================= 70 シニア向け（創業70年目） =================
// 子育てを終えたご夫婦・資産整理をお考えのご高齢の方に向けた版。
// 営業ラフ前の「上質・和モダン」の作り（生成り地・明朝の見出し・英字ラベル・番号つき3列・紺の帯）で、
// ほかの案とは違う左右対称のアーチ写真＋大きな「70」を中心に、情報をしぼって大きな文字で。
const d70 = {
  front: `
  <div class="pad strip"><img src="../img/logo-blue.png" alt="いえプロ不動産"><p>株式会社Gハウス<br>いえプロ不動産</p></div>
  <!-- 写真：モデルハウス写真/本社/240809_shop_004.jpg → img/shop-interior-004.jpg -->
  <div class="arch70"><img src="../img/shop-interior-004.jpg" alt=""></div>
  <div class="ring70"><p class="s">創業</p><p class="n">70</p><p class="u">年目</p></div>
  <p class="co70">株式会社Gハウス いえプロ不動産</p>
  <div class="pad hero70" style="top:163mm">
    <p class="label">For the Next Chapter</p>
    <h1 class="mincho">これからの暮らしと、<br>大切な住まいのこと。</h1>
    <p class="lead">子育てを終えたご夫婦、ご実家や資産の整理をお考えの方へ。<br>創業70年目の株式会社Gハウス いえプロ不動産が、売却・住み替えのご相談を承ります。</p>
  </div>
  <div class="pad rec70" style="top:212mm">
    <p class="ttl">いえプロ不動産の実績</p>
    <div class="nums">
      <div><p class="k">売却のご相談</p><p class="v"><span class="num">2,400</span><span class="u">件／年</span></p></div>
      <div><p class="k">取引件数</p><p class="v"><span class="num">210</span><span class="u">件／年</span></p></div>
      <div><p class="k">土地の仲介</p><p class="v"><span class="num">112</span><span class="u">件／年</span></p></div>
    </div>
    <p class="note">※いえプロ不動産 第3期の実績</p>
  </div>
  <div class="fband on-dark">
    <div class="pad">
      <div><p class="msg">${AREA} 限定｜売却のご相談・無料査定</p>${tel()}</div>
      ${qr('WEB予約<br>無料査定')}
    </div>
  </div>`,
  back: `
  <div class="pad head70" style="top:16mm;text-align:center">
    <p class="label" style="justify-content:center">Message</p>
    <h2 class="mincho">創業70年目を迎えて</h2>
    <p class="msg70">株式会社Gハウス いえプロ不動産は、創業70年目を迎えました。<br>不動産の売却・住み替えから、ご実家の整理まで。<br>これからの暮らしを、ご家族と一緒に考えます。</p>
  </div>
  <!-- 写真：image/250227_image_085.jpg → img/staff-consult-085.jpg -->
  <div class="photo" style="left:0;top:76mm;width:216mm;height:56mm"><img src="../img/staff-consult-085.jpg" alt="" style="object-position:50% 32%"></div>
  <div class="plane" style="right:0;top:127mm;width:70mm;height:10mm"></div>
  <div class="pad ask70" style="top:143mm">
    <p class="label">Consultation</p>
    <h2 class="mincho">こんなご相談を承っています</h2>
    <ul class="cl70">
      <li>子どもが独立して、家が広すぎる</li>
      <li>駅に近いマンションに住み替えたい</li>
      <li>相続した実家・空き家を整理したい</li>
      <li>実家の管理や固定資産税が負担</li>
      <li>老後の資金のために資産を見直したい</li>
      <li>売るか決めていないが、価格を知りたい</li>
    </ul>
  </div>
  <div class="pad flow70" style="top:200mm">
    <p class="label">Flow</p>
    <ol class="steps4">
      <li><p class="s">STEP<b>01</b></p><h3>ご相談</h3><p>お電話・WEBから</p></li>
      <li><p class="s">STEP<b>02</b></p><h3>無料査定</h3><p>近隣の事例をもとに</p></li>
      <li><p class="s">STEP<b>03</b></p><h3>ご提案</h3><p>仲介売却・直接買取</p></li>
      <li><p class="s">STEP<b>04</b></p><h3>売却・住み替え</h3><p>お引越しまで</p></li>
    </ol>
  </div>
  <div class="cta on-dark">
    <div class="pad main">
      <div>
        <h2 class="mincho">ご家族そろってのご相談も歓迎です</h2>
        ${tel()}
        <p class="hours">${HOURS}</p>
        <p class="chips"><span>査定無料</span><span>相談無料</span><span>秘密厳守</span></p>
      </div>
      ${qr()}
    </div>
    <div class="pad company">${company('white')}</div>
  </div>`,
};

// ================= 70B シニア向け・地元密着版（1957年創業） =================
// 70案と同じ作り（営業ラフ前の上質・和モダン）で、「1957年創業」「この町で70年目」と、
// 地元に根づいた会社であることを前面に出した版。
const d70b = {
  front: `
  <div class="pad strip"><img src="../img/logo-blue.png" alt="いえプロ不動産"><p>株式会社Gハウス<br>いえプロ不動産</p></div>
  <div class="pad since70" style="top:30mm">
    <p class="en">Since 1957</p>
    <h1 class="mincho">この町で、<em>70</em>年目。</h1>
    <p class="sub">地元の住まいのことは、地元の会社に。</p>
  </div>
  <div class="pad tl70" style="top:84mm">
    <div class="pt"><p class="y">1957</p><p class="t">創業</p></div>
    <div class="ln"></div>
    <div class="pt now"><p class="y">2026</p><p class="t">創業70年目</p></div>
  </div>
  <!-- 写真：スタッフ・事務所写真/office/250227_office_001.jpg → img/office-front-01.jpg -->
  <div class="photo" style="left:0;top:104mm;width:216mm;height:62mm"><img src="../img/office-front-01.jpg" alt="" style="object-position:50% 48%"></div>
  <div class="pin70"><svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 0C5.4 0 0 5.2 0 11.7 0 20.5 12 32 12 32s12-11.5 12-20.3C24 5.2 18.6 0 12 0z" fill="currentColor"/><circle cx="12" cy="11.5" r="4.5" fill="#fff"/></svg><div><p class="a">旭区新森</p><p class="b">地域密着の不動産会社</p></div></div>
  <div class="pad area70b" style="top:173mm">
    <p class="lb">対応エリア</p>
    <p class="ar"><span>城東区</span><span>鶴見区</span><span>旭区</span></p>
    <p class="tx">子育てを終えたご夫婦の住み替えや、ご実家・資産の整理。<br>この町の住まいのご相談を、株式会社Gハウス いえプロ不動産が承ります。</p>
  </div>
  <div class="pad rec70" style="top:212mm">
    <p class="ttl">いえプロ不動産の実績</p>
    <div class="nums">
      <div><p class="k">売却のご相談</p><p class="v"><span class="num">2,400</span><span class="u">件／年</span></p></div>
      <div><p class="k">取引件数</p><p class="v"><span class="num">210</span><span class="u">件／年</span></p></div>
      <div><p class="k">土地の仲介</p><p class="v"><span class="num">112</span><span class="u">件／年</span></p></div>
    </div>
    <p class="note">※いえプロ不動産 第3期の実績</p>
  </div>
  <div class="fband on-dark">
    <div class="pad">
      <div><p class="msg">${AREA} 限定｜売却のご相談・無料査定</p>${tel()}</div>
      ${qr('WEB予約<br>無料査定')}
    </div>
  </div>`,
  back: `
  <div class="pad head70" style="top:16mm;text-align:center">
    <p class="label" style="justify-content:center">Local Roots</p>
    <h2 class="mincho">1957年の創業から、70年目。</h2>
    <p class="msg70">株式会社Gハウス いえプロ不動産は、1957年に創業しました。<br>これからもこの町で、地元の住まいのご相談に<br>ご家族と一緒に向き合います。</p>
  </div>
  <div class="pad why70" style="top:68mm">
    <div><p class="n">01</p><h3>地元の会社だから</h3><p>城東区・鶴見区・旭区の住まいのことを、地域の事情をふまえてご提案します。</p></div>
    <div><p class="n">02</p><h3>近くで、何度でも</h3><p>旭区新森のオフィスへ、気軽にお立ち寄りください。ご自宅にも伺います。</p></div>
    <div><p class="n">03</p><h3>ご家族ぐるみで</h3><p>ご家族そろってのご相談も歓迎です。売るか決めていなくても大丈夫です。</p></div>
  </div>
  <!-- 写真：image/250227_image_085.jpg → img/staff-consult-085.jpg -->
  <div class="photo" style="left:0;top:110mm;width:216mm;height:40mm"><img src="../img/staff-consult-085.jpg" alt="" style="object-position:50% 30%"></div>
  <div class="pad ask70" style="top:157mm">
    <p class="label">Consultation</p>
    <h2 class="mincho">こんなご相談を承っています</h2>
    <ul class="cl70">
      <li>子どもが独立して、家が広すぎる</li>
      <li>駅に近いマンションに住み替えたい</li>
      <li>相続した実家・空き家を整理したい</li>
      <li>実家の管理や固定資産税が負担</li>
      <li>老後の資金のために資産を見直したい</li>
      <li>売るか決めていないが、価格を知りたい</li>
    </ul>
  </div>
  <div class="cta on-dark">
    <div class="pad main">
      <div>
        <h2 class="mincho">地元の住まいのことは、地元の会社に。</h2>
        ${tel()}
        <p class="hours">${HOURS}</p>
        <p class="chips"><span>査定無料</span><span>相談無料</span><span>秘密厳守</span></p>
      </div>
      ${qr()}
    </div>
    <div class="pad company">${company('white')}</div>
  </div>`,
};

// ================= 70C 創業70年・イラスト版（共有いただいた「ご実家眠らせていませんか」チラシの作り） =================
// 水色の空・木・家のフラットイラスト、縦書きの大きな白文字、困り顔の人物と吹き出し、めくれ角。
// その作りのまま「1957年創業・創業70年」をメダルと縦書きの見出しで主役にした版。
const IL = {
  cloud: (x, y, w) => `<g fill="#fff" transform="translate(${x} ${y}) scale(${w / 30})"><ellipse cx="15" cy="7" rx="15" ry="5"/><ellipse cx="10" cy="4.5" rx="6" ry="4.5"/><ellipse cx="19" cy="3.6" rx="7" ry="5"/></g>`,
  tree: (x, y, s, c = '#7CC05A') => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="0" r="7" fill="${c}"/><circle cx="-2.6" cy="-2.4" r=".8" fill="#fff" opacity=".6"/><circle cx="2" cy="-3.6" r=".6" fill="#fff" opacity=".6"/><path d="M0 -1 V14 M0 3 L-3 -1 M0 3 L3 -1" stroke="#7B3F8F" stroke-width="1" fill="none" stroke-linecap="round"/></g>`,
  house: (x, y, s, wall, roof) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="0" y="6" width="14" height="12" fill="${wall}"/><path d="M-1 7 L7 0 L15 7Z" fill="${roof}"/><rect x="2.4" y="9" width="3.4" height="3.4" fill="#fff" opacity=".85"/><rect x="8.2" y="9" width="3.4" height="3.4" fill="#fff" opacity=".85"/><rect x="5.6" y="13.4" width="2.8" height="4.6" fill="#5B8C3A"/></g>`,
  bigHouse: `<g stroke="#5A4636" stroke-width="1" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="60" cy="77" rx="56" ry="3.4" fill="#000" opacity=".1" stroke="none"/>
      <circle cx="104" cy="52" r="12" fill="#5FAE45"/><circle cx="96" cy="58" r="8" fill="#6FBF52"/>
      <rect x="66" y="14" width="8" height="16" fill="#B5735E"/><rect x="64.6" y="12" width="10.8" height="3" fill="#9C5E4A"/>
      <rect x="18" y="36" width="58" height="40" fill="#FFF7E8"/>
      <rect x="76" y="48" width="26" height="28" fill="#F3E2C4"/>
      <path d="M74 50 L104 50 L100 42 L78 42Z" fill="#4F7DB0"/>
      <path d="M11 38 L47 10 L83 38 L77 38 L47 16 L17 38Z" fill="#E8604C"/>
      <path d="M17 38 L47 16 L77 38Z" fill="#FFF7E8" stroke="none"/>
      <circle cx="47" cy="28" r="4.6" fill="#BFE3F2"/><path d="M47 23.4 V32.6 M42.4 28 H51.6" stroke-width=".6"/>
      <g fill="#BFE3F2"><rect x="24" y="42" width="13" height="11" rx="1"/><rect x="57" y="42" width="13" height="11" rx="1"/><rect x="24" y="58" width="20" height="12" rx="1"/><rect x="82" y="56" width="14" height="10" rx="1"/></g>
      <g stroke-width=".6"><path d="M30.5 42 V53 M24 47.5 H37 M63.5 42 V53 M57 47.5 H70 M34 58 V70 M89 56 V66"/></g>
      <g fill="#F7C9A0" stroke-width=".6"><rect x="22.6" y="52.4" width="15.8" height="2.2" rx=".6"/><rect x="55.6" y="52.4" width="15.8" height="2.2" rx=".6"/></g>
      <rect x="51" y="56" width="13" height="20" rx="1" fill="#A06B45"/><circle cx="61" cy="66.6" r=".9" fill="#F5C342" stroke="none"/>
      <rect x="49.4" y="54" width="16.2" height="2.4" rx=".8" fill="#E8604C"/>
      <path d="M50 76 L65 76 L70 80 L45 80Z" fill="#D8D2C8" stroke-width=".6"/>
      <circle cx="14" cy="70" r="7" fill="#6FBF52"/><circle cx="22" cy="73" r="5" fill="#5FAE45"/><circle cx="74" cy="73" r="4.4" fill="#5FAE45"/>
      <g fill="#F28AA0" stroke="none"><circle cx="12" cy="67" r="1.1"/><circle cx="16" cy="71" r="1"/><circle cx="21" cy="70.6" r="1"/></g>
    </g>`,
  // 困り顔の人物（kind: 'man' | 'woman'）。首と腕をつなげた、やさしい表情のフラットイラスト
  person: (kind) => {
    const o = '#6B4E3D', sk = '#FBDDC4';
    const cloth = kind === 'man' ? '#8E6E52' : '#E99AA6';
    const hairC = kind === 'man' ? '#C9CDD3' : '#D5D8DD';
    const back = kind === 'woman'
      ? `<circle cx="40" cy="15" r="7.4" fill="${hairC}" stroke="${o}" stroke-width="1.1"/><ellipse cx="40" cy="37" rx="20.5" ry="20" fill="${hairC}" stroke="${o}" stroke-width="1.1"/>`
      : '';
    const front = kind === 'man'
      ? `<path d="M22.6 38 Q22 22 40 20.6 Q58 22 57.4 38 Q55 30 52 28.6 Q46 26 40 26 Q34 26 28 28.6 Q25 30 22.6 38Z" fill="${hairC}" stroke="${o}" stroke-width="1.1"/>`
      : `<path d="M22 38 Q22.4 19.4 40 19.4 Q57.6 19.4 58 38 Q55 28 46 26.6 Q42 30 33 28.4 Q25.6 30 22 38Z" fill="${hairC}" stroke="${o}" stroke-width="1.1"/>`;
    const glasses = kind === 'man'
      ? `<g fill="none" stroke="${o}" stroke-width="1"><circle cx="32" cy="38.6" r="4.6"/><circle cx="48" cy="38.6" r="4.6"/><path d="M36.6 38.4 Q40 37 43.4 38.4"/></g>`
      : '';
    return `<svg viewBox="0 0 80 100">
      <rect x="34" y="52" width="12" height="16" rx="3" fill="${sk}" stroke="${o}" stroke-width="1.1"/>
      <path d="M8 100 C8 77 22 66 40 66 C58 66 72 77 72 100Z" fill="${cloth}" stroke="${o}" stroke-width="1.1"/>
      <path d="M33 66.4 L40 77 L47 66.4" fill="#fff" stroke="${o}" stroke-width="1"/>
      ${back}
      <circle cx="22.6" cy="40.6" r="3.6" fill="${sk}" stroke="${o}" stroke-width="1.1"/><circle cx="57.4" cy="40.6" r="3.6" fill="${sk}" stroke="${o}" stroke-width="1.1"/>
      <ellipse cx="40" cy="39" rx="17.4" ry="18" fill="${sk}" stroke="${o}" stroke-width="1.1"/>
      ${front}
      <path d="M28.4 33 L35 31 M45 31 L51.6 33" stroke="${o}" stroke-width="1.3" stroke-linecap="round"/>
      <ellipse cx="32" cy="38.8" rx="1.6" ry="2.1" fill="${o}"/><ellipse cx="48" cy="38.8" rx="1.6" ry="2.1" fill="${o}"/>
      ${glasses}
      <ellipse cx="27.4" cy="45.4" rx="3" ry="1.8" fill="#F5A3A3" opacity=".6"/><ellipse cx="52.6" cy="45.4" rx="3" ry="1.8" fill="#F5A3A3" opacity=".6"/>
      <path d="M35.6 49.4 Q37.8 47.6 40 49 Q42.2 47.6 44.4 49.4" fill="none" stroke="${o}" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M62 100 C63 88 63 74 58 62" fill="none" stroke="${o}" stroke-width="10.4" stroke-linecap="round"/>
      <path d="M62 100 C63 88 63 74 58 62" fill="none" stroke="${cloth}" stroke-width="8.2" stroke-linecap="round"/>
      <ellipse cx="56.4" cy="54" rx="5.2" ry="6.2" transform="rotate(-14 56.4 54)" fill="${sk}" stroke="${o}" stroke-width="1.1"/>
    </svg>`;
  },
};
const ICO70C = {
  up: '<svg viewBox="0 0 50 40"><rect x="6" y="22" width="6" height="14" fill="#BFE0F5"/><rect x="15" y="16" width="6" height="20" fill="#7FBFE8"/><path d="M4 24 L16 14 L24 20 L40 6" stroke="#E2453B" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 5 H41 V12" stroke="#E2453B" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 30 L35 22 L44 30 V38 H26Z" fill="#2B7BC0"/><rect x="33" y="31" width="4" height="7" fill="#fff"/><circle cx="12" cy="8" r="5.4" fill="#F5A623"/><text x="12" y="10.6" font-size="7" text-anchor="middle" fill="#fff" font-weight="700">¥</text></svg>',
  bldg: '<svg viewBox="0 0 50 40"><rect x="8" y="6" width="22" height="32" rx="1.5" fill="#4A5D78"/><g fill="#fff">' + [0, 1, 2, 3].map(r => [0, 1, 2].map(c => `<rect x="${11 + c * 6.4}" y="${10 + r * 6.4}" width="4" height="3.6"/>`).join('')).join('') + '</g><rect x="16" y="32" width="6" height="6" fill="#F5A623"/><circle cx="38" cy="12" r="7" fill="#E2453B"/><path d="M38 16.5 V8 M34.6 11 L38 7.6 L41.4 11" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="39" cy="28" r="6" fill="#F5A623"/><text x="39" y="30.6" font-size="7" text-anchor="middle" fill="#fff" font-weight="700">¥</text></svg>',
  many: '<svg viewBox="0 0 50 40">' + [[4, 14, '#9CCBEB'], [16, 10, '#7FBFE8'], [28, 14, '#9CCBEB'], [10, 22, '#3C8FD0'], [24, 22, '#2B7BC0']].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><path d="M0 8 L8 1 L16 8 V17 H0Z" fill="${c}"/><rect x="5" y="11" width="6" height="6" fill="#fff" opacity=".9"/></g>`).join('') + '<rect x="30" y="3" width="15" height="7" rx="1" fill="#F5A623"/><text x="37.5" y="8.4" font-size="4.6" text-anchor="middle" fill="#fff" font-weight="700">売出中</text></svg>',
  down: '<svg viewBox="0 0 50 40"><path d="M8 18 L20 8 L32 18 V36 H8Z" fill="#5A6E87"/><rect x="15" y="22" width="10" height="8" fill="#fff"/><path d="M15 26 H25 M20 22 V30" stroke="#5A6E87" stroke-width="1"/><path d="M6 8 L24 22 L30 18 L44 32" stroke="#E2453B" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M44 24 V33 H35" stroke="#E2453B" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="40" cy="8" r="5.4" fill="#2B7BC0"/><text x="40" y="10.6" font-size="7" text-anchor="middle" fill="#fff" font-weight="700">¥</text></svg>',
  swap: '<svg viewBox="0 0 60 40"><path d="M2 14 L12 5 L22 14 V32 H2Z" fill="#F5A623"/><path d="M0 15 L12 4 L24 15" stroke="#D9822B" stroke-width="2" fill="none"/><rect x="6" y="17" width="5" height="4" fill="#fff"/><rect x="13" y="17" width="5" height="4" fill="#fff"/><rect x="10" y="24" width="4" height="8" fill="#8A5A3B"/><rect x="38" y="4" width="18" height="30" fill="#2B7BC0"/><g fill="#fff">' + [0, 1, 2, 3].map(r => [0, 1].map(c => `<rect x="${41 + c * 7}" y="${8 + r * 6}" width="4.4" height="3.4"/>`).join('')).join('') + '</g><rect x="45" y="30" width="4" height="4" fill="#F5A623"/><path d="M25 15 H35 M32 12 L35 15 L32 18" stroke="#2B7BC0" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M35 23 H25 M28 20 L25 23 L28 26" stroke="#5FAE45" stroke-width="2" fill="none" stroke-linecap="round"/><text x="12" y="38.6" font-size="3.6" text-anchor="middle" fill="#333">戸建</text><text x="47" y="38.6" font-size="3.6" text-anchor="middle" fill="#333">駅前マンション</text></svg>',
};
const skyline = (flip) => `<svg class="sky70c${flip ? ' r' : ''}" viewBox="0 0 70 22" aria-hidden="true"><g fill="#fff">
  <path d="M0 22 V14 L5 10 L10 14 V22Z"/><rect x="12" y="6" width="16" height="16"/><rect x="31" y="2" width="11" height="20"/><rect x="45" y="10" width="12" height="12"/><path d="M58 22 V15 L63 11 L68 15 V22Z"/></g>
  <g fill="#1E7BC4">${[14, 18, 22].map(x => [9, 13].map(y => `<rect x="${x}" y="${y}" width="2.4" height="2"/>`).join('')).join('')}${[33.4, 37.4].map(x => [5, 9, 13].map(y => `<rect x="${x}" y="${y}" width="2.4" height="2"/>`).join('')).join('')}<rect x="48" y="13" width="2.4" height="2"/><rect x="52" y="13" width="2.4" height="2"/></g></svg>`;

const d70c = {
  front: `
  <svg class="scene70c" viewBox="0 0 216 303" aria-hidden="true">
    ${IL.cloud(3, 6, 18)}${IL.cloud(22, 16, 9)}${IL.cloud(178, 4, 22)}${IL.cloud(194, 18, 16)}
    ${IL.tree(22, 86, 1.2, '#6DBB54')}${IL.tree(75, 74, 1.1)}${IL.tree(122, 112, 1)}${IL.tree(190, 108, 1.2, '#6DBB54')}
    ${IL.house(5, 116, 1.15, '#F0B23E', '#E8728A')}${IL.house(21, 112, 1, '#6FB5CC', '#7CB342')}${IL.house(70, 150, 1, '#7CB342', '#F08A3C')}${IL.house(186, 132, .95, '#8FBF5A', '#9C6BB0')}
    <g transform="translate(176 32) rotate(-18)" fill="#EE7BA0"><path d="M0 2 Q4 -2 8 1 L13 -3 L11 3 Q6 6 0 2Z"/></g>
  </svg>
  <div class="medal70c"><p class="y">1957年創業</p><p class="n">70<small>年</small></p><p class="l">地元密着</p></div>
  <h1 class="vc70c c1">実家</h1>
  <p class="vc70c c2">放っておくと</p>
  <p class="vc70c c3">損してます！</p>
  <!-- イラスト：ソコスト（soco-st.com）商用可・クレジット不要。19824 電話相談をするシニア男性／19844 電話相談をするシニア女性／413 一軒家（2階建て） -->
  <img class="house70c" src="../img/soco/413_paint.svg" alt="">
  <div class="cp70c l"><img src="../img/soco/19824_paint.svg" alt=""></div>
  <div class="cp70c r"><img src="../img/soco/19844_paint.svg" alt=""></div>
  <div class="ask70c">
    <p class="h">お持ちのご実家・お住まいについてお悩みではありませんか?</p>
    <p class="t">例えば子どもが独立して広くなった家や、親から受け継いだ実家、遠方の空き家など、<br>使っていないのに固定資産税などの税金がかかったり手入れが大変など…</p>
  </div>
  <p class="w70c">そんなお悩みは、創業70年の地元の会社へ</p>
  <div class="bub70c">
    <div><span>仲介で<br>売却</span></div>
    <div><span>買　取</span></div>
    <div><span>住み替え<br>ご相談</span></div>
  </div>
  <div class="curl70c"><p>詳細は裏面を<br>ご覧ください</p></div>`,
  back: `
  <div class="bg70c"></div>
  ${skyline(false)}${skyline(true)}
  <h2 class="ttl70c">売却・住み替えの最新リスク</h2>
  <div class="cards70c">
    <div>${ICO70C.up}<div><h3>金利上昇による支払額UP</h3><p>住宅ローン<b>金利</b>の上昇により、毎月の返済<b>額</b>や総支払<b>額</b>が増加。負担が大きくなる前に、早めの資金計画や売却の<b>検討</b>が重要です。</p></div></div>
    <div>${ICO70C.bldg}<div><h3>管理費・修繕積立金の値上げ</h3><p>建築費の高騰を受け、マンションの管理費・<b>修繕積立金</b>が値上げ傾向に。維持コストが家計を圧迫するケースが増えています。</p></div></div>
    <div>${ICO70C.many}<div><h3>売却物件増加で供給過多</h3><p>維持費増や<b>相続</b>などを背景に売り出し物件が増加し、市場は供給過多の状態に。売却が<b>長期化</b>する恐れがあります。</p></div></div>
    <div>${ICO70C.down}<div><h3>供給過多で売値がダウン</h3><p>周辺に競合する売却物件が増えることで価格競争が激化。希望価格で売れず、<b>売値</b>を下げざるを得ないリスクが高まっています。</p></div></div>
    <div class="w">${ICO70C.swap}<div><h3>ライフスタイル・維持費による住み替え</h3><ul><li><b>【高齢化に伴う住み替え】</b>戸建の階段の上り下りが負担になり、ワンフロアで生活できる<b>駅前マンション</b>への住み替え。</li><li><b>【維持費増に伴う住み替え】</b>管理費・修繕積立金の増加から、マンションから戸建への住み替え。</li></ul></div></div>
  </div>
  <div class="th70c">
    <div class="a"><p>空き家の<em>処分</em>に<br>お困り</p><span>（遠方でも受付可能！）</span></div>
    <div class="b"><p><em>実家の整理</em>・<br>負担を解消したい</p><span>親の死去や施設入居に伴う管理の手間・固定資産税</span></div>
    <div class="c"><p><em>老後資金</em>の確保・<br><em>事業資金</em>の調達</p><span>保有資産の組み替え</span></div>
    <div class="d"><p><em>財産分与</em>や連帯保証・<br><em>ペアローン</em>の解消</p></div>
    <i class="dot d1"></i><i class="dot d2"></i><i class="dot d3"></i><i class="dot d4"></i>
  </div>
  <!-- 裏面の人物：ソコスト 19115 考えるシニア女性／19052 考えるシニア男性 -->
  <img class="sp70c bl" src="../img/soco/19115_paint.svg" alt="">
  <img class="sp70c br" src="../img/soco/19052_paint.svg" alt="">
  <p class="band70c">不動産でお困りなら<b>いえプロ不動産</b>にお任せください!!</p>
  <div class="trust70c">
    <p class="stamp">1957年創業<br><b>創業<em>70</em>年</b></p>
    <p class="h">いえプロ不動産の実績<small>（第3期）</small></p>
    <p class="rec"><span class="k">売却のご相談</span><b>2,400</b><i>件</i><span class="k">取引件数</span><b>210</b><i>件</i><span class="k">土地の仲介</span><b>112</b><i>件</i></p>
  </div>
  <div class="ft70c">
    <div class="co">
      <p class="g">株式会社Gハウス</p>
      <p class="n">いえプロ不動産</p>
      <p class="ad">〒535-0022 大阪府大阪市旭区新森6丁目3-25 エクセレント新森1階</p>
      <p class="sm">【宅地建物取引業】国土交通大臣（1）第11002号 ／ ${AREA} 限定<br>1957年創業・創業70年 ／ 不動産売却・住み替え・空き家のご相談承ります</p>
    </div>
    <div class="ct">
      <p class="q">お気軽にお問い合わせください！</p>
      <p class="tel"><span class="ic">${PHONE}</span>${TEL}</p>
      <p class="hr">${HOURS}</p>
      <div class="qrrow">${qr('WEB予約<br>無料査定')}</div>
    </div>
  </div>`,
};

const LIST = [['05', '雑誌風（住み替え）', 'd05', d05], ['06', '紺の高級感（相続・空き家）', 'd06', d06], ['29', 'ミニマル（問いかけ）', 'd29', d29], ['30', '数字を大きく', 'd30', d30], ['00', '営業ラフ清書版', 'd00', d00], ['00B', '営業ラフ別案（親しみ）', 'd00b', d00b], ['00C', '営業ラフ別案（信頼）', 'd00c', d00c], ['00D', '営業ラフ別案（インパクト）', 'd00d', d00d], ['70', 'シニア向け（創業70年目）', 'd70', d70], ['70B', 'シニア向け・地元密着（1957年創業）', 'd70 d70b', d70b], ['70C', '創業70年・イラスト版', 'd70c', d70c]];
// QRコード：予約フォーム（sell-form/）へ。URL末尾の ?f=案番号 でどのチラシから来たかを記録する
// 画像は img/qr-form-<案番号>.svg（https://yoshida-m-del.github.io/iepro-lp/sell-form/?f=<案番号>）
const withQr = (html, id) => html.replace(/<div class="qrph">[^<]*(?:<br>[^<]*)?<\/div>/g, '<img class="qrimg" src="../img/qr-form-' + id + '.svg" alt="予約フォームのQRコード">');
const sheets = LIST.map(([id, name, cls, d]) => `
<!-- ==================== ${id} ${name}：表 ==================== -->
<section class="sheet fr ${cls}">${withQr(d.front, id)}
</section>
<!-- ==================== ${id} ${name}：裏 ==================== -->
<section class="sheet bk ${cls}">${withQr(d.back, id)}
</section>`).join('\n');

const html = `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<title>いえプロ不動産 ポスティングチラシ 候補5案（A4両面）</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&amp;family=Shippori+Mincho+B1:wght@600;700&amp;family=Zen+Kaku+Gothic+New:wght@400;500;700&amp;family=Noto+Sans+JP:wght@700;900&amp;family=Dela+Gothic+One&amp;family=Zen+Maru+Gothic:wght@500;700;900&amp;display=swap">
<link rel="stylesheet" href="flyer.css">
<link rel="stylesheet" href="posting.css">
<!-- このファイルは build-posting.js で自動生成しています。直接は編集しないでください。 -->
</head>
<body>
<script>
if(location.search.indexOf('guides')>-1)document.documentElement.classList.add('guides');
(function(){var m=location.search.match(/page=(\\d+)/);if(!m)return;document.documentElement.classList.add('one-page');
document.addEventListener('DOMContentLoaded',function(){var s=document.querySelectorAll('.sheet')[+m[1]-1];if(s)s.classList.add('show');});})();
</script>
${sheets}
</body>
</html>
`;
fs.writeFileSync(path.join(__dirname, 'src', 'posting.html'), html);
console.log('wrote src/posting.html (' + LIST.length * 2 + ' pages)');
