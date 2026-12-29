# 建置說明

這個資料夾放的是把官網建成「每一頁一個獨立網址」的程式。

- `src/index.html`：官網版型原始檔（用 # 切頁的那一份）。樣式、程式、照片就是上一層的 `css/`、`js/`、`img/`
- `build_site.js`：用瀏覽器把每個行程、地區、主題各寫成一份有內容的 `index.html`，並產生 `sitemap.xml`、`robots.txt`、`llms.txt`、`404.html`
- `check_site.js`：建完之後的檢查（點連結、上一頁、直接開深層網址、不跑程式也讀得到內容、結構化資料、手機版面）

## 換網域

改兩個設定再重建就好：

```
SITE_ORIGIN=https://www.新網域 SITE_BASE=/ SITE_CNAME=www.新網域 \
SRC=<放 css js img 的資料夾>/ SRC_INDEX=_build/src/index.html OUT=<輸出資料夾>/ node _build/build_site.js
```

- `SITE_ORIGIN`：新網域，含 https
- `SITE_BASE`：網站放在網域根目錄就是 `/`
- `SITE_CNAME`：用 GitHub Pages 掛自訂網域時才需要

需要 Node 與 Playwright（含 Chromium）
