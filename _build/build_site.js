// 把官網原始檔建成「每一頁一個獨立網址」的對外網站：每個行程、地區、主題各產出一份寫好內容的 HTML，
// 加上標題、摘要、分享圖、結構化資料、sitemap.xml、robots.txt、llms.txt。
// 換網域時只要改兩個環境變數：SITE_ORIGIN（例如 https://www.example.com）與 SITE_BASE（根目錄就是 /）
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const SRC = process.env.SRC || '/home/user/gezhi-site/';
const OUT = process.env.OUT || '/home/user/gezhi-travel/';
const ORIGIN = (process.env.SITE_ORIGIN || 'https://best-yin.github.io').replace(/\/$/, '');
const BASE = process.env.SITE_BASE || '/gezhi-travel/';
const PORT = 8765;
const V = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
const TODAY = new Date().toISOString().slice(0, 10);
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// 1. 複製樣式、程式、照片
for (const d of ['css', 'js', 'img', 'pdf'].filter(d => fs.existsSync(SRC + d))) { fs.mkdirSync(OUT + d, { recursive: true }); for (const f of fs.readdirSync(SRC + d)) fs.copyFileSync(SRC + d + '/' + f, OUT + d + '/' + f); }
fs.writeFileSync(OUT + '.nojekyll', '');
// 上一次建出來的頁面先清掉（行程下架後，舊網址不會留著）
const MAN = OUT + '.gz-pages.json';
if (fs.existsSync(MAN)) for (const q of JSON.parse(fs.readFileSync(MAN, 'utf8'))) { if (q && !/\.\./.test(q) && fs.existsSync(OUT + q + 'index.html')) fs.rmSync(OUT + q + 'index.html'); try { let d = q; while (d) { fs.rmdirSync(OUT + d); d = d.replace(/[^/]+\/$/, ''); } } catch (e) {} }
// 自訂網域（GitHub Pages 用）：SITE_CNAME=www.example.com
if (process.env.SITE_CNAME) fs.writeFileSync(OUT + 'CNAME', process.env.SITE_CNAME + '\n');

// 2. 版型：頭尾固定，中間換內容
const src = fs.readFileSync(process.env.SRC_INDEX || SRC + 'index.html', 'utf8');
const headRaw = /<head>([\s\S]*?)<\/head>/.exec(src)[1];
const bodyTag = /<body[^>]*>/.exec(src)[0];
const bodyRaw = src.slice(src.indexOf(bodyTag) + bodyTag.length, src.lastIndexOf('</body>'));
const headKeep = headRaw.replace(/<title>[\s\S]*?<\/title>\s*/, '').replace(/<meta name="claude:search"[^>]*>\s*/, '')
  .replace(/(href|src)="((?:css|js)\/[A-Za-z0-9._-]+\.(?:css|js))"/g, (m, a, f) => `${a}="${BASE}${f}?v=${V}"`);
