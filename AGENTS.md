# Local PDF Forge (`pdf-forge`) 專案規範

本專案遵循同層 `../webapp-kit/AGENTS.md`（及 `design.md`、`languages.md`、`legal.md`、`publishing.md`）之共用規範；若無法存取共用庫，請改閱本專案內的 `docs/WEBAPP-RULES.md`。

## 專案定位與 Beta 特例

- **目標與主要裝置**：純前端零上傳 PDF 整理工作台（一般全裝置工具，行動裝置優先並支援桌面拖曳與快捷鍵）。所有 PDF 解析、縮圖、重排、旋轉、拆分、頁碼與浮水印皆於瀏覽器本機記憶體完成，絕不上傳伺服器。
- **Beta 試作標記（`v001 · Beta`）**：依 `publishing.md` 採三位數版號（`version.js` 維持 `const RELEASE = 'v001';`），僅於頁首低調顯示 `v001 · Beta by TaiOne`；公開清單同步標示 `data-beta`。
- **Beta 語言例外（暫緩補齊 18 語介面）**：介面優先完整支援 `en` 與 `zh-TW`（其他語言自動回退英文）；`tools/directory-names.json` 仍完整提供全部 18 語系名稱。轉正前再評估補齊其餘 16 語介面翻譯。
- **R053 分享歸類**：屬個人隱私檔案工具（零上傳合約、薪資單、報價與證件），不帶檔案或參數，故分享按鈕置於「？」說明頁頂端，僅分享公開首頁網址。

## 重要工程約定

- **第三方引擎**：`vendor/pdf-lib.min.js`（MIT）與 `vendor/pdf.min.js` / `vendor/pdf.worker.min.js`（Apache-2.0）。嚴禁移除 `vendor/PDF-LIB-LICENSE.md` 與 `vendor/PDFJS-LICENSE.txt`。
- **PDF.js 緩衝區隔離**：呼叫 `pdfjsLib.getDocument` 時一律傳入 `bytes.slice()`，防止 worker transfer 導致 `sourceStore` 內供 `pdf-lib` 匯出之原 PDF 緩衝區被 detach。
- **中文浮水印**：`pdf-lib` 內建字型不支援 CJK，非 WinAnsi 文字透過高解析透明 `<canvas>` 轉 PNG 圖章疊加，免下載龐大字型檔。
- **離線單檔**：`tools/offline.mjs` 會內嵌 `pdf-lib`、`pdf.min.js` 與 `pdf.worker.min.js`（使離線 `file://` 可用內建 in-process worker，零外部請求），並將三份授權條文內嵌於 `<details>` 中。
- **RAM 保護**：縮圖限制寬度 `360px`（放大預覽 `900px`），刪除或重置後於來源脫離 `pages` 與 `history` 時即時釋放 `blob:` URL 與 PDF.js 文件物件。

## 常用指令（於本專案根目錄執行）

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs 4173
```

`tools/publish.mjs` 僅於獲得當次發布授權且位於乾淨 `main` 分支時執行。
