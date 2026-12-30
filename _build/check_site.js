// 正式網址模式的檢查：建好的多頁網站，照正式路徑在本機開起來測；也可以用 BASEURL 指到線上
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const DIR = process.env.DIR || '/tmp/claude-0/s/077352983728/scratchpad/site_out/';
const BASE = process.env.SITE_BASE || '/gezhi-travel/';
const REMOTE = process.env.BASEURL || '';
const SHOT = process.env.SHOT || '';
const PORT = 8766;
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.indexOf(BASE) !== 0) { res.writeHead(404); res.end('x'); return; }
  p = p.slice(BASE.length); if (p === '' || p.endsWith('/')) p += 'index.html';
  const f = path.join(DIR, p);
  if (f.indexOf(DIR) === 0 && fs.existsSync(f) && fs.statSync(f).isFile()) { res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }
  else { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(fs.readFileSync(DIR + '404.html')); }
});
let fail = 0; const ck = (name, ok, extra) => { if (!ok) fail++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (extra !== undefined ? ' → ' + String(extra).slice(0, 150) : '')); };
(async () => {
  if (!REMOTE) await new Promise(r => server.listen(PORT, '127.0.0.1', r));
  const root = (REMOTE || `http://127.0.0.1:${PORT}`) + BASE;
  const b = await chromium.launch(); const errs = [];
  const cx = await b.newContext({ viewport: { width: 1320, height: 900 } });
  const pg = await cx.newPage(); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const P = () => new URL(pg.url()).pathname;

  await pg.goto(root, { waitUntil: 'load' }); await pg.waitForTimeout(900);
  ck('首頁標題', /格緻旅行社 S\.H\. Tours｜/.test(await pg.title()), await pg.title());
  ck('首頁 canonical', (await pg.getAttribute('link[rel=canonical]', 'href')).endsWith(BASE), await pg.getAttribute('link[rel=canonical]', 'href'));
  const left = await pg.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href')).filter((v, i, a) => a.indexOf(v) === i));
  ck('首頁剩下的 # 連結只有後台或頁內', left.every(h => h === '#admin' || h === '#' || !/^#(tour-|r-|a-|l-|s-|tours|themes|departures|booking|member|encore|extend|contact|about)/.test(h)), JSON.stringify(left));
  const real = await pg.evaluate(B => [...document.querySelectorAll('a[data-h]')].filter(a => a.getAttribute('href').indexOf(B) === 0).length, BASE);
  ck('改成真網址的連結數', real > 60, real);

  await pg.locator('a[data-h="r-europe"]:visible').first().click(); await pg.waitForTimeout(700);
  ck('點歐洲 → /europe/', P() === BASE + 'europe/', P());
  ck('歐洲頁標題', /^歐洲旅遊團/.test(await pg.title()), await pg.title());
  ck('歐洲頁畫面', await pg.evaluate(() => document.documentElement.getAttribute('data-view') === 'list' || !document.querySelector('[data-view="list"]').hidden));
  await pg.locator('.view:not([hidden]) a[data-h="tour-401"]:visible').first().click(); await pg.waitForTimeout(900);
  ck('點多洛米蒂 → /tours/sh401-dolomiti/', P() === BASE + 'tours/sh401-dolomiti/', P());
  ck('行程頁標題', /多洛米蒂八天｜義大利旅遊團｜格緻旅行社/.test(await pg.title()), await pg.title());
  ck('行程頁 canonical 跟著換', (await pg.getAttribute('link[rel=canonical]', 'href')).endsWith('tours/sh401-dolomiti/'));
  await pg.goBack(); await pg.waitForTimeout(700);
  ck('上一頁 → /europe/', P() === BASE + 'europe/' && await pg.evaluate(() => !document.querySelector('[data-view="list"]').hidden), P());
  await pg.goForward(); await pg.waitForTimeout(700);
  ck('下一頁 → 行程頁', P() === BASE + 'tours/sh401-dolomiti/' && await pg.evaluate(() => !document.querySelector('[data-view="tour"]').hidden), P());

  // 直接開深層網址（重新整理也一樣）
  await pg.goto(root + 'tours/sh402-norway-fjords/', { waitUntil: 'load' }); await pg.waitForTimeout(1000);
  ck('直接開挪威', await pg.evaluate(() => !document.querySelector('[data-view="tour"]').hidden && /挪威/.test(document.querySelector('#tour-root h1').textContent)), await pg.title());
  const nt = await pg.evaluate(() => { const a = document.querySelector('.bb-notify'); return a ? a.getAttribute('href') : ''; });
  ck('挪威：團期公布 LINE 通知我', /^https:\/\/line\.me\/R\/oaMessage\/%40109lwjgg\/\?/.test(nt) && decodeURIComponent(nt).includes('團期公布時請通知我：仲峽之頁'), decodeURIComponent(nt));
  ck('挪威：Email 登記', await pg.evaluate(() => { const a = document.querySelector('.bb-hint a[href^="mailto:"]'); return !!a && /subject=/.test(a.href); }));
  ck('旅人手記區塊', await pg.evaluate(() => !!document.querySelector('#t-story .tstory-pay') && document.querySelectorAll('#t-story .tstory-pay li').length === 2));
  ck('行程專屬問答', await pg.evaluate(() => /這一團幾天/.test(document.querySelector('.tfaq .faq').textContent)));
  const imgs = await pg.evaluate(async () => { const a = [...document.querySelectorAll('.view:not([hidden]) img')]; a.forEach(i => i.loading = 'eager'); await new Promise(r => setTimeout(r, 2500)); return { n: a.length, bad: a.filter(i => i.complete && !i.naturalWidth).map(i => i.getAttribute('src')).slice(0, 3) }; });
  ck('挪威照片', imgs.n > 30 && !imgs.bad.length, JSON.stringify(imgs));
  const dup = await pg.evaluate(() => ({ float: document.querySelectorAll('.float').length, hd: document.querySelectorAll('header.hd').length, ft: document.querySelectorAll('footer.ft').length, cb: document.querySelectorAll('#coinbar .cb-grp').length, foot: document.querySelectorAll('[data-foot="regions"] a').length, soc: document.querySelectorAll('.ft-social a').length, buy: document.querySelectorAll('#buybar').length }));
  ck('寫好內容的頁面接手後沒有重複元件', dup.float === 1 && dup.hd === 1 && dup.ft === 1 && dup.cb === 4 && dup.foot === 4 && dup.buy === 1, JSON.stringify(dup));

  // 舊的 # 連結（已經分享出去的）要自動轉到新網址
  await pg.goto(root + '#tour-403', { waitUntil: 'load' }); await pg.waitForTimeout(900);
  ck('舊連結 #tour-403 → /tours/sh403-czech/', P() === BASE + 'tours/sh403-czech/' && await pg.evaluate(() => /捷克/.test(document.querySelector('#tour-root h1').textContent)), P());
  await pg.goto(root + 'europe/#l-italy', { waitUntil: 'load' }); await pg.waitForTimeout(900);
  ck('舊連結 #l-italy → /europe/italy/', P() === BASE + 'europe/italy/', P());
  await pg.goto(root + 'no-such-page/', { waitUntil: 'load' }); await pg.waitForTimeout(900);
  ck('不存在的網址回到首頁畫面', await pg.evaluate(() => !document.querySelector('[data-view="home"]').hidden));

  // 頁內跳轉
  await pg.goto(root, { waitUntil: 'load' }); await pg.waitForTimeout(900);
  await pg.evaluate(() => document.querySelector('#coinbar .cb-grp[data-go]').click()); await pg.waitForTimeout(700);
  ck('小跑馬燈早鳥 → /europe/', P() === BASE + 'europe/', P());
  await pg.goto(root + 'encore/', { waitUntil: 'load' }); await pg.waitForTimeout(800);
  ck('安可幣頁', await pg.evaluate(() => !document.querySelector('[data-view="encore"]').hidden) && /安可幣/.test(await pg.title()), await pg.title());
  await pg.goto(root + 'stories/', { waitUntil: 'load' }); await pg.waitForTimeout(800);
  ck('旅人手記頁', await pg.evaluate(() => !document.querySelector('[data-view="stories"]').hidden && document.querySelectorAll('#stories-root .ext-way').length === 2 && document.querySelectorAll('#stories-root .rule-list li').length === 6), await pg.title());
  if (SHOT) await pg.screenshot({ path: SHOT + '-stories.png', fullPage: true });
  await pg.goto(root + 'privacy/', { waitUntil: 'load' }); await pg.waitForTimeout(800);
  ck('隱私權政策頁', await pg.evaluate(() => !document.querySelector('[data-view="privacy"]').hidden && document.querySelectorAll('.policy h2').length === 6), await pg.title());
  if (SHOT) await pg.screenshot({ path: SHOT + '-privacy.png', fullPage: true });
  await pg.goto(root + 'booking/', { waitUntil: 'load' }); await pg.waitForTimeout(800);
  ck('報名頁：行銷同意是選填、預設不勾', await pg.evaluate(() => { const c = document.querySelector('#bk-news'); return !!c && !c.checked && !c.required; }));
  ck('報名頁 noindex', await pg.evaluate(() => !!document.querySelector('meta[name=robots][content*=noindex]')));
  await pg.goto(root + '#admin', { waitUntil: 'load' }); await pg.waitForTimeout(900);
  ck('後台入口 #admin', await pg.evaluate(() => !document.querySelector('[data-view="admin"]').hidden), pg.url());

  // 多洛米蒂：早鳥提醒、截圖
  await pg.goto(root + 'tours/sh401-dolomiti/', { waitUntil: 'load' }); await pg.waitForTimeout(1000);
  const eh = await pg.evaluate(() => { const a = document.querySelector('.eh-line'); return a ? decodeURIComponent(a.getAttribute('href')) : ''; });
  ck('多洛米蒂：早鳥截止 LINE 提醒', /早鳥截止前請提醒我：義大利最美的一塊拼圖/.test(eh), eh);
  if (SHOT) { await pg.locator('#t-story').scrollIntoViewIfNeeded(); await pg.waitForTimeout(500); await pg.locator('#t-story').screenshot({ path: SHOT + '-story.png' }); await pg.locator('.early').first().scrollIntoViewIfNeeded(); await pg.waitForTimeout(900); await pg.locator('.early').first().screenshot({ path: SHOT + '-early.png' }); }
  if (SHOT) { await pg.goto(root + 'tours/sh402-norway-fjords/', { waitUntil: 'load' }); await pg.waitForTimeout(1000); const bb = pg.locator('.bb-notify').first(); await bb.scrollIntoViewIfNeeded(); await pg.waitForTimeout(500); await pg.screenshot({ path: SHOT + '-notify.png' }); }
  await cx.close();

  // 關掉程式（搜尋引擎與 AI 最保守的讀法）也讀得到內容
  const c2 = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1320, height: 900 } }); const p2 = await c2.newPage();
  await p2.goto(root + 'tours/sh401-dolomiti/', { waitUntil: 'load' });
  const raw = await p2.content();
  const nojs = await p2.evaluate(() => ({ h1: (document.querySelector('.view:not([hidden]) h1') || {}).textContent, days: document.querySelectorAll('#tour-root [data-mgday], #tour-root .mgd').length, links: document.querySelectorAll('a[href*="/tours/sh"]').length, ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)['@type']), og: (document.querySelector('meta[property="og:image"]') || {}).content, desc: (document.querySelector('meta[name=description]') || {}).content, price: /108,000/.test(document.querySelector('#tour-root').textContent) }));
  ck('不跑程式：行程頁有標題與內容', /多洛米蒂/.test(nojs.h1 || '') && nojs.price && nojs.links > 3, JSON.stringify({ h1: nojs.h1, links: nojs.links, price: nojs.price }));
  ck('不跑程式：結構化資料', nojs.ld.join(',') === 'TouristTrip,FAQPage,BreadcrumbList', nojs.ld.join(','));
  ck('不跑程式：分享圖是完整網址', /^https:\/\/.+\/img\/.+\.(jpg|png)$/.test(nojs.og || ''), nojs.og);
  ck('不跑程式：摘要', (nojs.desc || '').length > 60 && nojs.desc.length <= 160, (nojs.desc || '').length);
  const ld0 = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(raw)[1]);
  ck('多洛米蒂 Offer 四個團期、價格 108000', ld0.offers && ld0.offers.length === 4 && ld0.offers[0].price === 108000 && ld0.offers[0].priceCurrency === 'TWD', JSON.stringify((ld0.offers || [])[0]));
  await p2.goto(root + 'tours/sh402-norway-fjords/', { waitUntil: 'load' });
  const ldn = await p2.evaluate(() => JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent));
  ck('挪威沒有團期 → 不給價格', !ldn.offers && ldn['@type'] === 'TouristTrip', Object.keys(ldn).join(','));
  await p2.goto(root, { waitUntil: 'load' });
  const home = await p2.evaluate(() => ({ ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)), tours: [...new Set([...document.querySelectorAll('a[href*="/tours/sh"]')].map(a => a.getAttribute('href')))].length, regions: [...new Set([...document.querySelectorAll('a[href$="/europe/"],a[href$="/america/"],a[href$="/asia/"],a[href$="/mea/"]')].map(a => a.getAttribute('href')))].length }));
  ck('不跑程式：首頁 TravelAgency', home.ld[0]['@type'] === 'TravelAgency' && home.ld[0].foundingDate === '1984' && /7781/.test(home.ld[0].identifier), JSON.stringify(home.ld[0]).slice(0, 140));
  ck('不跑程式：首頁連得到行程與四個地區', home.tours >= 4 && home.regions === 4, JSON.stringify({ tours: home.tours, regions: home.regions }));
  await c2.close();

  // sitemap、robots、llms
  const get = async u => { const r = await (await b.newContext()).request.get(root + u); return { s: r.status(), t: await r.text() }; };
  const sm = await get('sitemap.xml'), rb = await get('robots.txt'), ll = await get('llms.txt');
  const locs = (sm.t.match(/<loc>/g) || []).length;
  ck('sitemap.xml', sm.s === 200 && locs >= 60 && sm.t.includes('tours/sh401-dolomiti/') && !sm.t.includes('/booking/'), locs + ' 個網址');
  ck('robots.txt', rb.s === 200 && /Sitemap: https:\/\//.test(rb.t), rb.t.replace(/\n/g, ' | '));
  ck('llms.txt', ll.s === 200 && ll.t.includes('## 團體行程') && ll.t.includes('多洛米蒂'), ll.t.length + ' 字');

  // 手機：新區塊不溢出
  const cm = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); const pm = await cm.newPage(); pm.on('pageerror', e => errs.push('m:' + e.message));
  for (const u of ['tours/sh402-norway-fjords/', 'tours/sh401-dolomiti/', 'stories/', 'privacy/', 'booking/']) {
    await pm.goto(root + u, { waitUntil: 'load' }); await pm.waitForTimeout(900);
    const ov = await pm.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ck('手機不橫向溢出 ' + u, ov <= 1, ov);
    if (SHOT && u === 'stories/') await pm.screenshot({ path: SHOT + '-m-stories.png', fullPage: true });
    if (SHOT && u === 'tours/sh402-norway-fjords/') { const s = pm.locator('#t-story'); await s.scrollIntoViewIfNeeded(); await pm.waitForTimeout(400); await s.screenshot({ path: SHOT + '-m-story.png' }); }
  }
  await cm.close();
  await b.close(); if (!REMOTE) server.close();
  console.log('ERRORS', errs.length, errs.slice(0, 4), 'FAIL', fail);
})();
