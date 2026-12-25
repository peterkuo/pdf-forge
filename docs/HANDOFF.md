# 專案交接（pdf-forge）

## 目標與使用情境
- 產品：**Local PDF Forge（本機 PDF 工作台）** — 專為合約、薪資單、證件、報價單等敏感文件打造的純前端零上傳 PDF 整理工具。
- 目標裝置：全裝置工具（行動裝置優先，同時完整支援桌面滑鼠拖曳、鍵盤快捷鍵 `Ctrl/⌘+Z` 與 `Ctrl/⌘+S`）。
- 發布版本：`v001 · Beta`（首版試作發表，核心 PDF 處理功能已 100% 真實可用）。

## 使用者已確認的偏好、專案例外及原因
- 使用者當次明確授權一條龍完成建立、實作、驗收、Git 提交、GitHub 公開發布、Pages 部署、Local 與 `webApps` 清單同步及交接。
- **Beta 標記**：`version.js` 維持 `const RELEASE = 'v001';`，頁首低調顯示 `v001 · Beta by TaiOne`，公開清單標註 `data-beta`。
- **Beta 語言範圍**：介面優先完整實作 `en` 與 `zh-TW`（其餘語言回退英文）；`tools/directory-names.json` 完整填入 18 語名稱。
- **R053 分享歸類**：純個人隱私工具，分享按鈕置於「？」說明頁頂端，僅分享公開首頁網址（絕不帶檔案或參數）。
- **已捨棄功能（80/20 取捨）**：不提供假壓縮、PDF 轉 Word、OCR 與雲端同步，守住 100% 本機零上傳與零失真。
- **捷徑評估**：本工具以本機選檔／拖檔為主，不適合用網址帶入機密檔案；不新增 Siri 捷徑或設定 URL 參數。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js` / `locales.js`：主應用介面與真實 PDF/圖片處理流程。
- `vendor/`：`pdf-lib@1.17.1`（MIT）與 `pdfjs-dist@3.11.174`（Apache-2.0）及兩份完整授權檔。
- `site.js` / `sw.js` / `download.js` / `versions.js` / `version.js`：遵循 `webapp-kit` 雙快取（瀏覽器自動更新 / 主畫面手動更新）與 GoatCounter `/pdf-forge/` 統計。
- 資料保存：使用者匯入之 PDF / 圖片僅存於記憶體 `sourceStore`，重新整理即清除、絕不上傳；僅語言偏好存於 `localStorage['pdf-forge.language']`。
- RAM 保護：縮圖限寬 `360px`（預覽限寬 `900px`），離開 `pages` 與 `history` 時即時釋放 `blob:` URL 與 PDF.js 文件物件。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/offline.mjs` 產生 `offline.html`（內嵌 CSS、JS、`pdf-lib`、`pdf.min.js`、`pdf.worker.min.js` 及 MIT / Apache-2.0 全文授權），無外部網路依賴，支援 `file://` 直接運作（透過 in-process `window.pdfjsWorker`）。
- 授權紀錄詳見 `docs/RIGHTS.md`。

## 本次更新的通用偏好與範本同步狀態
- 2026-12-25 依據最新 `C:\projects\webApp\webapp-kit` 建立（`.webapp-kit` 基準 `2026-12-25`，備援規則快照 `docs/WEBAPP-RULES.md`）。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- **Local 清單（`webapp-kit/webApps.html`）**：已於 2026-12-25 登記 `pdf-forge`（`Local PDF Forge`）並完成刷新。
- **GitHub 公開目錄（`webApps`）**：已於 2026-12-25 收錄為第 52 款（`app51` / `summary51`，`data-beta` 標記，`writingTools` 分類，18 語系名稱與簡介、EN/zh-TW 說明頁、SVG 卡片、`sitemap.xml`），`webApps` 已發布 **`v117`**（commit `d4e7dfd90cb1db0067157ac47a428d81af547c07`，36/36 測試通過，遠端一致）。
- **`sitemap-sync`（主站總索引）**：因本機連線 `peterkuo.github.io` DNS 解析異常（回傳 `202.39.62.156` 逾時），自動回條狀態為 `pending`（`check-or-dispatch-failed`），待網路恢復後可在乾淨 `webApps` `main` 重跑 `node tools/publish.mjs` 補驗。

