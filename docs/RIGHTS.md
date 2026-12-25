# pdf-forge 素材與授權

起始架構、通用翻譯與工具來自本機 `webapp-kit`（MIT 授權）。自訂圖示由 `tools/icons.mjs` 程式繪製，介面與中文浮水印圖章使用系統字型，未嵌入外部字型或 CDN 圖片。TaiOne 僅作個人筆名，商標沿用既有查核紀錄，不再重複查核。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| `pdf-forge` 程式、介面與文件 | TaiOne · MIT License | 保留著作權與授權聲明 | 根目錄 `LICENSE`（2026-12-25） |
| `icons/app-180.png`、`app-192.png`、`app-512.png`（由 `tools/icons.mjs` 產生） | TaiOne · MIT License | 原創程式繪製，可隨專案散布 | 根目錄 `LICENSE`（2026-12-25） |
| `vendor/pdf-lib.min.js`（`pdf-lib@1.17.1`） | Andrew Dillon / Hopding · MIT License | 保留原 MIT 授權聲明，可離線打包與再散布 | `vendor/PDF-LIB-LICENSE.md`、`offline.html` `<details>`、`?` 說明頁（2026-12-25） |
| `vendor/pdf.min.js`、`vendor/pdf.worker.min.js`（`pdfjs-dist@3.11.174`） | Mozilla Foundation · Apache License 2.0 | 保留原 Apache-2.0 授權標頭與全文，可離線打包與再散布 | `vendor/PDFJS-LICENSE.txt`、`offline.html` `<details>`、`?` 說明頁（2026-12-25） |

## 歷史版本

每次封存核對原版 `LICENSE`、第三方授權與隔離條件（`tools/history.mjs` 僅略過受驗證的 `vendor/` PDF 引擎區塊進行靜態掃描，仍強制套用 `Content-Security-Policy` 隔離）。歷史檔不載入統計。

## 瀏覽統計（2026-12-25）

正式站以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽，固定路徑 `/pdf-forge/`，排除網址參數、片段、檔名與文件內容。未散布第三方統計程式。本機預覽、離線啟動與下載單檔不啟用統計。
