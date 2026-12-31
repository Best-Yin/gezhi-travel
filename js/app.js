/* 格緻旅行社網站互動。資料在 data.js：地區 > 線別 > 行程 > 團期，另有產品線／主題。 */
(function () {
  'use strict';
  var GZ = window.GZ;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return 'NT$' + Number(n).toLocaleString('en-US'); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var str = function (v) { return v == null ? '' : String(v); };
  /* 圖片：內建圖（img/ 資料夾）或後台上傳的照片（/_blob/ 開頭） */
  var imgSrc = function (v) { v = str(v); if (/^\/_blob\/[A-Za-z0-9_-]+$/.test(v)) return v; v = v.replace(/[^A-Za-z0-9._-]/g, ''); return (window.GZIMG && window.GZIMG[v]) || (window.GZ_BASE || '') + 'img/' + v; };
  var safeHref = function (h) { h = str(h); return /^#[A-Za-z0-9_-]*$/.test(h) ? h : '#tours'; };
  var safeColor = function (c) { c = str(c); return /^#[0-9a-fA-F]{6}$/.test(c) ? c : '#2f4f82'; };
  var keyOk = function (k) { return /^[A-Za-z0-9_-]{1,40}$/.test(str(k)); };

  /* ---------- 圖示（線條風格，全站共用） ---------- */
  var svg = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
  var IC = {
    heart: svg('<path d="M12 20.3S4 15.4 4 9.6A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 8 2.2c0 5.8-8 10.7-8 10.7Z"/>'),
    line: svg('<path d="M4.5 11.5c0-3.6 3.4-6.5 7.5-6.5s7.5 2.9 7.5 6.5S16.1 18 12 18c-.8 0-1.6-.1-2.3-.3L6 19.5l.8-3.1c-1.4-1.2-2.3-2.9-2.3-4.9Z"/>'),
    ig: svg('<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.7" cy="7.3" r=".5"/>'),
    threads: svg('<circle cx="12" cy="12" r="3.3"/><path d="M15.3 8.7v4.5c0 1.4.9 2.3 2.1 2.3 1.5 0 2.6-1.4 2.6-3.5 0-4.2-3.3-7.5-8-7.5S4 7.8 4 12s3.4 8 8 8c1.7 0 3.1-.4 4.4-1.2"/>'),
    yt: svg('<rect x="3" y="6" width="18" height="12" rx="3.5"/><path d="m10.4 9.4 4.6 2.6-4.6 2.6Z"/>'),
    tiktok: svg('<path d="M14 4v10.6a3.4 3.4 0 1 1-3-3.4"/><path d="M14 4c.4 2.6 2 4.2 4.6 4.5"/>'),
    fb: svg('<path d="M13.6 20v-7h2.5l.4-3h-2.9V8.3c0-.9.3-1.4 1.5-1.4h1.5V4.2c-.4-.1-1.3-.2-2.2-.2-2.3 0-3.8 1.4-3.8 3.9V10H8.1v3h2.5v7"/>'),
    meal: svg('<path d="M7 4v6.5a2 2 0 0 0 4 0V4M9 4v16M17 4c-1.8 1.5-2.6 3.5-2.6 6v2H17V4Zm0 8v8"/>'),
    bed: svg('<path d="M4 18v-7.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2V18M4 14h16M7.5 8.5V7a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v1.5M4 18v1.5M20 18v1.5"/>'),
    cam: svg('<path d="M4 8.5h3l1.5-2h7l1.5 2h3v10H4Z"/><circle cx="12" cy="13.3" r="3.2"/>')
  };
  /* 照片框：有照片就放照片；還沒有照片時留一格框，寫明「這裡要放什麼照片、建議尺寸」 */
  function frame(img, shot, size, alt, eager) {
    if (str(img)) { var fc = focusOf(img); return '<img src="' + imgSrc(img) + '" alt="' + esc(alt || '') + '"' + (eager ? '' : ' loading="lazy"') + (fc ? ' data-f="' + fc.join(',') + '" style="object-position:' + (fc[0] + fc[2]) / 2 + '% ' + (fc[1] + fc[3]) / 2 + '%"' : '') + '>'; }
    return '<span class="ph" role="img" aria-label="照片待補：' + esc(shot || '') + '"><span class="ph-in">' + IC.cam + '<i>PHOTO</i><b>' + esc(shot || '照片待補') + '</b><small>建議 ' + esc(size || '1600×1000 橫式') + '</small></span></span>';
  }
  /* 照片主體對位：版位比例和照片不同時會裁切，依 data.js 的主體範圍把主體放進畫面。
     主體放得下就置中；放不下時，左右仍置中，上下優先保住主體的上緣（山尖、塔尖不能被切掉）。 */
  function focusOf(img) { var f = GZ.focus && GZ.focus[str(img).replace(/[^A-Za-z0-9._-]/g, '')]; return Array.isArray(f) && f.length === 4 ? f : null; }
  function fitImg(im) {
    var a = (im.getAttribute('data-f') || '').split(',').map(Number); if (a.length !== 4) return;
    var nw = im.naturalWidth, nh = im.naturalHeight, cw = im.clientWidth, ch = im.clientHeight; if (!nw || !nh || !cw || !ch) return;
    var s = Math.max(cw / nw, ch / nh), vx = cw / (nw * s), vy = ch / (nh * s);
    var pos = function (lo, hi, v, keepStart) {
      if (v >= .999) return 50; lo /= 100; hi /= 100;
      var st = (hi - lo <= v || !keepStart) ? (lo + hi) / 2 - v / 2 : lo - .03;
      return Math.max(0, Math.min(1 - v, st)) / (1 - v) * 100;
    };
    im.style.objectPosition = pos(a[0], a[2], vx, false).toFixed(1) + '% ' + pos(a[1], a[3], vy, true).toFixed(1) + '%';
  }
  var fitRO = window.ResizeObserver ? new ResizeObserver(function (es) { es.forEach(function (e) { fitImg(e.target); }); }) : null;
  function fitWatch(im) { if (!im.hasAttribute('data-f')) return; fitImg(im); if (fitRO && !im._fit) { im._fit = 1; fitRO.observe(im); } }
  function fitAll() { $$('img[data-f]').forEach(fitWatch); }
  document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IMG') fitWatch(e.target); }, true);
  window.addEventListener('resize', function () { clearTimeout(fitAll.t); fitAll.t = setTimeout(fitAll, 120); });
  /* 區塊標題背後的英文大字：把 .sh-en 的字放進 data-wm，樣式在 mag.css 的設計層 */
  function deco() { $$('.sh').forEach(function (el) { var e = el.querySelector('.sh-en'); if (e) el.setAttribute('data-wm', e.textContent.trim()); }); }
  function fillFrames() {
    $$('[data-frame]').forEach(function (el) { var a = el.getAttribute('data-frame').split('|'), m = /^img:(.+)$/.exec(a[0]); el.innerHTML = frame(m ? m[1] : '', a[1], a[2]); });
  }

  /* ---------- 資料查詢 ---------- */
  var tourById = function (id) { return GZ.tours.filter(function (t) { return t.id === Number(id); })[0]; };
  var regionOf = function (key) { return GZ.regions.filter(function (r) { return r.key === key; })[0]; };
  /* 分區：地區與線別中間的那一層（歐洲 › 南歐 › 義大利）。地區沒有設分區時，就維持兩層 */
  function lineArea(r, l) { return (r.areas || []).filter(function (a) { return a.key === l.area; })[0] || null; }
  var lineOf = function (key) { var out = null; GZ.regions.forEach(function (r) { r.lines.forEach(function (l) { if (l.key === key) out = { region: r, line: l, area: lineArea(r, l) }; }); }); return out; };
  var areaOf = function (key) { var out = null; GZ.regions.forEach(function (r) { (r.areas || []).forEach(function (a) { if (a.key === key) out = { region: r, area: a, lines: r.lines.filter(function (l) { return l.area === a.key; }) }; }); }); return out; };
  function areaGroups(r) {
    if (!r.areas || !r.areas.length) return [{ area: null, lines: r.lines }];
    var gs = r.areas.map(function (a) { return { area: a, lines: r.lines.filter(function (l) { return l.area === a.key; }) }; }).filter(function (g) { return g.lines.length; });
    var rest = r.lines.filter(function (l) { return !lineArea(r, l); });
    if (rest.length) gs.push({ area: null, lines: rest });
    return gs;
  }
  function crumbTo(l) { return '<a href="#home">首頁</a> › <a href="#r-' + l.region.key + '">' + esc(l.region.name) + '</a> › ' + (l.area ? '<a href="#a-' + l.area.key + '">' + esc(l.area.name) + '</a> › ' : ''); }
  var seriesOf = function (key) { return GZ.series.filter(function (s) { return s.key === key; })[0]; };
  var code = function (t) { return 'SH' + t.id; };
  var groupNo = function (t, d) { return code(t) + '-' + d.date.replace(/-/g, '').slice(2); };
  var daysText = function (t) { return t.daysText || t.days + ' 天'; };
  var deps = function (t) { return t.departures || []; };
  var minPrice = function (t) { return deps(t).reduce(function (m, d) { return m === null || d.price < m ? d.price : m; }, null); };
  var bookable = function () { return GZ.tours.filter(function (t) { return deps(t).length; }); };
  var canBook = function (d) { return d.status !== 'full'; };
  var STATUS = { go: ['已成團', 'st-go'], open: ['報名收訂中', 'st-open'], few: ['即將額滿', 'st-few'], plan: ['預排團期', 'st-plan'], wait: ['候補', 'st-wait'], full: ['額滿', 'st-full'] };
  var BOOK_TEXT = { wait: '候補', plan: '登記' };

  /* ---------- 資料層 ----------
     BUILTIN：data.js 的內建資料。RAW：目前使用的原始資料——後台資料庫有資料就用資料庫的，沒有就用內建的。
     applyData() 把 RAW 整理成前台用的 GZ.regions／GZ.series／GZ.tours／GZ.campaigns（只留上架中的）。 */
  var BUILTIN = { tours: GZ.tours, regions: GZ.regions, series: GZ.series, campaigns: GZ.campaigns, seasons: GZ.seasons };
  var RAW = { tours: BUILTIN.tours, regions: BUILTIN.regions, series: BUILTIN.series, campaigns: BUILTIN.campaigns, seasons: BUILTIN.seasons };
  function normRegion(r) {
    return { key: str(r.key), name: str(r.name) || '未命名地區', en: str(r.en), img: str(r.img) || (str(r.shot) ? '' : 'canyon.jpg'), shot: str(r.shot), intro: str(r.intro), show: r.show !== false,
      areas: (Array.isArray(r.areas) ? r.areas : []).filter(function (a) { return a && keyOk(a.key); }).map(function (a) { return { key: str(a.key), name: str(a.name) || '未命名分區', en: str(a.en) }; }),
      lines: (Array.isArray(r.lines) ? r.lines : []).filter(function (l) { return l && keyOk(l.key); }).map(function (l) { return { key: str(l.key), name: str(l.name) || '未命名線別', en: str(l.en), img: str(l.img), shot: str(l.shot), area: str(l.area) }; }) };
  }
  function normSeries(x) { var name = str(x.name) || '未命名產品線'; return { key: str(x.key), kind: x.kind === 'theme' ? 'theme' : 'line', name: name, short: str(x.short) || name, img: str(x.img) || 'canyon.jpg', color: safeColor(x.color), tagline: str(x.tagline), desc: str(x.desc) }; }
  function normSlide(c) { return { img: str(c.img) || 'canyon.jpg', kicker: str(c.kicker), title: str(c.title), text: str(c.text), href: safeHref(c.href), cta: str(c.cta) || '看行程', show: c.show !== false, sale: !!c.sale }; }
  var MD = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
  function normSeason(x) {
    var lunar = x.type === 'lunar' && LUNAR[x.fest], n = function (v, d) { return isFinite(Number(v)) && v !== '' && v !== null ? Math.round(Number(v)) : d; }, m = function (v, d) { return MD.test(str(v)) ? str(v) : d; };
    return { key: str(x.key), name: str(x.name) || '未命名檔期', on: x.on !== false, type: lunar ? 'lunar' : 'fixed', fest: lunar ? x.fest : '',
      t1: lunar ? n(x.t1, -3) : m(x.t1, '01-01'), t2: lunar ? n(x.t2, 2) : m(x.t2, '01-07'), s1: lunar ? n(x.s1, -21) : m(x.s1, m(x.t1, '01-01')), s2: lunar ? n(x.s2, 2) : m(x.s2, m(x.t2, '01-07')),
      effect: ['snow', 'confetti', 'petal'].indexOf(x.effect) > -1 ? x.effect : '', color: safeColor(x.color), saleLabel: str(x.saleLabel) || '特價團快訊', img: str(x.img) || 'canyon.jpg',
      kicker: str(x.kicker), title: str(x.title) || str(x.name), text: str(x.text), cta: str(x.cta) || '看出團情報' };
  }
  function normTour(x) {
    var t = { id: Number(x.id), region: str(x.region), line: str(x.line), days: Math.max(1, Math.round(Number(x.days)) || 1), daysText: str(x.daysText), airline: str(x.airline) || '依團期確認',
      img: str(x.img) || 'canyon.jpg', title: str(x.title) || '未命名行程', lead: str(x.lead), note: str(x.note), deposit: Math.max(0, Number(x.deposit) || 0),
      order: Number(x.order) || 9999, published: x.published !== false, sample: !!x.sample, demoItinerary: !!x.demoItinerary,
      handbook: /^https:\/\//.test(str(x.handbook)) ? str(x.handbook) : '', src: /^https:\/\//.test(str(x.src)) ? str(x.src) : '' };
    t.card = str(x.card) || t.img;
    t.series = (Array.isArray(x.series) ? x.series : []).map(str);
    t.points = (Array.isArray(x.points) ? x.points : []).map(str).filter(Boolean);
    t.docs = (Array.isArray(x.docs) ? x.docs : []).map(function (d) { return Array.isArray(d) ? [str(d[0]), str(d[1])] : [str(d && d.name), str(d && d.url)]; }).filter(function (d) { return d[0] && /^https:\/\//.test(d[1]); });
    t.itinerary = Array.isArray(x.itinerary) && x.itinerary.length ? x.itinerary.map(function (d) { d = d || {}; var m = Array.isArray(d.meals) ? d.meals : []; var o = { city: str(d.city), title: str(d.title), text: str(d.text), meals: [str(m[0]), str(m[1]), str(m[2])], hotel: str(d.hotel) }; if (str(d.shot)) o.shot = str(d.shot); if (str(d.photo)) o.photo = str(d.photo); return o; }) : null;
    t.departures = (Array.isArray(x.departures) ? x.departures : []).filter(function (d) { return d && /^\d{4}-\d{2}-\d{2}$/.test(str(d.date)) && Number(d.price) > 0; }).map(function (d) {
      var price = Number(d.price), was = Number(d.was);
      return { date: d.date, price: price, total: Math.max(0, Number(d.total) || 0), avail: Math.max(0, Number(d.avail) || 0), status: STATUS[d.status] ? d.status : 'open', was: was > price ? was : null };
    }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return t;
  }
  function applyData() {
    var all = RAW.regions.filter(function (r) { return r && keyOk(r.key); }).map(normRegion), lineRegion = {}, shown = {};
    all.forEach(function (r) { r.lines.forEach(function (l) { lineRegion[l.key] = r; }); });
    GZ.regionsAll = all; GZ.regions = all.filter(function (r) { return r.show; });
    GZ.regions.forEach(function (r) { r.lines.forEach(function (l) { shown[l.key] = 1; }); });
    GZ.series = RAW.series.filter(function (x) { return x && keyOk(x.key); }).map(normSeries);
    GZ.seasonsAll = RAW.seasons.filter(function (x) { return x && keyOk(x.key); }).map(normSeason); GZ.seasons = GZ.seasonsAll.filter(function (x) { return x.on; });
    var sk = {}; GZ.series.forEach(function (x) { sk[x.key] = 1; });
    GZ.toursAll = RAW.tours.filter(function (x) { return x && Number(x.id) > 0; }).map(normTour).sort(function (a, b) { return a.order - b.order || a.id - b.id; });
    GZ.toursAll.forEach(function (t) { if (lineRegion[t.line]) t.region = lineRegion[t.line].key; t.series = t.series.filter(function (k) { return sk[k]; }); });
    GZ.tours = GZ.toursAll.filter(function (t) { return t.published && shown[t.line]; });
    var m;
    GZ.campaigns = RAW.campaigns.filter(Boolean).map(normSlide).filter(function (c) {
      if (!c.show) return false;
      if ((m = /^#tour-(\d+)$/.exec(c.href))) return !!tourById(m[1]);
      if ((m = /^#r-(.+)$/.exec(c.href))) return !!regionOf(m[1]);
      if ((m = /^#l-(.+)$/.exec(c.href))) return !!lineOf(m[1]);
      if ((m = /^#s-(.+)$/.exec(c.href))) return !!seriesOf(m[1]);
      return true;
    });
    if (!GZ.campaigns.length) GZ.campaigns = [normSlide({ img: 'canyon.jpg', kicker: 'HELLO BEAUTIFUL WORLD', title: '世界很美　一起開心出發', text: '', href: '#tours', cta: '找到下一段旅程' })];
  }

  /* ---------- 狀態（重新發布時由 claude.hot 帶回） ---------- */
  var F0 = { region: '', area: '', line: '', series: '', month: '', days: '', q: '', open: false, go: false, sort: 'date' };
  var S = {
    sel: {},
    f: JSON.parse(JSON.stringify(F0)),
    db: { region: '', line: '', month: '', status: '', q: '', sale: false, season: '' },
    season: 'auto',
    homeTab: 'all',
    fav: [], member: null, mtab: 'home',
    caseFilter: { year: 'all', cat: 'all', q: '' },
    bk: { tour: 141, date: '', pax: 2, room: '兩人一室', name: '', phone: '', email: '', line: '', note: '', extend: '', honey: false, ref: '', refcode: '', amount: 'deposit', method: 'card', inst: '1', agree: false, done: null },
    inq: { type: '行程諮詢', trip: '', date: '', pax: '', name: '', contact: '', note: '' }
  };
  function merge(into, from) {
    Object.keys(from || {}).forEach(function (k) {
      if (!(k in into)) return;
      if (into[k] && typeof into[k] === 'object' && !Array.isArray(into[k]) && from[k] && typeof from[k] === 'object') merge(into[k], from[k]);
      else into[k] = from[k];
    });
  }
  function resetF(over) { S.f = JSON.parse(JSON.stringify(F0)); Object.keys(over || {}).forEach(function (k) { S.f[k] = over[k]; }); }

  /* ---------- 日期 ---------- */
  var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  var WK = ['日', '一', '二', '三', '四', '五', '六'];
  function parts(iso) { var a = iso.split('-').map(Number); var d = new Date(a[0], a[1] - 1, a[2]); return { y: a[0], m: a[1], d: a[2], w: WK[d.getDay()] }; }
  function slash(iso) { var p = parts(iso); return p.y + '/' + pad(p.m) + '/' + pad(p.d); }
  function md(iso) { var p = parts(iso); return pad(p.m) + '/' + pad(p.d); }
  function addDays(iso, n) { var p = parts(iso); var d = new Date(p.y, p.m - 1, p.d + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function depOf(t, iso) { return deps(t).filter(function (d) { return d.date === iso; })[0]; }
  function firstOpen(t) { var d = deps(t).filter(canBook)[0]; return d ? d.date : ''; }
  function selected(t) { var d = depOf(t, S.sel[t.id]); return d && canBook(d) ? d.date : firstOpen(t); }
  function allMonths() { var m = {}; GZ.tours.forEach(function (t) { deps(t).forEach(function (d) { m[d.date.slice(0, 7)] = 1; }); }); return Object.keys(m).sort(); }
  function monthOptions(cur) { return '<option value="">不限月份</option>' + allMonths().map(function (m) { return '<option value="' + m + '"' + (m === cur ? ' selected' : '') + '>' + m.slice(0, 4) + ' 年 ' + Number(m.slice(5)) + ' 月</option>'; }).join(''); }

  /* ---------- 節慶檔期：日期每年自動計算 ----------
     農曆節日用下面的對照表（官方日期）；表上沒有的年份才用瀏覽器的農曆換算。 */
  var LUNAR = {
    spring: { md: ['1', '1'], d: { 2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03', 2031: '01-23', 2032: '02-11', 2033: '01-31', 2034: '02-19', 2035: '02-08' } },
    dragon: { md: ['5', '5'], d: { 2026: '06-19', 2027: '06-09', 2028: '05-28', 2029: '06-16', 2030: '06-05', 2031: '06-24', 2032: '06-12', 2033: '06-01', 2034: '06-20', 2035: '06-10' } },
    moon: { md: ['8', '15'], d: { 2026: '09-25', 2027: '09-15', 2028: '10-03', 2029: '09-22', 2030: '09-12', 2031: '10-01', 2032: '09-19', 2033: '09-08', 2034: '09-27', 2035: '09-16' } }
  };
  function lunarDay(fest, y) {
    var L = LUNAR[fest]; if (!L) return null;
    if (!(y in L.d)) {
      L.d[y] = '';
      try {
        var f = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric' });
        for (var d = new Date(y, 0, 1, 12); d.getFullYear() === y && !L.d[y]; d.setDate(d.getDate() + 1)) {
          var p = {}; f.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
          if (p.month === L.md[0] && p.day === L.md[1]) L.d[y] = pad(d.getMonth() + 1) + '-' + pad(d.getDate());
        }
      } catch (e) { L.d[y] = ''; }
    }
    return L.d[y] ? y + '-' + L.d[y] : null;
  }
  /* 某個檔期在 y 年那一次的期間。which：t 出發期間｜s 首頁版面期間 */
  function seasonRange(se, which, y) {
    var a = se[which + '1'], b = se[which + '2'];
    if (se.type === 'lunar') { var base = lunarDay(se.fest, y); return base ? [addDays(base, a), addDays(base, b)] : null; }
    return [y + '-' + a, (b < a ? y + 1 : y) + '-' + b];
  }
  function inSeason(se, which, iso) {
    var y = Number(iso.slice(0, 4));
    return [y - 1, y, y + 1].some(function (k) { var r = seasonRange(se, which, k); return r && iso >= r[0] && iso <= r[1]; });
  }
  function todayIso() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  /* 下一次（或正在進行的這一次）期間 */
  function seasonNext(se, which) {
    var t = todayIso(), y = Number(t.slice(0, 4)), out = null;
    [y - 1, y, y + 1, y + 2].forEach(function (k) { var r = seasonRange(se, which, k); if (!out && r && r[1] >= t) out = r; });
    return out;
  }
  var seasonOf = function (key) { return GZ.seasons.filter(function (x) { return x.key === key; })[0]; };
  /* 檔期橫幅：這個檔期有團才把按鈕帶到出團情報表的該檔期；還沒排團就帶到完整的出團情報表 */
  function seasonSlide(se) { var has = allRows().some(function (r) { return inSeason(se, 't', r.d.date); }); return { img: se.img, kicker: se.kicker, title: se.title, text: se.text, href: '#departures', cta: has ? se.cta : '看出團情報', season: has ? se.key : '' }; }
  var DB0 = function (over) { var f = { region: '', line: '', month: '', status: '', q: '', sale: false, season: '' }; Object.keys(over || {}).forEach(function (k) { f[k] = over[k]; }); return f; };

  /* ---------- 小工具 ---------- */
  var toastTimer;
  function toast(msg) { var el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600); }
  function copy(text, okMsg) {
    try { navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, function () { toast('無法自動複製，請手動選取文字'); }); }
    catch (e) { toast('無法自動複製，請手動選取文字'); }
  }
  function setLinks() { $$('[data-link]').forEach(function (a) { var u = GZ.links[a.getAttribute('data-link')]; if (u) a.href = u; }); }
  function badges(t, linked) {
    return t.series.map(function (k) { var s = seriesOf(k); return linked ? '<a class="badge" style="--c:' + s.color + '" href="#s-' + s.key + '">' + esc(s.short) + '</a>' : '<span class="badge" style="--c:' + s.color + '">' + esc(s.short) + '</span>'; }).join('') + (t.sample ? '<span class="badge badge-sample">範例行程</span>' : '');
  }
  function priceCell(d) { return (d.was ? '<s class="was">' + money(d.was) + '</s>' : '') + money(d.price); }
  function hasSale(t) { return deps(t).some(function (d) { return d.was && canBook(d); }); }
  function pathText(t) { var l = lineOf(t.line); return esc(l.region.name) + ' › ' + (l.area ? esc(l.area.name) + ' › ' : '') + esc(l.line.name); }
  function saleTag(t) { return hasSale(t) ? '<span class="card-sale">特價</span>' : ''; }
  function priceHtml(t, noTag) { var p = minPrice(t), m = magOf(t); return p === null ? (m && m.plan ? '<span class="price"><i>' + esc(m.plan.label) + ' NT$</i>' + Number(m.plan.n).toLocaleString('en-US') + '<small>起／人</small></span>' : '<span class="price ask">' + (m && m.priceText ? esc(m.priceText) : '團期・費用洽詢') + '</span>') : (hasSale(t) && !noTag ? '<span class="sale-tag">特價</span>' : '') + '<span class="price"><i>NT$</i>' + Number(p).toLocaleString('en-US') + '<small>起／人</small></span>'; }
  function dateChips(t, n) {
    var list = deps(t).filter(canBook).slice(0, n);
    return list.length ? '<span class="chips-d">' + list.map(function (d) { return '<a class="chip-d ' + STATUS[d.status][1] + '" href="#tour-' + t.id + '" data-pickdate="' + t.id + '|' + d.date + '" title="' + STATUS[d.status][0] + '">' + md(d.date) + '（' + parts(d.date).w + '）</a>'; }).join('') + (deps(t).length > n ? '<span class="chip-more">共 ' + deps(t).length + ' 個團期</span>' : '') + '</span>' : '';
  }

  /* ---------- 主選單：歐洲／美洲／亞洲／主題旅遊，各自展開一整片選單 ---------- */
  function miniCard(t) { return '<a class="mini" href="#tour-' + t.id + '"><span class="mini-img">' + frame(t.card, t.title, '800×600') + '</span><span class="mini-copy"><b>' + esc(t.title) + '</b><small>' + daysText(t) + (minPrice(t) !== null ? '・' + money(minPrice(t)) + ' 起' : '・' + (magOf(t) && magOf(t).plan ? esc(magOf(t).plan.label) + ' ' + money(magOf(t).plan.n) + ' 起' : magOf(t) && magOf(t).priceText ? esc(magOf(t).priceText) : '洽詢')) + '</small></span></a>'; }
  function megaItem(label, head, links, feat) {
    return '<li class="has-mega"><button type="button" class="nav-btn" aria-expanded="false">' + label + '</button><div class="mega"><div class="mega-in">' + head + '<ul class="mega-lines' + (links.indexOf('mega-grp') > -1 ? ' has-areas' : '') + '">' + links + '</ul><div class="mega-feat">' + feat + '</div></div></div></li>';
  }
  function renderNav() {
    var html = GZ.regions.map(function (r) {
      var tours = GZ.tours.filter(function (t) { return t.region === r.key; });
      return megaItem(esc(r.name),
        '<div class="mega-head"><p class="mega-en">' + esc(r.en) + '</p><p class="mega-name">' + esc(r.name) + '</p><p class="mega-intro">' + esc(r.intro) + '</p><a class="more" href="#r-' + r.key + '">' + esc(r.name) + '全部行程</a></div>',
        (function () {
          var li = function (l) { var n = tours.filter(function (t) { return t.line === l.key; }).length; return '<li><a href="#l-' + l.key + '"><b>' + esc(l.name) + '</b><small>' + (n ? n + ' 條行程' : '規劃中') + '</small></a></li>'; };
          if (!r.areas.length) return r.lines.map(li).join('');
          return areaGroups(r).map(function (g) { return '<li class="mega-grp">' + (g.area ? '<a class="mega-area" href="#a-' + g.area.key + '"><b>' + esc(g.area.name) + '</b><small>' + esc(g.area.en) + '</small></a>' : '<span class="mega-area"><b>其他</b></span>') + '<ul>' + g.lines.map(li).join('') + '</ul></li>'; }).join('');
        })(),
        tours.slice(0, 2).map(miniCard).join(''));
    }).join('');
    html += megaItem('主題旅遊',
      '<div class="mega-head"><p class="mega-en">THEMES</p><p class="mega-name">主題旅遊・產品線</p><p class="mega-intro">同一條行程可以同時屬於地區與主題，從哪裡找都找得到。</p><a class="more" href="#themes">主題旅遊總覽</a></div>',
      GZ.series.map(function (x) { var n = GZ.tours.filter(function (t) { return t.series.indexOf(x.key) > -1; }).length; return '<li><a href="#s-' + x.key + '"><b>' + esc(x.name) + '</b><small>' + (n ? n + ' 條行程' : '歡迎洽詢') + '</small></a></li>'; }).join(''),
      GZ.tours.filter(function (t) { return t.series.length; }).slice(0, 2).map(miniCard).join(''));
    html += '<li><a class="nav-link" href="#departures">出團情報</a></li><li><a class="nav-link" href="#custom">客製包團</a></li><li><a class="nav-link" href="#tenders">招標網</a></li>' +
      '<li class="nav-m"><a class="nav-link" href="#flights">機票</a></li><li class="nav-m"><a class="nav-link" href="#member">會員中心</a></li><li class="nav-m"><a class="nav-link" href="#extend">延回續玩</a></li><li class="nav-m"><a class="nav-link" href="#encore">安可幣</a></li><li class="nav-m"><a class="nav-link" href="#contact">聯絡我們</a></li>' +
      '<li class="nav-m nav-cta"><a class="btn btn-red btn-block" href="#booking">線上報名</a><a class="btn btn-line btn-block" href="' + esc(GZ.links.line) + '" target="_blank" rel="noopener">LINE 諮詢</a></li>';
    $('#mainnav-list').innerHTML = html;
    var fine = window.matchMedia('(hover: hover) and (min-width: 1101px)');
    $$('#mainnav-list .has-mega').forEach(function (li) {
      var btn = $('.nav-btn', li);
      function set(on) { li.classList.toggle('open', on); btn.setAttribute('aria-expanded', String(on)); }
      btn.addEventListener('click', function () { var on = !li.classList.contains('open'); closeMega(); set(on); });
      li.addEventListener('mouseenter', function () { if (fine.matches) { closeMega(); set(true); } });
      li.addEventListener('mouseleave', function () { if (fine.matches) set(false); });
    });
  }
  function closeMega() { $$('#mainnav-list .has-mega.open').forEach(function (li) { li.classList.remove('open'); $('.nav-btn', li).setAttribute('aria-expanded', 'false'); }); }
  function closeNav() { document.documentElement.classList.remove('nav-open'); $('#mainnav').classList.remove('open'); $('#nav-toggle').setAttribute('aria-expanded', 'false'); $('#quick').hidden = true; $('#hd-search-btn').setAttribute('aria-expanded', 'false'); }

  /* ---------- 社群：連結寫在 data.js 的 links；還沒有網址的（例如 TikTok）會顯示「即將開通」 ---------- */
  var SOCIAL = [
    ['lineOA', 'LINE 官方帳號', '@109lwjgg', '加好友，新團與特價先收到', 'line'],
    ['line', 'LINE 諮詢', '專員一對一', '直接和專員討論旅程', 'line'],
    ['instagram', 'Instagram', '@shtravel.1980', '旅途照片與限時動態', 'ig'],
    ['threads', 'Threads', '@shtravel.1980', '路上的短文', 'threads'],
    ['youtube', 'YouTube', '歐洲大叔 Uncle B', '國家篇長片與 Shorts', 'yt'],
    ['tiktok', 'TikTok', '帳號準備中', '旅途短影音', 'tiktok'],
    ['facebook', 'Facebook', '格緻旅行社', '行程提案與旅遊動態', 'fb']
  ];
  function renderSocial() {
    $$('[data-social]').forEach(function (el) {
      el.innerHTML = SOCIAL.map(function (x) {
        var u = GZ.links[x[0]], inner = '<span class="social-ic">' + IC[x[4]] + '</span><span class="s-name">' + x[1] + '</span><b>' + x[2] + '</b><small>' + (u ? x[3] : '即將開通') + '</small>';
        return u ? '<a class="social" href="' + esc(u) + '" target="_blank" rel="noopener">' + inner + '</a>' : '<span class="social is-soon">' + inner + '</span>';
      }).join('');
    });
    $$('[data-social-icons]').forEach(function (el) {
      el.innerHTML = SOCIAL.filter(function (x) { return x[0] !== 'line'; }).map(function (x) {
        var u = GZ.links[x[0]];
        return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener" aria-label="' + x[1] + '" title="' + x[1] + '">' + IC[x[4]] + '</a>' : '<span class="is-soon" title="' + x[1] + '（即將開通）">' + IC[x[4]] + '<b class="sr">' + x[1] + '（即將開通）</b></span>';
      }).join('');
    });
  }

  /* ---------- 付款方式標誌：單色字標；正式上線時換成金流商提供的官方標誌 ---------- */
  var PAY = [
    ['visa', 'Visa', '<b>VISA</b>'], ['mc', 'Mastercard', '<i></i><i></i><b>mastercard</b>'], ['jcb', 'JCB', '<b>J</b><b>C</b><b>B</b>'],
    ['linepay', 'LINE Pay', '<i>LINE</i><b>Pay</b>'], ['applepay', 'Apple Pay', '<b>Apple Pay</b>'], ['gpay', 'Google Pay', '<i>G</i><b>Pay</b>'], ['atm', '網路 ATM／虛擬帳號', '<b>ATM</b><small>轉帳</small>']
  ];
  function renderPay() { $$('[data-paylogos]').forEach(function (el) { el.innerHTML = PAY.map(function (p) { return '<li class="pl pl-' + p[0] + '" aria-label="' + p[1] + '" title="' + p[1] + '"><span aria-hidden="true">' + p[2] + '</span></li>'; }).join(''); }); }

  /* ---------- 收藏：按愛心收藏行程，會員中心「我的收藏」看得到（設計稿：只記在這次瀏覽） ---------- */
  function isFav(id) { return S.fav.indexOf(Number(id)) > -1; }
  function favBtn(t, cls) { var on = isFav(t.id); return '<button type="button" class="fav' + (cls ? ' ' + cls : '') + (on ? ' is-on' : '') + '" data-fav="' + t.id + '" aria-pressed="' + on + '" aria-label="收藏：' + esc(t.title) + '">' + IC.heart + '</button>'; }
  function paintFav() {
    var n = S.fav.filter(function (id) { return tourById(id); }).length;
    ['#fav-n', '#fav-n2'].forEach(function (q) { var el = $(q); el.textContent = n; el.hidden = !n; });
    $$('[data-fav]').forEach(function (b) { var on = isFav(b.getAttribute('data-fav')); b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
  }
  function toggleFav(id) {
    id = Number(id); var i = S.fav.indexOf(id), t = tourById(id);
    if (i > -1) S.fav.splice(i, 1); else S.fav.push(id);
    paintFav(); toast(i > -1 ? '已取消收藏' : '已收藏' + (t ? '「' + t.title + '」' : '') + '，在會員中心的「我的收藏」可以看到');
    if (document.documentElement.getAttribute('data-view') === 'member') renderMember();
  }

  /* ---------- 行程卡（格狀）與行程列（列表頁，一條行程一大列、左右交錯） ---------- */
  function lineEn(t) { var l = lineOf(t.line); return esc(l.line.en || l.region.en); }
  function card(t) {
    var nd = deps(t).filter(canBook)[0];
    return '<article class="card"><a class="card-img" href="#tour-' + t.id + '" tabindex="-1" aria-hidden="true">' + frame(t.card, t.title, '1200×1500 直式') + '<span class="card-days">' + daysText(t) + '</span>' + saleTag(t) + earlyRibbon(t) + '</a>' + favBtn(t) +
      '<div class="card-body"><p class="card-meta"><span>' + lineEn(t) + '</span>' + badges(t) + '</p><h3 class="card-title"><a href="#tour-' + t.id + '">' + esc(t.title) + '</a></h3>' +
      '<p class="card-lead">' + esc(t.points.slice(0, 2).join('・')) + '</p>' +
      '<p class="card-foot">' + priceHtml(t, true) + '<span class="card-next">' + (nd ? md(nd.date) + '（' + parts(nd.date).w + '）出發' : '歡迎洽詢') + '</span></p></div></article>';
  }
  function row(t) {
    return '<article class="ed"><a class="ed-img" href="#tour-' + t.id + '" tabindex="-1" aria-hidden="true">' + frame(t.img || t.card, t.title, '1600×1100 橫式') + '<span class="card-days">' + daysText(t) + '</span>' + earlyRibbon(t) + '</a>' +
      '<div class="ed-body"><p class="ed-kick"><span>' + lineEn(t) + '</span><i class="num">' + code(t) + '</i>' + favBtn(t, 'on-light') + '</p>' +
      '<h3><a href="#tour-' + t.id + '">' + esc(t.title) + '</a></h3><p class="ed-lead">' + esc(t.lead) + '</p>' +
      '<ul class="ed-pts">' + t.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
      '<p class="ed-meta"><span>' + daysText(t) + '</span><span>' + esc(t.airline) + '</span>' + badges(t, true) + '</p>' +
      (deps(t).length ? '<div class="ed-dates"><span class="ed-lab">近期出發</span>' + dateChips(t, 4) + '</div>' : '') +
      '<div class="ed-foot">' + priceHtml(t) + '<a class="btn btn-primary" href="#tour-' + t.id + '">' + (deps(t).length ? '看行程與團期' : '看行程') + '</a></div></div></article>';
  }

  /* ---------- 出團日期卷軸 ---------- */
  function showPicked() { var tr = $('#tour-root .dates-track'), on = tr && $('.ticket.is-on', tr); if (on && tr.clientWidth) tr.scrollLeft += on.getBoundingClientRect().left - tr.getBoundingClientRect().left - 8; }
  function renderDates(el) {
    var t = tourById(el.getAttribute('data-dates')); if (!t || !deps(t).length) { el.innerHTML = ''; return; }
    var cur = selected(t);
    var tickets = deps(t).map(function (d) {
      var p = parts(d.date), st = STATUS[d.status], full = !canBook(d);
      var seats = full ? '已無機位' : d.status === 'wait' ? '開放候補登記' : d.status === 'plan' ? '達成團人數後出發' : '可售 ' + d.avail + '／' + d.total;
      return '<button type="button" class="ticket ' + st[1] + (d.date === cur ? ' is-on' : '') + '" data-date="' + d.date + '"' + (full ? ' disabled' : '') + ' aria-pressed="' + (d.date === cur) + '">' +
        '<span class="tk-top"><span class="tk-mon">' + MON[p.m - 1] + '</span><span class="tk-year">' + p.y + '</span></span><span class="tk-day">' + pad(p.d) + '</span><span class="tk-wk">星期' + p.w + '出發</span>' +
        '<span class="tk-cut" aria-hidden="true"></span><span class="tk-price">' + priceCell(d) + '</span><span class="tk-st">' + st[0] + '</span><span class="tk-seats">' + seats + '</span></button>';
    }).join('');
    el.innerHTML = '<div class="dates-head"><p class="dates-hint">左右滑動，點選想出發的日期</p><div class="dates-ctl">' +
      '<button type="button" class="arrow" data-dir="-1" aria-label="往前看出團日期">←</button><button type="button" class="arrow" data-dir="1" aria-label="往後看出團日期">→</button></div></div>' +
      '<div class="dates-track" tabindex="0" aria-label="' + esc(t.title) + ' 出團日期，可左右捲動">' + tickets + '</div>';
    var track = $('.dates-track', el);
    function move(dir) { track.scrollTo({ left: track.scrollLeft + dir * Math.max(180, track.clientWidth * 0.8), behavior: 'smooth' }); }
    $$('.arrow', el).forEach(function (b) { b.addEventListener('click', function () { move(Number(b.getAttribute('data-dir'))); }); });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); move(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); } });
    showPicked();
    var keep = track.scrollLeft;
    $$('.ticket', el).forEach(function (b) { b.addEventListener('click', function () { keep = track.scrollLeft; selectDate(t, b.getAttribute('data-date'), keep); }); });
  }
  function selectDate(t, iso, keepScroll) {
    S.sel[t.id] = iso;
    var el = $('#tour-root .dates'); if (el) { renderDates(el); if (keepScroll != null) $('.dates-track', el).scrollLeft = keepScroll; }
    renderGroupTable(t); renderBuybox(t);
  }

  /* ---------- 行程內頁 ---------- */
  var NOTES = [
    ['團期與報價', '告知預計出發日期、旅遊人數與房型需求，專員將協助確認行程、航班、費用及名額。'],
    ['費用包含與不包含', '各路線安排不同，機票、稅金、餐食、門票、小費及自費項目請依最新報價與契約確認。'],
    ['行程與文件', '報名前確認護照效期與目的地入境需求；詳細每日行程、住宿與交通依最終確認資料為準。']
  ];
  function renderGroupTable(t) {
    var el = $('#group-table'); if (!el) return; var cur = selected(t);
    el.innerHTML = '<thead><tr><th>團號</th><th>出發</th><th>回程</th><th class="r">售價／人</th><th class="r">可售／總機位</th><th>狀態</th><th><span class="sr">選擇</span></th></tr></thead><tbody>' + deps(t).map(function (d) {
      var st = STATUS[d.status];
      return '<tr class="' + (d.date === cur ? 'is-on' : '') + '"><td class="num">' + groupNo(t, d) + '</td><td class="b-date"><b>' + slash(d.date) + '</b>（' + parts(d.date).w + '）</td><td>' + slash(addDays(d.date, t.days - 1)) + '</td><td class="r num">' + priceCell(d) + '</td><td class="r num">' + d.avail + '／' + d.total + '</td><td><span class="pill ' + st[1] + '">' + st[0] + '</span></td>' +
        '<td>' + (canBook(d) ? '<button type="button" class="link-btn" data-pick="' + d.date + '">' + (d.date === cur ? '已選擇' : '選這團') + '</button>' : '<span class="muted">—</span>') + '</td></tr>';
    }).join('') + '</tbody>';
    $$('[data-pick]', el).forEach(function (b) { b.addEventListener('click', function () { selectDate(t, b.getAttribute('data-pick')); }); });
  }
  /* ---------- 早鳥優惠：出發前幾天以前付訂，兩人同行的第二人減多少（級距在 js/data.js 的 GZ.early） ---------- */
  function daysTo(iso) { var a = parts(todayIso()), b = parts(iso); return Math.round((new Date(b.y, b.m - 1, b.d) - new Date(a.y, a.m - 1, a.d)) / 864e5); }
  function earlyTour(t) { var e = GZ.early; return !!(e && e.tiers && t && e.regions.indexOf(t.region) > -1); }
  function earlyFirst(t, d) { var e = GZ.early; return (e && e.first || []).filter(function (x) { return t && d && x.tour === t.id && x.date === d.date; })[0] || null; }
  function earlyFor(t, d) {
    if (!earlyTour(t) || !d || d.was || !canBook(d)) return null;
    var left = daysTo(d.date), hit = GZ.early.tiers.filter(function (x) { return left >= x[0]; })[0], fi = left >= 0 ? earlyFirst(t, d) : null;
    if (!hit && !fi) return null;
    return { days: hit ? hit[0] : 0, tier: hit ? hit[1] : 0, until: hit ? addDays(d.date, -hit[0]) : '', first: fi, off: fi ? fi.off : hit[1] };
  }
  function earlyOff(ea, pax) { var n = Math.floor(pax / 2), a; if (!ea) return 0; if (!ea.first) return n * ea.off; a = Math.min(n, ea.first.pairs); return a * ea.first.off + (n - a) * ea.tier; }
  function earlyLine() { return GZ.early.tiers.map(function (x) { return '出發前 ' + x[0] + ' 天 ' + money(x[1]); }).join('／'); }
  var EARLY_RULES = '以訂金入帳日計算；每兩位同行旅客減一次（第 2、4、6 位），一人報名不適用；特價團不適用；可以和安可幣一起用';
  function commas(n) { return Number(n).toLocaleString('en-US'); }
  function earlyBest(t) { var best = null; if (!earlyTour(t)) return null; deps(t).forEach(function (d) { var e = earlyFor(t, d); if (e && (!best || e.off > best.off)) { best = e; best.d = d; } }); return best; }
  function earlyRibbon(t) { var e = earlyBest(t); return e ? '<span class="eb-rib"><em>' + (e.first ? esc(e.first.name) : '早鳥優惠') + '</em>第二人最高省 <b class="num">' + money(e.off) + '</b></span>' : ''; }
  function earlyHtml(t, d) {
    if (!earlyTour(t)) return '';
    var T = GZ.early.tiers, n = T.length;
    var kick = '<p class="eh-k"><b>早鳥優惠</b><span>歐洲系列全線統一</span>' + (d ? '<i>' + md(d.date) + '（' + parts(d.date).w + '）出發這一團</i>' : '') + '</p>';
    var fine = '<p class="early-fine">' + EARLY_RULES + '</p>';
    var steps = function (now, left, date) {
      return '<ol class="early-t" style="--n:' + n + '">' + T.map(function (x, i) {
        var cls = now && now.days === x[0] ? (now.first ? 'is-next' : 'is-on') : date && left < x[0] ? 'is-past' : '';
        return '<li class="' + cls + '" style="--k:' + (n - i) + '"><i>出發前 ' + x[0] + ' 天</i><b class="num">' + money(x[1]) + '</b><span>' + (!date ? '以前付訂' : left < x[0] ? '已截止' : md(addDays(date, -x[0])) + ' 前付訂') + '</span></li>';
      }).join('') + '</ol>';
    };
    var big = function (off, pre) { return '<p class="eh-big"><span>兩人同行</span>第二人現省</p><p class="eh-num"><small>' + pre + 'NT$</small><b class="num" data-count="' + off + '">' + commas(off) + '</b></p>'; };
    if (!d) return '<div class="early">' + kick + '<div class="eh-top">' + big(T[0][1], '最高 ') + '</div>' + steps(null, 0, '') + '<p class="eh-note">團期公布後，從各團出發日往前推算</p>' + fine + '</div>';
    if (d.was) return '<div class="early is-off">' + kick + '<p class="early-off">這一團是特價團，不適用早鳥優惠</p>' + fine + '</div>';
    var now = earlyFor(t, d), left = daysTo(d.date), fi = now && now.first;
    if (!now) return '<div class="early is-off">' + kick + steps(null, left, d.date) + '<p class="early-off">這一團離出發不到 ' + T[n - 1][0] + ' 天，早鳥優惠已截止</p>' + fine + '</div>';
    var stub = fi ? '<p class="eh-stub"><em>' + esc(fi.name) + '</em><b>前 ' + fi.pairs + ' 對</b><span>' + md(d.date) + ' 首發團</span></p>' :
      '<p class="eh-stub"><em>這一級倒數</em><b><i class="num">' + daysTo(now.until) + '</i> 天</b><span>' + md(now.until) + ' 前付訂</span></p>';
    return '<div class="early">' + kick + '<div class="eh-top">' + big(now.off, '') + stub + '</div>' +
      '<p class="eh-price"><span>這一團第二人</span><s class="num">' + money(d.price) + '</s><b class="num">' + money(d.price - now.off) + '</b></p>' +
      (fi ? '<p class="eh-note">名額以訂金入帳順序為準，額滿後改用下面的早鳥級距；兩種優惠擇一' + (now.tier ? '。第 ' + (fi.pairs + 1) + ' 對起，今天付訂第二人減 ' + money(now.tier) : '') + '</p>' : '') +
      steps(now, left, d.date) + '<p class="eh-act">' + lineBtn('eh-line', '早鳥截止前請提醒我：' + t.title + '，' + md(d.date) + ' 出發', '截止前用 LINE 提醒我', 'early-remind') + '</p>' + fine + '</div>';
  }
  function countUp(root) {
    if (!root || !window.IntersectionObserver || !window.requestAnimationFrame || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    [].forEach.call(root.querySelectorAll('[data-count]'), function (el) {
      var to = Number(el.getAttribute('data-count')), io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return; io.disconnect();
        var t0 = performance.now(); el.parentNode.classList.add('is-in');
        (function tick(tn) { var k = Math.min(1, (tn - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = commas(Math.round(to * e)); if (k < 1) requestAnimationFrame(tick); })(t0);
      }, { threshold: .6 });
      io.observe(el);
    });
  }
  function renderBuybox(t) {
    var box = $('#buybox'), bar = $('#buybar'); if (!box) return;
    if (!deps(t).length) {
      var bm = magOf(t), bp = bm && bm.plan ? esc(bm.plan.label) + ' ' + money(bm.plan.n) + ' 起' : bm ? '團期與售價即將公布' : '洽詢專員';
      var top0 = earlyTour(t) ? Math.max.apply(null, GZ.early.tiers.map(function (x) { return x[1]; })) : 0;
      box.innerHTML = '<p class="bb-label">出發團期與費用</p><p class="bb-price ask">' + bp + '</p><p class="bb-sub">' + (bm && (bm.plan || bm.priceText) ? esc(bm.plan ? bm.plan.note : bm.season + '，' + bm.limit) : '按出發日期、人數與方案確認報價。') + '</p>' +
        (bm ? quoteBtn(t, 'btn btn-red btn-block') : '') + lineBtn('btn ' + (bm ? 'btn-primary' : 'btn-red') + ' btn-block bb-notify', '團期公布時請通知我：' + t.title, '團期公布，LINE 通知我', 'notify') + '<p class="bb-hint">按下會開啟格緻官方 LINE，並幫您帶好這句話，送出就完成登記<br>不用 LINE 的話，也可以<a href="' + esc(mailMsg('團期公布時請通知我：' + t.title)) + '" data-lead="notify-mail">寄 Email 登記</a></p>' +
        (bm ? '' : '<a class="btn btn-primary btn-block" href="#contact" data-trip="' + esc(t.title) + '">詢問這個行程</a>') + (bm ? pdfBtns(t, 'btn btn-block') : '<a class="btn btn-line btn-block" href="' + esc(GZ.links.line) + '" target="_blank" rel="noopener">LINE 諮詢</a>');
      if (bar) bar.innerHTML = '<span class="bar-info"><small>' + (top0 ? '<em class="bar-eb">早鳥第二人最高省 ' + money(top0) + '</em>' : '出發團期與費用') + '</small><b>' + bp + '</b></span>' + (bm ? quoteBtn(t, 'btn btn-red') : '<a class="btn btn-red" href="#contact" data-trip="' + esc(t.title) + '">詢問這個行程</a>');
      var eb0 = $('#early-box'); if (eb0) { eb0.innerHTML = earlyHtml(t, null); countUp(eb0); }
      return;
    }
    var d = depOf(t, selected(t)), st = STATUS[d.status], ea = earlyFor(t, d);
    box.innerHTML = '<p class="bb-label">已選團期<span class="num">' + groupNo(t, d) + '</span></p><p class="bb-date">' + slash(d.date) + '<small>（' + parts(d.date).w + '）出發</small></p>' +
      '<p class="bb-sub">' + slash(addDays(d.date, t.days - 1)) + ' 回到台灣 · <span class="pill ' + st[1] + '">' + st[0] + '</span></p>' +
      '<p class="bb-price">' + (d.was ? '<s class="was">原價 ' + money(d.was) + '</s>' : '') + money(d.price) + '<small> ／人</small></p><p class="bb-sub">訂金 ' + money(t.deposit) + '／人 · 可售 ' + d.avail + ' 席</p>' +
      (ea ? '<button type="button" class="bb-second" data-scroll="early-box"><em>' + (ea.first ? esc(ea.first.name) + '・前 ' + ea.first.pairs + ' 對' : '早鳥優惠・' + md(ea.until) + ' 前付訂') + '</em><span class="bb2-row"><i>第二人</i><b class="num">' + money(d.price - ea.off) + '</b></span><span class="bb2-save">原價 <s class="num">' + money(d.price) + '</s><strong>現省 ' + money(ea.off) + '</strong></span></button>' : '') +
      '<a class="btn btn-red btn-block" href="#booking" data-book="' + t.id + '">' + (d.status === 'wait' ? '登記候補' : d.status === 'plan' ? '預約登記' : '立即報名') + '</a>' +
      '<a class="btn btn-line btn-block" href="' + esc(GZ.links.line) + '" target="_blank" rel="noopener">LINE 諮詢</a>' + (pdfOf(t) ? '<a class="bb-pdf" href="' + esc(pdfUrl(t)) + '" download="' + esc(pdfOf(t).name) + '" target="_blank" rel="noopener" data-lead="pdf">下載行程書 PDF（' + pdfOf(t).pages + ' 頁）</a>' : '') + '<a class="bb-enc" href="#encore"><b>安可幣</b>老朋友介紹，新朋友現省 NT$3,000；介紹人賺 3,000 安可幣</a><ul class="paylogos sm" data-paylogos></ul>';
    renderPay();
    var eb = $('#early-box'); if (eb) { eb.innerHTML = earlyHtml(t, d); countUp(eb); }
    if (bar) bar.innerHTML = '<span class="bar-info"><small>' + md(d.date) + '（' + parts(d.date).w + '）出發・' + (ea ? '<em class="bar-eb">第二人省 ' + money(ea.off) + '</em>' : st[0]) + '</small><b class="num">' + money(d.price) + '<i>／人</i></b></span><button type="button" class="btn btn-outline" data-scroll="t-dates">改日期</button><a class="btn btn-red" href="#booking" data-book="' + t.id + '">' + (d.status === 'wait' ? '登記候補' : d.status === 'plan' ? '預約登記' : '立即報名') + '</a>';
  }
  var FAQ = [
    ['售價包含哪些項目？', '各路線安排不同。機票、稅金、餐食、門票、小費及自費項目，請依最新報價與旅遊契約確認。'],
    ['什麼時候確定成團？', '出團狀態會照實標示：「預排團期」是先排定日期開放登記，達成團人數後改為「已成團」，專員會主動通知。'],
    ['報名後怎麼付款？', GZ.payLive ? '線上可選信用卡（可分期）、LINE Pay、Apple Pay／Google Pay 或網路 ATM。先付訂金保留名額，尾款於出發前繳清。' : '先付訂金保留名額，尾款於出發前繳清。線上刷卡與行動支付正在串接，開通前由專員協助您辦理訂金與尾款'],
    ['跟完團可以多留幾天再回來嗎？', '每一團都可以提出延回。報名時先告訴我們想多留幾天，由專員向航空公司確認；能不能延、差價多少，依機位、票價與改票條件而定。團體行程結束後您留在當地，可以自己走，歐洲的團也能接上合作的歐洲循環巴士。<a href="#extend">看延回續玩</a>'],
    ['行程會不會調整？', '每日行程、住宿與交通依最終確認資料為準；遇天候或當地狀況，領隊會以安全為優先調整順序。']
  ];
  function ord(n) { return n + (n % 100 > 10 && n % 100 < 14 ? 'TH' : n % 10 === 1 ? 'ST' : n % 10 === 2 ? 'ND' : n % 10 === 3 ? 'RD' : 'TH'); }
  function stayRows(it) {
    var out = [];
    it.forEach(function (d, i) { var h = d.hotel || '—', last = out[out.length - 1]; if (last && last.h === h) last.b = i + 1; else out.push({ a: i + 1, b: i + 1, h: h }); });
    return out.filter(function (r) { return r.h !== '—' && r.h !== '機上'; });
  }
  /* ---------- 雜誌版行程頁：GZ.mag[行程代碼] 有資料時，行程頁照行程書的版面排 ----------
     封面（直式封面照＋大字）→ 路線圖與八天行程 → 行程特色跨頁 → 每日行程（點日期換頁）→ 餐食住宿 → 影像出處 */
  var MG_DC = ['#b3915a', '#0b8a4d', '#7a3fc0', '#0f6cc0', '#c7600c', '#cf1f6b', '#b3915a', '#b3915a'];
  var magOf = function (t) { return t && GZ.mag && GZ.mag[t.id] || null; };
  var CN_NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五'];
  function mgDaysTitle(m) { return (CN_NUM[m.days.length] || m.days.length) + '天行程'; }
  function mgDc(m, i) { return (m.dc || MG_DC)[i] || '#b3915a'; }
  function mgH(x) { return esc(x).split('，').map(function (w, i, arr) { return '<span>' + w + (i < arr.length - 1 ? '，' : '') + '</span>'; }).join(''); }
  function mgFig(cls, img, cap, eager) { return '<figure class="' + cls + '">' + frame(img, cap, '', cap || '', eager) + (cap ? '<figcaption>' + esc(cap) + '</figcaption>' : '') + '</figure>'; }
  function pdfOf(t) { var x = GZ.pdfs && GZ.pdfs[t.id]; return x && x.file ? x : null; }
  function pdfUrl(t, abs) { var x = pdfOf(t), rel = 'pdf/' + x.file; return (abs || window.GZIMG) ? ((window.GZ_ORIGIN ? window.GZ_ORIGIN + BASE : (GZ.links && GZ.links.site) || '') + rel) : BASE + rel; }
  function pdfBtns(t, cls) {
    var x = pdfOf(t);
    if (!x) return lineBtn(cls + ' btn-line', '我想要這一團的行程書：' + t.title, 'LINE 索取行程書', 'brochure');
    return '<a class="' + cls + ' btn-outline" href="' + esc(pdfUrl(t)) + '" download="' + esc(x.name) + '" target="_blank" rel="noopener" data-lead="pdf">下載行程書 PDF</a><button type="button" class="' + cls + ' btn-outline" data-sharepdf="' + t.id + '">傳給朋友</button>';
  }
  function quoteBtn(t, cls) { return lineBtn(cls, '請優先給我報價：' + t.title, '優先取得報價', 'quote'); }
  function mgCover(t, m, l, nd, p, has) {
    var eb = earlyBest(t), top = earlyTour(t) ? Math.max.apply(null, GZ.early.tiers.map(function (x) { return x[1]; })) : 0;
    var price = p !== null ? '<small>NT$</small><b class="num">' + Number(p).toLocaleString('en-US') + '</b><span>起／每人</span>' : m.plan ? '<small>' + esc(m.plan.label) + ' NT$</small><b class="num">' + Number(m.plan.n).toLocaleString('en-US') + '</b><span>起／每人</span>' : '<b class="is-text">團期與售價即將公布</b>';
    var early = eb ? '<button type="button" class="mgc-second" data-scroll="early-box"><em>' + (eb.first ? esc(eb.first.name) + '・前 ' + eb.first.pairs + ' 對' : '早鳥優惠') + '</em><span>第二人</span><s class="num">' + money(eb.d.price) + '</s><b class="num">' + money(eb.d.price - eb.off) + '</b><i>現省 ' + money(eb.off) + '</i></button>' :
      top ? '<button type="button" class="mgc-second" data-scroll="early-box"><em>早鳥優惠</em><span>兩人同行，第二人最高省</span><b class="num">' + money(top) + '</b><i>看三級早鳥 ↓</i></button>' : '';
    return '<header class="mgc is-sell"><div class="mgc-bg" aria-hidden="true" style="background-image:url(' + imgSrc(m.cover) + ')"></div>' +
      '<div class="wrap mgc-in"><figure class="mgc-photo' + (m.wide ? ' is-bare' : '') + '">' + frame(m.cover, t.title, '', t.title + '封面照片', true) + '<figcaption><span>格緻旅行社</span><span>' + esc(m.kicker) + '</span></figcaption>' + (eb ? '<button type="button" class="eb-seal" data-scroll="early-box" aria-label="' + (eb.first ? esc(eb.first.name) : '早鳥優惠') + '，第二人現省 ' + money(eb.off) + '"><small>' + (eb.first ? esc(eb.first.name) : '早鳥優惠') + '</small><i>第二人現省</i><b class="num">' + commas(eb.off) + '</b><span>' + (eb.first ? '前 ' + eb.first.pairs + ' 對' : md(eb.until) + ' 前付訂') + '</span></button>' : '') + '</figure>' +
      '<div class="mgc-copy"><p class="crumb on-dark">' + crumbTo(l) + '<a href="#l-' + l.line.key + '">' + esc(l.line.name) + '</a></p>' +
      '<h1><small>' + esc(m.sub) + '</small>' + esc(m.name) + '</h1><p class="mgc-lead">' + esc(m.lead) + '</p>' +
      '<ul class="mgc-stats n' + m.stats.length + '">' + m.stats.map(function (s) { return '<li><b>' + esc(s[0]) + '</b><span>' + esc(s[1]) + '</span><i>' + esc(s[2]) + '</i></li>'; }).join('') + '</ul>' +
      '<div class="mgc-offer"><div class="mgc-status"><p class="mgc-price">' + price + '</p><p class="mgc-limit"><b>' + esc(m.season) + '</b><span>' + esc(m.limit) + (nd ? '・最近出發 ' + slash(nd.date) + '（' + parts(nd.date).w + '）' : '') + '</span></p></div>' + early +
      '<p class="mgc-cta">' + (has ? '<button type="button" class="btn btn-red" data-scroll="t-dates">選擇出發日</button>' : quoteBtn(t, 'btn btn-red')) + '<button type="button" class="btn btn-ghost" data-scroll="t-dates">' + (has ? '看團期與早鳥' : '看出發月份與早鳥') + '</button></p></div>' +
      '<dl class="mgc-facts">' + m.facts.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') +
      '<div><dt>代碼</dt><dd><span class="num">' + code(t) + '</span>　' + daysText(t) + '</dd></div></dl></div></div></header>';
  }
  function mgOverview(t, m) {
    return '<section class="mgo" id="t-hl"><div class="wrap"><header class="sh"><p class="sh-en">The Route</p><h2>路線圖與' + mgDaysTitle(m) + '</h2><p class="sh-side">點選日期看那一天的詳細行程</p></header>' +
      (m.introImg ? '<figure class="mgo-intro">' + frame(m.introImg, m.introCap || '', '', m.introCap || '') + '<figcaption><b>' + mgH(m.introH || '') + '</b>' + (m.introCap ? '<span>' + esc(m.introCap) + '</span>' : '') + '</figcaption></figure>' : '') +
      '<div class="mgo-in' + (m.wide ? ' is-wide' : '') + '"><figure class="mgo-map"><div class="mgo-mapbox"><img src="' + imgSrc(m.map) + '" alt="' + esc(t.title) + '路線圖" loading="lazy"><button type="button" class="mgo-zoom" data-zoom="' + esc(imgSrc(m.map)) + '" aria-label="放大看路線圖">放大看路線圖</button>' +
      (m.band ? '<div class="mgo-band">' + m.band.map(function (d) { return '<button type="button" data-mgday="' + d + '" aria-label="看第 ' + d + ' 天行程"></button>'; }).join('') + '</div>' : '') + '</div>' +
      '<figcaption>' + esc(m.mapNote) + (m.band ? '。點地圖下方色帶看每日行程' : '<span class="mgo-swipe">。左右滑動看整張地圖</span>') + '</figcaption></figure>' +
      '<div class="mgo-side"><p class="mgo-lead">' + esc(t.lead) + '</p><ol class="mgo-list">' + m.days.map(function (d, i) {
        return '<li><button type="button" data-mgday="' + (i + 1) + '" style="--dc:' + mgDc(m, i) + '"><b class="num">D' + (i + 1) + '</b><i>' + esc(d.wk) + '</i><span>' + esc(d.short) + '</span><em>' + esc(m.ats ? m.ats[i] : d.hotel === '—' ? '返台' : d.stay) + '</em></button></li>';
      }).join('') + '</ol>' + (t.note ? '<p class="mgo-note">' + esc(t.note) + '</p>' : '') + '</div></div></div></section>';
  }
  function mgFeat(f, i) {
    var more = f.more || [], top = this && this.wide;
    var head = '<p class="mgf-no">' + (f.no ? '<b>' + esc(f.no) + '</b><i>/</i>' : '') + '<span>' + esc(f.en) + '</span></p>' +
      '<p class="mgf-tag">' + (f.tag ? '<span>' + esc(f.tag) + '</span>' : '') + '<button type="button" data-mgday="' + f.day + '">DAY ' + pad(f.day) + ' 行程 ↗</button></p>' +
      '<h3>' + mgH(f.h) + '</h3>' + (f.sub ? '<p class="mgf-sub">' + esc(f.sub) + '</p>' : '') + (f.p ? '<p class="mgf-p">' + esc(f.p) + '</p>' : '') +
      (f.list ? '<ul class="mgf-list">' + f.list.map(function (x) { return '<li><i>' + esc(x[0]) + '</i><b>' + esc(x[1]) + '</b><span>' + esc(x[2]) + '</span></li>'; }).join('') + '</ul>' : '');
    var pics = more.length ? '<div class="mgf-more n' + more.length + '">' + more.map(function (x) { return mgFig('mgf-pic', x[0], x[1]); }).join('') + '</div>' : '';
    var tail = (f.brands ? '<p class="mgf-brands">' + f.brands.map(function (b) { return '<span>' + esc(b) + '</span>'; }).join('') + '</p>' : '') +
      (f.h2 ? '<h4>' + mgH(f.h2) + (f.en2 ? '<i>' + esc(f.en2) + '</i>' : '') + '</h4>' : '') + (f.p2 ? '<p class="mgf-p">' + esc(f.p2) + '</p>' : '') + (f.fine ? '<p class="mgf-fine">' + esc(f.fine) + '</p>' : '');
    /* 寬版（行程書的大圖是橫長條）：照行程書的版面，大圖橫跨整頁，下面左邊是內文、右邊是兩張小圖與第二段 */
    if (top) return '<article class="mgf is-top' + (i % 2 ? ' is-dark is-flip' : '') + '"><div class="wrap mgf-in">' + mgFig('mgf-main', f.img, f.cap || '') +
      '<div class="mgf-cols"><div class="mgf-copy">' + head + (f.list ? '' : tail) + '</div><div class="mgf-side">' + pics + (f.list ? tail : '') + '</div></div></div></article>';
    return '<article class="mgf' + (i % 2 ? ' is-dark is-flip' : '') + '"><div class="wrap mgf-in">' + mgFig('mgf-main', f.img, f.cap || '') +
      '<div class="mgf-copy"><p class="mgf-no">' + (f.no ? '<b>' + esc(f.no) + '</b><i>/</i>' : '') + '<span>' + esc(f.en) + '</span></p>' +
      '<p class="mgf-tag">' + (f.tag ? '<span>' + esc(f.tag) + '</span>' : '') + '<button type="button" data-mgday="' + f.day + '">DAY ' + pad(f.day) + ' 行程 ↗</button></p>' +
      '<h3>' + mgH(f.h) + '</h3>' + (f.sub ? '<p class="mgf-sub">' + esc(f.sub) + '</p>' : '') + '<p class="mgf-p">' + esc(f.p) + '</p>' +
      (more.length ? '<div class="mgf-more n' + more.length + '">' + more.map(function (x) { return mgFig('mgf-pic', x[0], x[1]); }).join('') + '</div>' : '') +
      (f.brands ? '<p class="mgf-brands">' + f.brands.map(function (b) { return '<span>' + esc(b) + '</span>'; }).join('') + '</p>' : '') +
      (f.h2 ? '<h4>' + mgH(f.h2) + (f.en2 ? '<i>' + esc(f.en2) + '</i>' : '') + '</h4>' : '') + (f.p2 ? '<p class="mgf-p">' + esc(f.p2) + '</p>' : '') +
      (f.fine ? '<p class="mgf-fine">' + esc(f.fine) + '</p>' : '') + '</div></div></article>';
  }
  function mgFeats(m) {
    var pk = m.picks || [];
    return '<section class="mgk" id="t-feat"><div class="wrap"><header class="sh"><p class="sh-en">Highlights</p><h2>' + (pk.length ? (CN_NUM[pk.length] || pk.length) + '大賣點' : '行程特色') + '</h2><p class="sh-side">先看重點，想細讀再點開</p></header>' +
      (pk.length ? '<ul class="mgk-top n' + pk.length + '">' + pk.map(function (x) {
        return '<li><figure>' + frame(x[3], x[1], '', x[1]) + '</figure><div class="mgk-t"><p class="mgk-n"><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></p><p class="mgk-s">' + esc(x[2]) + '</p>' +
          ((x[4] || []).length ? '<p class="mgk-l">' + x[4].map(function (i) { var f = m.feats[i]; return f ? '<button type="button" data-mgfeat="' + i + '">' + esc(f.cap || f.h.split('，')[0]) + '</button>' : ''; }).join('') + '</p>' : '') + '</div></li>';
      }).join('') + '</ul>' : '') +
      '<h3 class="mgk-h">全部行程特色<span>' + m.feats.length + ' 站，照行程走的順序，點開看完整故事</span></h3><div class="mgk-grid">' + m.feats.map(function (f, i) {
        return '<details class="mgk-d" id="mgk-' + i + '"><summary><span class="mgk-th">' + frame(f.img, f.cap || f.h, '', f.cap || f.h) + '</span><span class="mgk-meta"><b class="num">DAY ' + pad(f.day) + '</b>' + (f.tag ? esc(f.tag) : '') + '</span><strong>' + esc(f.h) + '</strong><i class="mgk-more">深入閱讀</i><i class="mgk-less">收合</i></summary><div class="mgk-body">' + mgFeat.call(m, f, 0) + '</div></details>';
      }).join('') + '</div></div></section>';
  }
  function mgFeatOpen(i) {
    var d = $('#mgk-' + i); if (!d) return;
    d.open = true; fitAll(); setTimeout(function () { window.scrollTo({ top: d.getBoundingClientRect().top + window.pageYOffset - 150, behavior: 'smooth' }); }, 60);
  }
  /* 每一天的交通方式：只從路線、里程與當天標題裡明寫的字判斷 */
  function mgModes(d) {
    var txt = (d.route || []).join(' ') + ' ' + (d.dist || '') + ' ' + (d.short || '') + ' ' + (d.blocks || []).map(function (b) { return b[1] || ''; }).join(' ');
    return [['航班', /飛行|航班|✈|飛抵|起飛/], ['專車', /專車|巴士/], ['火車', /鐵道|鐵路|火車|列車/], ['遊船', /船/], ['纜車', /纜車/], ['步道', /步道|健行/]].filter(function (x) { return x[1].test(txt); }).map(function (x) { return x[0]; });
  }
  function mgDaysSec(m) {
    return '<section class="mgd" id="t-days"><div class="wrap"><header class="sh on-dark"><p class="sh-en">Day by Day</p><h2>每日行程</h2><p class="sh-side">點選日期，翻到那一天的路線、餐食與住宿</p></header>' +
      '<div class="mgd-strip" id="mgd-strip" role="tablist" aria-label="選擇第幾天" style="--n:' + m.days.length + ';--h:' + Math.ceil(m.days.length / 2) + '">' + m.days.map(function (d, i) {
        return '<button type="button" role="tab" data-mgday="' + (i + 1) + '" data-noscroll style="--dc:' + mgDc(m, i) + '"><span class="mgd-th">' + frame(d.hero, '', '', '') + '</span><b class="num">DAY ' + pad(i + 1) + '</b><i>' + esc(d.wk) + '</i><span>' + esc(d.short) + '</span></button>';
      }).join('') + '</div><div class="mgd-stage" id="mgd-stage" aria-live="polite"></div></div></section>';
  }
  function mgFlights(f) {
    return '<div class="mgd-fl"><h4>' + esc(f.title) + '</h4><div class="table-wrap"><table><thead><tr><th>' + esc(f.col || '行程') + '</th><th>航班</th><th>起飛</th><th>抵達</th><th>飛行時間</th></tr></thead><tbody>' +
      f.rows.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th><td><b class="num">' + esc(r[1]) + '</b><small>' + esc(r[2]) + '</small></td><td>' + esc(r[3]) + '<b class="num">' + esc(r[4]) + '</b></td><td>' + esc(r[5]) + '<b class="num">' + esc(r[6]) + '</b></td><td>' + esc(r[7]) + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="mgd-fine">' + esc(f.note) + '</p></div>';
  }
  function mgDates(t) {
    var ds = deps(t); if (!ds.length) return '';
    var md = function (d) { return pad(d.getMonth() + 1) + '.' + pad(d.getDate()); };
    return '<div class="mgd-dates"><h4>' + parts(ds[0].date).y + ' 團期<span>' + t.days + ' 天，' + parts(ds[0].date).w.replace(/^(.)$/, '週$1') + '出發</span></h4><ul>' + ds.map(function (x) {
      var p = parts(x.date), a = new Date(p.y, p.m - 1, p.d), b = new Date(p.y, p.m - 1, p.d + t.days - 1);
      return '<li class="num">' + md(a) + ' – ' + md(b) + '</li>';
    }).join('') + '</ul></div>';
  }
  function mgDay(t, m, n) {
    var d = m.days[n - 1], g = d.grid || [], last = m.days.length, fl = (d.flights ? mgFlights(d.flights) : '') + (d.dates ? mgDates(t) : '');
    return '<div class="mgd-left"><figure class="mgd-hero">' + frame(d.hero, d.title, '', d.title, true) + '<figcaption><p class="mgd-day" style="--dc:' + mgDc(m, n - 1) + '">Day ' + pad(n) + '</p><p class="mgd-places">' + esc(d.wk) + '　/　' + esc(d.places) + '</p><h3>' + mgH(d.title) + '</h3></figcaption></figure>' +
      (g.length ? '<div class="mgd-grid n' + g.length + '">' + g.map(function (x) { return mgFig('mgd-pic', x[0], x[1]); }).join('') + '</div>' : '') + (fl ? '<div class="mgd-under">' + fl + '</div>' : '') + '</div>' +
      '<div class="mgd-right">' + (d.route ? '<p class="mgd-route">' + d.route.map(esc).join('<i>→</i>') + '</p>' : '') + (d.dist ? '<p class="mgd-dist">' + esc(d.dist) + '</p>' : '') +
      (function () { var mo = mgModes(d), inc = (m.inc && m.inc[n]) || []; return mo.length || inc.length ? '<dl class="mgd-tags">' + (mo.length ? '<div><dt>交通方式</dt><dd>' + mo.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</dd></div>' : '') + (inc.length ? '<div><dt>' + esc(m.incLabel || '已含') + '</dt><dd>' + inc.map(function (x) { return '<span class="is-in">' + esc(x) + '</span>'; }).join('') + '</dd></div>' : '') + '</dl>' : ''; })() +
      d.blocks.map(function (b) { return '<div class="mgd-b"><h4><b>' + esc(b[0]) + '</b>' + (b[1] ? '<span>' + esc(b[1]) + '</span>' : '') + '</h4><p>' + esc(b[2]) + '</p></div>'; }).join('') +
      '<dl class="mgd-meals"><div><dt>早餐</dt><dd>' + esc(d.meals[0]) + '</dd></div><div><dt>午餐</dt><dd>' + esc(d.meals[1]) + '</dd></div><div><dt>晚餐</dt><dd>' + esc(d.meals[2]) + '</dd></div></dl>' +
      '<p class="mgd-stay"><span>住宿</span><b>' + esc(d.stay) + '</b></p>' + (d.fine ? '<p class="mgd-fine">' + esc(d.fine) + '</p>' : '') +
      '<p class="mgd-nav">' + (n > 1 ? '<button type="button" data-mgday="' + (n - 1) + '">← Day ' + pad(n - 1) + '</button>' : '<span></span>') + '<span class="num">' + pad(n) + ' / ' + pad(last) + '</span>' +
      (n < last ? '<button type="button" data-mgday="' + (n + 1) + '">Day ' + pad(n + 1) + ' →</button>' : '<button type="button" data-scroll="t-dates">' + (deps(t).length ? '選擇出發日' : '團期與費用') + ' →</button>') + '</p></div>';
  }
  function mgShow(n, scroll) {
    var t = CUR_TOUR, m = magOf(t), st = $('#mgd-stage'); if (!m || !st) return;
    n = Math.max(1, Math.min(m.days.length, Number(n) || 1)); S.mgDay = n;
    st.innerHTML = mgDay(t, m, n); st.classList.remove('is-in'); void st.offsetWidth; st.classList.add('is-in');
    $$('#mgd-strip button').forEach(function (b) { var on = Number(b.getAttribute('data-mgday')) === n; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); if (on && b.scrollIntoView && b.parentNode.scrollWidth > b.parentNode.clientWidth) b.parentNode.scrollTo({ left: b.offsetLeft - 16, behavior: 'smooth' }); });
    fitAll();
    if (scroll) { var top = $('#mgd-strip'); if (top) window.scrollTo({ top: top.getBoundingClientRect().top + window.pageYOffset - 150, behavior: 'smooth' }); }
  }
  function mgHotels(m) {
    var hs = m.hotels || []; if (!hs.length) return '';
    var names = function (h) { return h.opts.map(function (o) { return esc(o.name); }).join(' <em>或</em> '); };
    var pic = function (x, cls) { return '<figure class="' + cls + '"><img src="' + imgSrc(x[0]) + '" alt="' + esc(x[1]) + '" loading="lazy"><figcaption>' + esc(x[1]) + '</figcaption></figure>'; };
    return '<section class="mgh" id="t-hotel"><div class="wrap"><header class="sh"><p class="sh-en">Where You Stay</p><h2>飯店住宿介紹</h2><p class="sh-side">' + esc(m.hotelNote || '預計入住或同級，以實際訂房為準') + '</p></header>' +
      '<ul class="mgh-sum">' + hs.map(function (h, i) { return '<li><button type="button" data-scroll="mgh-' + i + '"><b>' + esc(h.when) + '</b><i>' + esc(h.nights) + '</i><span>' + esc(h.city) + '</span><strong>' + names(h) + (h.opts.length > 1 ? '' : ' <small>或同級</small>') + '</strong><u>' + esc(h.opts[0].star.split(' ')[0]) + '</u></button></li>'; }).join('') + '</ul>' +
      hs.map(function (h, i) { var two = h.opts.length > 1;
        return '<article class="mgh-c" id="mgh-' + i + '"><header class="mgh-hd"><p class="mgh-n"><b>' + esc(h.when) + '</b>' + esc(h.city) + '・' + esc(h.nights) + '</p><h3>' + names(h) + (two ? '' : '<small>或同級</small>') + '</h3>' + (h.pick ? '<p class="mgh-pick">' + esc(h.pick) + '</p>' : '') +
          '<button type="button" class="mgh-day" data-mgday="' + h.day + '">DAY ' + pad(h.day) + ' 行程 ↗</button></header>' +
          (two ? '<div class="mgh-tabs" role="group" aria-label="候選飯店">' + h.opts.map(function (o, j) { return '<button type="button" data-mgh="' + i + '-' + j + '"' + (j ? '' : ' class="on"') + '><b>' + 'ABCD'.charAt(j) + '</b>' + esc(o.name) + '</button>'; }).join('') + '</div>' : '') +
          h.opts.map(function (o, j) { return '<div class="mgh-p" data-mghp="' + i + '-' + j + '"' + (j ? ' hidden' : '') + '><div class="mgh-pics n' + o.pics.length + '">' + pic(o.big, 'mgh-big') + o.pics.map(function (x) { return pic(x, 'mgh-sm'); }).join('') + '</div>' +
            '<div class="mgh-t"><div><p class="mgh-name">' + esc(o.name) + (o.area ? '<i>' + esc(o.area) + '</i>' : '') + '</p><h4>' + mgH(o.h) + '</h4><p class="mgh-txt">' + esc(o.p) + '</p></div>' +
            '<dl class="mgh-spec"><div><dt>等級</dt><dd>' + esc(o.star) + '</dd></div><div><dt>房型</dt><dd>' + esc(o.room) + '</dd></div><div><dt>評分</dt><dd>' + esc(o.rate) + '</dd></div></dl></div>' +
            '<p class="mgh-fine">' + esc(o.fine) + '</p></div>'; }).join('') + '</article>'; }).join('') + '</div></section>';
  }
  function mgHotelTab(k) { var i = k.split('-')[0]; $$('[data-mgh^="' + i + '-"]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-mgh') === k); }); $$('[data-mghp^="' + i + '-"]').forEach(function (d) { d.hidden = d.getAttribute('data-mghp') !== k; }); }
  function mgTable(m) {
    return (m.hotels ? '' : '<div class="mgs-two">' + m.stays.map(function (s) { return '<div><p class="mgs-n"><b>' + esc(s[0]) + '</b><i>晚</i><span>' + esc(s[1]) + '</span></p><p class="mgs-tag">' + esc(s[2]) + '</p><p class="mgs-p">' + esc(s[3]) + '</p></div>'; }).join('') + '</div>') +
      '<h3>特色餐桌</h3><ul class="mgt">' + m.table.items.map(function (x) {
        return '<li>' + (x[4] ? '<span class="mgt-img">' + frame(x[4], x[1], '', x[1] + (m.table.alt || '（AI 示意）')) + '</span>' : '<span class="mgt-img is-none" aria-hidden="true">' + esc(x[0].split(' ')[0]) + '</span>') +
          '<div><p class="mgt-tag">' + esc(x[0]) + '</p><p class="mgt-h">' + esc(x[1]) + '<i>' + esc(x[2]) + '</i></p><p class="mgt-p">' + esc(x[3]) + '</p></div></li>';
      }).join('') + '</ul><p class="mgt-fine">' + esc(m.table.count) + '。' + esc(m.table.fine) + '</p>';
  }
  function mgCredits(m) {
    if (!m.credits) return '';
    return '<section class="mgcr"><div class="wrap"><details><summary>影像出處<span>Fotografie</span></summary><p>' + esc(m.creditNote) + '</p><div class="table-wrap"><table><thead><tr><th>畫面</th><th>攝影者或來源</th><th>授權或圖源</th></tr></thead><tbody>' +
      m.credits.map(function (c) { return '<tr><td>' + esc(c[0]) + '</td><td>' + esc(c[1]) + '</td><td>' + esc(c[2]) + '</td></tr>'; }).join('') + '</tbody></table></div></details></div></section>';
  }

  function renderTour(t) {
    var l = lineOf(t.line), has = deps(t).length > 0, it = t.itinerary || [], nd = deps(t).filter(canBook)[0], p = minPrice(t);
    var ask = '<a class="btn btn-red" href="#contact" data-trip="' + esc(t.title) + '">詢問這個行程</a>';
    var docs = '';
    if (t.handbook) docs += '<a class="btn btn-outline" href="' + esc(t.handbook) + '" target="_blank" rel="noopener">另開視窗閱讀完整手冊</a>';
    (t.docs || []).forEach(function (d) { docs += '<a class="btn btn-outline" href="' + esc(d[1]) + '" target="_blank" rel="noopener">' + esc(d[0]) + '</a>'; });
    docs += '<a class="btn btn-outline" href="#contact" data-trip="' + esc(t.title) + '">索取行程與報價</a>';
    var related = GZ.tours.filter(function (x) { return x.id !== t.id && (x.line === t.line || x.region === t.region); });
    GZ.tours.forEach(function (x) { if (related.length < 4 && x.id !== t.id && related.indexOf(x) < 0) related.push(x); });

    var m = magOf(t);
    var hero = m ? mgCover(t, m, l, nd, p, has) : '<header class="th"><div class="th-img">' + frame(t.img, t.title + '主視覺', '2400×1350 橫式', l.line.name + '旅行情境照片', true) + '</div><div class="th-shade" aria-hidden="true"></div>' +
      '<div class="wrap th-in"><p class="crumb on-dark">' + crumbTo(l) + '<a href="#l-' + l.line.key + '">' + esc(l.line.name) + '</a></p>' +
      '<p class="th-en">' + esc(l.region.en) + (l.line.en ? '　·　' + esc(l.line.en) : '') + '</p><h1>' + phrases(t.title) + '</h1>' +
      '<dl class="th-facts"><div><dt>行程代碼</dt><dd class="num">' + code(t) + '</dd></div><div><dt>旅遊天數</dt><dd>' + daysText(t) + '</dd></div><div><dt>航空公司</dt><dd>' + esc(t.airline) + '</dd></div>' +
      '<div><dt>最近出發</dt><dd>' + (nd ? slash(nd.date) + '（' + parts(nd.date).w + '）' : '洽詢專員') + '</dd></div><div class="is-price"><dt>每人售價</dt><dd>' + (p === null ? '洽詢專員' : '<span class="num">' + money(p) + '</span> 起') + '</dd></div></dl></div></header>';

    var bar = '<div class="tb" id="tb"><div class="wrap tb-in"><a class="tb-back" href="#l-' + l.line.key + '">← ' + esc(l.line.name) + '</a><div class="tb-tabs" role="group" aria-label="頁內導覽">' + (m ? '<button type="button" data-scroll="t-dates">團期售價</button><button type="button" data-scroll="t-feat">行程亮點</button><button type="button" data-scroll="t-hl">每日行程</button>' + (m.hotels ? '<button type="button" data-scroll="t-hotel">飯店住宿</button><button type="button" data-scroll="t-stay">餐食</button>' : '<button type="button" data-scroll="t-stay">餐食住宿</button>') + '<button type="button" data-scroll="t-book">常見問題</button></div>' :
      '<button type="button" data-scroll="t-hl">設計理念</button>' + (it.length ? '<button type="button" data-scroll="t-days">每日行程</button><button type="button" data-scroll="t-stay">餐食住宿</button>' : '<button type="button" data-scroll="t-days">完整行程</button>') +
      (has ? '<button type="button" data-scroll="t-dates">出發日期</button>' : '') + '<button type="button" data-scroll="t-ext">延回續玩</button><button type="button" data-scroll="t-book">行前須知</button></div>') +
      '<div class="tb-act">' + favBtn(t, 'on-light') + (has ? '<button type="button" class="btn btn-red btn-sm" data-scroll="t-dates">選擇出發日</button>' : m ? quoteBtn(t, 'btn btn-red btn-sm') : '') + '</div></div></div>';

    var idea = '<section class="idea" id="t-hl"><div class="wrap idea-in"><div class="idea-copy"><p class="sh-en">The Idea</p><h2>設計理念</h2><p class="idea-lead">' + esc(t.lead) + '</p>' +
      (t.series.length ? '<p class="badges">' + badges(t, true) + '</p>' : '') + '</div>' +
      '<div class="idea-photo">' + frame(t.card !== t.img ? t.card : '', l.line.name + '的在地生活或人物特寫', '1200×1500 直式', l.line.name + '風景') + '</div>' +
      '<ol class="idea-pts">' + t.points.map(function (h, i) { return '<li><span class="idea-n">' + pad(i + 1) + '</span><p>' + esc(h) + '</p></li>'; }).join('') + '</ol></div></section>';

    var days = it.length ? '<ol class="dd">' + it.map(function (d, i) {
      var fig = d.photo || d.shot ? '<figure class="dd-fig' + (d.photo ? '' : ' is-ph') + '">' + frame(d.photo, d.shot, '1600×1000 橫式', d.shot) + (d.photo && d.shot ? '<figcaption>' + esc(d.shot) + '</figcaption>' : '') + '</figure>' : '';
      return '<li class="dd-day"><div class="dd-side"><p class="dd-en">DAILY TOUR · ' + ord(i + 1) + ' DAY</p><p class="dd-n">第 <b>' + (i + 1) + '</b> 天</p><p class="dd-city">' + esc(d.city) + '</p></div>' +
        '<div class="dd-main">' + fig + '<h3>' + esc(d.title) + '</h3><p class="dd-text">' + esc(d.text) + '</p>' +
        '<dl class="dd-facts"><div><dt>' + IC.meal + '<span>餐食</span></dt><dd><span>早餐｜' + esc(d.meals[0] || '—') + '</span><span>午餐｜' + esc(d.meals[1] || '—') + '</span><span>晚餐｜' + esc(d.meals[2] || '—') + '</span></dd></div>' +
        '<div><dt>' + IC.bed + '<span>住宿</span></dt><dd>' + esc(d.hotel || '—') + '</dd></div></dl></div></li>';
    }).join('') + '</ol>' : '<div class="empty-box"><h3>逐日行程整理中</h3><p>完整內容請看行程手冊，或向專員索取最新版本。</p></div>';

    var sit = m ? m.days.map(function (x) { return { meals: x.meals, hotel: x.hotel || x.stay }; }) : it;
    var stay = !sit.length ? '' : '<section class="stay" id="t-stay"><div class="wrap"><header class="sh on-dark"><p class="sh-en">Dining &amp; Stay</p><h2>餐食與住宿一覽</h2></header>' + (m ? mgTable(m) : '') + '<div class="stay-grid">' +
      '<div><h3>餐食</h3><table class="stay-t"><thead><tr><th>天</th><th>早餐</th><th>午餐</th><th>晚餐</th></tr></thead><tbody>' + sit.map(function (d, i) { return '<tr><th scope="row" class="num">' + pad(i + 1) + '</th><td>' + esc(d.meals[0] || '—') + '</td><td>' + esc(d.meals[1] || '—') + '</td><td>' + esc(d.meals[2] || '—') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div><h3>住宿</h3><ol class="stay-list">' + (stayRows(sit).map(function (r) { return '<li><span class="num">' + (r.a === r.b ? 'DAY ' + pad(r.a) : 'DAY ' + pad(r.a) + '–' + pad(r.b)) + '</span><b>' + esc(r.h) + '</b><i>' + (r.b - r.a + 1) + ' 晚</i></li>'; }).join('') || '<li><b>住宿安排依團期確認</b></li>') + '</ol>' +
      '<p class="stay-note">餐食與住宿依最終確認資料為準；如遇客滿或休息，將以同等級安排。</p></div></div></div></section>';

    var dates = has ? '<section class="tdates" id="t-dates"><div class="wrap"><header class="sh"><p class="sh-en">Departures &amp; Price</p><h2>出發日期與售價</h2><p class="sh-side">售價依出發日不同；已成團、收訂中、預排團期，狀態照實標示。</p></header>' +
      '<div class="tdates-grid"><div class="tdates-main"><div class="dates" data-dates="' + t.id + '"></div><div id="early-box"></div><details class="group-all" open><summary>全部團期與團號（' + deps(t).length + ' 團）</summary><div class="table-wrap"><table class="board" id="group-table"></table></div></details></div>' +
      '<aside class="buybox" id="buybox" aria-live="polite"></aside></div></div></section>' :
      '<section class="tdates" id="t-dates"><div class="wrap"><div class="tdates-grid"><div class="tdates-main"><header class="sh"><p class="sh-en">Departures &amp; Price</p><h2>出發日期與售價</h2></header><p>' + (m && m.dateNote ? esc(m.dateNote) : '這條行程依人數與日期安排出發，請把預計的日期與人數告訴專員。') + '</p><div id="early-box"></div></div><aside class="buybox" id="buybox" aria-live="polite"></aside></div></div></section>';

    $('#tour-root').classList.toggle('mg-wide', !!(m && m.wide));
    var extBand = '<section class="ext-band" id="t-ext"><div class="wrap ext-band-in"><div><p class="sh-en">Stay On</p><h2>這一團可以延回</h2><p>跟完 ' + t.days + ' 天還不想回來？報名時告訴我們想多留幾天，由專員向航空公司確認機位、票價與改票條件；團體行程結束後您留在當地繼續玩' + (t.region === 'europe' ? '，可以接上合作的 Trip2EU 歐洲循環巴士再走幾天，或自己慢慢走。' : '，行程自己安排。') + '</p></div><div class="btn-row"><a class="btn btn-light" href="#extend">看怎麼延回</a><a class="btn btn-ghost" href="#contact" data-inquiry="延回續玩" data-trip="' + esc(t.title) + '">詢問延回</a></div></div></section>';
    var faqSec = '<section class="tfaq" id="t-book"><div class="wrap tfaq-in"><header class="sh"><p class="sh-en">Before You Go</p><h2>關於這趟旅程，想先知道的事</h2></header><div class="faq">' +
      tourFaq(t).concat(FAQ).concat(earlyTour(t) && has ? [['早鳥優惠怎麼算？', '歐洲系列全線統一，兩人同行，第二人現折。' + GZ.early.tiers.map(function (x) { return '出發前 ' + x[0] + ' 天以前付訂減 ' + money(x[1]); }).join('，') + '。' + (GZ.early.first || []).filter(function (x) { return x.tour === t.id; }).map(function (x) { return md(x.date) + ' 首發團另有' + x.name + '：前 ' + x.pairs + ' 對第二人減 ' + money(x.off) + '，和早鳥級距擇一。'; }).join('') + EARLY_RULES]] : []).map(function (q, i) { return '<details' + (i ? '' : ' open') + '><summary><span class="num">Q' + (i + 1) + '</span>' + q[0] + '</summary><p>' + q[1] + '</p></details>'; }).join('') +
      '</div><div class="tfaq-cta"><p>還有其他問題？專員一對一回覆。</p><a class="btn btn-line" href="' + esc(GZ.links.line) + '" target="_blank" rel="noopener">LINE 諮詢</a>' + (has ? '' : ask) + '<a class="tfaq-tel num" href="tel:+886225420560">02-2542-0560</a></div></div></section>';
    var endBand = m ? '<section class="mg-end"><div class="wrap mg-end-in"><div><p class="sh-en">Take It With You</p><h2>把行程書帶走，或直接問專員</h2><p>' + (pdfOf(t) ? '完整行程書共 ' + pdfOf(t).pages + ' 頁，可以下載成 PDF，也可以傳給一起出發的朋友' : '這一團的行程書正在更新，可以先用 LINE 向專員索取') + '</p></div><p class="mg-end-act">' + lineBtn('btn btn-line', '我想詢問：' + t.title, 'LINE 詢問這一團', 'ask') + pdfBtns(t, 'btn') + '</p></div></section>' : '';
    /* 有行程書的團（商品頁排法）：首屏 → 團期與售價 → 幾大賣點 → 路線圖與每日行程 → 餐食住宿 → 常見問題 → 延回 → 行程書與 LINE */
    $('#tour-root').innerHTML = hero + bar + (m ? dates + mgFeats(m) + mgOverview(t, m) + mgDaysSec(m) + mgHotels(m) + stay + faqSec + extBand :
      idea +
      '<section class="tdays" id="t-days"><div class="wrap"><header class="sh"><p class="sh-en">Day by Day</p><h2>' + (it.length ? '每日行程' : '完整行程') + (t.demoItinerary ? '<span class="demo-chip">示範行程</span>' : '') + '</h2><p class="sh-side">' + (it.length ? '共 ' + it.length + ' 天。每一天的路線、餐食與住宿都寫在這裡。' : '') + '</p></header>' +
      (t.note ? '<p class="note">' + esc(t.note) + '</p>' : '') + days + '<div class="btn-row">' + docs + '</div>' +
      (t.src ? '<p class="fine">路線資料來源：<a href="' + esc(t.src) + '" target="_blank" rel="noopener">格緻原站行程頁</a>。行程手冊可能保留舊團期或參考航班，報名前請確認最新版本。</p>' : '') + '</div></section>' + stay + dates + extBand + faqSec) +
      storyHtml(t) + endBand +
      '<section class="sec wrap" id="t-rel"><header class="sh"><p class="sh-en">You May Also Like</p><h2>您可能也想去</h2><a class="more" href="#l-' + l.line.key + '">' + esc(l.line.name) + '全部行程</a></header><div class="cards">' + related.slice(0, 4).map(card).join('') + '</div></section>' + (m ? mgCredits(m) : '') +
      '<div class="buybar" id="buybar"></div>';
    if (has) { renderDates($('#tour-root .dates')); renderGroupTable(t); }
    renderBuybox(t); paintFav();
    if (m) mgShow(1);
  }

  /* ---------- 行程列表（地區／線別／產品線／搜尋共用） ---------- */
  function matchTour(t) {
    var f = S.f, q = f.q.trim().toLowerCase();
    if (f.region && t.region !== f.region) return false;
    if (f.line && t.line !== f.line) return false;
    if (f.area) { var la = lineOf(t.line); if (!la || !la.area || la.area.key !== f.area) return false; }
    if (f.series && t.series.indexOf(f.series) < 0) return false;
    if (f.days === 's' && t.days > 7) return false;
    if (f.days === 'm' && (t.days < 8 || t.days > 10)) return false;
    if (f.days === 'l' && t.days < 11) return false;
    if (q) { var l = lineOf(t.line); if ((t.title + t.lead + t.points.join('') + l.region.name + (l.area ? l.area.name : '') + l.line.name + code(t) + t.series.map(function (k) { return seriesOf(k).name; }).join('')).toLowerCase().indexOf(q) < 0) return false; }
    if (f.month || f.open || f.go) {
      return deps(t).some(function (d) { return (!f.month || d.date.indexOf(f.month) === 0) && (!f.open || d.status === 'open' || d.status === 'go' || d.status === 'few') && (!f.go || d.status === 'go'); });
    }
    return true;
  }
  function destOptions(cur) {
    return '<option value="">所有目的地</option>' + GZ.regions.map(function (r) {
      return '<optgroup label="' + esc(r.name) + '"><option value="r:' + r.key + '"' + (cur === 'r:' + r.key ? ' selected' : '') + '>' + esc(r.name) + '全覽</option>' + areaGroups(r).map(function (g) {
        return (g.area ? '<option value="a:' + g.area.key + '"' + (cur === 'a:' + g.area.key ? ' selected' : '') + '>' + esc(g.area.name) + '全部</option>' : '') +
          g.lines.map(function (l) { return '<option value="l:' + l.key + '"' + (cur === 'l:' + l.key ? ' selected' : '') + '>' + (g.area ? esc(g.area.name) + '・' : '') + esc(l.name) + '</option>'; }).join('');
      }).join('') + '</optgroup>';
    }).join('');
  }
  function listInfo() {
    var f = S.f, home = '<a href="#home">首頁</a>';
    if (f.line && lineOf(f.line)) { var l = lineOf(f.line); return { en: l.line.en || l.region.en, h: l.line.name, sub: l.region.intro, img: l.line.img, shot: l.line.shot || l.line.name + '的代表風景', hero: true, crumb: crumbTo(l) + esc(l.line.name) }; }
    if (f.area && areaOf(f.area)) { var a = areaOf(f.area), al = a.lines.filter(function (x) { return x.img; })[0]; return { en: a.area.en || a.region.en, h: a.area.name, sub: a.lines.map(function (x) { return x.name; }).join('、'), img: al ? al.img : a.region.img, shot: a.area.name + '的代表風景', hero: true, crumb: home + ' › <a href="#r-' + a.region.key + '">' + esc(a.region.name) + '</a> › ' + esc(a.area.name) }; }
    if (f.region && regionOf(f.region)) { var r = regionOf(f.region); return { en: r.en, h: r.name, sub: r.intro, img: r.img, shot: r.shot, hero: true, crumb: home + ' › ' + esc(r.name) }; }
    if (f.series && seriesOf(f.series)) { var s = seriesOf(f.series); return { en: s.kind === 'line' ? 'PRODUCT LINE' : 'THEME', h: s.name, sub: s.tagline, img: s.img, shot: s.name, hero: true, crumb: home + ' › ' + esc(s.name) }; }
    return { en: 'ALL JOURNEYS', h: f.q ? '搜尋「' + f.q + '」' : '全部行程', sub: '依目的地、主題與出發月份找行程。', img: '', shot: '', hero: false, crumb: home + ' › 全部行程' };
  }
  function pageHero(ti) {
    return '<header class="lh' + (ti.hero ? ' has-img' : '') + '">' + (ti.hero ? '<div class="lh-img">' + frame(ti.img, ti.shot, '2400×1000 橫式', '', true) + '</div><div class="lh-shade" aria-hidden="true"></div>' : '') +
      '<div class="wrap lh-in"><p class="crumb' + (ti.hero ? ' on-dark' : '') + '">' + ti.crumb + '</p><p class="lh-en">' + esc(ti.en) + '</p><h1>' + esc(ti.h) + '</h1><p class="lh-sub">' + esc(ti.sub) + (ti.sub2 ? '<br>' + esc(ti.sub2) : '') + '</p></div></header>';
  }
  function renderList() {
    var f = S.f;
    $('#list-root').innerHTML = '<div id="list-hero"></div><div class="wrap"><nav class="lchips" id="list-lines" aria-label="國家與線別"></nav><div id="list-early"></div>' +
      '<div class="fbar" id="filters"><label for="f-dest">目的地<select id="f-dest"></select></label><label for="f-series">主題・產品線<select id="f-series"></select></label><label for="f-month">出發月份<select id="f-month"></select></label>' +
      '<label for="f-days">旅遊天數<select id="f-days"><option value="">不限天數</option><option value="s">7 天以內</option><option value="m">8–10 天</option><option value="l">11 天以上</option></select></label>' +
      '<label for="f-q" class="grow">關鍵字<input id="f-q" type="search" placeholder="瑞士、黃石、極光…"></label>' +
      '<label for="list-sort">排序<select id="list-sort"><option value="date">出發日期近到遠</option><option value="price">價格低到高</option><option value="days">天數少到多</option></select></label>' +
      '<div class="fbar-opts"><label class="check" for="f-open"><input type="checkbox" id="f-open"><span>只找可報名</span></label><label class="check" for="f-go"><input type="checkbox" id="f-go"><span>只找已成團</span></label><button type="button" class="link-btn" id="f-clear">清除全部條件</button></div></div>' +
      '<p class="result-note" id="list-count" aria-live="polite"></p><div class="eds" id="list-rows"></div></div>';
    $('#f-q').value = f.q; $('#f-month').innerHTML = monthOptions(f.month); $('#f-days').value = f.days; $('#f-open').checked = f.open; $('#f-go').checked = f.go; $('#list-sort').value = f.sort;
    $('#f-series').innerHTML = '<option value="">不限主題</option>' + GZ.series.map(function (x) { return '<option value="' + x.key + '"' + (f.series === x.key ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('');
    $('#f-dest').addEventListener('change', function (e) { var d = e.target.value.split(':'); f.region = ''; f.line = ''; f.area = ''; if (d[0] === 'r') f.region = d[1]; if (d[0] === 'a') { f.area = d[1]; f.region = areaOf(d[1]).region.key; } if (d[0] === 'l') { f.line = d[1]; f.region = lineOf(d[1]).region.key; } updateList(); });
    $('#f-series').addEventListener('change', function (e) { f.series = e.target.value; updateList(); });
    $('#f-q').addEventListener('input', function (e) { f.q = e.target.value; updateList(true); });
    $('#f-month').addEventListener('change', function (e) { f.month = e.target.value; updateList(); });
    $('#f-days').addEventListener('change', function (e) { f.days = e.target.value; updateList(); });
    $('#f-open').addEventListener('change', function (e) { f.open = e.target.checked; updateList(); });
    $('#f-go').addEventListener('change', function (e) { f.go = e.target.checked; updateList(); });
    $('#list-sort').addEventListener('change', function (e) { f.sort = e.target.value; updateList(); });
    $('#f-clear').addEventListener('click', function () { resetF(); renderList(); });
    updateList();
  }
  function updateList(typing) {
    var f = S.f, ti = listInfo(), reg = f.region && regionOf(f.region);
    if (!typing || !$('#list-hero').firstChild) $('#list-hero').innerHTML = pageHero(ti); else $('#list-hero h1').textContent = ti.h;
    $('#f-dest').innerHTML = destOptions(f.line ? 'l:' + f.line : f.area ? 'a:' + f.area : f.region ? 'r:' + f.region : '');
    var cnt = function (fn) { return GZ.tours.filter(fn).length; };
    var curArea = f.area || (f.line && lineOf(f.line) && lineOf(f.line).area ? lineOf(f.line).area.key : '');
    $('#list-lines').innerHTML = reg ?
      '<a class="lchip' + (!f.line && !f.area ? ' is-on' : '') + '" href="#r-' + reg.key + '">' + esc(reg.name) + '全部<small>' + cnt(function (t) { return t.region === reg.key; }) + '</small></a>' +
      (reg.areas.length ? areaGroups(reg).filter(function (g) { return g.area; }).map(function (g) { var ks = g.lines.map(function (l) { return l.key; }), n = cnt(function (t) { return ks.indexOf(t.line) > -1; }); return '<a class="lchip is-area' + (curArea === g.area.key ? ' is-on' : '') + (n ? '' : ' is-empty') + '" href="#a-' + g.area.key + '">' + esc(g.area.name) + '<small>' + (n || '規劃中') + '</small></a>'; }).join('') + '<span class="lchip-sep" aria-hidden="true"></span>' : '') +
      reg.lines.filter(function (l) { return !curArea || l.area === curArea; }).map(function (l) { var n = cnt(function (t) { return t.line === l.key; }); return '<a class="lchip' + (f.line === l.key ? ' is-on' : '') + (n ? '' : ' is-empty') + '" href="#l-' + l.key + '">' + esc(l.name) + '<small>' + (n || '規劃中') + '</small></a>'; }).join('') :
      GZ.regions.map(function (r) { return '<a class="lchip" href="#r-' + r.key + '">' + esc(r.name) + '<small>' + cnt(function (t) { return t.region === r.key; }) + '</small></a>'; }).join('');
    $('#list-early').innerHTML = reg && GZ.early && GZ.early.regions.indexOf(reg.key) > -1 ? '<p class="early-strip"><b>早鳥優惠</b><span>' + esc(reg.name) + '系列全線統一<br>兩人同行，第二人現省</span>' + GZ.early.tiers.map(function (x) { return '<i>出發前 ' + x[0] + ' 天<strong class="num">' + money(x[1]) + '</strong></i>'; }).join('') + '</p>' : '';
    var list = GZ.tours.filter(matchTour), big = 1e12;
    list.sort(function (a, b) {
      if (f.sort === 'price') return (minPrice(a) === null ? big : minPrice(a)) - (minPrice(b) === null ? big : minPrice(b));
      if (f.sort === 'days') return a.days - b.days;
      return (firstOpen(a) || '9999') < (firstOpen(b) || '9999') ? -1 : 1;
    });
    $('#list-count').textContent = '共 ' + list.length + ' 條行程';
    var line = f.line && lineOf(f.line);
    $('#list-rows').innerHTML = list.length ? list.map(row).join('') :
      '<div class="empty-box"><h3>' + (line && !GZ.tours.some(function (t) { return t.line === f.line; }) ? esc(line.line.name) + '行程規劃中' : '沒有符合條件的行程') + '</h3><p>可以放寬條件，或把想去的地方告訴我們，由專員為您規劃。</p><div class="btn-row"><a class="btn btn-primary" href="#contact" data-inquiry="客製包團">洽詢客製行程</a><a class="btn btn-line" href="' + esc(GZ.links.line) + '" target="_blank" rel="noopener">LINE 諮詢</a></div></div>';
    paintFav();
  }

  /* ---------- 產品線／主題頁 ---------- */
  function seriesTile(s) {
    var n = GZ.tours.filter(function (t) { return t.series.indexOf(s.key) > -1; }).length;
    return '<a class="theme" href="#s-' + s.key + '"><span class="theme-img">' + frame(s.img, s.name, '800×800') + '</span><span class="theme-copy"><small>' + (s.kind === 'line' ? '產品線' : '主題旅遊') + '</small><b>' + esc(s.name) + '</b><i>' + esc(s.tagline) + '</i></span><em>' + (n ? n + ' 條行程' : '歡迎洽詢') + '</em></a>';
  }
  function renderSeries(s) {
    var tours = GZ.tours.filter(function (t) { return t.series.indexOf(s.key) > -1; });
    var extra = s.key !== 'uncle-b' ? '' :
      '<section class="sec wrap two-col"><div><p class="sh-en">Who is Uncle B</p><h2>歐洲大叔 Uncle B 是誰</h2><p>Uncle B 從 21 歲開始帶團，帶了二十多年，走過 70 多國，有些地方去過幾十次。同一座橋、同一條街，他看過它二十年前的樣子，也知道它現在變成什麼。</p><p>這條產品線把他在頻道上講的故事放進行程：先看影片，再跟著走到現場。</p>' +
      '<div class="btn-row"><a class="btn btn-primary" href="' + esc(GZ.links.youtube) + '" target="_blank" rel="noopener">看 YouTube 頻道</a><a class="btn btn-line" href="' + esc(GZ.links.line) + '" target="_blank" rel="noopener">LINE 諮詢</a></div></div>' +
      '<ol class="ub-list"><li><b>二十多年前和現在</b>同一個歐洲，哪裡不一樣。</li><li><b>歷史和典故</b>在當地學到的，站在現場講。</li><li><b>當地人才知道的事</b>社會小背景，導覽書不寫。</li><li><b>路上聽來的故事</b>小道消息，一路講下去。</li><li><b>真正在吃、在喝、在玩的</b>跟著當地人過日子。</li></ol></section>';
    if (s.key === 'sic') extra =
      '<section class="sec wrap"><header class="sh"><p class="sh-en">How It Works</p><h2>當地參團是什麼</h2><p class="sh-side">格緻自己就是做當地接待的旅行社。</p></header>' +
      '<ol class="flow flow-3"><li><b>機票自己訂</b>哪一天飛、搭哪一家、要不要順路去別的城市，您決定。</li><li><b>到當地集合</b>在指定的城市與時間會合，加入當地出發的行程。</li><li><b>行程結束，原地解散</b>想直接回家，或留下來繼續玩，都可以。</li></ol></section>' +
      '<section class="sec tone" id="trip2eu"><div class="wrap"><header class="sh"><p class="sh-en">Europe Loop Bus</p><h2>歐洲：Trip2EU 循環巴士</h2><p class="sh-side">格緻的合作夥伴，可以透過格緻安排。每條線六到七天、每週出發，一個人也成行。</p></header>' +
      '<ul class="t2-pts"><li><b>30 多個城市自由上下車</b>想搭幾天就搭幾天，不必走完整條線。</li><li><b>可以換線</b>一條線接另一條線，自己拼出跨國路線。</li><li><b>車上有中文導遊</b>每天行程固定，不用自己查交通。</li></ul>' +
      '<div class="table-wrap"><table class="enc-table t2-table"><thead><tr><th scope="col">路線</th><th scope="col">走哪裡</th><th scope="col">天數</th></tr></thead><tbody>' +
      [['荷比德法', '巴黎、盧森堡與荷比盧小鎮', '7 天'], ['義大利・法南', '義大利四大名城、蔚藍海岸、琉森', '7 天'], ['東歐・瑞士', '東歐三國首都、哈修塔特、鐵力士山', '7 天'], ['西班牙・葡萄牙', '馬德里、巴塞隆納、里斯本、安達魯西亞', '7 天'], ['英國・蘇格蘭', '倫敦、劍橋、蘇格蘭高地、溫德米爾湖區', '7 天'], ['義大利', '羅馬、威尼斯、佛羅倫斯、五漁村', '7 天'], ['北歐三國', '斯德哥爾摩、哥本哈根、奧斯陸、松恩峽灣', '7 天'], ['南法・西班牙', '巴塞隆納、亞維儂、波爾多、羅亞爾河谷', '7 天'], ['巴爾幹', '札格瑞布、十六湖、杜布羅夫尼克、塞拉耶佛', '7 天'], ['瑞士', '少女峰、馬特洪峰、琉森、伯恩', '7 天'], ['冰島', '黃金圈、黑沙灘、冰河湖、藍湖', '6 天']]
        .map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td><td class="num">' + r[2] + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="fine">路線、班期與售價以 Trip2EU 公布為準（資料取自 Trip2EU 中文站，2026 年 12 月）。</p>' +
      '<div class="btn-row"><a class="btn btn-primary" href="#contact" data-inquiry="行程諮詢" data-trip="Trip2EU 歐洲循環巴士">透過格緻安排</a><a class="btn btn-outline" href="https://hk.trip2eu.com/" target="_blank" rel="noopener">看 Trip2EU 網站</a><a class="btn btn-outline" href="#extend">接在格緻的團後面：延回續玩</a></div></div></section>';
    var honey = s.key === 'honeymoon';
    if (honey) {
      extra = '<section class="sec wrap"><header class="sh"><p class="sh-en">Honeymoon Gifts</p><h2>蜜月禮，格緻準備</h2><p class="sh-side">報名時說一聲是蜜月旅行就有</p></header>' +
        '<div class="hm-gifts"><div class="hm-gift"><p class="ext-n">01</p><h3>紅酒</h3><p>為兩位準備一瓶紅酒，旅途中找個晚上慢慢喝</p></div>' +
        '<div class="hm-gift is-secret"><p class="ext-n">02</p><h3>神秘小禮物</h3><p>內容先不說，出發時由領隊交到兩位手上</p></div>' +
        '<div class="hm-gift"><p class="ext-n">03</p><h3>怎麼拿</h3><p>報名表勾選「蜜月旅行」，或直接告訴專員，其他都由格緻準備</p></div></div>' +
        '<div class="btn-row"><a class="btn btn-primary" href="#contact" data-inquiry="行程諮詢" data-trip="蜜月旅行">詢問蜜月行程</a><a class="btn btn-line" href="' + esc(GZ.links.line) + '" target="_blank" rel="noopener">LINE 諮詢</a><a class="btn btn-outline" href="#extend">想多留幾天：延回續玩</a></div></section>';
      if (!tours.length) tours = GZ.tours.filter(function (t) { return t.region === 'europe'; }).slice(0, 3);   // 還沒指定蜜月行程時，先列歐洲線
    }
    $('#series-root').innerHTML = pageHero({ en: s.kind === 'line' ? 'PRODUCT LINE' : 'THEME', h: s.name, sub: s.tagline, sub2: s.desc, img: s.img, shot: s.name, hero: true, crumb: '<a href="#home">首頁</a> › ' + '<a href="#themes">' + (s.kind === 'line' ? '產品線' : '主題旅遊') + '</a> › ' + esc(s.name) }) + extra +
      '<section class="sec wrap"><header class="sh"><p class="sh-en">Journeys</p><h2>' + (honey ? '適合蜜月的行程' : esc(s.name) + '行程') + '</h2><p class="sh-side">共 ' + tours.length + ' 條行程</p></header>' +
      (tours.length ? '<div class="eds">' + tours.map(row).join('') + '</div>' : '<div class="empty-box"><h3>行程規劃中</h3><p>把日期、人數與想去的地方告訴我們，由專員為您安排。</p><div class="btn-row"><a class="btn btn-primary" href="#contact" data-inquiry="客製包團">提出需求</a></div></div>') + '</section>' +
      '<section class="sec tone"><div class="wrap"><header class="sh"><p class="sh-en">More Themes</p><h2>其他主題與產品線</h2></header><div class="themes wide">' + GZ.series.filter(function (x) { return x.key !== s.key; }).map(seriesTile).join('') + '</div></div></section>';
    paintFav();
  }

  /* ---------- 出團情報表 ---------- */
  function allRows() {
    var rows = [];
    bookable().forEach(function (t) { deps(t).forEach(function (d) { rows.push({ t: t, d: d }); }); });
    rows.sort(function (a, b) { return a.d.date < b.d.date ? -1 : a.d.date > b.d.date ? 1 : a.t.id - b.t.id; });
    return rows;
  }
  /* skip：算某一排分頁的團數時，略過那一排自己的條件 */
  function boardRows(f, skip) {
    var q = (f.q || '').trim().toLowerCase();
    return allRows().filter(function (r) {
      if (skip !== 'region' && f.region && r.t.region !== f.region) return false;
      if (skip !== 'region' && skip !== 'line' && f.line && r.t.line !== f.line) return false;
      if (skip !== 'month' && f.month && r.d.date.indexOf(f.month) !== 0) return false;
      if (skip !== 'status' && f.status && r.d.status !== f.status) return false;
      if (skip !== 'sale' && f.sale && !r.d.was) return false;
      if (skip !== 'season' && f.season && seasonOf(f.season) && !inSeason(seasonOf(f.season), 't', r.d.date)) return false;
      if (f.sellable && !(r.d.status === 'open' || r.d.status === 'go' || r.d.status === 'few')) return false;
      if (q && (r.t.title + groupNo(r.t, r.d) + r.t.airline + lineOf(r.t.line).line.name + lineOf(r.t.line).region.name).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function boardHtml(rows, grouped) {
    var head = '<thead><tr><th>出發日期</th><th>團號</th><th>行程</th><th>天數</th><th>航空公司</th><th class="r">售價／人</th><th class="r">可售／總機位</th><th>出團狀態</th><th><span class="sr">報名</span></th></tr></thead>';
    if (!rows.length) return head + '<tbody><tr><td colspan="9" class="empty">沒有符合條件的團期，請放寬月份、區域或狀態。</td></tr></tbody>';
    var body = '', last = '';
    rows.forEach(function (r) {
      var st = STATUS[r.d.status], m = r.d.date.slice(0, 7);
      if (grouped && m !== last) {
        last = m;
        var n = rows.filter(function (x) { return x.d.date.indexOf(m) === 0; }).length;
        body += '<tr class="b-month"><th colspan="9" scope="colgroup">' + m.slice(0, 4) + ' 年 ' + Number(m.slice(5)) + ' 月<small>' + n + ' 團</small></th></tr>';
      }
      body += '<tr class="' + (r.d.status === 'go' ? 'is-go' : '') + '"><td class="b-date"><b>' + slash(r.d.date) + '</b>（' + parts(r.d.date).w + '）</td><td class="num">' + groupNo(r.t, r.d) + '</td>' +
        '<td class="b-title"><a href="#tour-' + r.t.id + '" data-pickdate="' + r.t.id + '|' + r.d.date + '">' + esc(r.t.title) + '</a><span class="b-sub">' + pathText(r.t) + badges(r.t) + '</span></td><td>' + daysText(r.t) + '</td><td>' + esc(r.t.airline) + '</td><td class="r num">' + priceCell(r.d) + '</td><td class="r num">' + r.d.avail + '／' + r.d.total + '</td>' +
        '<td><span class="pill ' + st[1] + '">' + st[0] + '</span>' + (r.d.was ? '<span class="sale-tag">特價</span>' : '') + '</td><td>' + (canBook(r.d) ? '<a class="btn btn-sm ' + (BOOK_TEXT[r.d.status] ? 'btn-outline' : 'btn-red') + '" href="#booking" data-book="' + r.t.id + '" data-date="' + r.d.date + '">' + (BOOK_TEXT[r.d.status] || '報名') + '</a>' : '<span class="muted">已截止</span>') + '</td></tr>';
    });
    return head + '<tbody>' + body + '</tbody>';
  }
  /* 檔期照「下一次出發期間」由近到遠排 */
  function seasonsByNext() {
    return GZ.seasons.map(function (se) { return { se: se, r: seasonNext(se, 't') }; }).filter(function (x) { return x.r; }).sort(function (a, b) { return a.r[0] < b.r[0] ? -1 : a.r[0] > b.r[0] ? 1 : 0; });
  }
  function renderFest() {
    var rows = allRows().filter(function (r) { return canBook(r.d); }), list = seasonsByNext();
    $('#home-fest-sec').hidden = !list.length;
    $('#home-fest').innerHTML = list.map(function (x) {
      var mine = rows.filter(function (r) { return inSeason(x.se, 't', r.d.date); }), low = mine.reduce(function (m, r) { return m === null || r.d.price < m ? r.d.price : m; }, null);
      var inner = '<span class="fest-date num">' + slash(x.r[0]).slice(5) + ' – ' + slash(x.r[1]).slice(5) + '<small>' + x.r[0].slice(0, 4) + '</small></span><b>' + esc(x.se.name) + '</b><span class="fest-n">' + (mine.length ? mine.length + ' 團出發・' + money(low) + ' 起' : '團期規劃中') + '</span>';
      return mine.length ? '<a class="fest" style="--c:' + x.se.color + '" href="#departures" data-season="' + esc(x.se.key) + '">' + inner + '</a>' : '<span class="fest is-empty" style="--c:' + x.se.color + '">' + inner + '</span>';
    }).join('');
  }
  function tabBtn(key, val, on, label, n) { return '<button type="button" class="db-tab' + (on ? ' is-on' : '') + '" data-k="' + key + '" data-v="' + val + '" aria-pressed="' + on + '"' + (n === 0 && !on ? ' disabled' : '') + '>' + label + '<i>' + n + '</i></button>'; }
  function renderBoard() {
    var f = S.db, cnt = function (rows, fn) { return rows.filter(fn).length; };
    var mRows = boardRows(f, 'month'), rRows = boardRows(f, 'region'), lRows = boardRows(f, 'line'), sRows = boardRows(f, 'status');
    $('#db-months').innerHTML = tabBtn('month', '', !f.month, '<b>全部月份</b>', mRows.length) + allMonths().map(function (m) {
      return tabBtn('month', m, f.month === m, '<small>' + m.slice(0, 4) + '</small><b>' + Number(m.slice(5)) + ' 月</b>', cnt(mRows, function (r) { return r.d.date.indexOf(m) === 0; }));
    }).join('');
    $('#db-regions').innerHTML = tabBtn('region', '', !f.region, '全部區域', rRows.length) + GZ.regions.map(function (r) {
      return tabBtn('region', r.key, f.region === r.key, esc(r.name), cnt(rRows, function (x) { return x.t.region === r.key; }));
    }).join('');
    var reg = f.region && regionOf(f.region);
    $('#db-lines-row').hidden = !reg;
    $('#db-lines').innerHTML = reg ? tabBtn('line', '', !f.line, esc(reg.name) + '全部', lRows.length) + reg.lines.map(function (l) {
      var la = lineArea(reg, l); return tabBtn('line', l.key, f.line === l.key, (la ? '<small>' + esc(la.name) + '</small>' : '') + esc(l.name), cnt(lRows, function (x) { return x.t.line === l.key; }));
    }).join('') : '';
    $('#db-status').innerHTML = tabBtn('status', '', !f.status, '全部狀態', sRows.length) + Object.keys(STATUS).map(function (k) {
      return tabBtn('status', k, f.status === k, '<span class="dot ' + STATUS[k][1] + '"></span>' + STATUS[k][0], cnt(sRows, function (x) { return x.d.status === k; }));
    }).join('') + '<button type="button" class="db-tab sale' + (f.sale ? ' is-on' : '') + '" data-k="sale" data-v="1" aria-pressed="' + !!f.sale + '">只看特價團<i>' + cnt(boardRows(f, 'sale'), function (x) { return x.d.was; }) + '</i></button>';
    var seRows = boardRows(f, 'season');
    $('#db-seasons-row').hidden = !GZ.seasons.length;
    $('#db-seasons').innerHTML = tabBtn('season', '', !f.season, '不限檔期', seRows.length) + seasonsByNext().map(function (x) {
      return tabBtn('season', x.se.key, f.season === x.se.key, esc(x.se.name) + '<small>' + md(x.r[0]) + '–' + md(x.r[1]) + '</small>', cnt(seRows, function (r) { return inSeason(x.se, 't', r.d.date); }));
    }).join('');
    if ($('#db-q').value !== f.q) $('#db-q').value = f.q;
    var rows = boardRows(f);
    $('#board').innerHTML = boardHtml(rows, true);
    $('#board-count').innerHTML = '共 <b>' + rows.length + '</b> 團，其中已成團 <b>' + cnt(rows, function (r) { return r.d.status === 'go'; }) + '</b> 團';
  }

  /* ---------- 首頁 ---------- */
  /* 大橫幅輪播：每 5 秒自動換下一張，滑鼠停在上面也照換；只有按「暫停」或系統設定減少動態時才停 */
  /* 大橫幅：淡入淡出換圖。DUR 每張停留多久（毫秒）；淡入淡出的秒數在 css 的 --sl-fade */
  var SL = { n: 0, cur: -1, timer: null, user: false, DUR: 5000 };
  var noMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function slIdx() { return SL.cur < 0 ? 0 : SL.cur; }
  function slGo(i) {
    if (!SL.n) return;
    SL.cur = ((i % SL.n) + SL.n) % SL.n;
    $$('#slider .slide').forEach(function (el, k) { var on = k === SL.cur; el.classList.toggle('is-on', on); el.setAttribute('aria-hidden', String(!on)); });
    $$('#sl-dots button').forEach(function (b, k) { b.classList.toggle('is-on', k === SL.cur); b.setAttribute('aria-current', k === SL.cur ? 'true' : 'false'); });
    slArm();
  }
  function slArm() {
    clearTimeout(SL.timer);
    var stop = SL.user || noMotion.matches;
    $('#slider-wrap').classList.toggle('is-paused', stop);
    if (stop) return;
    SL.timer = setTimeout(function () { if ($('[data-view="home"]').hidden || document.hidden) slArm(); else slGo(SL.cur + 1); }, SL.DUR);
  }
  function seasonNow() {
    if (S.season === 'none') return null;
    if (S.season !== 'auto') return seasonOf(S.season) || null;
    var iso = todayIso();
    return GZ.seasons.filter(function (x) { return inSeason(x, 's', iso); })[0] || null;
  }
  /* 標題裡的全形空白是斷句點：每一段包成一塊，換行只會斷在段與段之間 */
  function phrases(x) { return esc(x).split('　').map(function (w) { return '<span>' + w + '</span>'; }).join(' '); }
  function slideAttrs(c) { return ' href="' + esc(c.href) + '"' + (c.href === '#tours' ? ' data-reset' : '') + (c.sale ? ' data-sale' : '') + (c.season ? ' data-season="' + esc(c.season) + '"' : ''); }
  function slideList() { var se = seasonNow(), list = GZ.campaigns.slice(); if (se) list[0] = seasonSlide(se); return list; }
  function renderSlides() {
    var list = slideList();
    SL.n = list.length;
    $('#slider').innerHTML = list.map(function (c, i) {
      return '<div class="slide">' + frame(c.img, c.title, '2400×1350 橫式', '', !i) + '<div class="slide-shade" aria-hidden="true"></div><div class="slide-copy"><p class="slide-kick">' + esc(c.kicker) + '</p><p class="slide-title">' + phrases(c.title) + '</p><p class="slide-text">' + esc(c.text) + '</p><a class="slide-cta"' + slideAttrs(c) + '>' + esc(c.cta) + '</a></div></div>';
    }).join('');
    $('#sl-dots').innerHTML = list.map(function (c, i) { return '<button type="button" data-i="' + i + '" aria-label="第 ' + (i + 1) + ' 張：' + esc(c.title) + '"></button>'; }).join('');
    SL.cur = -1; slGo(0);
    renderNews(list);
  }
  /* 本月焦點：第一則放大，其餘排成清單（內容和大橫幅同一份，在後台「首頁橫幅」改） */
  function renderNews(list) {
    var d = new Date(), a = list[0], rest = list.slice(1, 5);
    $('#news-issue').textContent = 'ISSUE ' + d.getFullYear() + '.' + pad(d.getMonth() + 1);
    $('#home-news').innerHTML = '<a class="news-main"' + slideAttrs(a) + '><span class="news-main-img">' + frame(a.img, a.title, '1600×1200') + '</span><span class="news-main-copy"><i>' + esc(a.kicker) + '</i><b>' + phrases(a.title) + '</b><span>' + esc(a.text) + '</span><em>' + esc(a.cta) + '</em></span></a>' +
      '<ol class="news-list">' + rest.map(function (c, i) { return '<li><a' + slideAttrs(c) + '><span class="news-n num">' + pad(i + 2) + '</span><span class="news-thumb">' + frame(c.img, c.title, '800×600') + '</span><span class="news-body"><i>' + esc(c.kicker) + '</i><b>' + esc(c.title) + '</b><span>' + esc(c.text) + '</span></span><em aria-hidden="true">→</em></a></li>'; }).join('') + '</ol>';
  }
  function bindSlider() {
    var sl = $('#slider'), wrap = $('#slider-wrap');
    $('#sl-dots').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) slGo(Number(b.getAttribute('data-i'))); });
    $('#sl-prev').addEventListener('click', function () { slGo(slIdx() - 1); });
    $('#sl-next').addEventListener('click', function () { slGo(slIdx() + 1); });
    wrap.style.setProperty('--sl-dur', SL.DUR + 'ms');
    /* 手機左右滑動換圖；滑動距離夠才算，才不會誤觸按鈕 */
    var sx = null, sy = 0, swiped = false;
    sl.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; swiped = false; });
    sl.addEventListener('pointerup', function (e) { if (sx === null) return; var dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = true; slGo(SL.cur + (dx < 0 ? 1 : -1)); } });
    sl.addEventListener('pointercancel', function () { sx = null; });
    sl.addEventListener('click', function (e) { if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; } }, true);
    sl.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); slGo(slIdx() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); slGo(slIdx() - 1); } });
    $('#sl-toggle').addEventListener('click', function () { SL.user = !SL.user; this.textContent = SL.user ? '播放' : '暫停'; this.setAttribute('aria-pressed', String(SL.user)); slArm(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) slArm(); });
  }
  /* 節慶版面：依日期自動套用（資料在 GZ.seasons），雪花或彩紙只落在大橫幅上 */
  function applySeason() {
    var se = seasonNow(), fx = '';
    document.body.className = se ? 'season-on season-' + se.key : '';
    $('#marquee').style.setProperty('--fest', se ? se.color : ''); if (!se) $('#marquee').style.removeProperty('--fest');
    if (se && se.effect) {
      for (var i = 0; i < 42; i++) {
        var size = se.effect === 'snow' ? 3 + Math.random() * 7 : se.effect === 'petal' ? 7 + Math.random() * 6 : 6 + Math.random() * 6;
        fx += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + size.toFixed(1) + 'px;height:' + (se.effect === 'snow' ? size : size * 1.6).toFixed(1) + 'px;animation-duration:' + (7 + Math.random() * 9).toFixed(1) + 's;animation-delay:-' + (Math.random() * 16).toFixed(1) + 's;--drift:' + (Math.random() * 80 - 40).toFixed(0) + 'px"></i>';
      }
    }
    var layer = $('#fx'); layer.className = 'fx' + (se && se.effect ? ' fx-' + se.effect : ''); layer.innerHTML = fx;
    $('#mq-label').textContent = se ? se.saleLabel : '特價團快訊';
    var pick = $('#season-pick'), opts = '<option value="auto">自動（依今天日期）</option>' + GZ.seasons.map(function (x) { return '<option value="' + esc(x.key) + '">' + esc(x.name) + '</option>'; }).join('') + '<option value="none">平日</option>';
    if (pick.getAttribute('data-o') !== opts) { pick.innerHTML = opts; pick.setAttribute('data-o', opts); }
    if (S.season !== 'auto' && S.season !== 'none' && !seasonOf(S.season)) S.season = 'auto';
    pick.value = S.season;
    renderSlides();
  }
  /* 特價團跑馬燈：有填原價（was）的團期自動進來，一條行程一則，寫最低特價「起」。
     MQ_SPEED 是每秒移動的像素，數字越小越慢。 */
  var MQ_SPEED = 49;
  function mqTune() {
    var mv = $('#mq-move'), w = mv.scrollWidth / 2;
    if (w) mv.style.animationDuration = Math.round(w / MQ_SPEED) + 's';
    var cb = $('#coinbar-move'), cw = cb ? cb.scrollWidth / 2 : 0;
    if (cw) cb.style.animationDuration = Math.round(cw / (MQ_SPEED * 0.55)) + 's';   // 小行比大行慢，方向相反
  }
  /* 安可幣小行：永遠在跑，不看有沒有特價團 */
  function renderCoinbar() {
    var one = '<span class="cb-item cb-name"><i class="cb-coin"></i>安可幣</span><span class="cb-item">介紹一位朋友，您賺 <b class="num">3,000</b> 安可幣</span><span class="cb-item"><i class="cb-dot"></i>朋友賺 <b class="num">NT$3,000</b> 現金</span><span class="cb-item"><i class="cb-dot"></i>1 幣抵 NT$1</span><span class="cb-item"><i class="cb-dot"></i>別家旅行社的團，也能抵</span><span class="cb-item cb-go">看安可幣 →</span>';
    var eb = '';
    if (GZ.early && GZ.early.tiers) {
      var firsts = (GZ.early.first || []).map(function (x) { var t = tourById(x.tour), d = t && depOf(t, x.date), e = d && earlyFor(t, d); return e && e.first ? '<span class="cb-item"><i class="cb-dot"></i>' + esc(x.name) + '：' + esc(magOf(t) ? magOf(t).name : t.title) + ' ' + md(x.date) + ' 首發團，前 ' + x.pairs + ' 對第二人現省 <b class="num">' + money(x.off) + '</b></span>' : ''; }).join('');
      eb = '<span class="cb-grp" data-go="#r-europe"><span class="cb-item cb-name cb-eb"><i class="cb-tag"></i>早鳥優惠</span><span class="cb-item">歐洲系列全線，兩人同行第二人現省</span>' +
        GZ.early.tiers.map(function (x) { return '<span class="cb-item"><i class="cb-dot"></i>出發前 ' + x[0] + ' 天 <b class="num">' + money(x[1]) + '</b></span>'; }).join('') + firsts + '<span class="cb-item cb-go">看歐洲行程 →</span></span>';
    }
    var set = '<span class="cb-set">' + one + eb + one + eb + (eb ? '' : one) + '</span>';
    $('#coinbar-move').innerHTML = set + set;
  }
  function renderMarquee() {
    var tours = GZ.tours.filter(hasSale);
    renderCoinbar();
    $('#marquee').hidden = !tours.length; if (!tours.length) { mqTune(); return; }
    var items = function (dup) {
      return tours.map(function (t) {
        var sale = deps(t).filter(function (d) { return d.was && canBook(d); });
        var low = sale.reduce(function (m, d) { return d.price < m.price ? d : m; }, sale[0]);
        return '<a class="mq-item" href="#tour-' + t.id + '" data-pickdate="' + t.id + '|' + low.date + '"' + (dup ? ' tabindex="-1"' : '') + '><span>' + esc(t.title) + '</span><s>' + money(low.was) + '</s><strong class="num">' + money(low.price) + '</strong><i>起</i><em>省 ' + money(low.was - low.price) + '</em><b class="num">' + sale.map(function (d) { return md(d.date) + (d.status === 'go' ? '<span class="mq-go">已成團</span>' : ''); }).join('、') + ' 出發</b></a>';
      }).join('');
    };
    $('#mq-move').innerHTML = '<div class="mq-set">' + items(false) + '</div><div class="mq-set" aria-hidden="true">' + items(true) + '</div>';
    mqTune();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(mqTune);
  }
  /* 橫向跑動的行程橫幅：有團期的行程自動排進來，一直往左跑；滑鼠移上去或按「暫停橫幅」會停。RUN_SPEED 每秒移動的像素 */
  var RUN_SPEED = 34;
  function runTune() { var mv = $('#home-run .run-move'); if (!mv) return; var w = mv.scrollWidth / 2; if (w) mv.style.animationDuration = Math.round(w / RUN_SPEED) + 's'; }
  function renderRun() {
    var tours = bookable().slice(0, 10);
    var coin = function (dup) { return '<a class="run-item run-coin" href="#encore"' + (dup ? ' tabindex="-1"' : '') + '><span class="run-img run-coin-art" aria-hidden="true"><span class="coin"><small>ENCORE</small><b class="num">3,000</b><small>COIN</small></span></span><span class="run-copy"><i>Encore Coin</i><b>介紹一位朋友，您賺 3,000 安可幣</b><span class="price">朋友賺 NT$3,000 現金</span></span></a>'; };
    var set = function (dup) { return coin(dup) + tours.map(function (t) { return '<a class="run-item" href="#tour-' + t.id + '"' + (dup ? ' tabindex="-1"' : '') + '><span class="run-img">' + frame(t.card, t.title, '800×600') + saleTag(t) + '</span><span class="run-copy"><i>' + lineEn(t) + '</i><b>' + esc(t.title) + '</b>' + priceHtml(t, true) + '</span></a>'; }).join(''); };
    $('#home-run').innerHTML = tours.length ? '<div class="run-move"><div class="run-set">' + set(false) + '</div><div class="run-set" aria-hidden="true">' + set(true) + '</div></div>' : '';
    runTune();
  }
  function renderHome() {
    $('#sr-dest').innerHTML = destOptions('');
    $('#sr-month').innerHTML = monthOptions('');
    var rows = allRows();
    $('#sr-hot').innerHTML = '<span>熱門</span>' + GZ.regions.map(function (r) { return '<a href="#r-' + r.key + '">' + esc(r.name) + '</a>'; }).join('') +
      GZ.series.filter(function (x) { return x.kind === 'theme'; }).slice(0, 3).map(function (x) { return '<a href="#s-' + x.key + '">' + esc(x.name) + '</a>'; }).join('') +
      '<a href="#departures" data-dbstatus="go">已成團</a><a href="#departures" data-sale>特價團</a><a class="hot-all" href="#departures">全部 ' + rows.length + ' 個出發梯次</a>';
    $('#home-series').innerHTML = GZ.series.map(seriesTile).join('');
    var hb = $('#home-board'); if (hb) hb.innerHTML = boardHtml(boardRows({ sellable: true }).slice(0, 6));
    renderFest();
    renderHomeTours();
    renderRun();
    $('#home-regions').innerHTML = GZ.regions.map(function (r, i) {
      var tours = GZ.tours.filter(function (t) { return t.region === r.key; }), nd = rows.filter(function (x) { return x.t.region === r.key && canBook(x.d); }).length;
      return '<article class="dest-item"><a class="dest-img" href="#r-' + r.key + '">' + frame(r.img, r.shot, '1200×1500 直式') + '<span class="dest-copy"><span class="dest-no">' + pad(i + 1) + '<i></i>' + esc(r.en) + '</span><b>' + esc(r.name) + '</b><em>' + tours.length + ' 條行程・' + nd + ' 個團期可報名</em></span></a>' +
        (function () {
          var a = function (l) { var n = tours.filter(function (t) { return t.line === l.key; }).length; return '<a href="#l-' + l.key + '"' + (n ? '' : ' class="is-empty"') + '>' + esc(l.name) + '<small>' + (n || '規劃中') + '</small></a>'; };
          if (!r.areas.length) return '<ul class="dest-lines">' + r.lines.map(function (l) { return '<li>' + a(l) + '</li>'; }).join('') + '</ul>';
          return '<ul class="dest-lines has-areas">' + areaGroups(r).map(function (g) { return '<li class="dest-grp">' + (g.area ? '<a class="dest-area" href="#a-' + g.area.key + '">' + esc(g.area.name) + '</a>' : '<span class="dest-area">其他</span>') + '<span class="dest-sub">' + g.lines.map(a).join('') + '</span></li>'; }).join('') + '</ul>';
        })() + '</article>';
    }).join('');
    paintFav();
  }
  function renderHomeTours() {
    if (S.homeTab !== 'all' && !regionOf(S.homeTab)) S.homeTab = 'all';
    var tabs = [{ key: 'all', name: '全部' }].concat(GZ.regions);
    $('#home-tabs').innerHTML = tabs.map(function (r) { return '<button type="button" class="chip-btn' + (S.homeTab === r.key ? ' is-on' : '') + '" data-k="' + r.key + '" aria-pressed="' + (S.homeTab === r.key) + '">' + esc(r.name) + '</button>'; }).join('');
    $$('#home-tabs button').forEach(function (b) { b.addEventListener('click', function () { S.homeTab = b.getAttribute('data-k'); renderHomeTours(); $('#home-tabs button[data-k="' + S.homeTab + '"]').focus(); }); });
    var list = GZ.tours.filter(function (t) { return S.homeTab === 'all' || t.region === S.homeTab; }).slice(0, 4);
    $('#home-tours').innerHTML = list.map(card).join('');
    paintFav();
  }

  /* ---------- 會員（設計稿：示範會員流程與版面，尚未接會員系統，不會建立帳號或儲存密碼） ---------- */
  var MTABS = [['home', '會員首頁'], ['rewards', '安可幣'], ['fav', '我的收藏'], ['orders', '我的報名'], ['profile', '個人資料']];
  /* 跟團集章卡：n = 已蓋的章數（說明頁傳 0） */
  var STAMP_GIFT = { 3: '團費折 NT$5,000', 5: '團費折 NT$5,200', 6: '折 NT$10,000・可轉讓' };
  function stampCard(n) {
    var set = function (name, en, from, cls) {
      var li = '';
      for (var i = from; i < from + 3; i++) li += '<li class="' + (STAMP_GIFT[i] ? 'has-gift' : '') + (i <= n ? ' is-on' : '') + '"><span class="stamp-o"><small>第</small><b class="num">' + i + '</b><small>團</small></span><em>' + (STAMP_GIFT[i] || '蓋一個章') + '</em></li>';
      return '<div class="stamp-set' + cls + '"><p class="stamp-name"><i>' + en + '</i><b>' + name + '</b><small>第 ' + from + '–' + (from + 2) + ' 團</small></p><ol>' + li + '</ol></div>';
    };
    return '<div class="stamps">' + set('萬事打卡', 'CARD 1', 1, '') + set('安可翡翠卡', 'CARD 2', 4, ' jade') + '</div>';
  }
  function paintMember() { $('#mem-label').textContent = S.member ? '會員中心' : '會員登入'; }
  function favCards() {
    var list = S.fav.map(tourById).filter(Boolean);
    return list.length ? '<div class="cards">' + list.map(card).join('') + '</div>' : '<div class="empty-box"><h3>還沒有收藏的行程</h3><p>在行程卡片或行程頁按愛心，就會收在這裡，方便之後比較。</p><div class="btn-row"><a class="btn btn-primary" href="#tours" data-reset>去找行程</a></div></div>';
  }
  function renderMember() {
    var root = $('#member-root'), m = S.member;
    if (!m) {
      var join = S.mtab === 'join';
      root.innerHTML = '<div class="mb-auth"><div class="mb-art">' + frame('swiss.jpg', '', '', '瑞士山湖風景') + '<div class="mb-art-copy"><p class="sh-en">Membership</p><h1>格緻會員</h1><p>收藏喜歡的行程，報名、付款與行前資料都在同一個地方；新團與特價優先通知。</p><p>介紹朋友賺安可幣，跟團還能集章折團費。<a href="#encore">看安可幣</a></p></div></div>' +
        '<div class="mb-panel"><p class="mb-demo"><span class="demo-chip">示範模式</span></p><div class="mb-switch" role="group" aria-label="登入或加入"><button type="button" data-mtab="home" aria-pressed="' + !join + '"' + (join ? '' : ' class="is-on"') + '>會員登入</button><button type="button" data-mtab="join" aria-pressed="' + join + '"' + (join ? ' class="is-on"' : '') + '>加入會員</button></div>' +
        '<form id="mb-form" novalidate>' + (join ? '<label for="mb-name">姓名<input id="mb-name" type="text" autocomplete="name"></label>' : '') +
        '<label for="mb-id">手機或 Email<input id="mb-id" type="text" autocomplete="username" placeholder="09xx-xxx-xxx 或 name@example.com"></label>' +
        '<label for="mb-pw">密碼<input id="mb-pw" type="password" autocomplete="' + (join ? 'new-password' : 'current-password') + '"></label>' +
        (join ? '<label class="check" for="mb-agree"><input type="checkbox" id="mb-agree"><span>我同意會員條款與<a href="#privacy">隱私權政策</a></span></label><label class="check" for="mb-news"><input type="checkbox" id="mb-news"><span>我願意收到格緻的新行程與優惠訊息（LINE 或 Email），之後隨時可以取消</span></label>' : '') +
        '<p class="err" id="mb-err" role="alert"></p><button class="btn btn-primary btn-block btn-lg" type="submit">' + (join ? '建立會員' : '登入') + '</button></form>' +
        '<p class="mb-or"><span>或使用</span></p><div class="mb-sso"><button type="button" class="btn btn-line btn-block" data-sso="LINE">LINE 帳號' + (join ? '加入' : '登入') + '</button><button type="button" class="btn btn-outline btn-block" data-sso="Google">Google 帳號' + (join ? '加入' : '登入') + '</button></div>' +
        '<p class="fine">這是設計稿：按下' + (join ? '建立會員' : '登入') + '只會在這次瀏覽中模擬會員狀態，不會建立帳號，也不會儲存密碼。正式上線時接上會員系統。</p></div></div>' +
        '<section class="sec wrap"><header class="sh"><p class="sh-en">Saved</p><h2>我的收藏</h2><p class="sh-side">還沒登入也可以先收藏。</p></header>' + favCards() + '</section>';
      var enter = function (name, id) { S.member = { name: name || '格緻旅客', id: id || '', phone: /^[\d\-+ ]+$/.test(id || '') ? id : '', email: /@/.test(id || '') ? id : '', line: '', since: todayIso() }; S.mtab = 'home'; paintMember(); renderMember(); window.scrollTo(0, 0); toast('示範：已進入會員中心'); };
      $('#mb-form').addEventListener('submit', function (e) {
        e.preventDefault(); var id = $('#mb-id').value.trim(), err = '';
        if (join && !$('#mb-name').value.trim()) err = '請填寫姓名'; else if (!id) err = '請填寫手機或 Email'; else if (!$('#mb-pw').value) err = '請輸入密碼'; else if (join && !$('#mb-agree').checked) err = '請勾選同意會員條款';
        $('#mb-err').textContent = err; if (!err) enter(join ? $('#mb-name').value.trim() : id.split('@')[0], id);
      });
      $$('[data-sso]', root).forEach(function (b) { b.addEventListener('click', function () { enter(b.getAttribute('data-sso') + ' 會員', ''); }); });
      paintFav(); return;
    }
    if (!MTABS.some(function (x) { return x[0] === S.mtab; })) S.mtab = 'home';
    var favN = S.fav.filter(function (id) { return tourById(id); }).length, od = S.bk.done, body = '';
    if (S.mtab === 'home') {
      body = '<div class="mb-stats"><a href="#member" data-mtab="fav"><b class="num">' + favN + '</b><span>收藏的行程</span></a><a href="#member" data-mtab="orders"><b class="num">' + (od ? 1 : 0) + '</b><span>報名紀錄</span></a><a href="#departures"><b class="num">' + allRows().filter(function (r) { return r.d.status === 'go'; }).length + '</b><span>已成團的團期</span></a></div>' +
        '<div class="mb-two"><div><h3>會員可以做的事</h3><ul class="mem-pts"><li><b>收藏行程</b>把想去的行程放在一起比較。</li><li><b>線上查訂單</b>報名紀錄、付款狀態與團號。</li><li><b>行前資料</b>說明會資料、集合通知與領隊通連結。</li><li><b>優先通知</b>新團上架、特價團與成團消息。</li><li><b>安可幣</b>介紹一位新朋友出團，您賺 3,000 安可幣，1 幣抵 NT$1。</li><li><b>跟團集章</b>每跟一團蓋一個章，第 3、5、6 團折團費。</li></ul><div class="btn-row"><a class="btn btn-outline" href="#member" data-mtab="rewards">我的安可幣</a></div></div>' +
        '<div><h3>最近收藏</h3>' + (favN ? '<ul class="mb-mini">' + S.fav.map(tourById).filter(Boolean).slice(0, 3).map(function (t) { return '<li>' + miniCard(t) + '</li>'; }).join('') + '</ul>' : '<p class="muted">還沒有收藏。看到喜歡的行程，按愛心就會出現在這裡。</p>') + '<div class="btn-row"><a class="btn btn-outline" href="#tours" data-reset>去找行程</a></div></div></div>';
    } else if (S.mtab === 'rewards') {
      body = '<div class="mb-stats"><a href="#encore-coin"><b class="num">0</b><span>安可幣餘額</span></a><a href="#encore-coin"><b class="num">0</b><span>我介紹的新朋友</span></a><a href="#encore-stamp"><b class="num">0<i>／6</i></b><span>跟團集章</span></a></div>' +
        '<h3 class="mb-h">我的集章卡</h3>' + stampCard(0) +
        '<div class="mb-two enc-mb"><div><h3>安可幣明細</h3><p class="muted">還沒有入帳紀錄。介紹的新朋友成功出團、領隊核對後，3,000 安可幣會記在這裡；折抵時用多少扣多少。</p></div>' +
        '<div><h3>介紹朋友的確認碼</h3><p class="muted">拿一組確認碼傳給朋友，朋友報名時輸入，團費折 NT$3,000；朋友回國後，您入帳 3,000 安可幣。一組只給一位朋友用一次</p>' +
        '<div class="enc-code" id="enc-code" hidden><span>您的確認碼</span><b class="num" id="enc-code-v"></b><button type="button" class="btn btn-outline" id="enc-copy">複製</button></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-primary" id="enc-gen">拿一組確認碼</button><a class="btn btn-outline" href="#encore-who">看介紹資格</a></div></div></div>' +
        '<p class="fine">示範模式：這裡的章數與餘額是 0，確認碼也只是示範；正式上線後由會員系統發碼、核對並帶入實際紀錄。</p>';
    } else if (S.mtab === 'fav') body = favCards();
    else if (S.mtab === 'orders') {
      var x = od && bkTotal();
      body = od && x && x.t && x.d ? '<article class="mb-order"><header><span class="pill st-open">示範訂單・尚未付款</span><b class="num">' + esc(od.no) + '</b></header><h3><a href="#tour-' + x.t.id + '">' + esc(x.t.title) + '</a></h3>' +
        '<dl class="sum wide"><div><dt>團號</dt><dd class="num">' + groupNo(x.t, x.d) + '</dd></div><div><dt>出發</dt><dd>' + slash(x.d.date) + '（' + parts(x.d.date).w + '）・' + S.bk.pax + ' 人</dd></div><div><dt>應付金額</dt><dd class="num">' + money(x.total) + '</dd></div><div><dt>付款方式</dt><dd>' + METHOD[S.bk.method] + '</dd></div></dl>' +
        '<div class="btn-row"><a class="btn btn-primary" href="#booking">查看報名內容</a><a class="btn btn-line" href="' + esc(GZ.links.line) + '" target="_blank" rel="noopener">LINE 問專員</a></div></article>' :
        '<div class="empty-box"><h3>還沒有報名紀錄</h3><p>線上報名後，訂單、付款狀態與行前資料會出現在這裡。</p><div class="btn-row"><a class="btn btn-primary" href="#departures">看出團情報表</a></div></div>';
    } else {
      body = '<form id="mb-profile" class="mb-profile" novalidate><div class="field-grid"><label for="mp-name">姓名<input id="mp-name" type="text" autocomplete="name" value="' + esc(m.name) + '"></label><label for="mp-phone">手機<input id="mp-phone" type="tel" autocomplete="tel" value="' + esc(m.phone) + '"></label>' +
        '<label for="mp-email">Email<input id="mp-email" type="email" autocomplete="email" value="' + esc(m.email) + '"></label><label for="mp-line">LINE ID<input id="mp-line" type="text" value="' + esc(m.line) + '"></label></div>' +
        '<p class="fine">護照資料不在這裡填，報名後由專員另外確認。</p><div class="btn-row"><button class="btn btn-primary" type="submit">儲存</button></div></form>';
    }
    root.innerHTML = '<div class="mb-head"><div class="wrap mb-head-in"><div><p class="sh-en">Member Centre</p><h1>' + esc(m.name) + '，歡迎回來</h1><p class="mb-since">格緻會員<span class="demo-chip">示範模式</span></p></div><button type="button" class="btn btn-ghost" id="mb-out">登出</button></div></div>' +
      '<div class="wrap"><div class="mb-tabs" role="group" aria-label="會員中心">' + MTABS.map(function (x) { return '<button type="button" data-mtab="' + x[0] + '" aria-pressed="' + (S.mtab === x[0]) + '"' + (S.mtab === x[0] ? ' class="is-on"' : '') + '>' + x[1] + (x[0] === 'fav' && favN ? '<small class="num">' + favN + '</small>' : '') + '</button>'; }).join('') + '</div><div class="mb-body">' + body + '</div></div>';
    $('#mb-out').addEventListener('click', function () { S.member = null; S.mtab = 'home'; paintMember(); renderMember(); toast('已登出'); });
    var gen = $('#enc-gen'); if (gen) {
      gen.addEventListener('click', function () {
        var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < 6; i++) s += A.charAt(Math.floor(Math.random() * A.length));
        $('#enc-code-v').textContent = 'GZ-' + s; $('#enc-code').hidden = false; gen.textContent = '再拿一組'; toast('示範：確認碼已產生');
      });
      $('#enc-copy').addEventListener('click', function () {
        var v = $('#enc-code-v').textContent;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(function () { toast('已複製 ' + v); }, function () { toast('請長按確認碼自行複製'); });
        else toast('請長按確認碼自行複製');
      });
    }
    var pf = $('#mb-profile'); if (pf) pf.addEventListener('submit', function (e) { e.preventDefault(); m.name = $('#mp-name').value.trim() || m.name; m.phone = $('#mp-phone').value.trim(); m.email = $('#mp-email').value.trim(); m.line = $('#mp-line').value.trim(); renderMember(); toast('示範：資料已更新（只保留在這次瀏覽）'); });
    paintFav();
  }

  /* ---------- 報名與付款 ---------- */
  var METHOD = { card: '信用卡', linepay: 'LINE Pay', atm: '網路 ATM／虛擬帳號', wallet: 'Apple Pay／Google Pay' };
  var NEXT = {
    card: '轉到金流商的加密付款頁，輸入卡號並完成簡訊驗證；刷卡成功後自動回到本站顯示付款完成。',
    linepay: '開啟 LINE Pay 付款畫面，在 LINE 裡確認金額後完成付款，再回到本站顯示付款完成。',
    atm: '顯示一組專屬虛擬帳號與繳費期限；轉帳入帳後，系統會以 Email 與 LINE 通知。',
    wallet: '跳出手機的 Apple Pay 或 Google Pay 驗證畫面，驗證後完成付款。'
  };
  function bkTour() { var t = tourById(S.bk.tour); return t && deps(t).length ? t : bookable()[0]; }
  function bkTotal() {
    var t = bkTour(), d = depOf(t, S.bk.date) || depOf(t, firstOpen(t));
    var per = S.bk.amount === 'full' ? d.price : t.deposit, ea = earlyFor(t, d), eoff = earlyOff(ea, S.bk.pax);
    return { t: t, d: d, per: per, total: per * S.bk.pax - (S.bk.amount === 'full' ? eoff : 0), full: d.price * S.bk.pax - eoff, early: ea, eoff: eoff };
  }
  function fillBkSelects() {
    var t = bkTour(); S.bk.tour = t.id;
    $('#bk-tour').innerHTML = bookable().map(function (x) { return '<option value="' + x.id + '"' + (x.id === t.id ? ' selected' : '') + '>' + code(x) + '　' + esc(x.title) + '</option>'; }).join('');
    var cur = depOf(t, S.bk.date); if (!cur || !canBook(cur)) S.bk.date = selected(t);
    $('#bk-date').innerHTML = deps(t).map(function (d) { return '<option value="' + d.date + '"' + (d.date === S.bk.date ? ' selected' : '') + (canBook(d) ? '' : ' disabled') + '>' + slash(d.date) + '（' + parts(d.date).w + '）' + money(d.price) + '・' + STATUS[d.status][0] + '</option>'; }).join('');
    var pax = ''; for (var i = 1; i <= 10; i++) pax += '<option value="' + i + '"' + (i === Number(S.bk.pax) ? ' selected' : '') + '>' + i + ' 人</option>';
    $('#bk-pax').innerHTML = pax;
  }
  function fillBkFields() {
    fillBkSelects(); $('#bk-room').value = S.bk.room;
    ['name', 'phone', 'email', 'line', 'note', 'extend', 'ref', 'refcode', 'inst'].forEach(function (k) { $('#bk-' + k).value = S.bk[k]; });
    $('#bk-amount-' + S.bk.amount).checked = true; $('#bk-method-' + S.bk.method).checked = true; $('#bk-agree').checked = !!S.bk.agree; $('#bk-honey').checked = !!S.bk.honey;
    renderSummary(); if (S.bk.done) renderResult(); else $('#bk-result').hidden = true;
  }
  function renderSummary() {
    var x = bkTotal(), st = STATUS[x.d.status];
    $('#bk-inst-wrap').hidden = S.bk.method !== 'card';
    $('#bk-submit').textContent = '前往付款　' + money(x.total);
    $('#bk-summary').innerHTML = '<p class="sum-title">' + esc(x.t.title) + '</p><dl class="sum"><div><dt>團號</dt><dd class="num">' + groupNo(x.t, x.d) + '</dd></div><div><dt>出發</dt><dd>' + slash(x.d.date) + '（' + parts(x.d.date).w + '）</dd></div>' +
      '<div><dt>回程</dt><dd>' + slash(addDays(x.d.date, x.t.days - 1)) + '</dd></div><div><dt>狀態</dt><dd><span class="pill ' + st[1] + '">' + st[0] + '</span></dd></div>' +
      '<div><dt>人數・房型</dt><dd>' + S.bk.pax + ' 人・' + esc(S.bk.room) + '</dd></div><div><dt>團費</dt><dd class="num">' + money(x.d.price) + ' × ' + S.bk.pax + '</dd></div>' +
      (x.eoff ? '<div class="sum-early"><dt>' + (x.early.first ? esc(x.early.first.name) : '早鳥優惠') + '</dt><dd class="num">− ' + money(x.eoff) + '<small>' + (x.early.first ? '首發團前 ' + x.early.first.pairs + ' 對，第二人減 ' + money(x.early.off) + '，名額以訂金入帳順序為準' : '出發前 ' + x.early.days + ' 天，第二人減 ' + money(x.early.off)) + (S.bk.pax >= 4 ? ' × ' + Math.floor(S.bk.pax / 2) : '') + '</small></dd></div>' : x.early ? '<div class="sum-early"><dt>早鳥優惠</dt><dd><small>兩人同行，第二人減 ' + money(x.early.off) + '</small></dd></div>' : '') + '<div><dt>團費合計</dt><dd class="num">' + money(x.full) + '</dd></div>' +
      '<div><dt>付款方式</dt><dd>' + METHOD[S.bk.method] + (S.bk.method === 'card' && S.bk.inst !== '1' ? '・' + S.bk.inst + ' 期' : '') + '</dd></div></dl>' +
      '<p class="sum-total"><span>' + (S.bk.amount === 'full' ? '本次應付（全額）' : '本次應付（訂金）') + '</span><b class="num">' + money(x.total) + '</b></p>' +
      (S.bk.amount === 'deposit' ? '<p class="fine">尾款 ' + money(x.full - x.total) + ' 於出發前依專員通知繳清。</p>' : '') +
      (x.d.status === 'wait' ? '<p class="fine warn">這個團期是候補。專員確認有位後才會請您付款。</p>' : '') +
      (x.d.status === 'plan' ? '<p class="fine warn">這個團期是預排團期，尚未成團。達成團人數後，專員才會通知付款。</p>' : '');
  }
  function setErr(id, msg) { var el = $('#' + id + '-err'); el.textContent = msg || ''; var f = $('#' + id); if (f) f.setAttribute('aria-invalid', msg ? 'true' : 'false'); return !msg; }
  function validateBk() {
    var ok = true, b = S.bk;
    ok = setErr('bk-name', b.name.trim() ? '' : '請填寫聯絡人姓名') && ok;
    ok = setErr('bk-phone', /^[\d\s+\-()]{8,}$/.test(b.phone.trim()) ? '' : '請填寫可聯絡的手機號碼，例如 0912-345-678') && ok;
    ok = setErr('bk-email', !b.email.trim() || /^\S+@\S+\.\S+$/.test(b.email.trim()) ? '' : 'Email 格式不正確，請再檢查一次') && ok;
    ok = setErr('bk-agree', b.agree ? '' : '請先勾選同意，才能前往付款') && ok;
    return ok;
  }
  function orderText() {
    var x = bkTotal(), b = S.bk;
    return ['【格緻旅行社 線上報名】', '訂單編號：' + b.done.no, '團號：' + groupNo(x.t, x.d), '行程：' + x.t.title, '出發：' + slash(x.d.date) + '（' + parts(x.d.date).w + '）', '人數：' + b.pax + ' 人・' + b.room,
      '聯絡人：' + b.name + '　' + b.phone + (b.email ? '　' + b.email : '') + (b.line ? '　LINE：' + b.line : ''),
      '付款：' + METHOD[b.method] + '・' + (b.amount === 'full' ? '全額 ' : '訂金 ') + money(x.total), b.note ? '需求：' + b.note : ''].filter(Boolean).join('\n');
  }
  function renderResult() {
    var x = bkTotal(), b = S.bk, el = $('#bk-result');
    el.hidden = false;
    el.innerHTML = '<div class="result-head"><span class="demo-chip">示範模式</span><h2>報名資料已建立，還沒有扣款</h2><p>這份設計稿尚未連接金流商。正式上線後，按下「前往付款」會直接進入下面這一步。</p></div>' +
      '<dl class="sum wide"><div><dt>訂單編號</dt><dd class="num">' + esc(b.done.no) + '</dd></div><div><dt>團號</dt><dd class="num">' + groupNo(x.t, x.d) + '</dd></div><div><dt>行程</dt><dd>' + esc(x.t.title) + '</dd></div>' +
      '<div><dt>出發</dt><dd>' + slash(x.d.date) + '（' + parts(x.d.date).w + '）・' + b.pax + ' 人</dd></div><div><dt>應付金額</dt><dd class="num">' + money(x.total) + '</dd></div><div><dt>付款方式</dt><dd>' + METHOD[b.method] + '</dd></div></dl>' +
      '<p class="next"><b>下一步（上線後）</b>' + NEXT[b.method] + '</p><div class="btn-row"><button type="button" class="btn btn-primary" id="bk-copy">複製報名摘要</button>' +
      '<a class="btn btn-line" href="' + esc(GZ.links.line) + '" target="_blank" rel="noopener">用 LINE 傳給專員</a><button type="button" class="btn btn-outline" id="bk-edit">修改資料</button></div>';
    $('#bk-copy').addEventListener('click', function () { copy(orderText(), '已複製報名摘要，可貼到 LINE 給專員'); });
    $('#bk-edit').addEventListener('click', function () { S.bk.done = null; el.hidden = true; $('#bk-name').focus(); });
  }
  function bindBooking() {
    $('#bk-tour').addEventListener('change', function (e) { S.bk.tour = Number(e.target.value); S.bk.date = ''; fillBkSelects(); renderSummary(); });
    $('#bk-date').addEventListener('change', function (e) { S.bk.date = e.target.value; S.sel[S.bk.tour] = e.target.value; renderSummary(); });
    $('#bk-pax').addEventListener('change', function (e) { S.bk.pax = Number(e.target.value); renderSummary(); });
    $('#bk-room').addEventListener('change', function (e) { S.bk.room = e.target.value; renderSummary(); });
    $('#bk-inst').addEventListener('change', function (e) { S.bk.inst = e.target.value; renderSummary(); });
    ['name', 'phone', 'email', 'line', 'note', 'extend', 'ref', 'refcode'].forEach(function (k) { $('#bk-' + k).addEventListener('input', function (e) { S.bk[k] = e.target.value; }); });
    $$('input[name="bk-amount"]').forEach(function (r) { r.addEventListener('change', function () { S.bk.amount = r.value; renderSummary(); }); });
    $$('input[name="bk-method"]').forEach(function (r) { r.addEventListener('change', function () { S.bk.method = r.value; renderSummary(); }); });
    $('#bk-honey').addEventListener('change', function (e) { S.bk.honey = e.target.checked; });
    $('#bk-agree').addEventListener('change', function (e) { S.bk.agree = e.target.checked; if (e.target.checked) setErr('bk-agree', ''); });
    $('#bk-form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validateBk()) { var bad = $('#bk-form [aria-invalid="true"]'); if (bad) bad.focus(); toast('還有欄位需要補上'); return; }
      var x = bkTotal();
      S.bk.done = { no: 'GZ' + x.d.date.replace(/-/g, '').slice(2) + '-' + String(Math.floor(1000 + Math.random() * 9000)) };
      renderResult(); var el = $('#bk-result'); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.focus({ preventScroll: true });
    });
  }

  /* ---------- 標案實績 ---------- */
  /* 招標網：合作過的單位。只列單位、大方向與年度，不逐案列出 */
  function renderCaseStats() {}
  function renderCases() {
    var y = S.caseFilter.year, all = GZ.clients || [];
    var list = all.filter(function (x) { return y === 'all' || x[3].indexOf(Number(y)) > -1; });
    $$('#cl-years button').forEach(function (b) { var on = b.getAttribute('data-y') === y; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    $('#case-count').textContent = (y === 'all' ? '2024–2026 年' : y + ' 年') + '共 ' + list.length + ' 個單位';
    $('#case-list').innerHTML = (GZ.clientGroups || []).map(function (g) {
      var rows = list.filter(function (x) { return x[0] === g[0]; }); if (!rows.length) return '';
      return '<section class="cl-g"><header><p class="sh-en">' + esc(g[2]) + '</p><h3>' + esc(g[1]) + '<small class="num">' + rows.length + '</small></h3></header><ul>' +
        rows.map(function (x) { return '<li><b>' + esc(x[1]) + '</b><span>' + esc(x[2]) + '</span><i class="num">' + x[3].join('・') + '</i></li>'; }).join('') + '</ul></section>';
    }).join('');
  }
  function bindCases() {
    $$('#cl-years button').forEach(function (b) { b.addEventListener('click', function () { S.caseFilter.year = b.getAttribute('data-y'); renderCases(); }); });
  }

  /* ---------- 需求表單 ---------- */
  var INQ = ['type', 'trip', 'date', 'pax', 'name', 'contact', 'note'];
  function fillInq() { INQ.forEach(function (k) { $('#inq-' + k).value = S.inq[k]; }); }
  function bindInq() {
    INQ.forEach(function (k) { $('#inq-' + k).addEventListener(k === 'type' ? 'change' : 'input', function (e) { S.inq[k] = e.target.value; }); });
    $('#inq-form').addEventListener('submit', function (e) {
      e.preventDefault(); var q = S.inq;
      if (!q.name.trim() || !q.contact.trim()) { $('#inq-msg').textContent = '請至少填寫聯絡姓名與電話或 Email，專員才找得到您。'; $('#inq-' + (q.name.trim() ? 'contact' : 'name')).focus(); return; }
      var text = ['【格緻旅行社 旅遊需求】', '類型：' + q.type, q.trip && '行程／目的地：' + q.trip, q.date && '預計出發：' + q.date, q.pax && '人數：' + q.pax, '聯絡人：' + q.name + '　' + q.contact, q.note && '需求：' + q.note].filter(Boolean).join('\n');
      copy(text, '已複製需求'); $('#inq-msg').textContent = '需求已複製。按「開啟 LINE 貼上」，或寄到 ' + GZ.company.email + '。';
    });
  }


  /* ---------- 正式網址：每一頁一個獨立網址，搜尋引擎與 AI 才讀得到每一團
     有 window.GZ_BASE（對外網站的建置程式會寫進去）才啟用；Claude 版與離線版沒有，照舊用 # 切頁 ---------- */
  var BASE = window.GZ_BASE || '', PRETTY = !!BASE, ROUTE = 'home';
  var VPATH = { home: '', tours: 'tours/', themes: 'themes/', departures: 'departures/', booking: 'booking/', tenders: 'tenders/', flights: 'flights/', custom: 'custom/', about: 'about/', contact: 'contact/', member: 'member/', encore: 'encore/', extend: 'stay-on/', stories: 'stories/', privacy: 'privacy/', brochures: 'brochures/' };
  function slugOf(t) { var g = (GZ.slugs || {})[t.id]; return 'sh' + t.id + (g ? '-' + String(g).replace(/[^a-z0-9-]/g, '') : ''); }
  function pathOf(h) {
    var m, x;
    if (VPATH.hasOwnProperty(h)) return VPATH[h];
    if ((m = /^tour-(\d+)$/.exec(h)) && (x = tourById(m[1]))) return 'tours/' + slugOf(x) + '/';
    if ((m = /^r-(.+)$/.exec(h)) && regionOf(m[1])) return m[1] + '/';
    if ((m = /^a-(.+)$/.exec(h)) && (x = areaOf(m[1]))) return x.region.key + '/' + m[1] + '/';
    if ((m = /^l-(.+)$/.exec(h)) && (x = lineOf(m[1]))) return x.region.key + '/' + m[1] + '/';
    if ((m = /^s-(.+)$/.exec(h)) && seriesOf(m[1])) return 'themes/' + m[1] + '/';
    return null;
  }
  function routeOfPath(p) {
    var g = String(p || '').replace(/[?#].*$/, '').replace(/index\.html$/, '').split('/').filter(Boolean), k, m;
    if (!g.length) return 'home';
    if (g[0] === 'tours' && g[1]) return (m = /^sh(\d+)/.exec(g[1])) && tourById(m[1]) ? 'tour-' + m[1] : 'tours';
    if (g[0] === 'themes' && g[1]) return seriesOf(g[1]) ? 's-' + g[1] : 'themes';
    for (k in VPATH) if (VPATH[k] === g[0] + '/') return k;
    if (regionOf(g[0])) return !g[1] ? 'r-' + g[0] : areaOf(g[1]) ? 'a-' + g[1] : lineOf(g[1]) ? 'l-' + g[1] : 'r-' + g[0];
    return 'home';
  }
  function urlOf(h) { var al = ALIAS[h], q = pathOf(al ? al[0] : h); return q === null ? null : BASE + q; }
  function hrefRoute(href) {
    if (!href) return null;
    if (href.charAt(0) === '#') return decodeURIComponent(href.slice(1)) || 'home';
    if (PRETTY && href.indexOf(BASE) === 0 && href.charAt(1) !== '/' && /(^|\/)$/.test(href.slice(BASE.length).replace(/[?#].*$/, ''))) return routeOfPath(href.slice(BASE.length));
    return null;
  }
  function go(h, replace) {
    if (!PRETTY) { if (location.hash === '#' + h) route(); else location.hash = h; return; }
    var u = h === 'admin' ? BASE + '#admin' : urlOf(h);
    if (u === null) { h = 'home'; u = BASE; }
    ROUTE = h;
    if (location.pathname + location.hash !== u) history[replace ? 'replaceState' : 'pushState'](null, '', u);
    route(); setMeta(); track('page_view', { page_path: u });
  }
  function bootRoute() {
    var h = decodeURIComponent(location.hash.slice(1));
    if (h && (h === 'admin' || urlOf(h) !== null)) { ROUTE = h; if (h !== 'admin') history.replaceState(null, '', urlOf(h)); }
    else ROUTE = routeOfPath(location.pathname.slice(BASE.length));
  }
  /* 畫面上的 # 連結改寫成真正的網址（保留 data-h 給程式認），搜尋引擎跟著連結才走得到每一頁 */
  var fixT = 0;
  function fixLinks() {
    fixT = 0;
    $$('a[href^="#"]').forEach(function (a) { var h = decodeURIComponent(a.getAttribute('href').slice(1)), u = h && h !== 'admin' ? urlOf(h) : null; if (u !== null) { a.setAttribute('data-h', h); a.setAttribute('href', u + (ALIAS[h] ? '#' + ALIAS[h][1] : '')); } });
  }
  function watchLinks() { fixLinks(); if (window.MutationObserver) new MutationObserver(function () { if (!fixT) fixT = setTimeout(fixLinks, 60); }).observe(document.body, { childList: true, subtree: true }); }

  /* ---------- 搜尋引擎與 AI 讀的資料：每一頁的標題、摘要、分享圖、結構化資料 ---------- */
  var BRAND = '格緻旅行社';
  function plain(v) { return String(v == null ? '' : v).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
  function clip(v, n) { v = plain(v); return v.length > n ? v.slice(0, n - 1) + '…' : v; }
  function absUrl(h) { var u = PRETTY ? urlOf(h) : null; return (window.GZ_ORIGIN || (PRETTY ? location.origin : '')) + (u === null ? '#' + h : u); }
  function absImg(v) { var u = imgSrc(v); return /^https?:/.test(u) ? u : (window.GZ_ORIGIN || (PRETTY ? location.origin : '')) + u; }
  function crumbLd(list) { return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(function (x, i) { return { '@type': 'ListItem', position: i + 1, name: x[0], item: absUrl(x[1]) }; }) }; }
  function orgLd() {
    var c = GZ.company || {}, L = GZ.links || {};
    return { '@context': 'https://schema.org', '@type': 'TravelAgency', name: BRAND, alternateName: 'S.H. Tours', url: absUrl('home'), logo: absImg('gezhi-logo.png'), image: absImg('gezhi-logo.png'), foundingDate: '1984', telephone: c.tel ? '+886-' + String(c.tel).replace(/^0/, '') : undefined, email: c.email,
      address: c.address ? { '@type': 'PostalAddress', streetAddress: c.address, addressLocality: '台北市', addressCountry: 'TW' } : undefined,
      identifier: c.license, sameAs: ['facebook', 'instagram', 'youtube', 'lineOA'].map(function (k) { return L[k]; }).filter(Boolean) };
  }
  function tourFaq(t) {
    var m = magOf(t), has = deps(t).length, out = [], fact = function (k) { var f = m && (m.facts || []).filter(function (x) { return x[0] === k; })[0]; return f ? f[1] : ''; };
    out.push(['這一團幾天？搭哪一家航空？', esc(daysText(t)) + '，' + esc(fact('航空') || t.airline) + (fact('進出') ? '，' + esc(fact('進出')) : '')]);
    if (has) out.push(['什麼時候出發？售價多少？', deps(t).filter(canBook).slice(0, 8).map(function (d) { return slash(d.date) + '（' + parts(d.date).w + '）'; }).join('、') + ' 出發，每人 ' + money(minPrice(t)) + ' 起' + (t.deposit ? '，訂金每席 ' + money(t.deposit) : '')]);
    else if (m && (m.plan || m.priceText)) out.push(['什麼時候出發？售價多少？', esc(m.season || '') + (m.plan ? '，' + esc(m.plan.label) + '每人 ' + money(m.plan.n) + ' 起，' + esc(m.plan.note) : '，' + esc(m.priceText)) + '。團期公布後可以用 LINE 通知您']);
    var hotels = []; (t.itinerary || []).forEach(function (d) { var h = plain(d.hotel); if (h && !/^(機上|—|-)$/.test(h) && hotels.indexOf(h) < 0) hotels.push(h); });
    if (hotels.length) out.push(['住在哪裡？', hotels.slice(0, 8).map(esc).join('；')]);
    if (m && fact('亮點')) out.push(['這一團的重點是什麼？', esc(fact('亮點')).replace(/／/g, '、')]);
    return out;
  }
  function tourLd(t) {
    var l = lineOf(t.line), m = magOf(t), list = deps(t).filter(canBook), p = minPrice(t);
    var trip = { '@context': 'https://schema.org', '@type': 'TouristTrip', name: t.title, description: clip(t.lead + '。' + (t.points || []).join('、'), 300), image: [absImg(t.img || t.card)], url: absUrl('tour-' + t.id), identifier: code(t),
      touristType: l ? l.region.name + '團體旅遊' : undefined, provider: { '@type': 'TravelAgency', name: BRAND, url: absUrl('home') },
      itinerary: { '@type': 'ItemList', numberOfItems: (t.itinerary || []).length, itemListElement: (t.itinerary || []).map(function (d, i) { return { '@type': 'ListItem', position: i + 1, name: 'Day ' + (i + 1) + '　' + plain(d.city) + '｜' + plain(d.title) }; }) } };
    /* 只有照行程書上架、團期售價已確認的團，才把價格交給搜尋引擎 */
    if (m && list.length && p !== null) trip.offers = list.map(function (d) { return { '@type': 'Offer', name: slash(d.date) + ' 出發', price: d.price, priceCurrency: 'TWD', availability: 'https://schema.org/' + (d.avail > 0 ? 'InStock' : 'SoldOut'), validFrom: todayIso(), url: absUrl('tour-' + t.id) }; });
    var faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: tourFaq(t).map(function (q) { return { '@type': 'Question', name: plain(q[0]), acceptedAnswer: { '@type': 'Answer', text: plain(q[1]) } }; }) };
    var cr = [[BRAND, 'home']]; if (l) { cr.push([l.region.name, 'r-' + l.region.key]); if (l.area) cr.push([l.area.name, 'a-' + l.area.key]); cr.push([l.line.name, 'l-' + l.line.key]); } cr.push([t.title, 'tour-' + t.id]);
    return [trip, faq, crumbLd(cr)];
  }
  function listLd(name, h, tours, cr) {
    return [{ '@context': 'https://schema.org', '@type': 'ItemList', name: name, url: absUrl(h), numberOfItems: tours.length, itemListElement: tours.map(function (t, i) { return { '@type': 'ListItem', position: i + 1, name: t.title, url: absUrl('tour-' + t.id) }; }) }, crumbLd(cr)];
  }
  function seoFor(h) {
    var m, x, t, ts, names = function (a) { return a.slice(0, 6).map(function (t) { return t.title; }).join('、'); }, o = { title: '', desc: '', img: 'hero-matterhorn.jpg', ld: [], noindex: false };
    if ((m = /^tour-(\d+)$/.exec(h)) && (t = tourById(m[1]))) {
      x = lineOf(t.line); var mg = magOf(t), pr = minPrice(t);
      o.title = t.title + '｜' + (x ? x.line.name + '旅遊團' : '團體旅遊') + '｜' + BRAND;
      o.desc = clip(t.lead + '。' + daysText(t) + '，' + t.airline + (pr !== null ? '，每人 ' + money(pr) + ' 起' : mg && mg.plan ? '，' + mg.plan.label + ' ' + money(mg.plan.n) + ' 起' : '') + '。' + (t.points || []).slice(0, 4).join('、'), 155);
      o.img = t.img || t.card; o.ld = tourLd(t);
    } else if ((m = /^r-(.+)$/.exec(h)) && (x = regionOf(m[1]))) {
      ts = GZ.tours.filter(function (t) { return t.region === x.key; });
      o.title = x.name + '旅遊團｜行程、團期與售價｜' + BRAND; o.desc = clip((x.intro || '') + '。' + BRAND + x.name + '團體行程 ' + ts.length + ' 條：' + names(ts), 155); o.img = x.img || o.img;
      o.ld = listLd(x.name + '旅遊團', h, ts, [[BRAND, 'home'], [x.name, h]]);
    } else if ((m = /^a-(.+)$/.exec(h)) && (x = areaOf(m[1]))) {
      var ks = x.lines.map(function (l) { return l.key; }); ts = GZ.tours.filter(function (t) { return ks.indexOf(t.line) > -1; });
      o.title = x.area.name + '旅遊團｜' + x.lines.map(function (l) { return l.name; }).join('、') + '｜' + BRAND; o.desc = clip(BRAND + x.area.name + '團體行程 ' + ts.length + ' 條：' + names(ts), 155); o.img = (ts[0] && (ts[0].img || ts[0].card)) || x.region.img || o.img;
      o.ld = listLd(x.area.name + '旅遊團', h, ts, [[BRAND, 'home'], [x.region.name, 'r-' + x.region.key], [x.area.name, h]]);
    } else if ((m = /^l-(.+)$/.exec(h)) && (x = lineOf(m[1]))) {
      ts = GZ.tours.filter(function (t) { return t.line === x.line.key; });
      o.title = x.line.name + '旅遊團｜行程、團期與售價｜' + BRAND; o.desc = clip(BRAND + x.line.name + '團體行程' + (ts.length ? ' ' + ts.length + ' 條：' + names(ts) : '規劃中，可先用 LINE 留言，開團時通知您'), 155); o.img = x.line.img || (ts[0] && (ts[0].img || ts[0].card)) || o.img;
      o.ld = listLd(x.line.name + '旅遊團', h, ts, [[BRAND, 'home'], [x.region.name, 'r-' + x.region.key]].concat(x.area ? [[x.area.name, 'a-' + x.area.key]] : []).concat([[x.line.name, h]]));
    } else if ((m = /^s-(.+)$/.exec(h)) && (x = seriesOf(m[1]))) {
      ts = GZ.tours.filter(function (t) { return (t.series || []).indexOf(x.key) > -1; });
      o.title = x.name + '｜主題旅遊｜' + BRAND; o.desc = clip((x.intro || x.lead || x.name) + '。' + (ts.length ? names(ts) : ''), 155); o.img = x.img || o.img;
      o.ld = listLd(x.name, h, ts, [[BRAND, 'home'], ['主題旅遊', 'themes'], [x.name, h]]);
    } else if (h === 'home' || !VPATH.hasOwnProperty(h)) {
      o.title = BRAND + ' S.H. Tours｜歐洲、美洲、亞洲團體旅遊';
      o.desc = clip(BRAND + '（S.H. Tours）1984 年成立，' + ((GZ.company || {}).license || '') + '。歐洲、美洲、亞洲、中東與非洲團體旅遊，行程、團期與售價都寫在網站上', 155);
      o.ld = [orgLd(), { '@context': 'https://schema.org', '@type': 'WebSite', name: BRAND, alternateName: 'S.H. Tours', url: absUrl('home'), inLanguage: 'zh-Hant-TW' }];
    } else {
      var v = $('.view[data-view="' + h + '"]'), h1 = v && v.querySelector('h1'), lead = v && v.querySelector('.lh-in h1 ~ p, .lh-lead');
      var name = h === 'tours' ? '全部行程與團期' : plain(h1 ? h1.textContent : h);
      o.title = name + '｜' + BRAND; o.desc = clip((lead ? lead.textContent : name) + '。' + BRAND + ' S.H. Tours', 155);
      o.ld = [crumbLd([[BRAND, 'home'], [name, h]])];
      o.noindex = h === 'booking' || h === 'member';
    }
    return o;
  }
  function setMeta() {
    if (!PRETTY) return;
    var h = ALIAS[ROUTE] ? ALIAS[ROUTE][0] : ROUTE, o = seoFor(h), set = function (sel, attr, v) { var el = document.head.querySelector(sel); if (el) el.setAttribute(attr, v); };
    document.title = o.title; set('meta[name="description"]', 'content', o.desc); set('link[rel="canonical"]', 'href', absUrl(h));
    set('meta[property="og:title"]', 'content', o.title); set('meta[property="og:description"]', 'content', o.desc); set('meta[property="og:url"]', 'content', absUrl(h)); set('meta[property="og:image"]', 'content', absImg(o.img));
  }
  function allRoutes() {
    var out = Object.keys(VPATH);
    GZ.regions.forEach(function (r) { out.push('r-' + r.key); (r.areas || []).forEach(function (a) { out.push('a-' + a.key); }); r.lines.forEach(function (l) { out.push('l-' + l.key); }); });
    GZ.series.forEach(function (s) { out.push('s-' + s.key); });
    GZ.tours.forEach(function (t) { out.push('tour-' + t.id); });
    return out;
  }
  window.GZSEO = { routes: allRoutes, path: pathOf, meta: seoFor, abs: absUrl, img: absImg };

  /* ---------- 流量追蹤：GZ.track 有填代碼、而且在正式網址才載入 ---------- */
  function track(ev, data) {
    try { if (window.gtag) window.gtag('event', ev, data || {}); if (window.fbq) window.fbq(ev === 'page_view' ? 'track' : 'trackCustom', ev === 'page_view' ? 'PageView' : ev, data || {}); } catch (e) {}
  }
  function trackBoot() {
    var T = GZ.track || {}, add = function (src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); };
    if (!PRETTY) return;
    if (/^G-[A-Z0-9]+$/.test(T.ga4 || '')) { window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); }; window.gtag('js', new Date()); window.gtag('config', T.ga4); add('https://www.googletagmanager.com/gtag/js?id=' + T.ga4); }
    if (/^\d{6,20}$/.test(T.metaPixel || '')) { var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []; add('https://connect.facebook.net/en_US/fbevents.js'); window.fbq('init', T.metaPixel); window.fbq('track', 'PageView'); }
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a,button'); if (!a) return;
      if (a.hasAttribute('data-book')) track('begin_checkout', { item_id: 'SH' + a.getAttribute('data-book') });
      else if (a.hasAttribute('data-lead')) track('generate_lead', { method: 'line', label: a.getAttribute('data-lead') });
      else if (/line\.me/.test(a.getAttribute('href') || '')) track('contact_line', {});
    });
  }

  /* ---------- LINE 留言：通知我、索取行程書、投稿，都是開官方 LINE 並帶好一句話，現在就能用 ---------- */
  function lineMsg(text) { var id = (GZ.links && GZ.links.lineId) || ''; return id ? 'https://line.me/R/oaMessage/' + encodeURIComponent(id) + '/?' + encodeURIComponent(text) : ((GZ.links && GZ.links.line) || '#contact'); }
  function mailMsg(subject) { var m = (GZ.company && GZ.company.email) || ''; return m ? 'mailto:' + m + '?subject=' + encodeURIComponent(subject) : '#contact'; }
  function lineBtn(cls, text, label, lead) { return '<a class="' + cls + '" href="' + esc(lineMsg(text)) + '" target="_blank" rel="noopener" data-lead="' + esc(lead) + '">' + label + '</a>'; }
  function storyRules() { var s = GZ.story; return s ? [['短評', s.short], ['完整手記', s.long]] : []; }
  function storyHtml(t) {
    if (!GZ.story) return '';
    return '<section class="tstory" id="t-story"><div class="wrap"><header class="sh"><p class="sh-en">Traveller’s Notes</p><h2>旅人手記</h2><p class="sh-side">參團旅客親筆寫的，不是廣告文案</p></header>' +
      '<div class="tstory-in"><p class="tstory-empty">這一團還沒有手記<br><span>回國後寫下您的這趟旅程，刊出就送安可幣</span></p>' +
      '<ul class="tstory-pay">' + storyRules().map(function (r) { return '<li><b>' + r[0] + '</b><span>' + r[1].words + ' 字以上，附 ' + r[1].photos + ' 張自己拍的照片</span><i class="num">' + commas(r[1].coin) + '<small> 安可幣</small></i></li>'; }).join('') + '</ul>' +
      '<p class="tstory-act">' + lineBtn('btn btn-line', '我要投稿旅人手記：' + t.title, '用 LINE 投稿', 'story') + '<a class="btn btn-outline" href="#stories">看投稿辦法</a></p></div></div></section>';
  }

  function sharePdf(id) {
    var t = tourById(id), x = t && pdfOf(t); if (!x) return;
    var url = pdfUrl(t, true), title = t.title + '｜格緻旅行社行程書';
    if (!/^https?:/.test(url)) { toast('行程書連結要在正式網址上才能分享'); return; }
    if (navigator.share) { navigator.share({ title: title, text: title, url: url }).catch(function () {}); return; }
    copy(title + ' ' + url, '已複製行程書連結，貼給朋友就可以了');
  }
  function renderBrochures() {
    var el = $('#brochures-root'); if (!el) return;
    var ts = GZ.tours.filter(function (t) { return magOf(t); });
    el.innerHTML = '<section class="sec wrap"><header class="sh"><p class="sh-en">Download</p><h2>選一本帶走</h2><p class="sh-side">PDF 檔，手機、平板、電腦都能開</p></header><ul class="bro">' + ts.map(function (t) {
      var x = pdfOf(t), m = magOf(t), l = lineOf(t.line);
      return '<li><a class="bro-img" href="#tour-' + t.id + '">' + frame(m.cover, t.title, '', t.title + '行程書封面') + '</a><div class="bro-t"><p class="bro-k">' + esc(l ? l.region.name + '・' + l.line.name : '') + '　<span class="num">' + code(t) + '</span></p><h3><a href="#tour-' + t.id + '">' + esc(t.title) + '</a></h3>' +
        '<p class="bro-m">' + (x ? 'PDF・' + x.pages + ' 頁・約 ' + x.mb + ' MB' : '行程書更新中，可以先用 LINE 索取') + '</p><p class="bro-act">' + pdfBtns(t, 'btn') + '</p>' +
        (x ? '<p class="bro-line"><a href="https://line.me/R/share?text=' + encodeURIComponent(t.title + '｜格緻旅行社行程書 ' + pdfUrl(t, true)) + '" target="_blank" rel="noopener" data-lead="pdf-line">用 LINE 傳給朋友</a></p>' : '') + '</div></li>';
    }).join('') + '</ul><p class="fine">行程書內容以出發前最終確認的行程表為準；團期、售價與名額請看各行程頁</p></section>';
  }
  function zoomOpen(src) { var z = $('#zoom'); if (!z) return; z.querySelector('img').src = src; z.hidden = false; document.documentElement.classList.add('is-zoom'); var box = z.querySelector('.zoom-in'); box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2; }
  function zoomClose() { var z = $('#zoom'); if (!z) return; z.hidden = true; document.documentElement.classList.remove('is-zoom'); }

  function renderStories() {
    var el = $('#stories-root'); if (!el || !GZ.story) return;
    el.innerHTML = '<section class="sec wrap"><header class="sh"><p class="sh-en">Writer’s Fee</p><h2>刊出就有稿費</h2><p class="sh-side">稿費以安可幣發給，1 幣抵 NT$1，下次報名可以用</p></header>' +
      '<div class="ext-ways">' + storyRules().map(function (r, i) { return '<div class="ext-way"><p class="ext-n">' + (i ? 'II' : 'I') + '</p><h3>' + r[0] + '：' + commas(r[1].coin) + ' 安可幣</h3><p>' + r[1].words + ' 字以上，附 ' + r[1].photos + ' 張自己拍的照片。' + (i ? '把每一天去了哪裡、看到什麼、最難忘的是哪一段寫下來' : '寫下這一團最想告訴朋友的幾件事') + '</p></div>'; }).join('') + '</div></section>' +
      '<section class="ext-how"><div class="wrap"><header class="sh on-dark"><p class="sh-en">How It Works</p><h2>怎麼投稿</h2><p class="sh-side">回國後隨時可以寫，不限時間</p></header>' +
      '<ol class="steps on-dark"><li><b>用 LINE 把文字與照片傳給格緻</b><span>告訴我們您參加的是哪一團、哪一天出發</span></li><li><b>編輯確認與校對</b><span>確認是您參加的那一團，只做錯字與版面的小幅整理</span></li><li><b>刊在那一團的行程頁</b><span>刊出後，安可幣記入您的會員帳戶</span></li></ol></div></section>' +
      '<section class="sec wrap"><header class="sh"><p class="sh-en">The Rules</p><h2>投稿前請先看</h2></header><ul class="rule-list">' +
      ['限實際參團的旅客本人投稿，每人每一團領一次稿費', '照片要是自己拍的；照片裡有其他團員，請先徵得對方同意', '可以請 AI 幫忙整理文字，但內容要是您這一團真的經歷的事', '刊出時會標明「參團旅客投稿，已獲贈安可幣」', '投稿即同意格緻把文字與照片用在官網、社群與文宣', '是否刊出與文字編修，由格緻編輯決定'].map(function (x) { return '<li>' + x + '</li>'; }).join('') +
      '</ul><p class="tstory-act">' + lineBtn('btn btn-line', '我要投稿旅人手記', '用 LINE 投稿', 'story') + '<a class="btn btn-outline" href="#encore">看安可幣怎麼用</a></p></section>';
  }

  /* ---------- 路由 ---------- */
  var CUR_TOUR = null;
  var VIEWS = ['home', 'themes', 'departures', 'booking', 'tenders', 'flights', 'custom', 'about', 'contact', 'admin', 'member', 'encore', 'extend', 'stories', 'privacy', 'brochures'];
  var ALIAS = { 'encore-coin': ['encore', 'enc-coin'], 'encore-who': ['encore', 'enc-who'], 'encore-stamp': ['encore', 'enc-stamp'], holidays: ['themes', 'home-fest-sec'], news: ['themes', 'h-news'], cases: ['tenders', 'cases'], 'leader-link': ['tenders', 'leader-link'] };
  function show(view) { $$('.view').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== view; }); }
  function route(keep) {
    var h = PRETTY ? ROUTE : decodeURIComponent((location.hash || '#home').slice(1)), view = h, scrollTo = null, m;
    CUR_TOUR = null;
    if ((m = /^tour-(\d+)$/.exec(h)) && tourById(m[1])) { view = 'tour'; CUR_TOUR = tourById(m[1]); renderTour(CUR_TOUR); }
    else if ((m = /^r-(.+)$/.exec(h)) && regionOf(m[1])) { view = 'list'; resetF({ region: m[1] }); renderList(); }
    else if ((m = /^a-(.+)$/.exec(h)) && areaOf(m[1])) { view = 'list'; resetF({ region: areaOf(m[1]).region.key, area: m[1] }); renderList(); }
    else if ((m = /^l-(.+)$/.exec(h)) && lineOf(m[1])) { view = 'list'; resetF({ region: lineOf(m[1]).region.key, line: m[1] }); renderList(); }
    else if ((m = /^s-(.+)$/.exec(h)) && seriesOf(m[1])) { view = 'series'; renderSeries(seriesOf(m[1])); }
    else if (h === 'tours') { view = 'list'; renderList(); }
    else if (ALIAS[h]) { view = ALIAS[h][0]; scrollTo = ALIAS[h][1]; }
    else if (VIEWS.indexOf(h) < 0) view = 'home';
    show(view); closeMega(); document.documentElement.setAttribute('data-view', view);
    closeNav();
    if (view === 'member') renderMember();
    if (view === 'booking' && S.member) { if (!S.bk.name) S.bk.name = S.member.name; if (!S.bk.phone) S.bk.phone = S.member.phone; if (!S.bk.email) S.bk.email = S.member.email; if (!S.bk.line) S.bk.line = S.member.line; }
    if (view === 'booking') fillBkFields();
    if (view === 'contact') fillInq();
    if (view === 'stories') renderStories();
    if (view === 'brochures') renderBrochures();
    zoomClose();
    if (view === 'tenders') renderCases();
    if (view === 'departures') renderBoard();
    if (view === 'tour') showPicked();
    if (view === 'admin' && window.GZADMIN) window.GZADMIN.show();
    if (view === 'home' && !keep) slGo(0);
    if (view === 'home') { mqTune(); runTune(); }
    deco(); fitAll(); noDot();
    if (keep) return;
    if (scrollTo) { var el = document.getElementById(scrollTo); if (el) el.scrollIntoView(); } else window.scrollTo(0, 0);
  }

  /* ---------- 標題與內文結尾不放句號（Best 指定）：每一塊文字最後的「。」拿掉，段落中間的照留 ---------- */
  function blockOf(n) { var el = n.parentElement; while (el && el !== document.body && getComputedStyle(el).display.indexOf('inline') === 0) el = el.parentElement; return el; }
  function noDot() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, hit = [];
    while ((n = w.nextNode())) {
      if (n.nodeValue.indexOf('\u4f60') > -1 && n.parentElement && !n.parentElement.closest('script,style,textarea,select')) { var v = n.nodeValue.replace(/\u4f60/g, function (m, i, s) { return s.slice(i - 2, i) === '我愛' ? m : '\u60a8'; }); if (v !== n.nodeValue) n.nodeValue = v; }   // 對客人一律用「您」
      if (/。\s*$/.test(n.nodeValue)) hit.push(n);
    }
    hit.forEach(function (n) {
      var p = n.parentElement; if (!p || p.closest('[data-view="admin"],script,style,textarea,select')) return;
      var blk = blockOf(n); if (!blk || !blk.lastChild) return;
      var r = document.createRange(); r.setStartAfter(n); r.setEndAfter(blk.lastChild);
      if (r.toString().trim()) return;          // 同一塊後面還有字，這個句號是斷句用的，留著
      n.nodeValue = n.nodeValue.replace(/。(\s*)$/, '$1');
    });
  }
  var noDotT = null;
  function noDotWatch() { new MutationObserver(function () { clearTimeout(noDotT); noDotT = setTimeout(noDot, 120); }).observe(document.body, { childList: true, subtree: true }); }

  /* ---------- 啟動 ---------- */
  function start(saved) {
    merge(S, saved);
    applyData();
    S.fav = (Array.isArray(S.fav) ? S.fav : []).map(Number).filter(function (n) { return n > 0; });
    renderNav(); $('#enc-card').innerHTML = stampCard(0); setLinks(); renderSocial(); renderPay(); fillFrames(); deco(); renderCaseStats(); renderHome(); bindSlider(); applySeason(); renderMarquee(); paintMember(); paintFav();
    $('#run-toggle').addEventListener('click', function () { var on = $('#home-run').classList.toggle('paused'); this.textContent = on ? '播放橫幅' : '暫停橫幅'; this.setAttribute('aria-pressed', String(on)); });
    $('#to-top').addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    var onScroll = function () { document.documentElement.classList.toggle('scrolled', window.scrollY > 500); }; window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    $('#hd-search-btn').addEventListener('click', function () { var q = $('#quick'); q.hidden = !q.hidden; this.setAttribute('aria-expanded', String(!q.hidden)); if (!q.hidden) $('#quick-q').focus(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(runTune);
    $('#season-pick').addEventListener('change', function (e) { S.season = e.target.value; applySeason(); });
    $('#coinbar').addEventListener('click', function (e) { var g = e.target.closest && e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.getAttribute('data-go').replace(/^#/, '')); } });
    $('#mq-toggle').addEventListener('click', function () { var on = $('#marquee').classList.toggle('paused'); $('#coinbar').classList.toggle('paused', on); this.textContent = on ? '播放' : '暫停'; this.setAttribute('aria-pressed', String(on)); });
    $('#demo-bar').hidden = !GZ.demo;
    renderFoot();
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMega(); closeNav(); } });
    document.addEventListener('click', function (e) { if (!e.target.closest('#mainnav')) closeMega(); if (!e.target.closest('#quick') && !e.target.closest('#hd-search-btn')) { $('#quick').hidden = true; $('#hd-search-btn').setAttribute('aria-expanded', 'false'); } });
    $('#search').addEventListener('submit', function (e) {
      e.preventDefault(); var d = $('#sr-dest').value.split(':'), over = { month: $('#sr-month').value, q: $('#sr-q').value };
      if (d[0] === 'r') over.region = d[1]; if (d[0] === 'l') { over.line = d[1]; over.region = lineOf(d[1]).region.key; }
      resetF(over); go('tours');
    });
    var lo = $('#leader-open');
    if (GZ.links.leaderApp) lo.href = GZ.links.leaderApp;
    else { lo.setAttribute('aria-disabled', 'true'); lo.classList.add('is-off'); $('#leader-note').textContent = '領隊通網址設定後，這個按鈕就能直接開啟。'; }
    bindBooking(); bindCases(); bindInq();
    $('#quick').addEventListener('submit', function (e) { e.preventDefault(); resetF({ q: $('#quick-q').value }); go('tours'); });
    $('#db-panel').addEventListener('click', function (e) {
      var b = e.target.closest('.db-tab'); if (!b) return;
      if (b.getAttribute('data-k') === 'sale') S.db.sale = !S.db.sale; else S.db[b.getAttribute('data-k')] = b.getAttribute('data-v');
      if (b.getAttribute('data-k') === 'region') S.db.line = '';
      var k = b.getAttribute('data-k'), v = b.getAttribute('data-v');
      renderBoard();
      var again = $('#db-panel .db-tab[data-k="' + k + '"][data-v="' + v + '"]'); if (again) again.focus();
    });
    $('#db-q').addEventListener('input', function (e) { S.db.q = e.target.value; renderBoard(); });
    $('#db-clear').addEventListener('click', function () { S.db = DB0(); renderBoard(); });
    $('#nav-toggle').addEventListener('click', function () { var o = $('#mainnav').classList.toggle('open'); document.documentElement.classList.toggle('nav-open', o); this.setAttribute('aria-expanded', String(o)); });
    document.addEventListener('click', function (e) {
      if (e.target.closest('.hd-book, .nav-cta a[href="#booking"], .nav-cta a[data-h="booking"]') && CUR_TOUR && deps(CUR_TOUR).length) { S.bk.tour = CUR_TOUR.id; S.bk.date = selected(CUR_TOUR); S.bk.done = null; }
      var fb = e.target.closest('[data-fav]'); if (fb) { e.preventDefault(); toggleFav(fb.getAttribute('data-fav')); return; }
      var mt = e.target.closest('[data-mtab]'); if (mt) { S.mtab = mt.getAttribute('data-mtab'); if (document.documentElement.getAttribute('data-view') === 'member') { if (mt.tagName === 'A') e.preventDefault(); renderMember(); } }
      var mhb = e.target.closest('[data-mgh]'); if (mhb) { mgHotelTab(mhb.getAttribute('data-mgh')); return; }
      var mf = e.target.closest('[data-mgfeat]'); if (mf) { mgFeatOpen(mf.getAttribute('data-mgfeat')); return; }
      var sp = e.target.closest('[data-sharepdf]'); if (sp) { sharePdf(sp.getAttribute('data-sharepdf')); return; }
      var zm = e.target.closest('[data-zoom]'); if (zm) { zoomOpen(zm.getAttribute('data-zoom')); return; }
      if (e.target.closest('[data-zoomx]') || e.target.id === 'zoom') { zoomClose(); return; }
      var mg = e.target.closest('[data-mgday]'); if (mg) { mgShow(mg.getAttribute('data-mgday'), !mg.hasAttribute('data-noscroll')); return; }
      var a = e.target.closest('[data-scroll],[data-inquiry],[data-trip],[data-book],[data-reset],[data-pickdate],[data-sale],[data-season],[data-dbstatus]'); if (!a) return;
      if (a.hasAttribute('data-dbstatus')) S.db = DB0({ status: a.getAttribute('data-dbstatus') });
      if (a.hasAttribute('data-sale')) S.db = DB0({ sale: true });
      if (a.hasAttribute('data-season')) S.db = DB0({ season: a.getAttribute('data-season') });
      if (a.hasAttribute('data-scroll')) { var el = document.getElementById(a.getAttribute('data-scroll')); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      if (a.hasAttribute('data-inquiry')) S.inq.type = a.getAttribute('data-inquiry');
      if (a.hasAttribute('data-trip')) { if (!a.hasAttribute('data-inquiry')) S.inq.type = '行程諮詢'; S.inq.trip = a.getAttribute('data-trip'); }
      if (a.hasAttribute('data-book')) { S.bk.tour = Number(a.getAttribute('data-book')); S.bk.date = a.getAttribute('data-date') || selected(tourById(S.bk.tour)); S.bk.done = null; }
      if (a.hasAttribute('data-pickdate')) { var p = a.getAttribute('data-pickdate').split('|'); S.sel[p[0]] = p[1]; }
      if (a.hasAttribute('data-reset')) { resetF(); if (!PRETTY && location.hash === '#tours') route(); }
    });
    window.addEventListener('hashchange', function () {
      if (!PRETTY) { route(); return; }
      var h = decodeURIComponent(location.hash.slice(1)); if (h && (h === 'admin' || urlOf(h) !== null)) go(h, true);
    });
    if (PRETTY) {
      document.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target.closest('a[href]'); if (!a || a.target === '_blank') return;
        var h = a.getAttribute('data-h') || hrefRoute(a.getAttribute('href')); if (h === null) return;
        e.preventDefault(); go(h);
      });
      window.addEventListener('popstate', function () { bootRoute(); route(); setMeta(); });
      bootRoute();
    }
    route(); noDotWatch();
    if (PRETTY) { setMeta(); watchLinks(); }
    trackBoot();
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') zoomClose(); });
  }
  function renderFoot() {
    $$('[data-foot="regions"]').forEach(function (el) { el.innerHTML = GZ.regions.map(function (r) { return '<a href="#r-' + r.key + '">' + esc(r.name) + '</a>'; }).join(''); });
    $$('[data-foot="series"]').forEach(function (el) { el.innerHTML = GZ.series.map(function (s) { return '<a href="#s-' + s.key + '">' + esc(s.name) + '</a>'; }).join(''); });
    /* 頁尾每一欄依字數由少排到多（Best 指定）；英數字算半個字，字數一樣的維持原本順序 */
    $$('.foot-links').forEach(function (el) {
      var len = function (s) { var n = 0; for (var i = 0; i < s.length; i++) n += s.charCodeAt(i) < 128 ? .5 : 1; return n; };
      $$('a', el).map(function (x, i) { return { x: x, i: i, n: len(x.textContent.trim()) }; }).sort(function (p, q) { return p.n - q.n || p.i - q.i; }).forEach(function (o) { el.appendChild(o.x); });
    });
  }
  /* 後台存檔或資料庫有變動時呼叫：重新整理資料，前台所有區塊跟著更新，停留在原本的頁面與位置 */
  function refresh() {
    applyData(); renderNav(); renderFoot(); renderHome(); applySeason(); renderMarquee(); route(true); paintFav();
  }
  window.GZAPP = { $: $, $$: $$, esc: esc, money: money, toast: toast, imgSrc: imgSrc, frame: frame, STATUS: STATUS, RAW: RAW, BUILTIN: BUILTIN, refresh: refresh, normTour: normTour, seasonNext: seasonNext, addDays: addDays, md: md, slash: slash, keyOk: keyOk, safeColor: safeColor };
  var hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return S; });
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
