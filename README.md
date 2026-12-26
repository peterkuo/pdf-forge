# Local PDF Forge

[Open Local PDF Forge](https://peterkuo.github.io/pdf-forge/) · [App Directory](https://peterkuo.github.io/webApps/)

**Local PDF Forge** (`v003 · Beta`) is a free, ad-free, zero-upload local PDF workbench that runs 100% inside your browser memory. Ideal for sensitive documents such as contracts, payslips, ID scans, and business quotes.

## Features

- **Multi-file merge & visual reorder**: Drag and drop PDFs to reorder on desktop, or use `‹` / `›` buttons on touchscreens.
- **Lossless PDF handling**: Imported PDF pages are copied directly via `pdf-lib`, preserving selectable vector text, fonts, and links.
- **Rotate & delete with Undo**: Rotate individual or selected pages by 90°, delete without interrupting dialogs, and undo up to 20 steps (`Ctrl/⌘ + Z`).
- **Extract selected pages**: Select specific pages (or click a source file pill to toggle the whole document) and export only those pages.
- **Image to PDF**: Drop JPG, PNG, WebP, GIF, or BMP images to turn receipts and photos into A4 pages.
- **Live page numbers & diagonal watermark**: Format page numbers (`1 / N`, `- 1 -`, `Page 1`, bottom center or right) with rotation-aware placement. Add diagonal watermarks (ASCII draws as vector text; CJK/Unicode renders cleanly via a high-DPI local canvas stamp with no bulky font downloads).
- **Preloaded 6-page demo**: Explore reordering, numbering, watermarking, and real PDF export immediately before importing your own files.

## Privacy & Zero-Upload Guarantee

All parsing, thumbnail rendering, reordering, rotation, splitting, and PDF synthesis happen strictly on your device using `pdf-lib` and `PDF.js`. Disconnect from the internet or enable airplane mode — every core feature keeps working.

- **Online page views**: On `https://peterkuo.github.io/pdf-forge/`, [GoatCounter](https://www.goatcounter.com/help/privacy) counts page visits under the fixed path `/pdf-forge/` with a fixed title and random cache buster. URL parameters, fragments, filenames, and file contents are never sent. Local previews, offline launches, and downloaded HTML files skip counting.
- **Hosting logs**: [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) may log IP addresses for security.

## Platforms, Install & Offline Use

Works on iPhone, iPad, Android phones and tablets, and desktop browsers.

- **iPhone / iPad (Safari)**: Tap **Share** → **Add to Home Screen** → **Add**.
- **Android (Chrome)**: Open **⋮** → **Install** or **Add to Home screen**.
- **Offline single-file HTML**: Press **Ctrl+S / ⌘S** or open **? → Download offline HTML** to save a standalone `pdf-forge.html` with `pdf-lib` and `PDF.js` embedded inside. The downloaded file stays pinned to its saved version even online.
- **Keyboard shortcuts**: Press **`?`** for Help, **`←` / `→`** to step through lightbox previews, **`Ctrl/⌘ + Z`** to Undo (up to 20 steps), **`Esc`** to close dialogs, and **`Ctrl/⌘ + S`** to download offline HTML.
- **Updates**: Browser tabs check for updates automatically on open/reload. Installed Home Screen apps update manually via **? → Check for updates and install** (preserving your work if files are imported).

## Languages & Limitations

- **Beta v003 UI**: Full interface in **English** and **Traditional Chinese (`zh-TW`)**. Other browser languages fall back cleanly to English.
- **Password-protected PDFs**: Encrypted PDFs are safely detected and skipped; unlock them first before importing.
- **Large files / RAM**: Thumbnails are capped at `360px` wide to protect mobile memory. For PDFs larger than 80 pages or 50 MB on phones, process in smaller batches.

## Development

Requires Node.js 22.15+ (or 24+) and Git.

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/smoke.mjs   # requires Playwright (runs automatically in GitHub Actions)
node tools/preview.mjs 4173
```

## Author & Licenses

I write under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

- App code & documentation: [MIT License](LICENSE) (`© 2026 TaiOne`)
- [`pdf-lib`](https://github.com/Hopding/pdf-lib): [MIT License](vendor/PDF-LIB-LICENSE.md)
- [`PDF.js`](https://github.com/mozilla/pdf.js): [Apache-2.0 License](vendor/PDFJS-LICENSE.txt)
- See [docs/RIGHTS.md](docs/RIGHTS.md) for full asset attribution.