const scripts = ['data.js', 'app.js', 'admin.js'].map(f => `<script src="${BASE}js/${f}?v=${V}"></script>`).join('\n');
function page(o) {
  const url = ORIGIN + BASE + o.path;
  return `<!DOCTYPE html>
<html${o.htmlAttrs || ' lang="zh-Hant-TW"'}>
<head>
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<link rel="canonical" href="${esc(url)}">
${o.noindex ? '<meta name="robots" content="noindex,follow">\n' : ''}<meta property="og:type" content="${o.type || 'website'}">
<meta property="og:site_name" content="格緻旅行社 S.H. Tours">
<meta property="og:locale" content="zh_TW">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(o.img)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${BASE}img/gezhi-logo.png">
${(o.ld || []).map(x => '<script type="application/ld+json">' + JSON.stringify(x).replace(/</g, '\\u003c') + '</script>').join('\n')}
<script>window.GZ_BASE=${JSON.stringify(BASE)};window.GZ_ORIGIN=${JSON.stringify(ORIGIN)};</script>
${headKeep.trim()}
</head>
<body${o.bodyAttrs || ''}>
${o.body}
${scripts}
</body>
</html>
`;
}
const shellBody = bodyRaw.replace(/<script[\s\S]*?<\/script>/g, '').replace(/src="img\//g, `src="${BASE}img/`);
const shell = page({ path: '', title: '格緻旅行社 S.H. Tours', desc: '格緻旅行社 S.H. Tours', img: ORIGIN + BASE + 'img/hero-matterhorn.jpg', body: shellBody, noindex: true });

// 3. 本機伺服器：照正式網址的路徑提供檔案；頁面網址一律回版型，讓程式自己畫
const MIME = { '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.indexOf(BASE) === 0) p = p.slice(BASE.length); else p = p.replace(/^\//, '');
  const ext = path.extname(p), file = path.join(OUT, p);
  if (ext && MIME[ext] && file.indexOf(OUT) === 0 && fs.existsSync(file)) { res.writeHead(200, { 'Content-Type': MIME[ext] }); fs.createReadStream(file).pipe(res); return; }
  if (ext) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(shell);
});

(async () => {
  await new Promise(r => server.listen(PORT, '127.0.0.1', r));
  const b = await chromium.launch(); const errs = [];
  const pg = await b.newPage({ viewport: { width: 1280, height: 900 } }); pg.on('pageerror', e => errs.push(e.message));
  const root = `http://127.0.0.1:${PORT}${BASE}`;
  await pg.goto(root, { waitUntil: 'load' }); await pg.waitForTimeout(800);
  const routes = await pg.evaluate(() => window.GZSEO.routes().map(h => ({ h, path: window.GZSEO.path(h) })));
  const done = [];
  for (const r of routes) {
    if (r.path === null) continue;
    await pg.goto(root + r.path + '?b=' + done.length, { waitUntil: 'load' }); await pg.waitForTimeout(700);
    const o = await pg.evaluate(h => {
      const m = window.GZSEO.meta(h), c = document.body.cloneNode(true);
      c.querySelectorAll('script').forEach(s => s.remove());
      const attrs = el => [...el.attributes].map(a => ' ' + a.name + '="' + a.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"').join('');
      return { title: m.title, desc: m.desc, img: window.GZSEO.img(m.img), ld: m.ld, noindex: m.noindex, body: c.innerHTML, htmlAttrs: attrs(document.documentElement), bodyAttrs: attrs(document.body), view: document.documentElement.getAttribute('data-view'), h1: (document.querySelector('.view:not([hidden]) h1') || {}).textContent || '' };
    }, r.h);
    o.path = r.path; o.type = /^tour-/.test(r.h) ? 'article' : 'website';
    if (!/lang=/.test(o.htmlAttrs)) o.htmlAttrs += ' lang="zh-Hant-TW"'; else o.htmlAttrs = o.htmlAttrs.replace(/lang="[^"]*"/, 'lang="zh-Hant-TW"');
    fs.mkdirSync(OUT + r.path, { recursive: true });
    fs.writeFileSync(OUT + r.path + 'index.html', page(o));
    done.push({ h: r.h, path: r.path, title: o.title, desc: o.desc, noindex: o.noindex, view: o.view, kb: Math.round(o.body.length / 1024) });
  }
  await b.close(); server.close();

  fs.writeFileSync(MAN, JSON.stringify(done.map(d => d.path)));
  // 4. 找不到的網址：回版型（程式會帶回首頁）
  fs.writeFileSync(OUT + '404.html', shell);
  // 5. 給搜尋引擎與 AI 的清單
  const idx = done.filter(d => !d.noindex);
  fs.writeFileSync(OUT + 'sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    idx.map(d => `  <url><loc>${esc(ORIGIN + BASE + d.path)}</loc><lastmod>${TODAY}</lastmod><priority>${d.h === 'home' ? '1.0' : /^tour-/.test(d.h) ? '0.9' : /^[ral]-/.test(d.h) ? '0.7' : '0.5'}</priority></url>`).join('\n') + '\n</urlset>\n');
  fs.writeFileSync(OUT + 'robots.txt', `User-agent: *\nAllow: /\nDisallow: ${BASE}booking/\nDisallow: ${BASE}member/\nDisallow: ${BASE}_build/\n\nSitemap: ${ORIGIN}${BASE}sitemap.xml\n`);
  const sect = (name, test) => { const a = idx.filter(d => test(d.h)); return a.length ? `\n## ${name}\n\n` + a.map(d => `- [${d.title.split('｜')[0]}](${ORIGIN + BASE + d.path})：${d.desc}`).join('\n') + '\n' : ''; };
  fs.writeFileSync(OUT + 'llms.txt', `# 格緻旅行社 S.H. Tours\n\n> ${idx.find(d => d.h === 'home').desc}\n` +
    sect('團體行程', h => /^tour-/.test(h)) + sect('旅遊地區', h => /^[ra]-/.test(h)) + sect('主題與服務', h => /^s-/.test(h) || ['themes', 'departures', 'encore', 'extend', 'stories', 'brochures', 'tenders', 'custom', 'about', 'contact', 'privacy'].includes(h)));
  console.log('pages', done.length, 'indexed', idx.length, 'errors', errs.length, errs.slice(0, 3));
  console.log(done.filter(d => /^tour-40|^home$|^r-europe$|^a-eu-south$|^stories$/.test(d.h)).map(d => `${d.path || '(root)'} | ${d.view} | ${d.kb}KB | ${d.title} | ${d.desc}`).join('\n'));
  console.log('origin', ORIGIN, 'base', BASE, 'v', V);
})();