## 本機預覽、測試、建置及發布指令
- 產生圖示：`node tools/icons.mjs`
- 準備預覽與離線單檔：`node tools/prepare-preview.mjs`
- 自動化單元檢查：`node --test tools/verify.mjs`
- 本機預覽：`node tools/preview.mjs 4173`
- 發布：`node tools/publish.mjs`（需乾淨 `main` 分支且獲授權）

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/pdf-forge`（公開，分支 `main`，Pages 來源 `main` 根目錄）
- 正式網址：`https://peterkuo.github.io/pdf-forge/`

## 如何查核線上版本與本機待發布內容
- 正式站檢視 `https://peterkuo.github.io/pdf-forge/version.js` 與頁首 `v001 · Beta by TaiOne`。
- 2026-12-25 查核結果：GitHub Pages API 確認 `status: built`、`state: success`、`https_enforced: true`；直連 GitHub Pages 官方邊緣節點 `185.199.108.153` 確認 `version.js` 為 `const RELEASE = 'v001';`、`offline.html` 為 `HTTP 200 OK`（2,092,237 bytes）。（註：本機與 `8.8.8.8` DNS 當時解析至 `202.39.62.156` 並逾時。）
- 本機以 `git status` 與 `git ls-remote origin refs/heads/main` 比對。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`https://taione.goatcounter.com/count?p=/pdf-forge/`（僅於正式站連線可見時發送一次，排除本機、iframe、離線與下載檔）。
- `sitemap.xml` 已建置（en / zh-TW）；Search Console 未於本次更動。

## 已測項目與結果、實機待測項目
- **自動化單元測試（`node --test tools/verify.mjs`）**：10/10 通過（2026-12-25），涵蓋更新提示、中英翻譯與回退、離線單檔一致性與授權全文、`Ctrl+S/⌘S`、SW 與 `preview.mjs` 資源清單、HTML 唯一 `id` 與 R042 署名/連結、`directory-names.json` 18 語驗證、GoatCounter `/pdf-forge/` 隔離、以及 `history.mjs` 封存隔離。
- **無頭瀏覽器端對端驗收（Headless Chromium via CDP）**：10/10 通過（2026-12-25）：
  - 桌面 `1280×800`：無水平溢位（1265/1265）、`v001 · Beta by TaiOne`、6 頁範例、2 頁預選、主按鈕可見、`pdf-lib` / `PDF.js` 正常載入。
  - 語系切換與重整：切換繁中（`本機 PDF 工作台`）並確認 `localStorage` 跨重整保存。
  - 核心編輯：全選 6 頁 → 批次旋轉 90° → 刪除剩 5 頁 → 復原回 6 頁 → 移動排序 → 開啟浮水印。
  - 匯出範例 6 頁 PDF（含中文斜向浮水印「機密・僅供內部審閱」、頁碼與旋轉）：624 ms、130.3 KB。
  - 匯入真實 2 頁 PDF（PDF.js 產生 2 張真實 JPEG 縮圖）+ 真實 PNG 圖片：共 9 頁。
  - 僅匯出勾選之 3 頁（2 PDF + 1 PNG）並以 `pdf-lib` 回讀驗證：`%PDF-`、30,355 bytes、精確 3 頁。
  - 「？」說明頁：含 R053 分享鍵、離線下載 `pdf-forge.html`、R042 `webApps` 連結。
  - 手機 `390×844`：無水平溢位（390/390）、`#language` 寬 `118px`、觸控按鈕常駐可見、抽屜開關正常、底部主按鈕可見。
  - 獨立離線單檔 `offline.html`（`file://`）：`window.pdfjsWorker` in-process worker 正常啟動，匯入真實 PDF 成功渲染 2 張 JPEG 縮圖，無更新鍵與下載鍵。
  - 全程 0 筆 `console.error`、0 筆 `pageerror`、0 筆失敗請求。
- **實機待測**：iPhone / iPad Safari、Android Chrome 之觸控捲動、大檔 RAM 表現、主畫面安裝與下載體驗。

## 已知限制與下一步
- **實機待測**：iPhone / iPad Safari 的觸控捲動、大檔記憶體上限、主畫面安裝與離線單檔下載；Android Chrome 的圖片轉頁與下載。
- **下一步微調建議**：視試用回饋決定是否補齊 18 語介面、導入 SortableJS 強化觸控拖曳、新增空白筆記頁／PDF 密碼解除提示，或正式轉正移除 `Beta` 標記。
