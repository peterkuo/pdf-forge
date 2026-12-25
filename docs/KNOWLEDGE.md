# pdf-forge 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `pdf-forge` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- （目前無衝突；Beta 轉正時機與是否補齊其餘 16 語介面翻譯待試用回饋後再議。）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- **Local PDF Forge（本機 PDF 工作台）**：讓使用者處理合約、薪資單、證件與報價單等敏感文件時，能直接在瀏覽器本機零上傳完成合併、重排、旋轉、抽頁、圖片轉 PDF、自動頁碼與浮水印，飛航模式也能照常使用。

### 🏛️ 不可動憲法原則
- **100% 本機零上傳**：所有 PDF 解析、縮圖、重排、旋轉、拆分、頁碼與浮水印皆於瀏覽器記憶體完成，不接任何後端或檔案上傳服務。
- **無損複製優先**：匯入之原 PDF 頁面透過 `pdf-lib` `copyPages` 無損合併，不得擅自轉成點陣圖破壞文字選取與連結。
- **授權合規**：永久保留 `vendor/PDF-LIB-LICENSE.md`（MIT）與 `vendor/PDFJS-LICENSE.txt`（Apache-2.0），離線單檔亦須內嵌全文。
- **隱私偏好邊界**：`localStorage` 僅可保存介面語言與頁碼版型偏好（`schemaVersion: 1`），絕不持久化使用者檔案、檔名或浮水印文字（浮水印可能含機密案號）。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-25`：使用者於本機規格確認與授權範圍中拍板首版維持 `v001 · Beta`（介面先完整支援 `en` 與 `zh-TW`、`directory-names.json` 備齊 18 語），不提供假壓縮、PDF 轉 Word、OCR 與雲端同步，守住 100% 本機零上傳與零失真；R053 分享鍵置於「？」說明頁頂端且僅分享公開首頁網址。
- `2026-12-25`：使用者全權授權依 `webapp-kit` `d6540e5` 完成 R2 規範升級、UI 打磨、封存舊版、CI 補齊、發布 GitHub Pages 並保留 `Beta` 標記不擅自轉正。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 專門用白話記錄「AI 知道、但真人未必清楚」的平台限制、隱藏假設、技術取捨代價與未來升級選項，供使用者隨時據以下決定。

- `2026-12-25`｜PDF.js worker 轉移記憶體（Buffer Detach）｜把原始 `Uint8Array` 直接交給 PDF.js 會被 worker 搬空，導致後續 `pdf-lib` 匯出失敗｜解法：傳給 `pdfjsLib.getDocument` 一律使用 `bytes.slice()`，保留原緩衝區。
- `2026-12-25`｜中文浮水印與字型檔體積｜`pdf-lib` 內建標準字型不含中文，內嵌中文字型會讓單檔爆增數 MB～十幾 MB｜解法：ASCII 走向量文字；中文／Unicode 透過高解析透明 `<canvas>` PNG 圖章疊加，兼顧清晰與免下載字型（代價：中文浮水印為圖章而非可選取文字）。
- `2026-12-25`｜單檔離線版約 2.09 MB｜內嵌 `pdf-lib`、`pdf.min.js`、`pdf.worker.min.js` 及完整授權全文，讓 `file://` 可啟用 in-process worker（`window.pdfjsWorker`），斷網零 CORS/網路錯誤；代價為單檔體積約 2 MB。
- `2026-12-25`｜加密 PDF 與大檔 RAM 上限｜瀏覽器本機不支援暴力解鎖密碼 PDF，直接偵測並略過；縮圖限寬 `360px`（放大預覽 `900px`）並在離開 `pages`/`history` 時釋放 `blob:` URL，超過 80 頁或 50 MB 建議手機分批處理。
- `2026-12-25`｜`history.mjs` 與 `verify.mjs` 靜態隔離邊界｜`history.mjs` 會對 `offline.html` 的所有非 `vendor` 區塊（含 JS 註解）檢查儲存與網路字眼，因此 `app.js` 只能呼叫 `localStorage.getItem/setItem/removeItem`（不可用 `.clear()` 或寫裸字串），且不可出現 `location.reload`（重載逃生按鈕改用 `history.go(0)`）。
- `2026-12-25`｜Beta 語言回退與公開清單｜介面先完整實作 `en` 與 `zh-TW`，其餘 16 語自動回退英文；`tools/directory-names.json` 已齊備 18 語，未來轉正前可評估補齊。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-25`｜R053 分享鍵位置｜個人隱私檔案工具，分享鍵置於「？」說明頁頂端，守住主工作區極簡並避免誤導分享機密檔案。
- `2026-12-25`｜結構化偏好 `pdf-forge.prefs`｜採 `schemaVersion: 1` 並保留 `pdf-forge.language` 向下相容；讀到損毀 JSON 或未知版本自動降級預設值，避免白屏或卡死。
- `2026-12-25`｜共用 CSS Tokens 與觸控打磨｜對齊 `--bg`/`--surface`/`--ink`/`--accent`/`--line`/`--radius`/`--tap-min: 44px`、WCAG AA 對比與 `prefers-reduced-motion: reduce`；手機 2 欄卡片底部改兩列讓檔名可讀且 `‹` / `›` 觸控區達 `38px` 高滿寬。

### 踩坑與解法（防重踩）
- `2026-12-25`｜`<dialog>` Top Layer 遮蔽一般 Fixed Toast｜開啟原生 `<dialog>` 時，`body` 底下的 `position: fixed; z-index: 80` Toast 會被 `::backdrop` 蓋住｜解法：在 `#helpDialog` 內放置固定定位 `.share-toast`（不佔文件流、1.8 秒自動淡出）。
- `2026-12-25`｜整批匯入加密／無效檔仍亮起 Undo｜原本 `handleLocalFiles` 開頭即 `pushHistory()`，若 0 頁匯入會多出空快照｜解法：記錄 `prevHistoryLen`，`importedPagesTotal === 0` 時退回該筆快照。
- `2026-12-25`｜WCAG AA 對比細節｜`#64748b` 在 `#f1f5f9`、`#059669` 在 `#ecfdf5`、白字在 `#f43f5e` hover 皆略低於 4.5:1｜解法：深化 `--text-light` 為 `#526071`、`.green` 改用 `--trust-ink` (`#065f46`)、`.bar-btn-merge:hover` 改用 `--primary-hover` (`#be123c`)。

## 📥 第四層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題、收尾或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。
- （2026-12-25 R2 升級完成，已全數壓縮上移至前三層。）
