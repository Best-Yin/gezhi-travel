/* 格緻旅行社網站後台（#admin）
   資料存在這個頁面的資料庫：tours/<行程代碼> 一條行程一筆（團期寫在裡面）、
   site/regions 地區與線別、site/slides 首頁大橫幅、site/series 產品線與主題。
   資料庫有資料就用資料庫的；還是空的就顯示 data.js 的內建資料。儲存後前台立刻跟著更新。 */
(function () {
  'use strict';
  var APP = window.GZAPP, GZ = window.GZ;
  var $ = APP.$, $$ = APP.$$, esc = APP.esc, money = APP.money, toast = APP.toast, imgSrc = APP.imgSrc, STATUS = APP.STATUS, RAW = APP.RAW, BUILTIN = APP.BUILTIN;
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var db = null, assets = null;
  var seen = { tours: false, site: false };
  var A = {
    state: 'connecting', can: null, slow: false, tab: 'tours', draft: null, picker: '', confirm: '', err: '', busy: false, importing: false, held: null,
    uploads: [], src: { tours: 'builtin', regions: 'builtin', series: 'builtin', slides: 'builtin', seasons: 'builtin' }, lf: '', gf: { month: '', region: '', status: '' }
  };
  var TABS = [['tours', '行程與團期'], ['grid', '團期總表'], ['regions', '地區與線別'], ['slides', '首頁大橫幅'], ['seasons', '節慶檔期'], ['series', '產品線與主題']];
  var RAWKEY = { regions: 'regions', series: 'series', slides: 'campaigns', seasons: 'seasons' };
  var ST_HELP = '預排團期：先排上去、還沒成團，客人可以先登記。報名收訂中：開放報名。已成團：確定出發才標。即將額滿、候補、額滿：依機位狀況。';

  /* ---------- 連線 ---------- */
  function connect() {
    if (!(window.claude && typeof window.claude.use === 'function')) { A.state = 'local'; return; }
    setTimeout(function () { if (A.state === 'connecting') { A.slow = true; paint(); } }, 10000);
    window.claude.use('user').then(function (u) { return u ? u.canEdit() : null; }).then(function (v) { A.can = v; link(); paint(); }, function () {});
    window.claude.use('assets').then(function (a) { assets = a || null; if (assets) loadUploads(); }, function () {});
    window.claude.use('db').then(function (d) {
      if (!d) { A.state = 'nodb'; paint(); return; }
      db = d; A.state = 'ready'; link(); subscribe(); paint();
    }, function () { A.state = 'nodb'; paint(); });
  }
  function link() { var a = $('#adm-link'); if (a) a.hidden = !(A.state === 'ready' && A.can !== false); }
  function loadUploads() {
    assets.list().then(function (r) {
      (r.assets || []).forEach(function (x) { var v = '/_blob/' + x.id; if (/^image\/(jpeg|png|webp)$/.test(x.contentType) && A.uploads.indexOf(v) < 0) A.uploads.push(v); });
    }, function () {});
  }
  function onTours(snap) {
    if (A.importing) { A.held = snap; return; }
    var before = JSON.stringify(RAW.tours);
    if (!snap.empty) { RAW.tours = snap.docs.map(function (d) { return d.data(); }); A.src.tours = 'db'; }
    else if (!snap.metadata.fromCache) { RAW.tours = BUILTIN.tours; A.src.tours = 'builtin'; }
    if (!snap.metadata.fromCache) seen.tours = true;
    changed(JSON.stringify(RAW.tours) !== before);
  }
  function onSite(snap) {
    var before = JSON.stringify([RAW.regions, RAW.series, RAW.campaigns, RAW.seasons]), got = {};
    snap.docs.forEach(function (d) { var v = d.data(); if (v && Array.isArray(v.list)) got[d.id] = v.list; });
    Object.keys(RAWKEY).forEach(function (k) {
      if (got[k]) { RAW[RAWKEY[k]] = got[k]; A.src[k] = 'db'; }
      else if (!snap.metadata.fromCache) { RAW[RAWKEY[k]] = BUILTIN[RAWKEY[k]]; A.src[k] = 'builtin'; }
    });
    if (!snap.metadata.fromCache) seen.site = true;
    changed(JSON.stringify([RAW.regions, RAW.series, RAW.campaigns, RAW.seasons]) !== before);
  }
  function fail() { A.state = 'nodb'; paint(); }
  function subscribe() {
    db.collection('tours').onSnapshot(onTours, fail);
    db.collection('site').onSnapshot(onSite, fail);
  }
  /* 資料有變：前台重畫；後台只有在沒有正在輸入時才重畫，避免打字打到一半欄位被換掉 */
  function changed(really) {
    if (!really) { paintStatus(); return; }
    A.quiet = true; APP.refresh(); A.quiet = false;
    var body = $('#adm-body'), el = document.activeElement;
    var typing = body && el && body.contains(el) && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName);
    if ((A.draft && A.draft.kind === 'tour') || (A.draft && A.draft.dirty) || typing) { paintStatus(); return; }
    A.draft = null; paint();
  }

  /* ---------- 寫入 ---------- */
  var chain = {};
  function queue(path, fn) { chain[path] = (chain[path] || Promise.resolve()).then(fn, fn); return chain[path]; }
  function write(path, data) { if (!db) return Promise.reject({ code: 'unavailable' }); return queue(path, function () { return db.doc(path).set(data); }); }
  function remove(path) { if (!db) return Promise.reject({ code: 'unavailable' }); return queue(path, function () { return db.doc(path).delete(); }); }
  function oops(e) {
    var c = e && e.code;
    toast(c === 'quota_exceeded' ? '沒有儲存：資料庫空間已滿，請先刪除不用的資料' : c === 'invalid_argument' ? '沒有儲存：這個帳號沒有編輯權限，或資料格式不符' : c === 'notready' ? '資料還在載入，請稍候再按一次' : '沒有儲存成功，請稍後再試一次');
  }
  function tourDoc(x) {
    var n = APP.normTour(x);
    var o = { id: n.id, region: n.region, line: n.line, series: n.series, days: n.days, airline: n.airline, img: n.img, card: n.card, title: n.title, lead: n.lead, points: n.points, note: n.note,
      deposit: n.deposit, order: n.order, published: n.published,
      departures: n.departures.map(function (d) { var r = { date: d.date, price: d.price, total: d.total, avail: d.avail, status: d.status }; if (d.was) r.was = d.was; return r; }) };
    if (n.daysText) o.daysText = n.daysText;
    if (n.sample) o.sample = true;
    if (n.demoItinerary) o.demoItinerary = true;
    if (n.handbook) o.handbook = n.handbook;
    if (n.src) o.src = n.src;
    if (n.docs.length) o.docs = n.docs.map(function (d) { return { name: d[0], url: d[1] }; });
    if (n.itinerary) o.itinerary = n.itinerary;
    return o;
  }
  /* 資料庫還是空的時候，第一次存檔前先把內建行程整批搬進去，前台才不會只剩剛存的那一條 */
  function ensureTours() {
    if (A.src.tours === 'db') return Promise.resolve();
    if (!seen.tours) return Promise.reject({ code: 'notready' });
    A.importing = true;
    var done = function () { A.importing = false; var s = A.held; A.held = null; if (s) onTours(s); };
    return BUILTIN.tours.reduce(function (p, t) { return p.then(function () { return write('tours/' + Number(t.id), tourDoc(t)); }); }, Promise.resolve())
      .then(function () { A.src.tours = 'db'; done(); }, function (e) { done(); throw e; });
  }
  function saveTour(t) { return ensureTours().then(function () { return write('tours/' + Number(t.id), tourDoc(t)); }); }

  /* ---------- 小工具 ---------- */
  function D() { return A.draft.data; }
  function get(o, p) { return p.split('.').reduce(function (x, k) { return x == null ? x : x[k]; }, o); }
  function set(o, p, v) { var ks = p.split('.'), last = ks.pop(); ks.reduce(function (x, k) { return x[k]; }, o)[last] = v; }
  function val(v) { return esc(v == null ? '' : v); }
  function inp(p, label, o) {
    o = o || {};
    return '<label' + (o.cls ? ' class="' + o.cls + '"' : '') + '><span>' + label + (o.req ? ' <i>必填</i>' : '') + '</span><input type="' + (o.type || 'text') + '" data-p="' + p + '"' + (o.type === 'number' ? ' data-t="num" min="0" inputmode="numeric"' : '') +
      ' value="' + val(get(D(), p)) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + (o.hint ? '<small>' + o.hint + '</small>' : '') + '</label>';
  }
  function area(p, label, o) { o = o || {}; return '<label' + (o.cls ? ' class="' + o.cls + '"' : '') + '>' + label + '<textarea rows="' + (o.rows || 3) + '" data-p="' + p + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + val(get(D(), p)) + '</textarea>' + (o.hint ? '<small>' + o.hint + '</small>' : '') + '</label>'; }
  function sel(p, label, opts, o) {
    o = o || {}; var v = get(D(), p);
    return '<label' + (o.cls ? ' class="' + o.cls + '"' : '') + '><span>' + label + (o.req ? ' <i>必填</i>' : '') + '</span><select data-p="' + p + '">' + opts.map(function (x) { return typeof x === 'string' ? x : '<option value="' + esc(x[0]) + '"' + (String(v) === String(x[0]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>' + (o.hint ? '<small>' + o.hint + '</small>' : '') + '</label>';
  }
  function chk(p, label) { return '<label class="check adm-check"><input type="checkbox" data-p="' + p + '" data-t="bool"' + (get(D(), p) ? ' checked' : '') + '><span>' + label + '</span></label>'; }
  function gallery() {
    var out = (GZ.images || []).slice();
    A.uploads.forEach(function (v) { if (out.indexOf(v) < 0) out.push(v); });
    JSON.stringify(RAW).replace(/\/_blob\/[A-Za-z0-9_-]+/g, function (v) { if (out.indexOf(v) < 0) out.push(v); return v; });
    return out;
  }
  function imgField(p, label) {
    var v = get(D(), p), open = A.picker === p;
    var h = '<div class="adm-img span-2"><span class="adm-lab">' + label + '</span><div class="adm-img-row">' + (v ? '<img src="' + esc(imgSrc(v)) + '" alt="目前使用的照片">' : '<span class="adm-noimg">尚未放照片<small>前台先顯示照片框</small></span>') + '<button type="button" class="btn btn-outline btn-sm" data-act="pick" data-p="' + p + '">' + (open ? '收起圖庫' : v ? '換一張照片' : '選照片或上傳') + '</button></div>';
    if (open) {
      h += '<div class="adm-gallery">' + gallery().map(function (g) { return '<button type="button" class="adm-thumb' + (g === v ? ' is-on' : '') + '" data-act="setimg" data-p="' + p + '" data-v="' + esc(g) + '" aria-label="選這張照片"><img src="' + esc(imgSrc(g)) + '" alt="" loading="lazy"></button>'; }).join('') + '</div>' +
        (assets ? '<label class="adm-upload">上傳自己的照片<input type="file" accept="image/jpeg,image/png,image/webp" data-up="' + p + '"><small>JPG、PNG 都可以，會自動縮成適合網頁的大小。</small></label>' : '<p class="fine">目前只能選圖庫裡的照片；上傳功能要以網站擁有者或編輯者身分開啟才會出現。</p>');
    }
    return h + '</div>';
  }
  function shrink(file) {
    if (!window.createImageBitmap) return Promise.resolve(file);
    return window.createImageBitmap(file).then(function (bm) {
      var k = Math.min(1, 1800 / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
      c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
      c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
      return new Promise(function (res) { c.toBlob(function (b) { res(b || file); }, 'image/jpeg', 0.85); });
    }, function () { return file; });
  }
  function upload(file, p) {
    if (!assets || !file) return;
    toast('照片上傳中…');
    shrink(file).then(function (blob) { return assets.upload(blob, { type: /^image\/(jpeg|png|webp)$/.test(blob.type) ? blob.type : 'image/jpeg' }); }).then(function (r) {
      var v = '/_blob/' + r.id; if (A.uploads.indexOf(v) < 0) A.uploads.push(v);
      if (A.draft) { set(D(), p, v); if (A.draft.kind === 'tour' && p === 'img') D().card = v; A.draft.dirty = true; }
      A.picker = ''; paint(); toast('照片已上傳，記得按儲存');
    }, function (e) {
      var c = e && e.code;
      toast(c === 'unsupported_type' ? e.message : c === 'too_large' ? '照片檔案太大，請換小一點的檔案' : c === 'quota_or_state' ? '照片空間已滿，請先刪除不用的照片' : '照片沒有上傳成功，請再試一次');
    });
  }
  function lineOptions() {
    return ['<option value="">請選擇</option>'].concat(GZ.regionsAll.map(function (r) {
      return '<optgroup label="' + esc(r.name) + (r.show ? '' : '（前台隱藏中）') + '">' + r.lines.map(function (l) { var a = (r.areas || []).filter(function (x) { return x.key === l.area; })[0]; return '<option value="' + esc(l.key) + '"' + (D().line === l.key ? ' selected' : '') + '>' + (a ? esc(a.name) + '・' : '') + esc(l.name) + '</option>'; }).join('') + '</optgroup>';
    }));
  }
  function lineInfo(key) { var out = null; GZ.regionsAll.forEach(function (r) { r.lines.forEach(function (l) { if (l.key === key) out = { region: r, line: l, area: (r.areas || []).filter(function (a) { return a.key === l.area; })[0] || null }; }); }); return out; }
  function nextDate(t) { var today = new Date().toISOString().slice(0, 10); var d = t.departures.filter(function (x) { return x.date >= today; })[0]; return d ? d.date : ''; }

  /* ---------- 行程列表 ---------- */
  function tourList() {
    var all = GZ.toursAll, list = all.filter(function (t) { return !A.lf || t.region === A.lf; });
    var h = '<div class="adm-bar"><button type="button" class="btn btn-red" data-act="new">＋ 新增行程</button>' +
      '<label class="adm-inline">只看<select data-f="lf"><option value="">全部地區</option>' + GZ.regionsAll.map(function (r) { return '<option value="' + esc(r.key) + '"' + (A.lf === r.key ? ' selected' : '') + '>' + esc(r.name) + '</option>'; }).join('') + '</select></label>' +
      '<span class="adm-count">共 ' + list.length + ' 條，上架中 ' + list.filter(function (t) { return t.published; }).length + ' 條</span></div>';
    if (!list.length) return h + '<p class="adm-empty">這裡還沒有行程。按「新增行程」開始上架。</p>';
    h += '<div class="adm-scroll"><table class="adm-table"><thead><tr><th>順序</th><th>照片</th><th>行程</th><th>地區 › 線別</th><th>天數</th><th>團期</th><th>上架</th><th>操作</th></tr></thead><tbody>' + list.map(function (t) {
      var li = lineInfo(t.line), i = list.indexOf(t), sale = t.departures.filter(function (d) { return d.was; }).length, go = t.departures.filter(function (d) { return d.status === 'go'; }).length, nd = nextDate(t);
      var warn = !li ? '線別已不存在，前台不會顯示，請重新選線別' : !li.region.show ? '所屬地區目前在前台隱藏' : '';
      var ops = A.confirm === 'tour:' + t.id
        ? '<span class="adm-sure">確定刪除？</span><button type="button" class="btn btn-red btn-sm" data-act="tdel-yes" data-id="' + t.id + '">確定刪除</button><button type="button" class="btn btn-outline btn-sm" data-act="unsure">取消</button>'
        : '<button type="button" class="btn btn-primary btn-sm" data-act="edit" data-id="' + t.id + '">編輯</button><button type="button" class="btn btn-outline btn-sm" data-act="dup" data-id="' + t.id + '">複製</button>' +
          (t.published && li && li.region.show ? '<a class="btn btn-outline btn-sm" href="#tour-' + t.id + '">看前台</a>' : '') + '<button type="button" class="btn btn-ghost btn-sm" data-act="tdel" data-id="' + t.id + '">刪除</button>';
      return '<tr' + (t.published ? '' : ' class="is-off"') + '><td class="adm-ord"><button type="button" data-act="tup" data-id="' + t.id + '" aria-label="往前移"' + (i === 0 ? ' disabled' : '') + '>↑</button><button type="button" data-act="tdown" data-id="' + t.id + '" aria-label="往後移"' + (i === list.length - 1 ? ' disabled' : '') + '>↓</button></td>' +
        '<td><img class="adm-pic" src="' + esc(imgSrc(t.card)) + '" alt=""></td>' +
        '<td><b>' + esc(t.title) + '</b><small class="num">SH' + t.id + (t.sample ? '・範例行程' : '') + '</small>' + (warn ? '<small class="adm-warn">' + warn + '</small>' : '') + '</td>' +
        '<td>' + (li ? esc(li.region.name) + ' › ' + (li.area ? esc(li.area.name) + ' › ' : '') + esc(li.line.name) : '—') + '</td><td>' + esc(t.daysText || t.days + ' 天') + '</td>' +
        '<td>' + (t.departures.length ? t.departures.length + ' 團' + (go ? '・已成團 ' + go : '') + (sale ? '・特價 ' + sale : '') + (nd ? '<small>最近 ' + APP.slash(nd) + '</small>' : '') : '<span class="muted">尚未排團期</span>') + '</td>' +
        '<td><label class="adm-switch"><input type="checkbox" data-pub="' + t.id + '"' + (t.published ? ' checked' : '') + '><span>' + (t.published ? '上架中' : '未上架') + '</span></label></td>' +
        '<td class="adm-ops">' + ops + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    return h + '<p class="fine">順序就是首頁「熱門行程」與選單精選的排列順序。未上架的行程只有後台看得到。</p>';
  }
  function blankTour() {
    var ids = RAW.tours.concat(BUILTIN.tours).map(function (t) { return Number(t.id) || 0; });
    var first = GZ.regionsAll[0], line = A.lf ? (GZ.regionsAll.filter(function (r) { return r.key === A.lf; })[0] || first) : first;
    return { id: Math.max.apply(null, ids.concat([300])) + 1, region: line ? line.key : '', line: line && line.lines[0] ? line.lines[0].key : '', series: [], days: 5, daysText: '', airline: '依團期確認', img: line ? line.img : 'canyon.jpg', card: line ? line.img : 'canyon.jpg',
      title: '', lead: '', points: [], note: '', deposit: 10000, order: GZ.toursAll.length + 1, published: false, sample: false, handbook: '', src: '', docs: [], itinerary: null, departures: [] };
  }
  function openTour(t, isNew) {
    var d = clone(t); d.pointsText = (d.points || []).join('\n'); d.itinerary = d.itinerary || []; d.handbook = d.handbook || '';
    A.draft = { kind: 'tour', data: d, dirty: !!isNew, isNew: !!isNew }; A.err = ''; A.picker = ''; paint(); window.scrollTo(0, 0);
  }

  /* ---------- 行程編輯 ---------- */
  function tourEditor() {
    var d = D();
    var days = d.itinerary.map(function (x, i) {
      var p = 'itinerary.' + i + '.';
      return '<article class="adm-item"><header><b>第 ' + (i + 1) + ' 天</b><span class="adm-item-btns"><button type="button" data-act="up" data-p="itinerary.' + i + '"' + (i ? '' : ' disabled') + '>↑</button><button type="button" data-act="down" data-p="itinerary.' + i + '"' + (i < d.itinerary.length - 1 ? '' : ' disabled') + '>↓</button><button type="button" data-act="del" data-p="itinerary.' + i + '">刪除這天</button></span></header>' +
        '<div class="field-grid">' + inp(p + 'city', '城市', { ph: '例：台北 ✈ 洛杉磯' }) + inp(p + 'title', '當日標題', { ph: '例：飛往洛杉磯' }) + area(p + 'text', '行程內容', { cls: 'span-2', rows: 3 }) +
        '<div class="adm-meals span-2">' + inp(p + 'meals.0', '早餐') + inp(p + 'meals.1', '午餐') + inp(p + 'meals.2', '晚餐') + inp(p + 'hotel', '住宿') + '</div>' + inp(p + 'shot', '這天的照片要拍什麼（照片說明）', { cls: 'span-2', ph: '例：清晨的鐵力士山纜車與雪原' }) + imgField(p + 'photo', '當日照片（沒放就顯示照片框）') + '</div></article>';
    }).join('');
    var deps = d.departures.map(function (x, i) {
      var p = 'departures.' + i + '.';
      return '<tr><td><input type="date" data-p="' + p + 'date" value="' + val(x.date) + '" aria-label="出發日"></td><td><input type="number" data-t="num" min="0" step="100" data-p="' + p + 'price" value="' + val(x.price) + '" aria-label="售價"></td>' +
        '<td><input type="number" data-t="num" min="0" step="100" data-p="' + p + 'was" value="' + val(x.was) + '" placeholder="不是特價就留空" aria-label="原價"></td>' +
        '<td><input type="number" data-t="num" min="0" data-p="' + p + 'total" value="' + val(x.total) + '" aria-label="總機位"></td><td><input type="number" data-t="num" min="0" data-p="' + p + 'avail" value="' + val(x.avail) + '" aria-label="可售機位"></td>' +
        '<td><select data-p="' + p + 'status" aria-label="狀態">' + Object.keys(STATUS).map(function (k) { return '<option value="' + k + '"' + (x.status === k ? ' selected' : '') + '>' + STATUS[k][0] + '</option>'; }).join('') + '</select></td>' +
        '<td><button type="button" class="btn btn-ghost btn-sm" data-act="del" data-p="departures.' + i + '">刪除</button></td></tr>';
    }).join('');
    return '<div class="adm-edit"><p><button type="button" class="btn btn-outline btn-sm" data-act="cancel">← 回行程列表</button></p>' +
      '<h2>' + (A.draft.isNew ? '新增行程' : '編輯行程') + '<small class="num">行程代碼 SH' + d.id + '</small></h2>' +
      '<fieldset class="step"><legend><span class="step-n">1</span>基本資料</legend><div class="field-grid">' +
      inp('title', '行程名稱', { req: true, cls: 'span-2', ph: '例：美西四大國家公園 10 日' }) +
      '<label><span>地區 › 線別 <i>必填</i></span><select data-p="line">' + lineOptions().join('') + '</select><small>沒有想要的線別？到「地區與線別」分頁新增。</small></label>' +
      inp('days', '旅遊天數', { type: 'number', req: true }) + inp('airline', '航空公司', { ph: '例：長榮航空' }) + inp('deposit', '每人訂金（元）', { type: 'number' }) +
      area('lead', '一句話簡介', { cls: 'span-2', rows: 2, hint: '顯示在行程頁標題下方。' }) +
      area('pointsText', '行程賣點', { cls: 'span-2', rows: 4, hint: '一行寫一個，建議三個。會出現在行程卡與行程頁。' }) +
      area('note', '行程備註', { cls: 'span-2', rows: 2, hint: '顯示在每日行程上方，可留空。' }) +
      inp('handbook', '完整行程手冊連結', { cls: 'span-2', ph: 'https:// 開頭的雲端硬碟或 PDF 連結，可留空' }) +
      inp('daysText', '天數的顯示文字', { hint: '一般留空。有多種天數方案時才填，例：5／7 日方案。' }) +
      '<div class="adm-checks"><span class="adm-lab">掛在哪些產品線、主題</span>' + GZ.series.map(function (s) { return '<label class="check adm-check"><input type="checkbox" data-series="' + esc(s.key) + '"' + (d.series.indexOf(s.key) > -1 ? ' checked' : '') + '><span>' + esc(s.name) + '</span></label>'; }).join('') + '</div>' +
      imgField('img', '行程照片') +
      '<div class="adm-checks span-2">' + chk('published', '上架（打勾後前台才看得到）') + chk('sample', '標示為「範例行程」') + '</div>' +
      '</div></fieldset>' +
      '<fieldset class="step"><legend><span class="step-n">2</span>團期</legend><p class="fine">' + ST_HELP + '原價有填、而且比售價高，就會被當成特價團，自動進首頁跑馬燈。</p>' +
      (deps ? '<div class="adm-scroll"><table class="adm-table adm-deps"><thead><tr><th>出發日</th><th>售價</th><th>原價</th><th>總機位</th><th>可售</th><th>狀態</th><th></th></tr></thead><tbody>' + deps + '</tbody></table></div>' : '<p class="adm-empty">還沒有團期。沒有團期的行程，前台會顯示「洽詢專員」。</p>') +
      '<p><button type="button" class="btn btn-outline btn-sm" data-act="adddep">＋ 新增團期</button></p></fieldset>' +
      '<fieldset class="step"><legend><span class="step-n">3</span>每日行程</legend><p class="fine">可以先不填，只放完整手冊連結。</p>' + days +
      '<p><button type="button" class="btn btn-outline btn-sm" data-act="addday">＋ 新增一天</button></p></fieldset>' +
      '<div class="adm-save"><p class="err" role="alert">' + esc(A.err) + '</p><button type="button" class="btn btn-red" data-act="save"' + (A.busy ? ' disabled' : '') + '>' + (A.busy ? '儲存中…' : '儲存並更新前台') + '</button><button type="button" class="btn btn-outline" data-act="cancel">取消</button></div></div>';
  }
  function checkTour(d) {
    if (!String(d.title || '').trim()) return '請填行程名稱';
    if (!lineInfo(d.line)) return '請選擇地區與線別';
    if (!(Number(d.days) >= 1)) return '旅遊天數至少 1 天';
    if (d.handbook && !/^https:\/\//.test(d.handbook)) return '行程手冊連結要用 https:// 開頭';
    var seenDate = {}, bad = '';
    d.departures.forEach(function (x, i) {
      if (bad) return; var n = '第 ' + (i + 1) + ' 筆團期：';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(x.date || ''))) bad = n + '請選出發日';
      else if (seenDate[x.date]) bad = n + APP.slash(x.date) + ' 重複了，同一天只能有一團';
      else if (!(Number(x.price) > 0)) bad = n + '請填售價';
      else if (x.was && Number(x.was) <= Number(x.price)) bad = n + '原價要比售價高；不是特價團就把原價留空';
      else if (Number(x.avail) > Number(x.total)) bad = n + '可售機位不能比總機位多';
      seenDate[x.date] = 1;
    });
    return bad;
  }
  function doSaveTour() {
    var d = D(); A.err = checkTour(d);
    if (A.err) { paint(); toast(A.err); return; }
    var t = clone(d); t.title = t.title.trim(); t.points = String(t.pointsText || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); delete t.pointsText;
    t.region = lineInfo(t.line).region.key; if (!t.itinerary.length) t.itinerary = null;
    A.busy = true; paint();
    saveTour(t).then(function () { A.busy = false; A.draft = null; A.picker = ''; paint(); window.scrollTo(0, 0); toast('已儲存，前台已同步更新'); },
      function (e) { A.busy = false; paint(); oops(e); });
  }
  function moveTour(id, dir) {
    var all = GZ.toursAll.slice(), list = all.filter(function (t) { return !A.lf || t.region === A.lf; });
    var me = list.filter(function (t) { return t.id === id; })[0], nb = list[list.indexOf(me) + dir];
    if (!me || !nb) return;
    var i = all.indexOf(me), j = all.indexOf(nb);
    var x = all[i]; all[i] = all[j]; all[j] = x;
    ensureTours().then(function () {
      return all.reduce(function (p, t, k) { return t.order === k + 1 ? p : p.then(function () { var c = clone(t); c.order = k + 1; return write('tours/' + t.id, tourDoc(c)); }); }, Promise.resolve());
    }).then(null, oops);
  }

  /* ---------- 團期總表：不用進行程，直接改價格、機位、狀態 ---------- */
  function grid() {
    var rows = [], months = {};
    GZ.toursAll.forEach(function (t) { t.departures.forEach(function (d) { months[d.date.slice(0, 7)] = 1; rows.push({ t: t, d: d }); }); });
    rows.sort(function (a, b) { return a.d.date < b.d.date ? -1 : a.d.date > b.d.date ? 1 : a.t.id - b.t.id; });
    var f = A.gf, list = rows.filter(function (r) { return (!f.month || r.d.date.slice(0, 7) === f.month) && (!f.region || r.t.region === f.region) && (!f.status || r.d.status === f.status); });
    var h = '<div class="adm-bar"><label class="adm-inline">月份<select data-f="gf.month"><option value="">全部月份</option>' + Object.keys(months).sort().map(function (m) { return '<option value="' + m + '"' + (f.month === m ? ' selected' : '') + '>' + m.replace('-', ' 年 ') + ' 月</option>'; }).join('') + '</select></label>' +
      '<label class="adm-inline">地區<select data-f="gf.region"><option value="">全部地區</option>' + GZ.regionsAll.map(function (r) { return '<option value="' + esc(r.key) + '"' + (f.region === r.key ? ' selected' : '') + '>' + esc(r.name) + '</option>'; }).join('') + '</select></label>' +
      '<label class="adm-inline">狀態<select data-f="gf.status"><option value="">全部狀態</option>' + Object.keys(STATUS).map(function (k) { return '<option value="' + k + '"' + (f.status === k ? ' selected' : '') + '>' + STATUS[k][0] + '</option>'; }).join('') + '</select></label>' +
      '<span class="adm-count">共 ' + list.length + ' 團，已成團 ' + list.filter(function (r) { return r.d.status === 'go'; }).length + ' 團</span></div>' +
      '<p class="fine">改完一格、離開那一格就自動儲存，前台的出團情報表、行程頁與跑馬燈同步更新。' + ST_HELP + '</p>';
    if (!list.length) return h + '<p class="adm-empty">沒有符合條件的團期。要新增團期，請到「行程與團期」編輯那條行程。</p>';
    return h + '<div class="adm-scroll"><table class="adm-table adm-deps"><thead><tr><th>出發日</th><th>行程</th><th>售價</th><th>原價（特價才填）</th><th>可售</th><th>總機位</th><th>狀態</th></tr></thead><tbody>' + list.map(function (r) {
      var k = r.t.id + '|' + r.d.date + '|';
      return '<tr class="g-' + r.d.status + '"><td class="num"><b>' + APP.slash(r.d.date) + '</b><small>SH' + r.t.id + '-' + r.d.date.replace(/-/g, '').slice(2) + '</small></td><td>' + esc(r.t.title) + (r.t.published ? '' : '<small class="adm-warn">未上架</small>') + '</td>' +
        '<td><input type="number" min="0" step="100" data-g="' + k + 'price" value="' + r.d.price + '" aria-label="售價"></td><td><input type="number" min="0" step="100" data-g="' + k + 'was" value="' + (r.d.was || '') + '" aria-label="原價"></td>' +
        '<td><input type="number" min="0" data-g="' + k + 'avail" value="' + r.d.avail + '" aria-label="可售機位"></td><td><input type="number" min="0" data-g="' + k + 'total" value="' + r.d.total + '" aria-label="總機位"></td>' +
        '<td><select data-g="' + k + 'status" aria-label="狀態">' + Object.keys(STATUS).map(function (s) { return '<option value="' + s + '"' + (r.d.status === s ? ' selected' : '') + '>' + STATUS[s][0] + '</option>'; }).join('') + '</select></td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function gridChange(el) {
    var k = el.getAttribute('data-g').split('|'), t = GZ.toursAll.filter(function (x) { return x.id === Number(k[0]); })[0]; if (!t) return;
    var c = clone(t), d = c.departures.filter(function (x) { return x.date === k[1]; })[0]; if (!d) return;
    var f = k[2], v = f === 'status' ? el.value : el.value === '' ? null : Number(el.value), old = d[f];
    var back = function (msg) { el.value = old == null ? '' : old; toast(msg); };
    if (f === 'price' && !(v > 0)) return back('售價不能空白');
    if (f === 'price' && d.was && v >= d.was) return back('售價要比原價低；不是特價團請先把原價清空');
    if (f === 'was' && v !== null && v <= d.price) return back('原價要比售價高；不是特價團就留空');
    if (f === 'avail' && v > d.total) return back('可售機位不能比總機位多');
    if (f === 'total' && v < d.avail) return back('總機位不能比可售機位少');
    d[f] = f === 'was' ? v : f === 'status' ? v : v || 0;
    var tr = el.closest('tr'); if (f === 'status' && tr) tr.className = 'g-' + v;
    saveTour(c).then(function () { toast('已儲存：' + APP.md(k[1]) + ' ' + t.title); }, function (e) { el.value = old == null ? '' : old; oops(e); });
  }

  /* ---------- 地區與線別、首頁大橫幅、產品線與主題（三個清單共用一套編輯器） ---------- */
  function listDraft(tab) { return { kind: tab, data: { list: clone(tab === 'regions' ? GZ.regionsAll : tab === 'seasons' ? GZ.seasonsAll : tab === 'series' ? GZ.series : RAW.campaigns.filter(Boolean).map(function (c) { return { img: c.img || 'canyon.jpg', kicker: c.kicker || '', title: c.title || '', text: c.text || '', href: c.href || '#tours', cta: c.cta || '看行程', show: c.show !== false, sale: !!c.sale }; })) }, dirty: false }; }
  function hrefOptions(cur) {
    var o = [['#tours', '全部行程'], ['#departures', '出團情報表']];
    GZ.regionsAll.forEach(function (r) { o.push(['#r-' + r.key, '地區：' + r.name]); });
    GZ.series.forEach(function (s) { o.push(['#s-' + s.key, '產品線：' + s.name]); });
    GZ.toursAll.forEach(function (t) { o.push(['#tour-' + t.id, '行程：SH' + t.id + ' ' + t.title]); });
    if (!o.some(function (x) { return x[0] === cur; })) o.push([cur, cur]);
    return o;
  }
  var LISTS = {
    regions: { title: '地區與線別', add: '＋ 新增地區', intro: '地區就是主選單最上面那一排；線別是地區底下的國家或路線。地區可以再加「分區」當中間那一層（例：歐洲 › 南歐 › 義大利），每條線別選好它屬於哪個分區；沒有分區的地區就維持兩層。順序就是選單的順序。把「在前台顯示」取消，整個地區（含底下行程）會先從前台收起來，資料都還在。',
      blank: function () { return { key: 'r' + Date.now().toString(36), name: '', en: '', img: 'canyon.jpg', intro: '', show: true, areas: [], lines: [] }; },
      head: function (x) { return (x.name || '新地區') + (x.show ? '' : '（前台隱藏中）'); },
      body: function (p, x) {
        return inp(p + 'name', '地區名稱', { req: true, ph: '例：日本' }) + inp(p + 'en', '英文小標', { ph: '例：JAPAN' }) + inp(p + 'intro', '一句話介紹', { cls: 'span-2' }) + imgField(p + 'img', '地區照片') +
          '<div class="adm-lines span-2"><span class="adm-lab">分區（中間那一層，可以不設）</span>' + (x.areas = x.areas || []).map(function (a, j) {
            var n = x.lines.filter(function (l) { return l.area === a.key; }).length;
            return '<div class="adm-line"><input type="text" data-p="' + p + 'areas.' + j + '.name" value="' + val(a.name) + '" placeholder="分區名稱，例：南歐" aria-label="分區名稱"><input type="text" data-p="' + p + 'areas.' + j + '.en" value="' + val(a.en) + '" placeholder="英文小標，例：SOUTHERN EUROPE" aria-label="分區英文小標"><span class="muted">' + n + ' 條線別</span><button type="button" data-act="up" data-p="' + p + 'areas.' + j + '"' + (j ? '' : ' disabled') + '>↑</button><button type="button" data-act="down" data-p="' + p + 'areas.' + j + '"' + (j < x.areas.length - 1 ? '' : ' disabled') + '>↓</button><button type="button" data-act="delarea" data-p="' + p + 'areas.' + j + '">刪除</button></div>';
          }).join('') + '<button type="button" class="btn btn-outline btn-sm" data-act="addarea" data-p="' + p + 'areas">＋ 新增分區</button></div>' +
          '<div class="adm-lines span-2"><span class="adm-lab">線別</span>' + x.lines.map(function (l, j) {
            var n = GZ.toursAll.filter(function (t) { return t.line === l.key; }).length;
            return '<div class="adm-line"><input type="text" data-p="' + p + 'lines.' + j + '.name" value="' + val(l.name) + '" placeholder="線別名稱，例：北海道" aria-label="線別名稱">' + (x.areas.length ? '<select data-p="' + p + 'lines.' + j + '.area" aria-label="所屬分區"><option value="">不分區</option>' + x.areas.map(function (a) { return '<option value="' + esc(a.key) + '"' + (l.area === a.key ? ' selected' : '') + '>' + esc(a.name || '新分區') + '</option>'; }).join('') + '</select>' : '') + '<span class="muted">' + n + ' 條行程</span><button type="button" data-act="up" data-p="' + p + 'lines.' + j + '"' + (j ? '' : ' disabled') + '>↑</button><button type="button" data-act="down" data-p="' + p + 'lines.' + j + '"' + (j < x.lines.length - 1 ? '' : ' disabled') + '>↓</button><button type="button" data-act="delline" data-p="' + p + 'lines.' + j + '">刪除</button></div>' + imgField(p + 'lines.' + j + '.img', '「' + esc(l.name || '新線別') + '」頁首照片');
          }).join('') + '<button type="button" class="btn btn-outline btn-sm" data-act="addline" data-p="' + p + 'lines">＋ 新增線別</button></div>' +
          '<div class="adm-checks span-2">' + chk(p + 'show', '在前台顯示這個地區') + '</div>';
      },
      check: function (l) { var bad = ''; l.forEach(function (r) { if (!String(r.name).trim()) bad = '有地區還沒填名稱'; r.lines.forEach(function (x) { if (!String(x.name).trim()) bad = '「' + r.name + '」有線別還沒填名稱'; }); (r.areas || []).forEach(function (x) { if (!String(x.name).trim()) bad = '「' + r.name + '」有分區還沒填名稱'; }); }); return bad; },
      clean: function (l) { return l.map(function (r) { return { key: r.key, name: r.name.trim(), en: r.en, img: r.img, intro: r.intro, show: r.show !== false, shot: r.shot || '', areas: (r.areas || []).map(function (a) { return { key: a.key, name: a.name.trim(), en: a.en || '' }; }),
        lines: r.lines.map(function (x) { var ok = (r.areas || []).some(function (a) { return a.key === x.area; }); return { key: x.key, name: x.name.trim(), en: x.en || '', img: x.img || '', shot: x.shot || '', area: ok ? x.area : '' }; }) }; }); },
      canDel: function (x) { var n = GZ.toursAll.filter(function (t) { return t.region === x.key; }).length; return n ? '「' + x.name + '」底下還有 ' + n + ' 條行程，請先把行程移到別的線別或刪除' : ''; } },
    slides: { title: '首頁大橫幅', add: '＋ 新增一張橫幅', intro: '首頁最上面會自動輪播的大圖，照這裡的順序每 8 秒淡入淡出換一張。遇到節慶檔期時，第一張會自動換成那個檔期的橫幅（在「節慶檔期」分頁設定）。連到已下架行程的橫幅，前台會自動略過。',
      blank: function () { return { img: 'canyon.jpg', kicker: '', title: '', text: '', href: '#tours', cta: '看行程與團期', show: true, sale: false }; },
      head: function (x) { return (x.title || '新橫幅') + (x.show ? '' : '（暫停顯示）'); },
      body: function (p, x) {
        return inp(p + 'title', '大標題', { req: true, ph: '例：阿拉斯加　遇見北極光' }) + inp(p + 'kicker', '上方小標', { ph: '例：2026–2027 冬季 ・ 極光之旅' }) + inp(p + 'text', '說明文字', { cls: 'span-2' }) +
          sel(p + 'href', '按鈕連到哪裡', hrefOptions(x.href)) + inp(p + 'cta', '按鈕文字', { ph: '例：看行程與團期' }) + imgField(p + 'img', '橫幅照片') +
          '<div class="adm-checks span-2">' + chk(p + 'show', '顯示這張橫幅') + '</div>';
      },
      check: function (l) { return l.some(function (x) { return !String(x.title).trim(); }) ? '有橫幅還沒填大標題' : ''; },
      clean: function (l) { return l.map(function (c) { return { img: c.img, kicker: c.kicker, title: c.title.trim(), text: c.text, href: c.href, cta: c.cta, show: c.show !== false, sale: !!c.sale }; }); },
      canDel: function () { return ''; } },
    seasons: { title: '節慶檔期', add: '＋ 新增檔期（固定國曆日期）', intro: '每年自動出現，不用每年改日期：農曆的春節、端午、中秋會自動換算成當年的國曆。出發日落在「出發期間」的團，會自動歸到那個檔期（首頁的連假・寒暑假專區、出團情報表的檔期分頁）；今天落在「首頁版面期間」時，首頁第一張橫幅和跑馬燈自動換成這個檔期。兩個檔期的版面期間重疊時，排在上面的優先。',
      blank: function () { return { key: 'f' + Date.now().toString(36), name: '', on: true, type: 'fixed', fest: '', t1: '10-08', t2: '10-12', s1: '09-20', s2: '10-12', effect: '', color: '#2f4f82', saleLabel: '', img: 'canyon.jpg', kicker: '', title: '', text: '', cta: '看出團情報' }; },
      head: function (x) { return (x.name || '新檔期') + (x.on ? '' : '（停用中）'); },
      body: function (p, x) {
        var fmt = function (r) { return r ? APP.slash(r[0]) + '～' + APP.slash(r[1]) : '—'; }, n = APP.seasonNext;
        var dates = x.type === 'lunar'
          ? '<p class="adm-dates span-2">日期依農曆自動計算。下一次出發期間：<b>' + fmt(n(x, 't')) + '</b>；首頁版面期間：<b>' + fmt(n(x, 's')) + '</b></p>'
          : inp(p + 't1', '出發期間：從（月-日）', { req: true, ph: '例：07-01' }) + inp(p + 't2', '出發期間：到（月-日）', { req: true, ph: '例：08-31' }) + inp(p + 's1', '首頁版面期間：從（月-日）', { req: true, ph: '例：05-01' }) + inp(p + 's2', '首頁版面期間：到（月-日）', { req: true, ph: '例：08-31' });
        return inp(p + 'name', '檔期名稱', { req: true, ph: '例：雙十連假' }) + inp(p + 'saleLabel', '跑馬燈上的標籤', { ph: '例：暑假特價團' }) + dates +
          inp(p + 'title', '橫幅大標題', { cls: 'span-2' }) + inp(p + 'kicker', '橫幅上方小標') + inp(p + 'cta', '橫幅按鈕文字') + inp(p + 'text', '橫幅說明文字', { cls: 'span-2' }) +
          sel(p + 'effect', '橫幅上的動態', [['', '不要動態'], ['snow', '飄雪'], ['confetti', '彩紙'], ['petal', '花瓣']]) +
          '<label>檔期代表色<input type="color" data-p="' + p + 'color" value="' + val(APP.safeColor(get(D(), p + 'color'))) + '"></label>' + imgField(p + 'img', '橫幅照片') +
          '<div class="adm-checks span-2">' + chk(p + 'on', '啟用這個檔期') + '</div>';
      },
      check: function (l) {
        var bad = '', md = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
        l.forEach(function (x) { if (!String(x.name).trim()) bad = '有檔期還沒填名稱'; else if (x.type !== 'lunar' && ['t1', 't2', 's1', 's2'].some(function (k) { return !md.test(String(x[k] || '')); })) bad = '「' + x.name + '」的日期請用 月-日 格式，例：07-01'; });
        return bad;
      },
      clean: function (l) { return l.map(function (x) { return { key: x.key, name: x.name.trim(), on: x.on !== false, type: x.type === 'lunar' ? 'lunar' : 'fixed', fest: x.fest || '', t1: x.t1, t2: x.t2, s1: x.s1, s2: x.s2, effect: x.effect || '', color: APP.safeColor(x.color), saleLabel: x.saleLabel, img: x.img, kicker: x.kicker, title: x.title, text: x.text, cta: x.cta }; }); },
      canDel: function () { return ''; } },
    series: { title: '產品線與主題', add: '＋ 新增產品線或主題', intro: '主選單下面那一排：產品線（例：Uncle B 歐洲大叔）與主題旅遊（例：國家公園）。一條行程可以同時掛好幾個，在行程編輯頁勾選。',
      blank: function () { return { key: 's' + Date.now().toString(36), kind: 'line', name: '', short: '', img: 'canyon.jpg', color: '#2f4f82', tagline: '', desc: '' }; },
      head: function (x) { return (x.name || '新產品線') + '・' + (x.kind === 'theme' ? '主題旅遊' : '產品線'); },
      body: function (p) {
        return inp(p + 'name', '名稱', { req: true, ph: '例：Uncle B 歐洲大叔' }) + inp(p + 'short', '標籤上的短名稱', { ph: '例：Uncle B' }) + sel(p + 'kind', '類型', [['line', '產品線'], ['theme', '主題旅遊']]) +
          '<label>代表色<input type="color" data-p="' + p + 'color" value="' + val(APP.safeColor(get(D(), p + 'color'))) + '"></label>' + inp(p + 'tagline', '一句話標語', { cls: 'span-2' }) + area(p + 'desc', '介紹文字', { cls: 'span-2', rows: 2 }) + imgField(p + 'img', '代表照片');
      },
      check: function (l) { return l.some(function (x) { return !String(x.name).trim(); }) ? '有產品線還沒填名稱' : ''; },
      clean: function (l) { return l.map(function (s) { return { key: s.key, kind: s.kind === 'theme' ? 'theme' : 'line', name: s.name.trim(), short: (s.short || '').trim() || s.name.trim(), img: s.img, color: APP.safeColor(s.color), tagline: s.tagline, desc: s.desc }; }); },
      canDel: function () { return ''; } }
  };
  function listEditor(tab) {
    var L = LISTS[tab], list = D().list;
    return '<div class="adm-edit"><p class="fine">' + L.intro + '</p>' + list.map(function (x, i) {
      var p = 'list.' + i, sure = A.confirm === p;
      return '<article class="adm-item"><header><b>' + (i + 1) + '．' + esc(L.head(x)) + '</b><span class="adm-item-btns"><button type="button" data-act="up" data-p="' + p + '"' + (i ? '' : ' disabled') + '>↑</button><button type="button" data-act="down" data-p="' + p + '"' + (i < list.length - 1 ? '' : ' disabled') + '>↓</button>' +
        (sure ? '<span class="adm-sure">確定刪除？</span><button type="button" data-act="del" data-p="' + p + '">確定刪除</button><button type="button" data-act="unsure">取消</button>' : '<button type="button" data-act="sure" data-p="' + p + '">刪除</button>') + '</span></header><div class="field-grid">' + L.body(p + '.', x) + '</div></article>';
    }).join('') + '<p><button type="button" class="btn btn-outline" data-act="additem">' + L.add + '</button></p>' +
      '<div class="adm-save"><p class="err" role="alert">' + esc(A.err) + '</p><button type="button" class="btn btn-red" data-act="savelist"' + (A.busy || !A.draft.dirty ? ' disabled' : '') + '>' + (A.busy ? '儲存中…' : A.draft.dirty ? '儲存並更新前台' : '沒有需要儲存的修改') + '</button>' + (A.draft.dirty ? '<button type="button" class="btn btn-outline" data-act="revert">放棄修改</button>' : '') + '</div></div>';
  }
  function doSaveList() {
    var tab = A.draft.kind, L = LISTS[tab]; A.err = L.check(D().list);
    if (A.err) { paint(); toast(A.err); return; }
    if (!seen.site) { oops({ code: 'notready' }); return; }
    A.busy = true; paint();
    write('site/' + tab, { list: L.clean(D().list) }).then(function () { A.busy = false; A.draft = null; A.picker = ''; paint(); toast('已儲存，前台已同步更新'); }, function (e) { A.busy = false; paint(); oops(e); });
  }

  /* ---------- 畫面 ---------- */
  function paintStatus() {
    var el = $('#adm-status'); if (!el) return;
    var n = GZ.toursAll ? GZ.toursAll.length : 0;
    el.textContent = A.state !== 'ready' ? '' : A.src.tours === 'db' ? '行程資料來自後台資料庫，共 ' + n + ' 條。在這裡儲存後，前台立刻更新。' : '資料庫還沒有行程，目前顯示的是內建資料。第一次儲存時會自動把內建行程一起搬進資料庫。';
  }
  function paint() {
    var view = $('.view[data-view="admin"]'), body = $('#adm-body'), tabs = $('#adm-tabs');
    if (!view || !body) return;
    paintStatus();
    if (view.hidden) return;
    var msg = A.state === 'local' ? '這是離線版本，只能瀏覽前台。後台要從 Claude 裡的網站頁面開啟才能使用。'
      : A.state === 'connecting' ? (A.slow ? '還連不上資料庫。請確認網路，連上後這一頁會自動接上，不需要重新整理。' : '正在連線到資料庫…')
      : A.state === 'nodb' ? '目前連不上資料庫。請確認已登入 Claude，再重新開啟這個頁面。'
      : A.can === false ? '後台只開放給網站擁有者與編輯者。' : '';
    tabs.hidden = !!msg;
    if (msg) { body.innerHTML = '<p class="adm-empty">' + msg + '</p>'; return; }
    if (!(A.draft && A.draft.kind === 'tour') && LISTS[A.tab] && !(A.draft && A.draft.kind === A.tab)) A.draft = listDraft(A.tab);
    if (!(A.draft && A.draft.kind === 'tour') && !LISTS[A.tab]) A.draft = null;
    var editing = A.draft && A.draft.kind === 'tour';
    tabs.innerHTML = TABS.map(function (t) { return '<button type="button" class="adm-tab' + (A.tab === t[0] ? ' is-on' : '') + '" data-tab="' + t[0] + '" aria-pressed="' + (A.tab === t[0]) + '">' + t[1] + '</button>'; }).join('');
    body.innerHTML = editing ? tourEditor() : A.tab === 'tours' ? tourList() : A.tab === 'grid' ? grid() : listEditor(A.tab);
  }
  function dirtyBlock() { if (A.draft && A.draft.dirty) { toast('還有沒儲存的修改，請先儲存，或按取消／放棄修改'); return true; } return false; }

  /* ---------- 事件 ---------- */
  function bind() {
    var root = $('#adm'); if (!root) return;
    root.addEventListener('click', function (e) {
      var tb = e.target.closest('[data-tab]');
      if (tb) { if (dirtyBlock()) return; A.tab = tb.getAttribute('data-tab'); A.draft = null; A.picker = ''; A.confirm = ''; A.err = ''; paint(); return; }
      var b = e.target.closest('[data-act]'); if (!b) return;
      var act = b.getAttribute('data-act'), p = b.getAttribute('data-p') || '', id = Number(b.getAttribute('data-id')), t = GZ.toursAll.filter(function (x) { return x.id === id; })[0];
      var parent = function () { var ks = p.split('.'), i = Number(ks.pop()); return { arr: get(D(), ks.join('.')), i: i }; };
      if (act === 'new') openTour(blankTour(), true);
      else if (act === 'edit' && t) openTour(t, false);
      else if (act === 'dup' && t) { var c = clone(t), b0 = blankTour(); c.id = b0.id; c.title = t.title + '（複製）'; c.published = false; c.order = b0.order; c.src = ''; openTour(c, true); }
      else if (act === 'tdel') { A.confirm = 'tour:' + id; paint(); }
      else if (act === 'unsure') { A.confirm = ''; paint(); }
      else if (act === 'tdel-yes') { A.confirm = ''; ensureTours().then(function () { return remove('tours/' + id); }).then(function () { toast('已刪除'); }, oops); }
      else if (act === 'tup' || act === 'tdown') moveTour(id, act === 'tup' ? -1 : 1);
      else if (act === 'cancel') { A.draft = null; A.err = ''; A.picker = ''; paint(); window.scrollTo(0, 0); }
      else if (act === 'revert') { A.draft = null; A.err = ''; A.picker = ''; A.confirm = ''; paint(); }
      else if (act === 'save') doSaveTour();
      else if (act === 'savelist') doSaveList();
      else if (act === 'pick') { A.picker = A.picker === p ? '' : p; paint(); }
      else if (act === 'setimg') { set(D(), p, b.getAttribute('data-v')); if (A.draft.kind === 'tour' && p === 'img') D().card = b.getAttribute('data-v'); A.draft.dirty = true; A.picker = ''; paint(); }
      else if (act === 'adddep') {
        var ds = D().departures, last = ds[ds.length - 1];
        ds.push(last ? { date: /^\d{4}-\d{2}-\d{2}$/.test(last.date || '') ? APP.addDays(last.date, 7) : '', price: last.price, was: null, total: last.total, avail: last.total, status: 'plan' } : { date: '', price: null, was: null, total: 20, avail: 20, status: 'plan' });
        A.draft.dirty = true; paint();
      }
      else if (act === 'addday') { D().itinerary.push({ city: '', title: '', text: '', meals: ['', '', ''], hotel: '' }); A.draft.dirty = true; paint(); }
      else if (act === 'additem') { D().list.push(LISTS[A.draft.kind].blank()); A.draft.dirty = true; paint(); }
      else if (act === 'addline') { get(D(), p).push({ key: 'l' + Date.now().toString(36), name: '' }); A.draft.dirty = true; paint(); }
      else if (act === 'addarea') { get(D(), p).push({ key: 'a' + Date.now().toString(36), name: '', en: '' }); A.draft.dirty = true; paint(); }
      else if (act === 'delarea') { var qa = parent(), ak = qa.arr[qa.i].key; D().list.forEach(function (r) { if (r.areas === qa.arr) r.lines.forEach(function (l) { if (l.area === ak) l.area = ''; }); }); qa.arr.splice(qa.i, 1); A.draft.dirty = true; paint(); }
      else if (act === 'delline') { var q = parent(), n = GZ.toursAll.filter(function (x) { return x.line === q.arr[q.i].key; }).length; if (n) { toast('這條線別底下還有 ' + n + ' 條行程，請先把行程移到別的線別或刪除'); return; } q.arr.splice(q.i, 1); A.draft.dirty = true; paint(); }
      else if (act === 'sure') { var why = LISTS[A.draft.kind].canDel(get(D(), p)); if (why) { toast(why); return; } A.confirm = p; paint(); }
      else if (act === 'del') { var d = parent(); d.arr.splice(d.i, 1); A.confirm = ''; A.draft.dirty = true; paint(); }
      else if (act === 'up' || act === 'down') { var m = parent(), j = m.i + (act === 'up' ? -1 : 1); if (j < 0 || j >= m.arr.length) return; var x = m.arr[m.i]; m.arr[m.i] = m.arr[j]; m.arr[j] = x; A.confirm = ''; A.draft.dirty = true; paint(); }
    });
    var onField = function (e) {
      var el = e.target;
      if (el.hasAttribute('data-p') && A.draft) {
        var ty = el.getAttribute('data-t'), v = ty === 'bool' ? el.checked : ty === 'num' ? (el.value === '' ? null : Number(el.value)) : el.value;
        set(D(), el.getAttribute('data-p'), v);
        var was = A.draft.dirty; A.draft.dirty = true;
        if (!was && A.draft.kind !== 'tour') { var sb = $('[data-act="savelist"]'); if (sb) { sb.disabled = false; sb.textContent = '儲存並更新前台'; } }
      }
      if (el.hasAttribute('data-series') && A.draft && e.type === 'change') { var k = el.getAttribute('data-series'), s = D().series, i = s.indexOf(k); if (el.checked && i < 0) s.push(k); if (!el.checked && i > -1) s.splice(i, 1); A.draft.dirty = true; }
    };
    root.addEventListener('input', onField);
    root.addEventListener('change', function (e) {
      var el = e.target; onField(e);
      if (el.hasAttribute('data-up')) { upload(el.files && el.files[0], el.getAttribute('data-up')); return; }
      if (el.hasAttribute('data-g')) { gridChange(el); return; }
      if (el.hasAttribute('data-f')) { var f = el.getAttribute('data-f'); if (f === 'lf') A.lf = el.value; else A.gf[f.split('.')[1]] = el.value; paint(); return; }
      if (el.hasAttribute('data-pub')) {
        var t = GZ.toursAll.filter(function (x) { return x.id === Number(el.getAttribute('data-pub')); })[0]; if (!t) return;
        var c = clone(t); c.published = el.checked; var lab = el.nextElementSibling; if (lab) lab.textContent = el.checked ? '上架中' : '未上架';
        saveTour(c).then(function () { toast(el.checked ? '已上架：' + t.title : '已下架：' + t.title); }, function (err) { el.checked = !el.checked; if (lab) lab.textContent = el.checked ? '上架中' : '未上架'; oops(err); });
      }
    });
    window.addEventListener('beforeunload', function (e) { if (A.draft && A.draft.dirty) { e.preventDefault(); e.returnValue = ''; } });
  }

  window.GZADMIN = { show: function () { if (A.quiet) return; paint(); }, state: A, tourDoc: tourDoc };
  bind(); connect(); link(); paint();
})();
