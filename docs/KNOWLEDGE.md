# pdf-forge 專案知識

## 🏛️ 憲法原則（不可動底線）
- **100% 本機零上傳**：所有 PDF 解析、縮圖、重排、旋轉、拆分、頁碼與浮水印皆於瀏覽器記憶體完成，不接任何後端或檔案上傳服務。
- **無損複製優先**：匯入之原 PDF 頁面透過 `pdf-lib` `copyPages` 無損合併，不得擅自轉成點陣圖破壞文字選取與連結。
- **授權合規**：永久保留 `vendor/PDF-LIB-LICENSE.md`（MIT）與 `vendor/PDFJS-LICENSE.txt`（Apache-2.0），離線單檔亦須內嵌全文。

## ⭐ 核心重點與現行決策
- `v001 · Beta`（2026-12-25）：採 `pdf-lib@1.17.1` + `pdfjs-dist@3.11.174`；介面優先完整支援 `en` 與 `zh-TW`，`directory-names.json` 備妥 18 語。
- **PDF.js buffer detach 防護**：傳給 `pdfjsLib.getDocument` 一律使用 `bytes.slice()`，保留原 `bytes` 供 `pdf-lib` 匯出。
- **CJK 浮水印方案**：ASCII 用 `StandardFonts.HelveticaBold` 向量繪製；中文／Unicode 用透明高解析 `<canvas>` PNG 圖章疊加，免下載龐大字型檔。
- **離線單檔 worker**：`offline.html` 將 `pdf.worker.min.js` 直接內嵌於 `pdf.min.js` 之後，觸發 `window.pdfjsWorker` in-process worker，避免 `file://` CORS／網路錯誤。
- **R053 分享位置**：個人隱私檔案工具，分享按鈕置於「？」說明頁頂端，僅分享公開首頁網址。

## 📥 近期討論收件區
- 2026-12-25：依設計規格書 `06-pdf-forge.md` 與原型 `06-pdf-forge.html` 升級為正式靜態 Web App `pdf-forge`（`v001 · Beta`），一條龍完成實作、自動化驗收與公開發布。
