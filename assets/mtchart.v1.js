/* mtchart.v1.js — 종목 일봉 차트 표시 모듈.
   호출: MTChart.mount(요소, { market: 'US'|'KR', ticker: 'AEHR', markers: [{ date: '2026-08-13', side: 'buy'|'sell', price: 41.2 }], pivot: 116.97, range: 'y1',
                              focus: { from: '2026-05-13', to: '2026-09-13' } })
     - 요소가 화면에 들어올 때(접힌 칸이면 펼쳐져 보일 때) 처음 데이터를 받는다. 같은 종목을 다시 열면 받아 둔 데이터를 쓴다(재요청 0).
     - markers 는 date·side·price 세 값만 읽는다(다른 값은 무시). 매수 ▲(봉 아래)·매도 ▼(봉 위).
       price(선택, 양수) = 그 지점의 거래 가격 — 호출하는 페이지에 이미 글자로 보이는 값만 넘긴다(매매일지).
       주어지면 화살표 옆 작은 글씨 「매수 <값>」(▲ 아래)·「매도 <값>」(▼ 위) — 미국 소수 2자리, 한국 원 단위 정수.
       같은 봉·같은 방향 여러 건은 1개로 묶어 「매수 ×2 <값> · <값>」(값은 각각, 넓을 때 3개까지 · 그 밖 「<첫 값> 외 n」).
       글씨는 화살표 바로 아래(매수)·위(매도)에 두되 글씨 폭 안의 봉과 겹치지 않게 놓고(가운데 → 좌우 끝 맞춤 → 조금 내림·올림
       → 화살표 왼쪽·오른쪽 옆),
       다른 지점 글씨·피벗 글씨·왼쪽 위 범례와 겹치거나 그림 밖이면 그 지점은 화살표만 둔다(확대하면 다시 보인다).
       price 가 하나도 없으면 종전과 같다(묶기·글씨·위 여백 변화 없음).
     - focus(선택) = { from, to } 날짜 — 처음 보이는 구간(받은 봉 범위 안으로 자름). 없거나 잘못되면 range 를 따른다.
     - pivot(선택) = 양수 가격(숫자 또는 숫자 글자). 주어지면 그 가격에 가로 점선 + 차트 안 왼쪽 끝, 선 바로 위에 작은 글씨 「피벗 <값>」
       (가격 축 라벨·선 제목 없음). 글씨는 확대·이동·일/주 전환·크기 변화 때 선을 따라가고, 선이 화면 밖이면 숨는다.
       글씨가 왼쪽 위 범례 줄에 닿으면 선 바로 아래로 내려 쓴다.
       최근 1년 일봉 종가의 최댓값 3배 초과 또는 최솟값 1/3 미만이면 표시하지 않는다(PIV_HI·PIV_LO).
     - range = 처음 보이는 구간 m1·m3·m6·y1·y3·all (기본 y1). 화면에 기간 단추는 없다 — 손가락·휠로 확대·이동.
     - lines(선택) = [{ id, label, style: 'solid'|'dashed', points: [{ date: 'YYYY-MM-DD', value: 양수 }, …] }] 최대 3개 — 날짜별 값을 잇는 계단선
       (그날 값이 다음 값 전까지 유지). 항목이 잘못됐거나 points 가 비면 그 선만 무시한다. 없으면 종전과 완전히 같다.
       id = 영문·숫자·-·_ 16자 이내(겹치면 뒤의 것 무시), label = 범례 이름 겸 글씨. 가격 축 라벨·마지막 값 꼬리표 없음. 값이 하루치뿐이면 점.
       선 끝 옆(자리가 없으면 위·아래)에 작은 글씨 「<label> <마지막 값>」 — 다른 글씨와 겹치면 숨긴다. 선 끝이 그림 아래로 잘리면 아래 끝에 「… ↓」.
       주봉 = 그 주의 마지막 값. 마지막 봉보다 뒤 날짜의 값은 오른쪽에 한 칸 더 그린다.
       세로축 범위: 선 값도 넣되, 화면에 보이는 봉 최저가 × LINE_FLOOR 보다 낮은 값은 범위에서 뺀다(선이 아래로 잘려 보인다).
       선마다 선택 값(없으면 위 설명 그대로):
         legend = 범례 글(24자 이내). 하나라도 있으면 선 범례는 이동평균 줄 아래 둘째 줄(넘치면 줄 바꿈), 점선은 「┄」 표시.
         end = 'pct' — 끝 글씨를 이름 없이 「값 (기준가 대비 %)」로(% = 값 ÷ 기준가 − 1, 소수 1자리, 괄호는 작은 글씨). 기준가가 없으면 값만.
         zones = [{ from, to }] (YYYY-MM-DD, 양 끝 포함) — 선과 같은 색의 옅은 세로 띠(봉·선 뒤, 범례 아래부터). 주봉 = 하루라도 걸친 주.
         zoneLegend = 띠의 범례 글(24자 이내, 띠가 있을 때만 「▮ 글」).
     - ref(선택) = 기준가(현재가). 나중에 바꾸려면 MTChart.setRef(자리 요소, 가격) — 차트를 만들기 전에 불러도 된다(요소에 기억).
   데이터: <이 파일 위치>/../data/<시장>/<티커>.json = { schema: 2, t: [YYYYMMDD…], o, h, l, c, v, last_bar_date }
     데이터가 없거나(404·목록 _missing) 연속성이 의심되는 종목(목록 _suspect)은 「분할·병합 확인 중 — 차트 보류」 한 줄만 표시한다(데이터 없음은 「차트 데이터 없음」).
   라이브러리: TradingView Lightweight Charts™ 5.2.1 (Apache-2.0, 버전 고정 CDN + SRI). 못 불러오면 차트 자리에만 안내 문구.
   화면: 봉 + 거래량 막대(아래) + 단순이동평균 50·150·200일 상시 표시. 일봉/주봉 전환 1개 — 주봉(월요일 시작 주)은 10·30·40주선.
     이동평균은 받은 봉 전체로 계산한다 — 화면 왼쪽 끝부터 선이 그려진다(봉이 모자라면 계산되는 구간만).
     차트 안 왼쪽 위에 색 점 + 기간 숫자 1줄(일봉 「50 150 200」 · 주봉 「10 30 40」). 십자선 날짜·가격은 축 라벨(라이브러리 기본).
     출처: 차트 안 TradingView 로고(링크) + 차트 아래 NOTICE 문구 1줄(라이선스 요건 — 로고는 링크 요건만 충족).
   색: 호스트 페이지 글자색·배경 밝기를 읽어 맞춘다(배경 판정 = bgDark 한 함수). 상승·하락 색은 CSS 변수로 바꿀 수 있다
     --mtc-up·--mtc-dn(두 시장 공통) 또는 --mtc-us-up·--mtc-us-dn·--mtc-kr-up·--mtc-kr-dn, 이동평균 --mtc-ma50·--mtc-ma150·--mtc-ma200,
     lines 의 선 --mtc-line-<id>(기본: id trail 노랑 · stop 분홍, 그 밖 id 는 하늘색·연두·분홍 순).
     기본값: 미국 상승 초록·하락 빨강, 한국 상승 빨강·하락 파랑. 200일선(주봉 40주선)은 밝은 배경 검정 계열·어두운 배경 흰색 계열
     (범례 점도 같은 색).
   가격 표시(축·십자선): 미국 = 1 이상 소수 2자리(쉼표), 1 미만 유효숫자 3자리 / 한국 = 원 단위 정수(쉼표). */
(function () {
  'use strict';
  if (window.MTChart) return;
  var LIB = 'https://cdn.jsdelivr.net/npm/lightweight-charts@5.2.1/dist/lightweight-charts.standalone.production.js';
  var SRI = 'sha384-KkYqTZlM13Zya6fVUF3IGCBOQ1ehFeJVVgxaVvD/0MebineF9EI8Jkd3NnWNChqN';
  var ME = document.currentScript && document.currentScript.src;
  var ROOT = ME ? new URL('../', ME).href : '';
  var DATA = ROOT + 'data/';
  var RANGES = { m1: 1, m3: 3, m6: 6, y1: 12, y3: 36, all: 0 };
  // 이동평균: d = 일봉 기간, w = 주봉 기간
  var MA = [{ k: '50', d: 50, w: 10, lw: 1 }, { k: '150', d: 150, w: 30, lw: 2 }, { k: '200', d: 200, w: 40, lw: 2 }];
  var LINE_MAX = 3, LINE_FLOOR = 0.7;                     // lines: 최대 개수 · 세로축 범위 하한 = 보이는 봉 최저가 × 0.7(임의값)
  var ZONE_ALPHA = { light: 0.17, dark: 0.15 };          // zones 띠의 옅기
  var LPAL = { light: { trail: '#b7860b', stop: '#db2777', etc: ['#0891b2', '#65a30d', '#c026d3'] },
               dark:  { trail: '#facc15', stop: '#ff6fb5', etc: ['#22d3ee', '#a3e635', '#f0abfc'] } };
  var PIV_HI = 3, PIV_LO = 1 / 3;                         // 피벗 허용 범위 = 최근 1년 종가 [최솟값 × 1/3, 최댓값 × 3]
  var PAL = {   // 이동평균 = 밝은/어두운 판 각각 판별 검사 통과 단계, 봉 = 시장 관행
    light: { ma: { '50': '#eb6834', '150': '#6250d6', '200': '#222222' },
             US: ['#16a34a', '#dc2626'], KR: ['#e03131', '#1c7ed6'] },
    dark:  { ma: { '50': '#d95926', '150': '#9085e9', '200': '#e8e8e8' },
             US: ['#22c55e', '#ef4444'], KR: ['#f05252', '#4c9aff'] }
  };
  var NOTICE = 'TradingView Lightweight Charts™ Copyright (с) 2025 TradingView, Inc.';
  var TICK = { US: /^[A-Z0-9][A-Z0-9.\-]{0,9}$/, KR: /^[0-9A-Z]{6}$/ };
  var cache = {}, lists = null, libP = null, cssDone = false;

  function ensureCss() {
    if (cssDone || !ROOT) return; cssDone = true;
    var ls = document.querySelectorAll('link[rel="stylesheet"]');
    for (var i = 0; i < ls.length; i++) if (/mtchart\.v1\.css(\?|$)/.test(ls[i].href)) return;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ROOT + 'assets/mtchart.v1.css'; document.head.appendChild(l);
  }
  function loadLib() {
    if (libP) return libP;
    libP = new Promise(function (ok, no) {
      if (window.LightweightCharts) return ok(window.LightweightCharts);
      var s = document.createElement('script'), done = false;
      s.src = LIB; s.integrity = SRI; s.crossOrigin = 'anonymous'; s.async = true;
      s.onload = function () { done = true; window.LightweightCharts ? ok(window.LightweightCharts) : no(); };
      s.onerror = function () { done = true; no(); };
      setTimeout(function () { if (!done) no(); }, 20000);
      document.head.appendChild(s);
    });
    libP.catch(function () { libP = null; });          // 실패 뒤 다른 차트가 열리면 다시 시도
    return libP;
  }
  function getJSON(url) {
    return fetch(url, { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function getLists() {
    if (!lists) lists = Promise.all([getJSON(DATA + '_missing.json'), getJSON(DATA + '_suspect.json')]);
    return lists;
  }
  function listed(j, m, t) { return !!(j && j[m] && Object.prototype.hasOwnProperty.call(j[m], t)); }
  function getData(m, t) {                                // 반환 Promise(데이터 | null) — 종목별 1회
    var k = m + '/' + t;
    if (!cache[k]) cache[k] = getLists().then(function (L) {
      if (listed(L[0], m, t)) return null;
      if (listed(L[1], m, t)) return { suspect: true };      // 분할·병합 의심 = 데이터 없음과 구분해 표시
      return getJSON(DATA + m + '/' + t + '.json');
    });
    return cache[k];
  }

  function utc(y, mo, d) { return Date.UTC(y, mo - 1, d) / 1000; }
  function toTime(x) {                                    // 20261110 · '2026-11-10' · '20261110' → UTC 초, 그 밖 null
    if (typeof x === 'number' && isFinite(x)) return utc(Math.floor(x / 10000), Math.floor(x / 100) % 100, x % 100);
    if (typeof x !== 'string') return null;
    var s = x.replace(/-/g, '');
    return /^\d{8}$/.test(s) ? utc(+s.slice(0, 4), +s.slice(4, 6), +s.slice(6, 8)) : null;
  }
  function monthsBack(t, n) { var d = new Date(t * 1000); d.setUTCMonth(d.getUTCMonth() - n); return d.getTime() / 1000; }
  function bars(j) {
    var a = [], n = j && j.t ? j.t.length : 0;
    for (var i = 0; i < n; i++) {
      var t = toTime(j.t[i]); if (t === null || !(j.c[i] > 0)) continue;
      a.push({ time: t, open: j.o[i], high: j.h[i], low: j.l[i], close: j.c[i], vol: j.v[i] || 0, last: t });
    }
    return a;
  }
  function weekly(a) {                                    // 월요일 시작 주: 시가 첫 봉, 고가 최대, 저가 최소, 종가 마지막 봉, 거래량 합
    var w = [], cur = null, key = null;
    a.forEach(function (b) {
      var k = weekKey(b.time);
      if (k !== key) { if (cur) w.push(cur); key = k; cur = { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, vol: b.vol, last: b.time }; }
      else { if (b.high > cur.high) cur.high = b.high; if (b.low < cur.low) cur.low = b.low; cur.close = b.close; cur.vol += b.vol; cur.last = b.time; }
    });
    if (cur) w.push(cur);
    return w;
  }
  function sma(a, n) {                                    // 단순이동평균(종가) — 봉 n개가 모인 뒤부터
    var out = [], s = 0;
    for (var i = 0; i < a.length; i++) {
      s += a[i].close; if (i >= n) s -= a[i - n].close;
      out.push(i >= n - 1 ? { time: a[i].time, value: s / n } : { time: a[i].time });
    }
    return out;
  }
  function fmtUS(p) {                                    // 0 이하 = 빈 글자(거래량 막대 자리의 축 눈금 — 가격은 0 이하가 없다)
    if (typeof p !== 'number' || !isFinite(p) || p <= 0) return '';
    var a = Math.abs(p);
    if (a >= 1) return p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    var s = p.toPrecision(3);
    if (s.indexOf('e') >= 0) s = p.toFixed(Math.min(20, 2 - Math.floor(Math.log10(a))));
    return s;
  }
  function fmtKR(p) { return (typeof p === 'number' && isFinite(p) && p > 0) ? Math.round(p).toLocaleString('en-US') : ''; }
  function rgb(s) { var m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; var p = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
  // 배경 판정(한 함수): 요소에서 조상으로 올라가며 처음 만나는 불투명(알파 > 0.5) 배경색의 상대 휘도 < 0.5 면 어두움.
  // 끝까지 투명이면 브라우저 기본 바탕을 따른다 — 사용자 설정 prefers-color-scheme 이 dark 이고 페이지가 color-scheme 에 dark 를 허용할 때만 어두움.
  // 반환 { dark: 참/거짓, bg: [r,g,b] (찾은 배경색, 못 찾으면 흰색/검정) }
  function bgDark(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentElement) {
      var c = rgb(getComputedStyle(e).backgroundColor);
      if (c && c[3] > 0.5) return { dark: (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 < 0.5, bg: c.slice(0, 3) };
    }
    var d = !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches && getComputedStyle(document.documentElement).colorScheme.indexOf('dark') >= 0);
    return { dark: d, bg: d ? [18, 18, 18] : [255, 255, 255] };
  }
  function cleanMarks(x) {                                // date·side·price 만 남긴다(그 밖 값은 버림). price = 양수 숫자일 때만
    if (!Array.isArray(x)) return [];
    var out = [];
    x.forEach(function (m) {
      if (!m || typeof m !== 'object') return;
      var t = toTime(m.date), s = String(m.side || '').toLowerCase();
      s = (s === 'buy' || s === 'b' || s === '매수') ? 'buy' : (s === 'sell' || s === 's' || s === '매도') ? 'sell' : '';
      var p = cleanPivot(m.price);
      if (t !== null && s) out.push(p === null ? { date: t, side: s } : { date: t, side: s, p: p });
    });
    return out;
  }
  function cleanFocus(x) {                                // { from, to } 날짜 둘 다 맞고 from < to 일 때만, 그 밖 null
    if (!x || typeof x !== 'object') return null;
    var f = toTime(x.from), t = toTime(x.to);
    return (f !== null && t !== null && f < t) ? { from: f, to: t } : null;
  }
  function cleanLines(x) {                                // 잘못된 선만 버린다. 반환 [{ id, label, dashed, pts: [{ time, value }] }]
    if (!Array.isArray(x)) return [];
    var out = [], seen = {};
    x.forEach(function (l) {
      if (out.length >= LINE_MAX || !l || typeof l !== 'object' || !Array.isArray(l.points)) return;
      var id = String(l.id || ''), label = typeof l.label === 'string' ? l.label.slice(0, 12) : '';
      if (!/^[A-Za-z0-9_-]{1,16}$/.test(id) || seen['$' + id] || !label) return;
      var by = {};
      l.points.forEach(function (p) {
        if (!p || typeof p !== 'object') return;
        var t = toTime(p.date), v = cleanPivot(p.value);
        if (t !== null && v !== null) by[t] = v;
      });
      var pts = Object.keys(by).map(Number).sort(function (a, b) { return a - b; }).map(function (t) { return { time: t, value: by[t] }; });
      if (!pts.length) return;
      seen['$' + id] = true;
      var txt = function (v) { return typeof v === 'string' ? v.slice(0, 24) : ''; };
      out.push({ id: id, label: label, dashed: l.style === 'dashed', pts: pts, legend: txt(l.legend), zoneLegend: txt(l.zoneLegend),
                 pct: l.end === 'pct', zones: cleanZones(l.zones) });
    });
    return out;
  }
  function cleanZones(x) {                                // [{from,to}] 중 날짜가 맞고 from <= to 인 것만
    if (!Array.isArray(x)) return [];
    var out = [];
    x.forEach(function (z) {
      if (!z || typeof z !== 'object') return;
      var f = toTime(z.from), t = toTime(z.to);
      if (f !== null && t !== null && f <= t) out.push({ from: f, to: t });
    });
    return out;
  }
  function pctText(v, ref) {                              // 선 값 ÷ 기준가 − 1, 「(+1.2%)」·「(−21.2%)」
    var d = (v / ref - 1) * 100, s = Math.abs(d).toFixed(1);
    return '(' + (d > 0 ? '+' : d < 0 ? '−' : '') + s + '%)';
  }
  function weekKey(t) { return t - ((new Date(t * 1000).getUTCDay() + 6) % 7) * 86400; }
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cleanPivot(x) {                                // 양수 유한 숫자(숫자 또는 '116.97'·'34000' 같은 글자)만, 그 밖 null
    if (typeof x === 'string') x = /^\s*\d+(\.\d+)?\s*$/.test(x) ? parseFloat(x) : NaN;
    return (typeof x === 'number' && isFinite(x) && x > 0) ? x : null;
  }
  function pivotOk(p, D) {                                // 최근 1년(마지막 봉 기준 12개월) 일봉 종가 범위 대비 터무니없는 값이면 false
    if (p === null || !D.length) return false;
    var from = monthsBack(D[D.length - 1].time, 12), hi = 0, lo = Infinity;
    for (var i = D.length - 1; i >= 0 && D[i].time >= from; i--) { if (D[i].close > hi) hi = D[i].close; if (D[i].close < lo) lo = D[i].close; }
    return p <= hi * PIV_HI && p >= lo * PIV_LO;
  }
  function fade(c) {                                      // 거래량 막대 = 봉 색 45% 불투명
    if (/^#[0-9a-f]{6}$/i.test(c)) return c + '73';
    var x = rgb(c); return x ? 'rgba(' + x[0] + ',' + x[1] + ',' + x[2] + ',0.45)' : c;
  }

  function mount(el, opt) {
    if (!el || !opt) return null;
    var m = String(opt.market || '').toUpperCase(), t = String(opt.ticker || '').toUpperCase();
    if (el.__mtc) { if (el.__mtc.key === m + '/' + t) return el.__mtc; el.__mtc.destroy(); }
    ensureCss();
    var st = { iv: 'd', range: Object.prototype.hasOwnProperty.call(RANGES, opt.range) ? opt.range : 'y1' };
    var marks = cleanMarks(opt.markers), pv = cleanPivot(opt.pivot), fc = cleanFocus(opt.focus);
    var priced = marks.some(function (q) { return q.p !== undefined; });   // 가격 글씨 있는 지점이 하나라도 있을 때만 새 경로
    var lines = cleanLines(opt.lines);                    // 비면 아래의 선 관련 경로는 전부 지나간다
    var ref = cleanPivot(el.__mtcRef) || cleanPivot(opt.ref);   // 끝 글씨의 기준가(setRef 가 먼저 불렸으면 그 값)
    var twoRow = lines.some(function (L) { return !!L.legend; }), zoned = lines.some(function (L) { return L.zones.length > 0; });
    var H = { key: m + '/' + t, el: el, st: st, state: 'wait', chart: null, cs: null, vs: null, mas: {}, D: null, W: null, mk: null, pl: null, io: null, ls: {}, ld: {} };
    var LW = null, fmt = m === 'KR' ? fmtKR : fmtUS, plot, ui = {}, mq = null, dead = false, raf = 0;
    el.__mtc = H;
    el.classList.add('mtc'); el.setAttribute('data-market', m);
    el.innerHTML = '<div class="mtc-msg mtc-wait">차트 불러오는 중…</div>';

    function msg(s, cls) {
      H.state = cls; el.innerHTML = '<div class="mtc-msg mtc-' + cls + '">' + s + '</div>';
      if (H.chart) { try { H.chart.remove(); } catch (e) {} H.chart = null; }
    }
    function cv(n) { return getComputedStyle(el).getPropertyValue(n).trim(); }
    function colors() {
      var B = bgDark(el), P = B.dark ? PAL.dark : PAL.light, ink = rgb(getComputedStyle(el).color) || [128, 128, 128, 1];
      var a = function (al) { return 'rgba(' + ink[0] + ',' + ink[1] + ',' + ink[2] + ',' + al + ')'; };
      var lo = m.toLowerCase(), ma = {};
      MA.forEach(function (x) { ma[x.k] = cv('--mtc-ma' + x.k) || P.ma[x.k]; });
      var LP = B.dark ? LPAL.dark : LPAL.light, ln = {}, ne = 0;
      lines.forEach(function (L) { ln[L.id] = cv('--mtc-line-' + L.id) || (L.id === 'trail' || L.id === 'stop' ? LP[L.id] : LP.etc[ne++ % LP.etc.length]); });
      return { ln: ln, up: cv('--mtc-' + lo + '-up') || cv('--mtc-up') || P[m][0], dn: cv('--mtc-' + lo + '-dn') || cv('--mtc-dn') || P[m][1],
               text: a(0.78), grid: a(0.09), border: a(0.28), ink: a(0.92), piv: a(0.7), ma: ma,
               // 피벗 글씨 = 배경 판정에 맞춘 글자색 + 같은 배경색 반투명 바탕(밑의 봉이 비쳐 보이는 정도)
               pvText: B.dark ? 'rgba(240,240,240,0.92)' : 'rgba(20,20,20,0.85)', pvBg: 'rgba(' + B.bg.join(',') + ',0.6)' };
    }
    function pvPlace() {                                  // 피벗 글씨 위치 = 선 y 바로 위, 차트 안 왼쪽 끝. 선이 그림 영역 밖이면 숨김
      raf = 0;
      var L = ui.pv; if (!L || dead || !H.chart) return;
      var y = H.cs.priceToCoordinate(pv), ph = H.chart.paneSize ? H.chart.paneSize().height : plot.clientHeight - H.chart.timeScale().height();
      if (y === null || !isFinite(y) || y < 0 || y > ph) { L.style.display = 'none'; return; }
      L.style.display = '';
      var h = L.offsetHeight, top = y - h - 1;
      var lgB = ui.lg ? ui.lg.offsetTop + ui.lg.offsetHeight : 0;
      if (top < lgB) top = y + 2;                          // 범례 줄·위 끝에 닿으면 선 바로 아래로
      if (top + h > ph) { L.style.display = 'none'; return; }
      L.style.top = Math.round(top) + 'px';
    }
    function pvSoon() { if ((ui.pv || priced || lines.length) && !raf && !dead) raf = requestAnimationFrame(priced || lines.length ? relay : pvPlace); }
    function relay() { raf = 0; if (dead || !H.chart) return; legendFit(); if (ui.pv) pvPlace(); lblPlace(); llPlace(); }   // 가격 글씨: 피벗 글씨 자리를 먼저 정하고 지점 글씨를 피해 놓는다
    function cur() { return st.iv === 'w' ? H.W : H.D; }
    function maLen(x) { return st.iv === 'w' ? x.w : x.d; }
    function legend() {                                   // 차트 안 왼쪽 위 1줄 — 지금 그려진 선의 기간 숫자(선 범례 글이 있으면 둘째 줄)
      var ma = MA.map(function (x) { return '<span><i style="background:' + H.col.ma[x.k] + '"></i>' + maLen(x) + '</span>'; }).join('');
      var ln = lines.map(function (L) {
        var col = esc(H.col.ln[L.id]), mark = twoRow && L.dashed ? '<b class="mtc-lg-d" style="color:' + col + '">┄</b>' : '<i style="background:' + col + '"></i>';
        var z = L.zoneLegend && L.zones.length ? '<span class="mtc-lg-sep">·</span><span><b class="mtc-lg-z" style="background:' + col + '"></b>' + esc(L.zoneLegend) + '</span>' : '';
        return '<span>' + mark + esc(L.legend || L.label) + '</span>' + z;
      }).join('');
      ui.lg.innerHTML = twoRow ? '<div class="mtc-lg-r">' + ma + '</div><div class="mtc-lg-r">' + ln + '</div>' : ma + ln;
    }
    function legendBoxes(gap) {                           // 두 줄 범례가 차지한 자리 = 글자 조각마다(짧은 줄의 오른쪽 빈 곳은 쓸 수 있게)
      if (!twoRow || !ui.lg) return [];
      var ox = ui.lg.offsetLeft, oy = ui.lg.offsetTop;
      return [].slice.call(ui.lg.querySelectorAll('span')).map(function (e) {
        return [ox + e.offsetLeft - 2, ox + e.offsetLeft + e.offsetWidth + 2, oy + e.offsetTop - gap, oy + e.offsetTop + e.offsetHeight + gap];
      });
    }
    function legendFit() {                                // 두 줄 범례는 가격 축을 넘지 않는 폭에서 줄 바꿈
      if (twoRow && ui.lg && H.chart) ui.lg.style.width = Math.max(120, plot.clientWidth - H.chart.priceScale('right').width() - 6) + 'px';
    }
    function zoneRuns(L) {                                // 지금 보기에서 띠가 깔리는 봉 구간 [{ from, to, n }] (봉 time, 이어진 봉은 하나로)
      var a = cur(), bars_ = a.map(function (b) { return { time: b.time, last: st.iv === 'w' ? b.last : b.time }; }), end = a.length ? a[a.length - 1] : null;
      if (end && st.iv !== 'w') L.pts.forEach(function (p) { if (p.time > end.time) bars_.push({ time: p.time, last: p.time }); });   // 마지막 봉 뒤의 선 값 자리
      var runs = [], run = null;
      bars_.forEach(function (b) {
        var on = L.zones.some(function (z) { return z.from <= b.last && z.to >= b.time; });
        if (!on) { run = null; return; }
        if (run) { run.to = b.time; run.n++; } else { run = { from: b.time, to: b.time, n: 1 }; runs.push(run); }
      });
      return runs;
    }
    function zoneBoxes() {                                // 띠의 가로 좌표(CSS px) [{ id, x0, x1, n }]
      var out = [];
      if (!H.chart || !H.D) return out;
      var ts = H.chart.timeScale(), c0 = ts.logicalToCoordinate(0), c1 = ts.logicalToCoordinate(1);
      var bs = c0 !== null && c1 !== null ? c1 - c0 : ts.options().barSpacing;
      lines.forEach(function (L) {
        zoneRuns(L).forEach(function (r) {
          var x0 = ts.timeToCoordinate(r.from), x1 = ts.timeToCoordinate(r.to);
          if (x0 !== null && x1 !== null) out.push({ id: L.id, x0: x0 - bs / 2, x1: x1 + bs / 2, n: r.n, from: r.from, to: r.to });
        });
      });
      return out;
    }
    function zonePrimitive() {                            // 봉 시리즈에 붙이는 배경 그림 — 확대·이동 때 라이브러리가 다시 부른다
      var renderer = {
        draw: function () {},
        drawBackground: function (target) {
          target.useBitmapCoordinateSpace(function (sc) {
            var g = sc.context, k = sc.horizontalPixelRatio, a = bgDark(el).dark ? ZONE_ALPHA.dark : ZONE_ALPHA.light;
            var top = ui.lg ? Math.round((ui.lg.offsetTop + ui.lg.offsetHeight + 2) * sc.verticalPixelRatio) : 0;   // 범례 글씨 아래부터
            g.save(); g.globalAlpha = a;
            zoneBoxes().forEach(function (z) {
              var x0 = Math.round(z.x0 * k), x1 = Math.round(z.x1 * k);
              g.fillStyle = H.col.ln[z.id]; g.fillRect(x0, top, Math.max(1, x1 - x0), Math.max(0, sc.bitmapSize.height - top));
            });
            g.restore();
          });
        }
      };
      var view = { zOrder: function () { return 'bottom'; }, renderer: function () { return renderer; } }, views = [view];
      return { paneViews: function () { return views; } };
    }
    function lineData(L) {                                // 지금 보기의 선 데이터(첫 봉 앞의 값은 버림). 주봉 = 그 주의 마지막 값을 그 주 봉 자리에
      var first = cur()[0].time, pts = L.pts.filter(function (p) { return p.time >= H.D[0].time; });
      if (st.iv !== 'w') return pts.filter(function (p) { return p.time >= first; }).map(function (p) { return { time: p.time, value: p.value }; });
      var at = {}, by = {}, keys = [];
      H.W.forEach(function (b) { at[weekKey(b.time)] = b.time; });
      pts.forEach(function (p) {
        var k = weekKey(p.time);
        if (!by[k]) { by[k] = { time: at[k] !== undefined ? at[k] : p.time, value: p.value }; keys.push(k); }
        by[k].value = p.value;
      });
      return keys.map(function (k) { return by[k]; });
    }
    function lineScale(L) {                               // 세로축 자동 범위: 보이는 구간의 선 값 중 (보이는 봉 최저가 × LINE_FLOOR) 이상만
      return function (orig) {
        var vr = H.chart && H.chart.timeScale().getVisibleRange();
        if (!vr) return orig();
        var a = cur(), lo = Infinity, mn = Infinity, mx = -Infinity;
        for (var i = 0; i < a.length; i++) if (a[i].time >= vr.from && a[i].time <= vr.to && a[i].low < lo) lo = a[i].low;
        var floor = lo === Infinity ? 0 : lo * LINE_FLOOR, d = H.ld[L.id] || [];
        for (var j = 0; j < d.length; j++) {
          // 계단선: 다음 값이 화면에 들어오기 전까지 이어지므로, 왼쪽 밖의 마지막 값도 화면에 걸쳐 있다
          if (d[j].time > vr.to || (j + 1 < d.length && d[j + 1].time <= vr.from)) continue;
          var v = d[j].value; if (v < floor) continue;
          if (v < mn) mn = v; if (v > mx) mx = v;
        }
        return mx === -Infinity ? null : { priceRange: { minValue: mn, maxValue: mx } };
      };
    }
    function llPlace() {                                  // 선 글씨: 선 끝 오른쪽 → 위 → 아래. 봉을 피하는 자리를 먼저 찾고, 없으면 글씨끼리만 피한다. 겹치면 숨김
      if (!ui.ll || !ui.ll.length) return;
      var a = cur(), ts = H.chart.timeScale(), W = plot.clientWidth - H.chart.priceScale('right').width();
      var PH = H.chart.paneSize ? H.chart.paneSize().height : plot.clientHeight;
      var lr = ts.getVisibleLogicalRange(), bs = lr ? W / Math.max(1, lr.to - lr.from) : 6, busy = [];
      function box(e) { return e && e.style.display !== 'none' && e.offsetWidth ? [e.offsetLeft - 2, e.offsetLeft + e.offsetWidth + 2, e.offsetTop - 1, e.offsetTop + e.offsetHeight + 1] : null; }
      [twoRow ? null : box(ui.lg), box(ui.pv)].concat((ui.mk || []).map(box), legendBoxes(1)).forEach(function (b) { if (b) busy.push(b); });
      function hit(b) { for (var k = 0; k < busy.length; k++) { var o = busy[k]; if (b[0] < o[1] && o[0] < b[1] && b[2] < o[3] && o[2] < b[3]) return true; } return false; }
      // 제목이 있는 가로선(일지 가격 갱신의 「장중(미확정) HH:MM」)의 글씨 자리 = 그 가격 높이의 오른쪽 끝
      (H.cs.priceLines ? H.cs.priceLines() : []).forEach(function (pl) {
        var o = pl.options(); if (!o.title) return;
        var yt = H.cs.priceToCoordinate(o.price); if (yt === null) return;
        var m2 = document.createElement('canvas').getContext('2d'); m2.font = '11px ' + getComputedStyle(el).fontFamily;
        busy.push([W - m2.measureText(o.title).width - 12, W, yt - 9, yt + 9]);
      });
      function onBar(b) {
        for (var q = 0; q < a.length; q++) {
          var xq = ts.timeToCoordinate(a[q].time); if (xq === null || xq + bs / 2 < b[0] || xq - bs / 2 > b[1]) continue;
          var yh = H.cs.priceToCoordinate(a[q].high), yl = H.cs.priceToCoordinate(a[q].low); if (yh !== null && yl !== null && yl > b[2] - 1 && yh < b[3] + 1) return true;
        }
        return false;
      }
      ui.ll.forEach(function (E) {
        var L = E.__l, d = H.ld[L.id] || [], z = d[d.length - 1];
        E.style.display = 'none';
        if (!z) return;
        var x = ts.timeToCoordinate(z.time), y = H.cs.priceToCoordinate(z.value);
        if (x === null || y === null || !isFinite(x) || !isFinite(y) || x < 0 || x > W || y < 0) return;
        var cut = y > PH;
        if (L.pct) E.innerHTML = esc(fmt(z.value)) + (ref ? ' <small>' + pctText(z.value, ref) + '</small>' : '') + (cut ? ' ↓' : '');
        else E.textContent = L.label + ' ' + fmt(z.value) + (cut ? ' ↓' : '');
        E.style.visibility = 'hidden'; E.style.display = '';
        var w = E.offsetWidth, h = E.offsetHeight, yy = cut ? PH - h - 1 : y, done = null, c = [];
        if (cut) c = [[x - w + 3, yy], [W - w - 1, yy], [x - w + 3, yy - h - 2], [x - 2 * w, yy]];
        else c = [[x + 6, y - h / 2], [x - w + 3, y - h - 3], [x - w + 3, y + 3], [W - w - 1, y - h - 3], [W - w - 1, y + 3],
                  [x - w + 3, y - 2 * h - 5], [x - w + 3, y + h + 5], [x - w - 8, y - h / 2], [x - 2 * w - 12, y - h - 3], [x - 2 * w - 12, y + 3]];
        for (var pass = 0; pass < 2 && !done; pass++) {
          for (var i = 0; i < c.length && !done; i++) {
            var x0 = Math.round(c[i][0]), y0 = Math.round(c[i][1]), b = [x0, x0 + w, y0, y0 + h];
            if (x0 < 0 || x0 + w > W || y0 < 0 || y0 + h > PH || hit(b) || (pass === 0 && onBar(b))) continue;
            done = b;
          }
        }
        if (!done) { E.style.display = 'none'; E.style.visibility = ''; return; }
        busy.push([done[0] - 2, done[1] + 2, done[2] - 1, done[3] + 1]);
        E.style.left = done[0] + 'px'; E.style.top = done[2] + 'px'; E.style.visibility = '';
      });
    }
    function sync() {
      ui.iv.forEach(function (b) { var on = b.getAttribute('data-iv') === st.iv; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    }
    function setMarks() {
      if (!H.mk) return;
      if (priced) return setMarksP();
      var a = cur(), out = [];
      marks.forEach(function (q) {
        for (var i = 0; i < a.length; i++) {                     // 그 날짜가 든 봉(주봉 = 그 주, 일봉 = 그날 또는 다음 거래일)
          if ((st.iv === 'w' && a[i].time <= q.date && q.date <= a[i].last) || (st.iv === 'd' && a[i].time >= q.date && a[i].time - q.date < 7 * 86400)) {
            out.push(q.side === 'buy' ? { time: a[i].time, position: 'belowBar', shape: 'arrowUp', color: H.col.ink, size: 1.2 }
                                      : { time: a[i].time, position: 'aboveBar', shape: 'arrowDown', color: H.col.ink, size: 1.2 });
            break;
          }
        }
      });
      out.sort(function (p, q) { return p.time - q.time; });
      H.mk.setMarkers(out);
    }
    function lblFmt(p) { return m === 'KR' ? fmtKR(p) : p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    function lblText(g, narrow) {                         // 「매수 12.34」 · 「매수 ×2 12.34 · 12.56」 · 좁으면 「매수 ×3 12.34 외 2」
      if (!g.ps.length) return '';
      var w = g.side === 'buy' ? '매수' : '매도', v = g.ps.map(lblFmt);
      if (g.n > 1) w += ' ×' + g.n;
      return w + ' ' + ((v.length === 1 || (!narrow && v.length <= 3)) ? v.join(' · ') : v[0] + ' 외 ' + (v.length - 1));
    }
    function setMarksP() {                                // 가격 글씨 경로 — 같은 봉·같은 방향 묶어 화살표 1개 + 글씨 1개(글씨 자리는 lblPlace)
      var a = cur(), gs = [], by = {};
      marks.forEach(function (q) {
        for (var i = 0; i < a.length; i++) {
          if ((st.iv === 'w' && a[i].time <= q.date && q.date <= a[i].last) || (st.iv === 'd' && a[i].time >= q.date && a[i].time - q.date < 7 * 86400)) {
            var k = a[i].time + q.side, g = by[k];
            if (!g) { g = by[k] = { i: i, time: a[i].time, side: q.side, n: 0, ps: [] }; gs.push(g); }
            g.n++; if (q.p !== undefined) g.ps.push(q.p);
            break;
          }
        }
      });
      gs.sort(function (p, q) { return p.time - q.time; });
      H.mk.setMarkers(gs.map(function (g) {
        return g.side === 'buy' ? { time: g.time, position: 'belowBar', shape: 'arrowUp', color: H.col.ink, size: 1.2 }
                                : { time: g.time, position: 'aboveBar', shape: 'arrowDown', color: H.col.ink, size: 1.2 };
      }));
      (ui.mk || []).forEach(function (L) { if (L.parentNode) L.parentNode.removeChild(L); });
      ui.mk = gs.filter(function (g) { return g.ps.length; }).map(function (g) {
        var L = document.createElement('div'); L.className = 'mtc-mk'; L.setAttribute('aria-hidden', 'true');
        L.style.color = H.col.pvText; L.style.background = H.col.pvBg; L.style.display = 'none'; L.__g = g; plot.appendChild(L); return L;
      });
    }
    function lblPlace() {                                 // 글씨 자리: 화살표 바로 아래(매수)·위(매도), 가운데 → 오른쪽 끝 맞춤 → 왼쪽 끝 맞춤 → 조금 아래/위로.
      if (!ui.mk || !ui.mk.length) return;              // 봉·다른 글씨·피벗 글씨·범례와 겹치거나 그림 밖이면 숨김(화살표는 남음)
      var a = cur(), ts = H.chart.timeScale(), W = plot.clientWidth - H.chart.priceScale('right').width();
      var PH = H.chart.paneSize ? H.chart.paneSize().height : plot.clientHeight;
      var lr = ts.getVisibleLogicalRange(), bs = lr ? W / Math.max(1, lr.to - lr.from) : 6;
      var f = Math.floor(Math.min(Math.max(bs, 12), 30)) * 1.2, M = 3, narrow = W < 560, busy = [];
      function box(e) { return e && e.style.display !== 'none' && e.offsetWidth ? [e.offsetLeft - 2, e.offsetLeft + e.offsetWidth + 2, e.offsetTop - 2, e.offsetTop + e.offsetHeight + 2] : null; }
      [twoRow ? null : box(ui.lg), box(ui.pv)].concat(legendBoxes(2)).forEach(function (b) { if (b) busy.push(b); });
      var hit = function (b) { for (var k = 0; k < busy.length; k++) { var o = busy[k]; if (b[0] < o[1] && o[0] < b[1] && b[2] < o[3] && o[2] < b[3]) return true; } return false; };
      // 먼저 놓을 순서 = 처음 지점 · 마지막 지점 · 나머지 왼쪽부터
      var ord = ui.mk.slice(); if (ord.length > 2) ord = [ord[0], ord[ord.length - 1]].concat(ord.slice(1, -1));
      ord.forEach(function (L) {
        var g = L.__g, x = ts.timeToCoordinate(g.time), buy = g.side === 'buy';
        L.style.display = 'none';
        if (x === null || !isFinite(x) || x < 0 || x > W) return;
        L.textContent = lblText(g, narrow); L.style.visibility = 'hidden'; L.style.display = '';
        var w = L.offsetWidth, h = L.offsetHeight, yb = H.cs.priceToCoordinate(buy ? a[g.i].low : a[g.i].high);
        if (yb === null) { L.style.display = 'none'; return; }
        var y0 = buy ? yb + M + f + 2 : yb - M - f - 2 - h, xs = [x - w / 2, x + 6 - w, x - 6], done = null;
        var ya = Math.round(buy ? yb + M + f / 2 - h / 2 : yb - M - f / 2 - h / 2);   // 화살표 옆(같은 높이) 자리
        for (var c = 0; c < xs.length + 2 && !done; c++) {
          if (c >= xs.length) {                             // 아래·위 자리가 모두 막히면 화살표 왼쪽 → 오른쪽 옆(봉과 안 겹칠 때만)
            var sx = Math.round(c === xs.length ? x - bs / 2 - 4 - w : x + bs / 2 + 4), sb = [sx, sx + w, ya, ya + h], clash = sx < 0 || sx + w > W || ya < 0 || ya + h > PH || hit(sb);
            for (var q = 0; q < a.length && !clash; q++) {
              var xq = ts.timeToCoordinate(a[q].time); if (xq === null || xq + bs / 2 < sb[0] || xq - bs / 2 > sb[1]) continue;
              var yh = H.cs.priceToCoordinate(a[q].high), yl = H.cs.priceToCoordinate(a[q].low); if (yh !== null && yl !== null && yl > sb[2] - 1 && yh < sb[3] + 1) clash = true;   // 1px 여유(반올림·꼬리)
            }
            if (!clash) done = sb;
            continue;
          }
          var x0 = Math.round(Math.max(0, Math.min(W - w, xs[c])));   // 화면 좌표는 정수로 놓고 그 값으로 검사
          if (x0 > x || x0 + w < x) continue;              // 글씨가 화살표 x 를 덮어야 한다
          // 글씨 폭 안 봉의 저가 최솟값(매수)·고가 최댓값(매도) — 글씨는 그 봉들 밖으로
          var lim = buy ? -Infinity : Infinity;
          for (var j = 0; j < a.length; j++) {
            var xj = ts.timeToCoordinate(a[j].time); if (xj === null || xj < x0 - bs / 2 - 1 || xj > x0 + w + bs / 2 + 1) continue;
            var yj = H.cs.priceToCoordinate(buy ? a[j].low : a[j].high); if (yj === null) continue;
            lim = buy ? Math.max(lim, yj + 2) : Math.min(lim, yj - 2);
          }
          var yy = Math.round(buy ? Math.max(y0, lim) : Math.min(y0, lim - h));
          if (Math.abs(yy - y0) > 26) continue;            // 화살표에서 너무 멀어지면 다른 자리
          var b = [x0, x0 + w, yy, yy + h];
          if (yy < 0 || yy + h > PH || hit(b)) continue;
          done = b;
        }
        if (!done) { L.style.display = 'none'; L.style.visibility = ''; return; }
        busy.push([done[0] - 2, done[1] + 2, done[2] - 1, done[3] + 1]);
        L.style.left = Math.round(done[0]) + 'px'; L.style.top = Math.round(done[2]) + 'px'; L.style.visibility = '';
      });
    }
    function rng() {
      var a = cur(), last = a[a.length - 1].time, n = RANGES[st.range], end = last;
      lines.forEach(function (L) { var d = H.ld[L.id]; if (d && d.length && d[d.length - 1].time > end) end = d[d.length - 1].time; });   // 마지막 봉 뒤의 선 값까지
      if (fc) {                                           // focus: 처음 화면 = 그 구간. 가격 글씨가 있고 구간 끝이 마지막 봉이면 오른쪽에 빈 칸 약 90px(마지막 지점 글씨 자리)
        var f0 = Math.max(a[0].time, fc.from), f1 = Math.min(end, fc.to);
        if (f0 < f1) {
          var tsc = H.chart.timeScale(); tsc.setVisibleRange({ from: f0, to: f1 });
          var lr = priced && fc.to >= last ? tsc.getVisibleLogicalRange() : null, Wp = plot.clientWidth - H.chart.priceScale('right').width();
          if (lr && Wp > 180) tsc.setVisibleLogicalRange({ from: lr.from, to: lr.to + 90 * (lr.to - lr.from) / (Wp - 90) });
          return;
        }
      }
      if (n) H.chart.timeScale().setVisibleRange({ from: Math.max(a[0].time, monthsBack(last, n)), to: end });
      else H.chart.timeScale().fitContent();
    }
    function apply() {
      var a = cur(), c = H.col;
      H.cs.setData(a.map(function (b) { return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }; }));
      H.vs.setData(a.map(function (b) { return { time: b.time, value: b.vol, color: fade(b.close >= b.open ? c.up : c.dn) }; }));
      MA.forEach(function (x) { H.mas[x.k].setData(sma(a, maLen(x))); });
      lines.forEach(function (L) {
        var d = H.ld[L.id] = lineData(L);
        H.ls[L.id].applyOptions({ pointMarkersVisible: d.length === 1 });
        H.ls[L.id].setData(d);
      });
      setMarks(); legend(); sync(); pvSoon();
    }
    function theme() {
      var c = H.col = colors();
      H.chart.applyOptions({ layout: { textColor: c.text }, grid: { vertLines: { color: c.grid }, horzLines: { color: c.grid } },
        rightPriceScale: { borderColor: c.border }, timeScale: { borderColor: c.border } });
      H.cs.applyOptions({ upColor: c.up, downColor: c.dn, borderUpColor: c.up, borderDownColor: c.dn, wickUpColor: c.up, wickDownColor: c.dn });
      MA.forEach(function (x) { H.mas[x.k].applyOptions({ color: c.ma[x.k] }); });
      if (H.pl) H.pl.applyOptions({ color: c.piv });
      if (ui.pv) { ui.pv.style.color = c.pvText; ui.pv.style.background = c.pvBg; }
      (ui.mk || []).forEach(function (L) { L.style.color = c.pvText; L.style.background = c.pvBg; });
      lines.forEach(function (L) { if (H.ls[L.id]) H.ls[L.id].applyOptions({ color: c.ln[L.id] }); });
      (ui.ll || []).forEach(function (E) { E.style.color = c.ln[E.__l.id]; E.style.background = c.pvBg; });
      if (H.D) apply();
    }
    function build(lw, j) {
      LW = lw; H.D = bars(j); H.W = weekly(H.D);
      if (!H.D.length) return msg('차트 데이터 없음', 'none');
      var bt = function (v, label) { return '<button type="button" class="mtc-b" data-iv="' + v + '">' + label + '</button>'; };
      el.innerHTML = '<div class="mtc-bar"><span class="mtc-seg">' + bt('d', '일봉') + bt('w', '주봉') + '</span></div>' +
        '<div class="mtc-plot"><div class="mtc-lg" aria-hidden="true"></div></div>' +
        '<div class="mtc-attr">' + NOTICE + '</div>';
      plot = el.querySelector('.mtc-plot'); ui.lg = el.querySelector('.mtc-lg');
      ui.iv = [].slice.call(el.querySelectorAll('[data-iv]'));
      var c = H.col = colors();
      H.chart = lw.createChart(plot, {
        autoSize: true,
        layout: { background: { type: lw.ColorType.Solid, color: 'rgba(0,0,0,0)' }, textColor: c.text, fontSize: 11, attributionLogo: true,
                  fontFamily: getComputedStyle(el).fontFamily },
        grid: { vertLines: { color: c.grid }, horzLines: { color: c.grid } },
        // 위 여백 = 맨 위 눈금 글자·범례 줄, 아래 24% = 거래량 막대 + 왼쪽 아래 TradingView 로고 자리(봉이 로고 밑으로 내려가지 않게)
        rightPriceScale: { borderColor: c.border, entireTextOnly: true, scaleMargins: { top: priced || twoRow ? 0.2 : 0.1, bottom: 0.24 } },   // 가격 글씨가 있으면 위 여백 넓힘(매도 글씨 자리)
        timeScale: { borderColor: c.border, fixLeftEdge: true, fixRightEdge: !priced, minBarSpacing: 0.01 },   // 가격 글씨가 있으면 오른쪽 빈 칸 허용
        localization: { locale: 'ko-KR', dateFormat: 'yyyy-MM-dd', priceFormatter: fmt },
        handleScroll: { vertTouchDrag: false }, crosshair: { mode: lw.CrosshairMode.Magnet }   // 가로선·가격 축 라벨이 그 봉 종가(가까운 선이 이평이면 그 값)에 붙는다
      });
      var hasPiv = pivotOk(pv, H.D);
      H.cs = H.chart.addSeries(lw.CandlestickSeries, { priceLineVisible: false, upColor: c.up, downColor: c.dn, borderUpColor: c.up, borderDownColor: c.dn,
        wickUpColor: c.up, wickDownColor: c.dn, priceFormat: m === 'KR' ? { type: 'price', precision: 0, minMove: 1 } : { type: 'price', precision: 3, minMove: 0.001 },
        // 피벗 선이 화면 밖으로 밀리지 않게 가격 축 자동 범위에 피벗 포함
        autoscaleInfoProvider: hasPiv ? function (orig) {
          var r = orig(); if (!r || !r.priceRange) return r;
          r.priceRange.minValue = Math.min(r.priceRange.minValue, pv); r.priceRange.maxValue = Math.max(r.priceRange.maxValue, pv); return r;
        } : undefined });
      H.vs = H.chart.addSeries(lw.HistogramSeries, { priceScaleId: 'vol', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
      H.chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 }, visible: false });
      MA.forEach(function (x) {
        H.mas[x.k] = H.chart.addSeries(lw.LineSeries, { color: c.ma[x.k], lineWidth: x.lw, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      });
      if (zoned && H.cs.attachPrimitive) H.cs.attachPrimitive(zonePrimitive());
      ui.ll = lines.map(function (L) {
        H.ls[L.id] = H.chart.addSeries(lw.LineSeries, { color: c.ln[L.id], lineWidth: L.dashed ? 1 : 2, lineStyle: L.dashed ? lw.LineStyle.Dashed : lw.LineStyle.Solid,
          lineType: lw.LineType.WithSteps, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, pointMarkersRadius: 3,
          autoscaleInfoProvider: lineScale(L) });
        var E = document.createElement('div'); E.className = 'mtc-ll'; E.setAttribute('aria-hidden', 'true');
        E.style.color = c.ln[L.id]; E.style.background = c.pvBg; E.style.display = 'none'; E.__l = L; return E;
      });
      if (hasPiv) {
        H.pl = H.cs.createPriceLine({ price: pv, color: c.piv, lineWidth: 1, lineStyle: lw.LineStyle.Dashed, axisLabelVisible: false, title: '' });
        ui.pv = document.createElement('div'); ui.pv.className = 'mtc-pv'; ui.pv.setAttribute('aria-hidden', 'true');
        ui.pv.textContent = '피벗 ' + fmt(pv); ui.pv.style.color = c.pvText; ui.pv.style.background = c.pvBg; ui.pv.style.display = 'none';
        plot.appendChild(ui.pv);
        // 확대·이동(가로) = 보이는 구간 변화, 크기 변화, 세로 축 끌기·휠 = 포인터 이벤트 → 다음 화면 갱신 때 1회 재배치
        H.chart.timeScale().subscribeVisibleLogicalRangeChange(pvSoon);
        H.chart.timeScale().subscribeSizeChange(pvSoon);
        H.chart.subscribeCrosshairMove(pvSoon);
        ['pointermove', 'pointerup', 'wheel', 'touchmove', 'touchend', 'dblclick'].forEach(function (ev) { plot.addEventListener(ev, pvSoon, { passive: true }); });
      }
      if (marks.length && lw.createSeriesMarkers) H.mk = lw.createSeriesMarkers(H.cs, []);
      ui.ll.forEach(function (E) { plot.appendChild(E); });
      if (((priced && H.mk) || lines.length) && !hasPiv) {                    // 가격 글씨 = 확대·이동·크기 변화·세로 축 조작 뒤 1회 다시 놓기(피벗이 있으면 피벗 글씨 갱신 때 같이)
        H.chart.timeScale().subscribeVisibleLogicalRangeChange(pvSoon);
        H.chart.timeScale().subscribeSizeChange(pvSoon);
        ['pointerup', 'wheel', 'touchend', 'dblclick'].forEach(function (ev) { plot.addEventListener(ev, pvSoon, { passive: true }); });
      }
      var w0 = 0;
      H.chart.timeScale().subscribeSizeChange(function (w) { if (Math.abs(w - w0) > 1) { w0 = w; rng(); } });
      ui.iv.forEach(function (b) { b.addEventListener('click', function () { if (st.iv === b.getAttribute('data-iv')) return; st.iv = b.getAttribute('data-iv'); apply(); rng(); }); });
      if (window.matchMedia) { mq = matchMedia('(prefers-color-scheme: dark)'); if (mq.addEventListener) mq.addEventListener('change', theme); }
      H.state = 'ok';
      apply();
    }
    function start() {
      if (!TICK[m] || !TICK[m].test(t)) return msg('차트 데이터 없음', 'none');
      H.state = 'loading';
      getData(m, t).then(function (j) {
        if (dead) return;
        if (j && j.suspect) return msg('분할·병합 확인 중 — 차트 보류', 'none');
        if (!j || !j.t || !j.t.length) return msg('차트 데이터 없음', 'none');
        return loadLib().then(function (lw) { if (!dead) build(lw, j); }, function () { if (!dead) msg('차트를 불러오지 못했습니다.', 'fail'); });
      }).catch(function () { if (!dead) msg('차트를 불러오지 못했습니다.', 'fail'); });
    }
    H.destroy = function () {
      dead = true; if (H.io) H.io.disconnect();
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (ui.pv) { if (ui.pv.parentNode) ui.pv.parentNode.removeChild(ui.pv); ui.pv = null; }
      (ui.mk || []).forEach(function (L) { if (L.parentNode) L.parentNode.removeChild(L); }); ui.mk = null;
      (ui.ll || []).forEach(function (E) { if (E.parentNode) E.parentNode.removeChild(E); }); ui.ll = null;
      if (mq && mq.removeEventListener) mq.removeEventListener('change', theme);
      if (H.chart) { try { H.chart.remove(); } catch (e) {} H.chart = null; }
      el.__mtc = null;
    };
    H.markers = function () { return H.mk ? H.mk.markers() : []; };
    H.pivot = function () { return H.pl ? H.pl.options().price : null; };
    H.pivotLabel = function () { return ui.pv || null; };
    H.markerLabels = function () { return ui.mk || []; };
    H.lines = function () { return lines.map(function (L) { return { id: L.id, label: L.label, points: H.ls[L.id] ? H.ls[L.id].data() : [], color: H.ls[L.id] ? H.ls[L.id].options().color : null }; }); };
    H.lineLabels = function () { return ui.ll || []; };
    H.zones = zoneBoxes;
    H.setRef = function (v) { ref = cleanPivot(v); pvSoon(); };
    if ('IntersectionObserver' in window) {
      H.io = new IntersectionObserver(function (es) {
        for (var i = 0; i < es.length; i++) if (es[i].isIntersecting) { H.io.disconnect(); H.io = null; start(); return; }
      }, { rootMargin: '200px 0px' });
      H.io.observe(el);
    } else start();
    return H;
  }
  function setRef(el, v) {                                // 끝 글씨의 기준가(현재가)를 바꾼다. 잘못된 값은 무시
    v = cleanPivot(v);
    if (!el || v === null) return;
    el.__mtcRef = v;
    if (el.__mtc && el.__mtc.setRef) el.__mtc.setRef(v);
  }
  window.MTChart = { mount: mount, setRef: setRef, version: '1' };
})();
